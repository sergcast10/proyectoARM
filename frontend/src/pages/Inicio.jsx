import { 
  HomeIcon, 
  SparklesIcon, 
  UserGroupIcon, 
  DocumentTextIcon, 
  BeakerIcon, 
  BuildingOfficeIcon,
  CalendarDaysIcon,
  TicketIcon,
  BanknotesIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentCheckIcon,
  ArrowRightIcon,
  ClockIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  ChartBarIcon,
  PresentationChartLineIcon,
  HeartIcon,
  IdentificationIcon,
  ShieldCheckIcon,
  ArrowTrendingUpIcon,
  DocumentArrowDownIcon,
  PlusCircleIcon,
  TvIcon,
  PrinterIcon,
  ComputerDesktopIcon,
  DevicePhoneMobileIcon,
  SignalIcon,
  CpuChipIcon,
  BoltIcon,
  InformationCircleIcon,
  PencilSquareIcon
} from '@heroicons/react/24/outline';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import { obtenerCitasHoy } from '@/api/citas';
import { obtenerTurnosHoy } from '@/api/turnos';
import { listarRecetas } from '@/api/recetas';
import { listarCotizaciones } from '@/api/cotizaciones';
import { listaFacturas } from '@/api/facturas';
import { getEstadoImpresora } from '@/utils/thermalPrinter';
import { socket } from '@/socket';

