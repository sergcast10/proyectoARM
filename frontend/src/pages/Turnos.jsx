import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import { hablarTextoNatural } from '@/utils/speechHelper';
import { getEstadoImpresora } from '@/utils/thermalPrinter';
import {
    AdjustmentsHorizontalIcon,
    ArrowPathIcon,
    BellAlertIcon,
    CheckCircleIcon,
    ClockIcon,
    PlusIcon,
    PrinterIcon,
    SpeakerWaveIcon,
    TicketIcon,
    TvIcon,
    UserGroupIcon,
    UserIcon,
    XCircleIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import io from 'socket.io-client';
import { cambiarEstadoTurno, obtenerResumenTurnos, obtenerTurnosHoy } from '../api/turnos';
import ConfigurarKioscoModal from '../components/ConfigurarKioscoModal';
import TurnoModal from '../components/TurnoModal';

export const LISTA_CONSULTORIOS = [
  'Consultorio 1',
  'Consultorio 2',
  'Consultorio 3',
  'Consultorio 4',
  'Consultorio 5',
  'Consultorio 6',
  'Módulo de Triage',
  'Módulo Toma de Muestras',
  'Gabinete de Imagenología',
  'Caja y Facturación'
];

export default function Turnos() {
  const [turnos, setTurnos] = useState([]);
  const [resumen, setResumen] = useState({ total: 0, enEspera: 0, enAtencion: 0, completados: 0 });
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isKioscoConfigOpen, setIsKioscoConfigOpen] = useState(false);
  const [servicioFiltro, setServicioFiltro] = useState('todos');
  const [estadoImpresora, setEstadoImpresora] = useState({ modo: 'navegador', online: true });
  const [consultorioActivo, setConsultorioActivo] = useState(() => {
    return localStorage.getItem('turno_consultorio_activo') || 'Consultorio 5';
  });
  const navigate = useNavigate();

  const handleConsultorioActivoChange = (nuevoConsultorio) => {
    setConsultorioActivo(nuevoConsultorio);
    localStorage.setItem('turno_consultorio_activo', nuevoConsultorio);
    toast.info(`Puesto activo cambiado a: ${nuevoConsultorio}`, { autoClose: 2000 });
  };


  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [resTurnos, resM] = await Promise.all([
        obtenerTurnosHoy(),
        obtenerResumenTurnos()
      ]);
      setTurnos(resTurnos.data?.data || []);
      setResumen(resM.data?.data || { total: 0, enEspera: 0, enAtencion: 0, completados: 0 });
    } catch (error) {
      console.error(error);
      toast.error('Error al cargar la cola de turnos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
    const checkPrinter = async () => {
      const st = await getEstadoImpresora();
      setEstadoImpresora(st);
    };
    checkPrinter();

    // 1. Refresco continuo cada 3s para sincronización instantánea
    const timerPoll = setInterval(() => {
      cargarDatos();
    }, 3000);
    const printerPoll = setInterval(checkPrinter, 20000);

    // 2. Conexión WebSockets en vivo vía proxy Same-Origin
    const socketUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000
    });

    const onTurnoActualizado = () => {
      cargarDatos();
    };

    socket.on('turno:actualizado', onTurnoActualizado);

    return () => {
      clearInterval(timerPoll);
      clearInterval(printerPoll);
      socket.off('turno:actualizado', onTurnoActualizado);
      socket.disconnect();
    };
  }, []);

  const turnosFiltrados = useMemo(() => {
    return turnos.filter(t => {
      if (servicioFiltro === 'todos') return true;
      return t.servicio === servicioFiltro;
    });
  }, [turnos, servicioFiltro]);

  const turnosEnEspera = useMemo(() => {
    return turnosFiltrados.filter(t => t.estado === 'espera').sort((a, b) => {
      const pMap = { alta: 3, preferencial: 2, normal: 1 };
      if (pMap[b.prioridad] !== pMap[a.prioridad]) {
        return pMap[b.prioridad] - pMap[a.prioridad];
      }
      return new Date(a.createdAt) - new Date(b.createdAt);
    });
  }, [turnosFiltrados]);

  const turnosEnAtencion = useMemo(() => {
    return turnosFiltrados.filter(t => t.estado === 'llamando' || t.estado === 'atendiendo');
  }, [turnosFiltrados]);

  const turnosCompletados = useMemo(() => {
    return turnosFiltrados.filter(t => t.estado === 'completado' || t.estado === 'cancelado' || t.estado === 'cancelada').slice(-10);
  }, [turnosFiltrados]);

  const handleLlamarSiguiente = async () => {
    if (turnosEnEspera.length === 0) {
      return toast.info('No hay turnos pendientes en la sala de espera');
    }
    const siguiente = turnosEnEspera[0];
    try {
      const destino = consultorioActivo || siguiente.consultorio || 'Consultorio 5';
      const res = await cambiarEstadoTurno(siguiente._id, 'llamando', destino);
      toast.success(`Llamando turno ${siguiente.numero} a ${destino}`);
      reproducirVoz(res.data?.data || { ...siguiente, consultorio: destino });
    } catch (err) {
      toast.error('No se pudo llamar al turno');
    }
  };

  const handleCambiarEstado = async (id, estado, consultorio = '') => {
    try {
      const destino = consultorio || (estado === 'llamando' ? consultorioActivo : '');
      const res = await cambiarEstadoTurno(id, estado, destino);
      if (estado === 'llamando') {
        const turnoData = res.data?.data || { consultorio: destino };
        reproducirVoz(turnoData);
      }
      toast.success(`Estado actualizado a: ${estado.toUpperCase()}`);
    } catch (err) {
      toast.error('Error al actualizar turno');
    }
  };

  const reproducirVoz = (turno) => {
    if (turno) {
      const lugar = turno.consultorio || consultorioActivo || 'Consultorio 5';
      const texto = `Turno ${turno.numero}. ${turno.nombrePaciente}. Por favor pasar a ${lugar}.`;
      hablarTextoNatural(texto, { rate: 0.95, pitch: 1.0 });
    }
  };

  const styles = UIClasses.turnos;

  return (
    <UI.Shell
      title="Gestión de Turnos y Tickets"
      subtitle="Control de cola de espera en consultorios y llamado en tiempo real"
      icon={TicketIcon}
      actions={
        <div className="flex items-center gap-3">
          {/* 🖨️ Badge Estado de Impresora */}
          <div className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 border shadow-xs ${
            estadoImpresora.online
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`} title={estadoImpresora.modo === 'red' ? `Impresora en Red ${estadoImpresora.ipImpresora}` : 'Impresión local activada'}>
            <PrinterIcon className="w-4 h-4 text-emerald-600" />
            <span className="capitalize hidden md:inline">
              {estadoImpresora.modo === 'red' ? `Térmica Red (${estadoImpresora.ipImpresora})` : (estadoImpresora.modo === 'bluetooth' ? 'Térmica BT' : 'Térmica Navegador')}
            </span>
            <span className={`w-2 h-2 rounded-full ${estadoImpresora.online ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
          </div>

          <UI.Btn variant="secondary" icon={ArrowPathIcon} onClick={cargarDatos}
            disabled={loading} title="Actualizar Cola"/>
          <UI.Btn
            variant="secondary"
            icon={AdjustmentsHorizontalIcon}
            onClick={() => setIsKioscoConfigOpen(true)}
            title="Configurar Módulos y Botones del Kiosco Táctil"
          >
            Módulos Kiosco
          </UI.Btn>
          <UI.Btn variant="secondary" icon={TvIcon}
            onClick={() => window.open('/turnos-tv', '_blank')}
            title="Abrir Modo Pantalla TV para Sala de Espera"
          >
            Modo Pantalla TV
          </UI.Btn>
          <UI.Btn
            variant="secondary"
            icon={TicketIcon}
            onClick={() => window.open('/turnos-kiosco', '_blank')}
            title="Abrir Módulo de Toma de Tickets de Autoservicio"
          >
            Toma de Tickets
          </UI.Btn>
          <UI.Btn
            variant="primary"
            icon={PlusIcon}
            onClick={() => setIsModalOpen(true)}
          >
            Nuevo Ticket
          </UI.Btn>
        </div>
      }
    >
      <UI.Stack gap={6} className={styles.container}>
        {/* Banner Hero Principal con Botón Destacado de Llamado */}
        <div className={styles.bannerHero}>
          <div className="space-y-2 max-w-xl relative z-10">
            <span className="text-[10px] font-black text-indigo-300 uppercase tracking-[0.3em] block">
              Consola de Mando Médico / Recepción
            </span>
            <h2 className="text-3xl font-black text-white uppercase tracking-tight">
              Sala de Espera Activa
            </h2>
            <p className="text-xs text-indigo-100 font-medium">
              Hay <span className="font-bold text-emerald-400">{turnosEnEspera.length} pacientes</span> esperando en sala. Presiona "Llamar Siguiente Turno" para anunciar por voz y pantalla TV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 relative z-10">
            <button
              onClick={handleLlamarSiguiente}
              className={styles.callButton}
            >
              <BellAlertIcon className="w-6 h-6 animate-bounce" />
              <span>Llamar Siguiente Turno</span>
            </button>
          </div>
        </div>

        {/* Métrica de Tarjetas Rápidas */}
        <UI.Grid cols={1} md={4} gap={4}>
          <UI.Card className="p-5 flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Total Atendidos Hoy</span>
              <span className="text-2xl font-black text-slate-800 font-mono">{resumen.total}</span>
            </div>
            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
              <TicketIcon className="w-5 h-5" />
            </div>
          </UI.Card>

          <UI.Card className="p-5 flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">En Sala de Espera</span>
              <span className="text-2xl font-black text-amber-600 font-mono">{turnosEnEspera.length}</span>
            </div>
            <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
              <ClockIcon className="w-5 h-5" />
            </div>
          </UI.Card>

          <UI.Card className="p-5 flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">En Consultorio</span>
              <span className="text-2xl font-black text-indigo-600 font-mono">{turnosEnAtencion.length}</span>
            </div>
            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
              <UserGroupIcon className="w-5 h-5" />
            </div>
          </UI.Card>

          <UI.Card className="p-5 flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Completados</span>
              <span className="text-2xl font-black text-emerald-600 font-mono">{resumen.completados}</span>
            </div>
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
              <CheckCircleIcon className="w-5 h-5" />
            </div>
          </UI.Card>
        </UI.Grid>

        {/* Filtros de Servicio y Puesto Activo */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Filtrar por Servicio:</span>
            <div className="w-56 sm:w-64">
              <UI.Select
                value={servicioFiltro}
                onChange={(e) => setServicioFiltro(e.target.value)}
                options={[
                  { value: 'todos', label: 'Todos los Servicios' },
                  { value: 'Consulta General', label: 'Consulta General' },
                  { value: 'Especialidad', label: 'Consulta Especialista' },
                  { value: 'Laboratorio', label: 'Toma de Muestras / Laboratorio' },
                  { value: 'Urgencias', label: 'Urgencias' }
                ]}
              />
            </div>
          </div>

          {/* Selector de Mi Puesto / Consultorio Activo */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-600"></span>
              </span>
              <span className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                Mi Puesto / Consultorio:
              </span>
            </div>
            <div className="w-48 sm:w-56">
              <select
                value={consultorioActivo}
                onChange={(e) => handleConsultorioActivoChange(e.target.value)}
                className="w-full bg-indigo-50/90 text-indigo-900 font-black text-xs px-3 py-2 rounded-xl border border-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-2xs transition-all"
                title="Consultorio o área que llamará al paciente por altavoz"
              >
                {LISTA_CONSULTORIOS.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Columnas de Estados de Turno */}
        <div className={styles.gridColumns}>
          {/* Columna 1: En Espera */}
          <div className="bg-slate-50/60 p-5 rounded-3xl border border-slate-200/80 space-y-4">
            <div className={styles.columnHeader}>
              <div className={styles.columnTitle}>
                <ClockIcon className="w-4 h-4 text-amber-500" />
                <span>En Espera ({turnosEnEspera.length})</span>
              </div>
            </div>

            <div className="space-y-3 min-h-[400px]">
              <AnimatePresence>
                {turnosEnEspera.length === 0 ? (
                  <UI.EmptyState 
                    icon={TicketIcon}
                    title="No hay turnos pendientes"
                    subtitle="La sala de espera está libre"
                    className="py-16"
                  />
                ) : (
                  turnosEnEspera.map((turno) => (
                    <UI.AnimatedBox key={turno._id} animation="entrance" className={styles.ticketCard}>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className={styles.ticketNumber}>{turno.numero}</span>
                          <h4 className="font-black text-slate-800 text-sm">{turno.nombrePaciente}</h4>
                          <span className="text-[10px] text-slate-400 font-bold uppercase">{turno.servicio}</span>
                        </div>
                        <span className={
                          turno.prioridad === 'alta' ? styles.badgeAlta :
                          turno.prioridad === 'preferencial' ? styles.badgePreferencial : styles.badgeNormal
                        }>
                          {turno.prioridad}
                        </span>
                      </div>

                      {turno.motivo && (
                        <p className="text-[11px] text-slate-500 italic border-t border-slate-100 pt-2">
                          "{turno.motivo}"
                        </p>
                      )}

                      <div className="flex gap-2 pt-2 justify-end border-t border-slate-100">
                        <UI.Btn
                          size="sm"
                          variant="primary"
                          icon={SpeakerWaveIcon}
                          onClick={() => handleCambiarEstado(turno._id, 'llamando', consultorioActivo)}
                          title={`Llamar a ${consultorioActivo}`}
                        >
                          Llamar
                        </UI.Btn>
                      </div>
                    </UI.AnimatedBox>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Columna 2: Llamando / En Atencion */}
          <div className="bg-slate-50/60 p-5 rounded-3xl border border-slate-200/80 space-y-4">
            <div className={styles.columnHeader}>
              <div className={styles.columnTitle}>
                <BellAlertIcon className="w-4 h-4 text-indigo-600" />
                <span>Llamando / En Consultorio ({turnosEnAtencion.length})</span>
              </div>
            </div>

            <div className="space-y-3 min-h-[400px]">
              <AnimatePresence>
                {turnosEnAtencion.length === 0 ? (
                  <UI.EmptyState 
                    icon={UserIcon}
                    title="Ningún paciente en consultorio"
                    subtitle="Llama al siguiente turno para comenzar atención"
                    className="py-16"
                  />
                ) : (
                  turnosEnAtencion.map((turno) => (
                    <UI.AnimatedBox key={turno._id} animation="entrance" className={styles.ticketActive}>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className={styles.ticketNumberActive}>{turno.numero}</span>
                          <h4 className="font-black text-slate-900 text-base">{turno.nombrePaciente}</h4>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Lugar:</span>
                            <select
                              value={turno.consultorio || consultorioActivo}
                              onChange={(e) => handleCambiarEstado(turno._id, 'llamando', e.target.value)}
                              className="text-xs font-black text-indigo-700 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-200 rounded-lg px-2 py-0.5 focus:outline-none cursor-pointer transition-colors"
                              title="Cambiar consultorio y re-anunciar por altavoz"
                            >
                              {LISTA_CONSULTORIOS.map(c => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <UI.Badge text={turno.estado} variant="primary" />
                      </div>

                      <div className="flex flex-wrap gap-2 pt-3 justify-end border-t border-indigo-100">
                        <UI.Btn
                          size="sm"
                          variant="secondary"
                          icon={SpeakerWaveIcon}
                          onClick={() => handleCambiarEstado(turno._id, 'llamando', turno.consultorio || consultorioActivo)}
                          title="Re-anunciar por altavoz"
                        >
                          Re-llamar
                        </UI.Btn>
                        <UI.Btn
                          size="sm"
                          variant="success"
                          icon={CheckCircleIcon}
                          onClick={() => handleCambiarEstado(turno._id, 'completado')}
                        >
                          Finalizar
                        </UI.Btn>
                        <UI.Btn
                          size="sm"
                          variant="danger"
                          icon={XCircleIcon}
                          onClick={() => handleCambiarEstado(turno._id, 'cancelado')}
                        >
                          Cancelar
                        </UI.Btn>
                      </div>
                    </UI.AnimatedBox>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Columna 3: Completados Recientes */}
          <div className="bg-slate-50/60 p-5 rounded-3xl border border-slate-200/80 space-y-4">
            <div className={styles.columnHeader}>
              <div className={styles.columnTitle}>
                <CheckCircleIcon className="w-4 h-4 text-emerald-500" />
                <span>Historial Reciente Hoy</span>
              </div>
            </div>

            <div className="space-y-3 min-h-[400px]">
              {turnosCompletados.length === 0 ? (
                <UI.EmptyState 
                  icon={CheckCircleIcon}
                  title="Sin atención finalizada aún"
                  subtitle="Los turnos completados o cancelados se mostrarán aquí"
                  className="py-16"
                />
              ) : (
                turnosCompletados.map((turno) => (
                  <div key={turno._id} className="p-4 bg-white rounded-2xl border border-slate-200/80 flex justify-between items-center">
                    <div>
                      <span className="font-mono font-black text-sm text-slate-800">{turno.numero}</span>
                      <p className="text-xs font-bold text-slate-700">{turno.nombrePaciente}</p>
                      <span className="text-[10px] text-slate-400 uppercase">{turno.servicio}</span>
                    </div>
                    <UI.Badge
                      text={turno.estado}
                      variant={turno.estado === 'completado' ? 'success' : 'danger'}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </UI.Stack>

      <TurnoModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onTurnoCreado={cargarDatos}
      />

      <ConfigurarKioscoModal
        isOpen={isKioscoConfigOpen}
        onClose={() => setIsKioscoConfigOpen(false)}
      />
    </UI.Shell>
  );
}

