import axiosInstance from '@/api/axiosInstance';
import ModalGeneral from '@/functions/ModalGeneral';
import { ArrowPathIcon, BeakerIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { UIClasses } from '../../../src/styles/UIClasses';

export default function MachineMonitorModal({ isOpen, onClose }) {
  const [procesos, setProcesos] = useState([]);
  const [loading, setLoading] = useState(false);

  const cargarProcesos = async () => {
    setLoading(true);
    try {
      const respProcesos = await axiosInstance.get('/procesos/activos');
      setProcesos(respProcesos.data);
    } catch (error) {
      console.error('Error al cargar datos del monitor:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      cargarProcesos();

      const socket = io((import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/api$/, ''), {
        auth: { token: localStorage.getItem('token') },
        transports: ['websocket', 'polling'],
        withCredentials: true
      });

      socket.on('connect', () => {
        console.log('🟢 Monitor de Procesos: Conectado');
      });

      socket.on('laboratorio:proceso_inicio', (nuevoProceso) => {
        setProcesos(prev => [nuevoProceso, ...prev]);
      });

      socket.on('laboratorio:proceso_update', (procesoActualizado) => {
        setProcesos(prev => prev.map(p => p._id === procesoActualizado._id ? procesoActualizado : p));
      });

      return () => socket.disconnect();
    }
  }, [isOpen]);

  const getTimeRemainingStr = (proc) => {
    if (proc.estado === 'COMPLETADO' || proc.progreso >= 100) return '0s';
    if (!proc.tiempoEstimado) return 'Calculando...';
    const totalSecs = proc.tiempoEstimado;
    const currentProg = proc.progreso || 0;
    const remainingSecs = Math.max(0, totalSecs - (totalSecs * (currentProg / 100)));
    return Math.round(remainingSecs) + 's';
  };

  return (
    <ModalGeneral
      titulo="🖥️ Monitor de Procesos de Equipos"
      mostrar={isOpen}
      onClose={onClose}
    >
      <div className="space-y-6 py-2">
        <div className="flex flex-col gap-4 mb-6 bg-slate-50 p-4 rounded-[2rem] border border-slate-100">
          
          <div className="flex justify-between items-center">
            <p className="text-[10px] text-slate-400 font-medium tracking-wide">
              Control en tiempo real de los equipos automatizados. Los paquetes recibidos por las interfaces locales serán decodificados automáticamente.
            </p>
          </div>
        </div>

        {loading && procesos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Sincronizando con equipos...</p>
          </div>
        ) : procesos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200">
            <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                <BeakerIcon className="w-10 h-10 text-slate-200" />
            </div>
            <p className="text-sm font-bold text-slate-400">No hay procesos activos en este momento</p>
            <p className="text-[10px] text-slate-300 font-medium uppercase tracking-widest mt-1">Los equipos enviarán datos automáticamente</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
            <AnimatePresence>
              {procesos.map((proc, idx) => (
                <Motion.div
                  key={proc._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white border border-slate-100 p-5 rounded-[2rem] shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-black bg-slate-900 text-white px-2 py-0.5 rounded-md uppercase tracking-tighter">
                          {proc.idMaquina}
                        </span>
                        {proc.estado === 'COMPLETADO' ? (
                          <span className="flex items-center gap-1 text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                            <CheckCircleIcon className="w-3 h-3" />
                            FINALIZADO
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md animate-pulse">
                            <ArrowPathIcon className="w-3 h-3 animate-spin"/>
                            {proc.estado}
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-[10px] font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md">
                           <ClockIcon className="w-3 h-3" />
                           {proc.tiempoEstimado ? `ETA: ${getTimeRemainingStr(proc)}` : 'En red'}
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-slate-800 uppercase">{proc.paciente}</h4>
                      <p className="text-[10px] text-slate-400 font-bold">{proc.analisis} • Folio #{proc.folioOrden || 'S/N'}</p>

                      {/* Parámetros Solicitados */}
                      {proc.parametrosSolicitados && proc.parametrosSolicitados.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {proc.parametrosSolicitados.map(param => (
                            <span key={param.codigo} className="text-[9px] bg-slate-100 text-slate-500 px-2 py-1 rounded border border-slate-200 font-bold uppercase">
                              {param.codigo}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-black text-slate-900 font-mono italic">
                        {proc.progreso}<span className="text-indigo-500 text-sm">%</span>
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar Container */}
                  <div className="relative w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50 p-[2px]">
                    <Motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${proc.progreso}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      className={`h-full rounded-full shadow-lg ${
                        proc.estado === 'COMPLETADO' 
                          ? 'bg-gradient-to-r from-emerald-400 to-emerald-600 shadow-emerald-200' 
                          : 'bg-gradient-to-r from-indigo-400 to-indigo-600 shadow-indigo-200 animate-pulse'
                      }`}
                    />
                  </div>
                </Motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-slate-50">
          <button onClick={onClose} className={UIClasses.buttons.secondary}>
            Cerrar Monitor
          </button>
        </div>
      </div>
    </ModalGeneral>
  );
}



