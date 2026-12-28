import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { ArrowPathIcon, BeakerIcon, ClockIcon } from '@heroicons/react/24/outline';
import axiosInstance from '@/api/axiosInstance';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';

export default function MachineMonitorModal({ isOpen, onClose }) {
  const styles = UIClasses.machineMonitorModal;
  const [procesos, setProcesos] = useState([]);
  const [loading, setLoading] = useState(false);

  const cargarProcesos = async () => {
    setLoading(true);
    try {
      const respProcesos = await axiosInstance.get('/procesos/activos');
      setProcesos(respProcesos.data || []);
    } catch (error) {
      console.error('Error al cargar datos del monitor:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    cargarProcesos();

    const defaultApiHost = `${window.location.protocol}//${window.location.hostname}:3000`;
    const socket = io((import.meta.env.VITE_API_URL || defaultApiHost).replace(/\/api$/, ''), {
      auth: { token: localStorage.getItem('token') },
      transports: ['polling', 'websocket'],
      withCredentials: true,
      reconnection: true
    });

    const onConnect = () => {
      console.log('🟢 Monitor de Procesos: Conectado');
    };

    const onProcesoInicio = (nuevoProceso) => {
      setProcesos(prev => [nuevoProceso, ...prev]);
    };

    const onProcesoUpdate = (procesoActualizado) => {
      setProcesos(prev => prev.map(p => p._id === procesoActualizado._id ? procesoActualizado : p));
    };

    socket.on('connect', onConnect);
    socket.on('laboratorio:proceso_inicio', onProcesoInicio);
    socket.on('laboratorio:proceso_update', onProcesoUpdate);

    return () => {
      socket.off('connect', onConnect);
      socket.off('laboratorio:proceso_inicio', onProcesoInicio);
      socket.off('laboratorio:proceso_update', onProcesoUpdate);
      socket.disconnect();
    };
  }, [isOpen]);

  const getTimeRemainingStr = (proc) => {
    if (proc.estado === 'COMPLETADO' || proc.progreso >= 100) return '0s';
    if (!proc.tiempoEstimado) return 'Calculando...';
    const totalSecs = proc.tiempoEstimado;
    const currentProg = proc.progreso || 0;
    const remainingSecs = Math.max(0, totalSecs - (totalSecs * (currentProg / 100)));
    return Math.round(remainingSecs) + 's';
  };

  const modalFooter = (
    <UI.Flex justify="end" className="w-full">
      <UI.Btn variant="secondary" onClick={onClose}>
        Cerrar Monitor
      </UI.Btn>
    </UI.Flex>
  );

  return (
    <UI.ModalGeneral
      titulo="🖥️ Monitor de Procesos de Equipos (LIS)"
      mostrar={isOpen}
      onClose={onClose}
      tamano="4xl"
      footer={modalFooter}
    >
      <UI.Stack gap={6}>
        <UI.Box variant="info" className="!p-4 bg-indigo-50/70 border-indigo-100">
          <p className="text-xs text-indigo-950 font-medium leading-relaxed">
            Control en tiempo real de los equipos automatizados. Los paquetes recibidos por las interfaces locales serán decodificados automáticamente.
          </p>
        </UI.Box>

        {loading && procesos.length === 0 ? (
          <UI.LoadingState text="Sincronizando con analizadores de laboratorio..." />
        ) : procesos.length === 0 ? (
          <UI.EmptyState
            icon={BeakerIcon}
            title="No hay procesos activos en este momento"
            subtitle="Los equipos enviarán datos automáticamente al procesar muestras"
          />
        ) : (
          <div className="space-y-3">
            <UI.AnimatePresence>
              {procesos.map((proc, idx) => (
                <UI.AnimatedBox
                  key={proc._id || idx}
                  animation="slide"
                  className={styles.processCard}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <UI.Badge variant="mono" text={proc.idMaquina || 'LIS'} />
                        <UI.Badge 
                          variant={proc.estado === 'COMPLETADO' ? 'success' : 'info'}
                          text={proc.estado === 'COMPLETADO' ? 'FINALIZADO' : proc.estado}
                        />
                        <span className={styles.etaBadge}>
                          <ClockIcon className="w-3 h-3" />
                          {proc.tiempoEstimado ? `ETA: ${getTimeRemainingStr(proc)}` : 'En Red'}
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-slate-800 uppercase mt-1">{proc.paciente}</h4>
                      <p className="text-[11px] text-slate-400 font-bold">{proc.analisis} • Folio #{proc.folioOrden || 'S/N'}</p>

                      {proc.parametrosSolicitados && proc.parametrosSolicitados.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {proc.parametrosSolicitados.map(param => (
                            <span key={param.codigo} className={styles.paramTag}>
                              {param.codigo}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="text-right">
                      <span className={styles.progressValue}>
                        {proc.progreso}<span className={styles.progressPercent}>%</span>
                      </span>
                    </div>
                  </div>

                  <div className={styles.progressBarTrack}>
                    <UI.Motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${proc.progreso}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      className={proc.estado === 'COMPLETADO' ? styles.progressBarCompleted : styles.progressBarActive}
                    />
                  </div>
                </UI.AnimatedBox>
              ))}
            </UI.AnimatePresence>
          </div>
        )}
      </UI.Stack>
    </UI.ModalGeneral>
  );
}