export default function Inicio() {
  const navigate = useNavigate();
  const nickname = localStorage.getItem('nickname') || 'Usuario';
  const rol = (localStorage.getItem('rol') || 'paciente').toLowerCase();

  // 🕒 Estado de la hora en tiempo real
  const [currentTime, setCurrentTime] = useState(new Date());

  // 📊 Estados de datos para métricas dinámicas
  const [citasHoy, setCitasHoy] = useState([]);
  const [turnosHoy, setTurnosHoy] = useState([]);
  const [recetas, setRecetas] = useState([]);
  const [cotizaciones, setCotizaciones] = useState([]);
  const [facturas, setFacturas] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

  // 🛰️ Monitoreo de Hardware, Dispositivos y Usuarios en Tiempo Real
  const [dispositivosEnVivo, setDispositivosEnVivo] = useState([]);
  const [usuariosEnVivo, setUsuariosEnVivo] = useState([]);
  const [estadoImpresora, setEstadoImpresora] = useState({ modo: 'navegador', online: true });

  // 💻 Nombrar o identificar esta PC en la red local de WebSockets
  const handleCambiarEstacion = async () => {
    const actual = localStorage.getItem('nombreEstacion') || '';
    const { value: nuevoNombre } = await Swal.fire({
      title: 'Identificar esta PC / Estación',
      text: 'Asigna un nombre a esta computadora (ej. Recepción 1, Consultorio Dr. López, Caja)',
      input: 'text',
      inputValue: actual,
      inputPlaceholder: 'Ej: Recepción Principal',
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#4f46e5'
    });

    if (nuevoNombre !== undefined) {
      const limpio = nuevoNombre.trim();
      if (limpio) {
        localStorage.setItem('nombreEstacion', limpio);
      } else {
        localStorage.removeItem('nombreEstacion');
      }
      if (socket) {
        socket.emit('usuario:asignar_estacion', limpio || 'Estación de Trabajo');
      }
      toast.success(limpio ? `Estación nombrada: "${limpio}"` : 'Nombre de estación restablecido');
    }
  };

  // Actualizar reloj cada segundo
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Helper seguro para extraer arreglos de respuestas de API
  const extractArray = (res) => {
    if (!res) return [];
    const val = res.data !== undefined ? res.data : res;
    if (Array.isArray(val)) return val;
    if (Array.isArray(val?.data)) return val.data;
    if (Array.isArray(val?.citas)) return val.citas;
    if (Array.isArray(val?.turnos)) return val.turnos;
    if (Array.isArray(val?.recetas)) return val.recetas;
    if (Array.isArray(val?.facturas)) return val.facturas;
    return [];
  };

  // Cargar datos según rol y conectar sockets de estado en vivo
  useEffect(() => {
    async function loadDashboardData() {
      const activeToken = localStorage.getItem('token');
      if (!activeToken) {
        setLoadingStats(false);
        return;
      }
      try {
        setLoadingStats(true);
        if (['admin', 'medico', 'paciente'].includes(rol)) {
          const [citasRes, turnosRes] = await Promise.allSettled([
            obtenerCitasHoy(),
            obtenerTurnosHoy()
          ]);
          if (citasRes.status === 'fulfilled') setCitasHoy(extractArray(citasRes.value));
          if (turnosRes.status === 'fulfilled') setTurnosHoy(extractArray(turnosRes.value));
        }

        if (['admin', 'medico'].includes(rol)) {
          const recRes = await listarRecetas().catch(() => ({ data: [] }));
          setRecetas(extractArray(recRes));
        }

        if (['admin', 'contador', 'cliente'].includes(rol)) {
          const [cotRes, factRes] = await Promise.allSettled([
            listarCotizaciones(),
            listaFacturas()
          ]);
          if (cotRes.status === 'fulfilled') setCotizaciones(extractArray(cotRes.value));
          if (factRes.status === 'fulfilled') setFacturas(extractArray(factRes.value));
        }

        // Consultar estado de impresora térmica
        const printerSt = await getEstadoImpresora();
        setEstadoImpresora(printerSt);
      } catch (err) {
        console.error("Error al cargar datos en Inicio:", err);
      } finally {
        setLoadingStats(false);
      }
    }
    loadDashboardData();

    // 📡 Escuchar actualizaciones de hardware y usuarios en vivo vía WebSocket
    if (socket) {
      const handleEstadoEnVivo = (data) => {
        if (data) {
          if (Array.isArray(data.dispositivos)) setDispositivosEnVivo(data.dispositivos);
          if (Array.isArray(data.usuarios)) setUsuariosEnVivo(data.usuarios);
        }
      };

      socket.on('sistema:estado_en_vivo', handleEstadoEnVivo);
      socket.emit('solicitar:estado_en_vivo');

      return () => {
        socket.off('sistema:estado_en_vivo', handleEstadoEnVivo);
      };
    }
  }, [rol]);

  // Saludo dinámico según la hora
  const saludo = useMemo(() => {
    const hour = currentTime.getHours();
    if (hour < 12) return '¡Buenos días';
    if (hour < 19) return '¡Buenas tardes';
    return '¡Buenas noches';
  }, [currentTime]);

  const fechaFormateada = useMemo(() => {
    return currentTime.toLocaleDateString('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }, [currentTime]);

  const safeCitas = useMemo(() => Array.isArray(citasHoy) ? citasHoy : [], [citasHoy]);
  const safeTurnos = useMemo(() => Array.isArray(turnosHoy) ? turnosHoy : [], [turnosHoy]);
  const turnosEnEspera = useMemo(() => safeTurnos.filter(t => t.estado === 'espera').length, [safeTurnos]);
  const safeCotizaciones = useMemo(() => Array.isArray(cotizaciones) ? cotizaciones : [], [cotizaciones]);

  // Tarjetas de Métricas Principales
  const stats = useMemo(() => {
    if (rol === 'paciente') {
      return [
        { label: 'Mis Citas de Hoy', valor: safeCitas.length, icon: CalendarDaysIcon, color: 'text-indigo-600', bg: 'bg-indigo-50/80', ruta: '/citas' },
        { label: 'Turno en Sala', valor: safeTurnos.length > 0 ? safeTurnos[0]?.numero || 'A-01' : 'Sin turno', icon: TicketIcon, color: 'text-emerald-600', bg: 'bg-emerald-50/80', ruta: '/turnos-kiosco' },
        { label: 'Mis Recetas', valor: recetas.length, icon: DocumentTextIcon, color: 'text-blue-600', bg: 'bg-blue-50/80', ruta: '/recetas' }
      ];
    }

    return [
      { 
        label: 'Citas Programadas Hoy', 
        valor: safeCitas.length, 
        icon: CalendarDaysIcon, 
        color: 'text-indigo-600', 
        bg: 'bg-indigo-50/80',
        ruta: '/citas',
        detalle: `${safeCitas.filter(c => c.estado === 'completada').length} atendidas`
      },
      { 
        label: 'Pacientes en Sala (Turnos)', 
        valor: turnosEnEspera, 
        icon: TicketIcon, 
        color: 'text-amber-600', 
        bg: 'bg-amber-50/80',
        ruta: '/turnos',
        detalle: `${safeTurnos.length} turnos totales hoy`
      },
      { 
        label: 'Presupuestos Activos', 
        valor: safeCotizaciones.filter(c => !c.facturada).length, 
        icon: BanknotesIcon, 
        color: 'text-emerald-600', 
        bg: 'bg-emerald-50/80',
        ruta: '/cotizaciones',
        detalle: `${safeCotizaciones.length} emitidas`
      },
      { 
        label: 'Dispositivos & Kioscos Activos', 
        valor: Math.max(dispositivosEnVivo.length, 1), 
        icon: CpuChipIcon, 
        color: 'text-purple-600', 
        bg: 'bg-purple-50/80',
        ruta: '/turnos-kiosco',
        detalle: `${usuariosEnVivo.length || 1} operadores en línea`
      }
    ];
  }, [rol, safeCitas, safeTurnos, turnosEnEspera, safeCotizaciones, recetas, dispositivosEnVivo, usuariosEnVivo]);

  return (
    <UI.Shell
      title="Centro de Mando Clínico"
      subtitle={`Bienvenido de vuelta, ${nickname}. Monitoreo integral en tiempo real.`}
      icon={HomeIcon}
    >
      <UI.Stack gap={6}>
        
        {/* 🌟 BANNER PRINCIPAL DE BIENVENIDA CON RELOJ EN VIVO */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-8 shadow-xl border border-slate-800">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 -mb-10 w-64 h-64 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-[11px] font-black uppercase tracking-wider text-indigo-300 mb-3 border border-white/10">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                LabSysPro Hospital Intelligence System
              </div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight">
                {saludo}, <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-white to-purple-200">{nickname}</span>
              </h1>
              <p className="text-slate-300 text-xs md:text-sm mt-1 capitalize">
                {fechaFormateada}
              </p>
            </div>

            {/* Reloj y Estado del Sistema */}
            <div className="flex items-center gap-4 bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-inner">
              <ClockIcon className="w-8 h-8 text-indigo-400" />
              <div>
                <span className="text-xl md:text-2xl font-black font-mono tracking-wider block">
                  {currentTime.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  SISTEMA OPERATIVO Y CONECTADO
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 📊 TARJETAS DE MÉTRICAS RÁPIDAS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <Motion.div
                key={i}
                whileHover={{ y: -3 }}
                onClick={() => stat.ruta && navigate(stat.ruta)}
                className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-2xl ${stat.bg}`}>
                    <Icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    En Tiempo Real
                  </span>
                </div>
                <div className="mt-4">
                  <span className="text-2xl md:text-3xl font-black text-slate-800 font-mono block">
                    {loadingStats ? '...' : stat.valor}
                  </span>
                  <span className="text-xs font-bold text-slate-500 mt-0.5 block">
                    {stat.label}
                  </span>
                  {stat.detalle && (
                    <span className="text-[11px] font-bold text-indigo-600 mt-1 block">
                      {stat.detalle}
                    </span>
                  )}
                </div>
              </Motion.div>
            );
          })}
        </div>

        {/* 🛰️ SECCIÓN EN VIVO: DISPOSITIVOS CONECTADOS, USUARIOS Y HARDWARE */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* 1. Panel de Dispositivos Conectados en Tiempo Real */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <ComputerDesktopIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-800 tracking-wide">
                      Dispositivos Conectados & Hardware en Vivo
                    </h3>
                    <p className="text-xs text-slate-400">
                      Tótems Kiosco, Pantallas de Turnos TV, Analizadores LIS e Impresoras
                    </p>
                  </div>
                </div>

                <UI.Badge 
                  variant="success" 
                  text={`${Math.max(dispositivosEnVivo.length, 1)} Dispositivos Activos`} 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                
                {/* Kiosco de Autoservicio */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 hover:bg-indigo-50/40 transition-all flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
                      <DevicePhoneMobileIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-black text-xs text-slate-800 block">Kiosco Tótem / Tableta</span>
                      <span className="text-[10px] text-slate-500 font-medium">Toma de Turnos y Tickets</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700">
                      En Línea
                    </span>
                    <button 
                      onClick={() => window.open('/turnos-kiosco', '_blank')}
                      title="Abrir Kiosco en Pestaña / Pantalla Completa"
                      className="p-1.5 bg-white rounded-lg border border-slate-200 hover:bg-purple-50 text-purple-700 text-xs font-bold transition-all shadow-2xs"
                    >
                      Abrir ➔
                    </button>
                  </div>
                </div>

                {/* Pantalla TV Sala de Espera */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 hover:bg-indigo-50/40 transition-all flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700">
                      <TvIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-black text-xs text-slate-800 block">Pantalla TV de Sala</span>
                      <span className="text-[10px] text-slate-500 font-medium">Llamador con Voz en Vivo</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700">
                      En Línea
                    </span>
                    <button 
                      onClick={() => window.open('/turnos-tv', '_blank')}
                      title="Lanzar Pantalla TV de Sala de Espera"
                      className="p-1.5 bg-white rounded-lg border border-slate-200 hover:bg-blue-50 text-blue-700 text-xs font-bold transition-all shadow-2xs"
                    >
                      Lanzar ➔
                    </button>
                  </div>
                </div>

                {/* Impresora Térmica de Tickets */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700">
                      <PrinterIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-black text-xs text-slate-800 block">Impresora Térmica 80mm</span>
                      <span className="text-[10px] text-slate-500 font-medium capitalize">
                        Modo: {estadoImpresora.modo} {estadoImpresora.modo === 'red' ? `(${estadoImpresora.ipImpresora})` : ''}
                      </span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    estadoImpresora.online ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {estadoImpresora.online ? 'Lista' : 'Standby'}
                  </span>
                </div>

                {/* Analizadores de Laboratorio */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 hover:bg-indigo-50/40 transition-all flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-700">
                      <BeakerIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-black text-xs text-slate-800 block">Analizadores Clínicos</span>
                      <span className="text-[10px] text-slate-500 font-medium">Recepción HL7 / ASTM</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => navigate('/monitoreo-resultados')}
                    className="p-1.5 bg-white rounded-lg border border-slate-200 hover:bg-indigo-50 text-indigo-700 text-xs font-bold transition-all shadow-2xs"
                  >
                    Monitorear ➔
                  </button>
                </div>

              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <SignalIcon className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                Socket Server WebSockets Activo (Puerto 3000)
              </span>
              <button 
                onClick={() => navigate('/configuracion')}
                className="font-bold text-indigo-600 hover:underline"
              >
                Ajustes de Periféricos ⚙️
              </button>
            </div>
          </div>

          {/* 2. Panel de Operadores & Usuarios en Línea */}
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <UserGroupIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-800 tracking-wide">
                      Usuarios Conectados
                    </h3>
                    <p className="text-xs text-slate-400">Personal médico y administrativo</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCambiarEstacion}
                    title="Asignar nombre a esta PC en la red"
                    className="p-1.5 text-xs text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-xl border border-indigo-100 flex items-center gap-1 font-semibold transition-colors cursor-pointer"
                  >
                    <ComputerDesktopIcon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-[11px]">Nombrar PC</span>
                  </button>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                </div>
              </div>

              <div className="space-y-3">
                {usuariosEnVivo.length > 0 ? (
                  usuariosEnVivo.slice(0, 5).map((u, idx) => {
                    const esTuUsuario = (u.nombre && u.nombre.toLowerCase() === nickname.toLowerCase());
                    const badgeRolColor = 
                      u.role?.toLowerCase() === 'admin' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                      u.role?.toLowerCase() === 'medico' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                      'bg-indigo-100 text-indigo-700 border-indigo-200';

                    return (
                      <div key={u.socketId || idx} className="p-3 bg-slate-50 hover:bg-slate-100/70 transition-colors rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-black flex items-center justify-center text-xs shrink-0 shadow-xs">
                            {u.nombre?.substring(0, 2).toUpperCase() || 'US'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-800 truncate">{u.nombre || 'Usuario'}</span>
                              {esTuUsuario && (
                                <span className="text-[9px] font-black bg-indigo-600 text-white px-1.5 py-0.2 rounded-full">
                                  TÚ
                                </span>
                              )}
                              <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-md border ${badgeRolColor}`}>
                                {u.role || 'Operador'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium mt-0.5">
                              <ComputerDesktopIcon className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[130px] font-medium text-slate-600" title={u.estacion || u.dispositivo || 'PC'}>
                                {u.estacion || u.dispositivo || 'PC'}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="font-mono text-[9px] bg-slate-200/60 text-slate-700 px-1 py-0.2 rounded">
                                {u.ip || '127.0.0.1'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 pl-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-black flex items-center justify-center text-xs shrink-0">
                        {nickname.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-800">{nickname}</span>
                          <span className="text-[9px] font-black bg-indigo-600 text-white px-1.5 py-0.2 rounded-full">TÚ</span>
                          <span className="text-[9px] font-bold uppercase text-indigo-700 bg-indigo-100 px-1.5 py-0.2 rounded-md">{rol}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                          <ComputerDesktopIcon className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>Esta PC</span>
                          <span className="text-slate-300">•</span>
                          <span className="font-mono text-[9px] bg-slate-200/60 text-slate-700 px-1 py-0.2 rounded">Local</span>
                        </div>
                      </div>
                    </div>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                  </div>
                )}
              </div>
            </div>

            {/* Recomendación Rápida */}
            <div className="mt-5 p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs">
              <div className="flex items-center gap-2 text-indigo-900 font-bold mb-1">
                <SparklesIcon className="w-4 h-4 text-indigo-600" />
                <span>Recomendación del Asistente</span>
              </div>
              <p className="text-[11px] text-indigo-700 leading-relaxed">
                {turnosEnEspera > 3 
                  ? `Hay ${turnosEnEspera} pacientes en espera. Considera habilitar un consultorio adicional.`
                  : 'El flujo de atención en sala se encuentra en niveles óptimos.'}
              </p>
            </div>
          </div>

        </div>

        {/* 🚀 ACCESOS DIRECTOS Y MÓDULOS DE RECOMENDACIÓN */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-black text-slate-800 tracking-wide">
              Módulos Principales & Accesos Rápidos
            </h3>
            <span className="text-xs text-slate-400 font-medium">Navegación inteligente de alta velocidad</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { titulo: 'Kiosco Tickets', desc: 'Tótem autoservicio', icono: TicketIcon, ruta: '/turnos-kiosco', color: 'from-amber-500 to-orange-600', ext: true },
              { titulo: 'Pantalla TV', desc: 'Llamador de sala', icono: TvIcon, ruta: '/turnos-tv', color: 'from-blue-500 to-indigo-600', ext: true },
              { titulo: 'Presupuestos', desc: 'Cotizaciones PDF', icono: DocumentTextIcon, ruta: '/cotizaciones', color: 'from-purple-500 to-indigo-700' },
              { titulo: 'Laboratorio', desc: 'Órdenes y análisis', icono: BeakerIcon, ruta: '/laboratorio', color: 'from-emerald-500 to-teal-700' },
              { titulo: 'WhatsApp Bot', desc: 'Agente inteligente', icono: ChatBubbleLeftRightIcon, ruta: '/whatsapp-agent', color: 'from-green-500 to-emerald-600' },
              { titulo: 'Configuración', desc: 'Impresoras y datos', icono: ShieldCheckIcon, ruta: '/configuracion', color: 'from-slate-700 to-slate-900' }
            ].map((acc, idx) => {
              const AccIcon = acc.icono;
              return (
                <Motion.button
                  key={idx}
                  whileHover={{ y: -4, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => acc.ext ? window.open(acc.ruta, '_blank') : navigate(acc.ruta)}
                  className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between group"
                >
                  <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${acc.color} text-white flex items-center justify-center shadow-md mb-3 group-hover:scale-105 transition-transform`}>
                    <AccIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-black text-xs text-slate-800 block group-hover:text-indigo-600 transition-colors">
                      {acc.titulo}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {acc.desc}
                    </span>
                  </div>
                </Motion.button>
              );
            })}
          </div>
        </div>

        {/* 🤖 SECCIÓN DE ASISTENTE IA & CITAS DEL DÍA */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Banner Interactivo IA */}
          <div className="lg:col-span-1 bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />
            
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
                  <SparklesIcon className="w-5 h-5 text-amber-300 animate-pulse" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-200">
                  Asistente Clínico IA
                </span>
              </div>

              <h3 className="text-lg font-black leading-tight mb-2">
                {['medico', 'admin'].includes(rol) 
                  ? "Prescripción y Vademécum Inteligente" 
                  : "Atención Digital Automatizada"}
              </h3>

              <p className="text-xs text-indigo-100/80 leading-relaxed">
                {['medico', 'admin'].includes(rol) 
                  ? "Detecta contraindicaciones, alergias y dosis pediátricas en segundos con el motor de IA."
                  : "Consulta el estado de tus citas y recetas con asistencia guiada las 24 horas."}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
              <button
                onClick={() => navigate(rol === 'paciente' ? '/citas' : '/farmacos')}
                className="px-4 py-2 rounded-xl bg-white text-indigo-900 font-black text-xs hover:bg-indigo-50 transition-colors flex items-center gap-2"
              >
                <span>{rol === 'paciente' ? 'Ver mis citas' : 'Explorar Vademécum'}</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </button>
              <div className="flex -space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              </div>
            </div>
          </div>

          {/* Widget de Próximas Citas */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                    <CalendarDaysIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-slate-800">Agenda del Día</h3>
                    <p className="text-xs text-slate-400">
                      {safeCitas.length > 0 ? `${safeCitas.length} consultas registradas para hoy` : 'Sin citas programadas para hoy'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => navigate('/citas')}
                  className="text-xs font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  Ver agenda completa <ArrowRightIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {safeCitas.slice(0, 3).map((cita, idx) => (
                  <div 
                    key={cita._id || idx}
                    className="p-3.5 bg-slate-50/70 hover:bg-indigo-50/50 rounded-2xl border border-slate-100 transition-colors flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-700">
                        {cita.hora || `${idx + 9}:00`}
                      </div>
                      <div>
                        <span className="font-black text-slate-800 block">
                          {cita.pacienteNombre || cita.paciente?.nombre || `Paciente #${idx + 1}`}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          Motivo: {cita.motivo || 'Consulta General'}
                        </span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                      cita.estado === 'completada' ? 'bg-emerald-100 text-emerald-700' :
                      cita.estado === 'en_consulta' ? 'bg-indigo-100 text-indigo-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {cita.estado || 'Pendiente'}
                    </span>
                  </div>
                ))}

                {safeCitas.length === 0 && (
                  <div className="text-center py-8 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    <CalendarDaysIcon className="w-8 h-8 mx-auto text-slate-300 mb-1" />
                    <p className="text-xs font-bold text-slate-500">No hay citas pendientes para hoy</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Puedes crear una nueva cita o consultar el calendario completo.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Sincronizado con Kiosco, Sala de Espera y WhatsApp Bot</span>
              <span className="font-bold text-slate-600">LABSYS HIS v2.5</span>
            </div>
          </div>

        </div>

      </UI.Stack>
    </UI.Shell>
  );
}