import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  SparklesIcon, 
  QuestionMarkCircleIcon, 
  CommandLineIcon, 
  PlayCircleIcon, 
  ChatBubbleLeftRightIcon, 
  BeakerIcon, 
  CalendarDaysIcon, 
  UserGroupIcon, 
  ChevronDownIcon, 
  ChevronUpIcon,
  CheckCircleIcon,
  LightBulbIcon,
  MagnifyingGlassIcon,
  ArrowRightIcon,
  ArchiveBoxIcon,
  DocumentCheckIcon,
  CreditCardIcon,
  DevicePhoneMobileIcon,
  TvIcon,
  XMarkIcon,
  BookOpenIcon,
  VideoCameraIcon,
  PlayIcon,
  PauseIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  PlusIcon,
  ArrowTopRightOnSquareIcon,
  TrashIcon,
  FilmIcon,
  CursorArrowRaysIcon,
  ArrowPathIcon,
  ShieldCheckIcon,
  DocumentPlusIcon,
  BuildingOfficeIcon,
  FolderOpenIcon,
  ClipboardDocumentIcon,
  ClipboardDocumentCheckIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { iniciarTourGlobal } from '@/utils/appTour';
import { hablarTextoNatural, detenerVoz } from '@/utils/speechHelper';
import axiosInstance from '@/api/axiosInstance';
import { GUIA_TAREAS, VIDEOGUIAS_INICIALES } from '@/data/guiaUsuarioData';

// 📽️ Componente Reproductor de Grabación de Pantalla en Bucle (Sin Audio)
function ScreencastPlayer({ tarea }) {
  const [paso, setPaso] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [modalZoom, setModalZoom] = useState(false);
  const [modo, setModo] = useState('video'); // 'video' | 'pasos'
  const videoRef = React.useRef(null);
  const [videoProgress, setVideoProgress] = useState(0);

  const videoUrl = tarea?.videoUrl;
  const capturas = tarea?.capturasReales;
  const sim = tarea?.simulacion;
  const totalPasos = capturas ? capturas.length : 5;

  useEffect(() => {
    if (videoUrl) {
      setModo('video');
      setPausado(false);
      setVideoProgress(0);
    } else {
      setModo('pasos');
    }
  }, [tarea?.id, videoUrl]);

  useEffect(() => {
    if (modo !== 'pasos' || pausado) return;
    const intervalTime = capturas ? 3200 : 2500;
    const timer = setInterval(() => {
      setPaso((prev) => (prev + 1) % totalPasos);
    }, intervalTime);
    return () => clearInterval(timer);
  }, [modo, pausado, totalPasos, capturas, tarea?.id]);

  useEffect(() => {
    setPaso(0);
  }, [tarea?.id]);

  if (!videoUrl && !capturas && !sim) return null;

  const togglePausa = () => {
    if (modo === 'video' && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setPausado(false);
      } else {
        videoRef.current.pause();
        setPausado(true);
      }
    } else {
      setPausado(!pausado);
    }
  };

  const reiniciar = () => {
    if (modo === 'video' && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play();
      setPausado(false);
    } else {
      setPaso(0);
    }
  };

  const capturaActual = capturas ? capturas[paso] : null;

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-700/80 shadow-md bg-slate-950 text-white flex flex-col my-2">
      {/* Barra superior estilo ventana de aplicación de escritorio */}
      <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
          </div>
          <span className="text-[11px] font-mono text-slate-300 ml-1.5 font-bold">
            LabSysPro · Sesión: sergio (Superadmin)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Selector de modo si tiene video y capturas */}
          {videoUrl && capturas && (
            <div className="flex items-center bg-slate-800/80 rounded-lg p-0.5 border border-slate-700 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setModo('video')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                  modo === 'video' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                📹 Video Fluido
              </button>
              <button
                type="button"
                onClick={() => setModo('pasos')}
                className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                  modo === 'pasos' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                📸 Por Pasos
              </button>
            </div>
          )}

          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase tracking-wider border border-rose-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping"></span>
            {modo === 'video' ? 'Grabación en video (Sin audio)' : `Paso ${paso + 1}/${totalPasos}`}
          </span>
          <button
            type="button"
            onClick={togglePausa}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors cursor-pointer"
            title={pausado ? "Reanudar" : "Pausar"}
          >
            {pausado ? <PlayIcon className="w-3.5 h-3.5 text-emerald-400" /> : <PauseIcon className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={reiniciar}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors cursor-pointer"
            title="Reiniciar desde el inicio"
          >
            <ArrowPathIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* MODO VIDEO REAL FLUIDO */}
      {modo === 'video' && videoUrl ? (
        <div className="relative bg-slate-950 flex flex-col">
          {/* Barra de progreso de video en tiempo real */}
          <div className="w-full bg-slate-800 h-1 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-indigo-300 transition-all duration-150"
              style={{ width: `${videoProgress}%` }}
            />
          </div>

          <div 
            className="relative aspect-video w-full overflow-hidden bg-slate-900 group cursor-pointer select-none"
            onClick={() => setModalZoom(true)}
            title="Haz clic para ver el video en pantalla completa"
          >
            {videoUrl.endsWith('.webp') ? (
              <img
                key={videoUrl}
                src={videoUrl}
                alt="Grabación interactiva"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <video
                ref={videoRef}
                key={videoUrl}
                src={videoUrl}
                autoPlay
                loop
                muted
                playsInline
                onTimeUpdate={(e) => {
                  const dur = e.target.duration || 1;
                  setVideoProgress((e.target.currentTime / dur) * 100);
                }}
                className="w-full h-full object-cover object-top"
              />
            )}

            {/* Overlay interactivo */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center pointer-events-none">
              <span className="opacity-0 group-hover:opacity-100 bg-black/80 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1.5 rounded-xl transition-all shadow-xl flex items-center gap-2 border border-white/20">
                <MagnifyingGlassIcon className="w-4 h-4 text-indigo-400" /> Clic para ampliar video en pantalla completa
              </span>
            </div>
          </div>

          {/* Pie informativo del video */}
          <div className="p-3 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5 min-w-0 pr-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
              <span className="text-[11px] font-bold text-slate-200 truncate">
                Grabación fluida en tiempo real · Navegación en menús, apertura de ventana y creación de registros
              </span>
            </div>
            <button
              type="button"
              onClick={() => setModalZoom(true)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 hover:text-white text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0"
            >
              <FilmIcon className="w-3.5 h-3.5" /> Pantalla Completa
            </button>
          </div>
        </div>
      ) : capturas ? (
        /* MODO PASO A PASO CON CAPTURAS REALES */
        <div className="relative bg-slate-950 flex flex-col">
          {/* Barra de progreso de paso continuo */}
          <div className="w-full bg-slate-800 h-1 overflow-hidden">
            <div 
              key={paso}
              className={`h-full bg-gradient-to-r from-indigo-500 to-indigo-300 ${!pausado ? 'animate-[progress_3.2s_linear]' : 'w-full'}`}
              style={{ width: pausado ? `${((paso + 1) / totalPasos) * 100}%` : undefined }}
            />
          </div>

          <div 
            className="relative aspect-video w-full overflow-hidden bg-slate-900 group cursor-pointer select-none"
            onClick={() => setModalZoom(true)}
            title="Haz clic para ver la captura real en pantalla completa"
          >
            <img
              key={capturaActual?.img}
              src={capturaActual?.img}
              alt={capturaActual?.titulo}
              className="w-full h-full object-cover object-top transition-all duration-500 group-hover:scale-[1.015]"
            />

            {/* Cursor virtual animado */}
            <div 
              className="absolute pointer-events-none transition-all duration-700 ease-out z-20"
              style={{
                left: paso === 0 ? '9%' : paso === 1 ? '82%' : '88%',
                top: paso === 0 ? '58%' : paso === 1 ? '24%' : '90%'
              }}
            >
              <div className="relative flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-indigo-500/40 border-2 border-white flex items-center justify-center shadow-lg animate-ping"></div>
                <div className="absolute top-1 left-1 w-4 h-4 bg-indigo-600 border-2 border-white rounded-full shadow-md"></div>
                <span className="ml-5 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-xs text-[9px] font-black text-white whitespace-nowrap shadow-md border border-white/20">
                  {paso === 0 ? 'Abrir menú' : paso === 1 ? 'Clic en acción' : 'Guardar / Crear'}
                </span>
              </div>
            </div>

            <div className="absolute inset-0 bg-black/5 group-hover:bg-black/25 transition-colors flex items-center justify-center pointer-events-none">
              <span className="opacity-0 group-hover:opacity-100 bg-black/80 backdrop-blur-xs text-white text-[11px] font-bold px-3 py-1.5 rounded-xl transition-all shadow-xl flex items-center gap-2 border border-white/20">
                <MagnifyingGlassIcon className="w-4 h-4 text-indigo-400" /> Clic para ampliar en pantalla completa
              </span>
            </div>
          </div>

          {/* Pie informativo de la captura real */}
          <div className="p-3 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5 min-w-0 pr-2">
              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-black text-[10px] flex items-center justify-center shrink-0 shadow-xs">
                {paso + 1}
              </span>
              <span className="text-[11px] font-bold text-slate-200 truncate">
                {capturaActual?.titulo}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPaso((prev) => (prev - 1 + totalPasos) % totalPasos)}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold transition-colors cursor-pointer"
                title="Paso anterior"
              >
                ◀
              </button>
              <div className="flex items-center gap-1 px-1">
                {capturas.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPaso(i)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      paso === i ? 'bg-indigo-400 w-4' : 'bg-slate-700 w-1.5 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPaso((prev) => (prev + 1) % totalPasos)}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold transition-colors cursor-pointer"
                title="Siguiente paso"
              >
                ▶
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Fallback animado para tareas sin captura de archivo */
        <div className="relative p-3 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 min-h-[210px] flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-600/30 text-indigo-300 text-[10px] font-bold border border-indigo-500/30">
                Módulo: {sim?.moduloActivo}
              </span>
              <span className="text-xs text-slate-400 font-medium">Pantalla Activa</span>
            </div>
            <div className="relative">
              <div className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                paso >= 1 
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/40 ring-2 ring-indigo-400' 
                  : 'bg-indigo-700/60 text-slate-200'
              }`}>
                <PlusIcon className="w-3 h-3" />
                <span>{sim?.botonAccion}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Zoom Ampliado para Inspección Detallada */}
      {modalZoom && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-in fade-in"
          onClick={() => setModalZoom(false)}
        >
          <div 
            className="relative max-w-5xl w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-700 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-slate-800 mb-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="text-xs font-bold text-white">
                  {modo === 'video' && videoUrl ? `Reproducción de Video · ${tarea?.pregunta}` : capturaActual?.titulo}
                </span>
              </div>
              <button 
                type="button"
                onClick={() => setModalZoom(false)}
                className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>
            {modo === 'video' && videoUrl ? (
              videoUrl.endsWith('.webp') ? (
                <img
                  src={videoUrl}
                  alt={tarea?.pregunta}
                  className="w-full h-auto max-h-[80vh] rounded-2xl shadow-inner border border-slate-800 object-contain bg-black"
                />
              ) : (
                <video
                  src={videoUrl}
                  autoPlay
                  loop
                  muted
                  controls
                  playsInline
                  className="w-full h-auto max-h-[80vh] rounded-2xl shadow-inner border border-slate-800 object-contain bg-black"
                />
              )
            ) : (
              <img src={capturaActual?.img} alt={capturaActual?.titulo} className="w-full h-auto rounded-2xl shadow-inner border border-slate-800" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// 🎬 Videoguías, Clips Demostrativos y Grabaciones del Software (importadas desde @/data/guiaUsuarioData)
const obtenerUrlEmbed = (url) => {
  if (!url) return '';
  if (url.includes('youtube.com/watch?v=')) {
    return url.replace('watch?v=', 'embed/');
  }
  if (url.includes('youtu.be/')) {
    const id = url.split('youtu.be/')[1]?.split('?')[0];
    return `https://www.youtube-nocookie.com/embed/${id}`;
  }
  return url;
};

export default function GuiaUsuarioModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('asistente'); // 'asistente' es la pestaña principal por defecto
  const [busqueda, setBusqueda] = useState('');
  const [tareaSeleccionada, setTareaSeleccionada] = useState(GUIA_TAREAS[0]);
  const [openFaqIndex, setOpenFaqIndex] = useState(-1);

  // 📹 Estados para Videoguías y Grabaciones
  const [videoguias, setVideoguias] = useState(() => {
    try {
      const guardadas = localStorage.getItem('labsys_videoguias');
      if (guardadas) {
        const parsed = JSON.parse(guardadas);
        return [...parsed, ...VIDEOGUIAS_INICIALES];
      }
    } catch (e) {
      console.warn('Error leyendo videoguias:', e);
    }
    return VIDEOGUIAS_INICIALES;
  });
  const [videoActivo, setVideoActivo] = useState(VIDEOGUIAS_INICIALES[0]);
  const [filtroModuloVideo, setFiltroModuloVideo] = useState('todos');
  const [narrandoVideo, setNarrandoVideo] = useState(false);
  const [pasoActivoDemo, setPasoActivoDemo] = useState(0);
  const [mostrarModalNuevoVideo, setMostrarModalNuevoVideo] = useState(false);
  const [tipoOrigenVideo, setTipoOrigenVideo] = useState('grabacion');
  const [archivoNombreSeleccionado, setArchivoNombreSeleccionado] = useState('');
  const [grabacionesServidor, setGrabacionesServidor] = useState([]);
  const [rutaCarpetaServidor, setRutaCarpetaServidor] = useState('');
  const [copiadoExito, setCopiadoExito] = useState(false);
  const [nuevoVideo, setNuevoVideo] = useState({
    titulo: '',
    modulo: 'Pacientes y Expedientes',
    duracion: '2:00 min',
    descripcion: '',
    videoUrl: '/tutoriales/page@8b168b857a9921b09f36bf2ec920d48f.webm',
    ruta: '/pacientes'
  });

  // Consultar automáticamente las grabaciones de video disponibles en frontend/public/tutoriales
  useEffect(() => {
    if (isOpen) {
      axiosInstance.get('/tutoriales/grabaciones')
        .then(res => {
          if (res.data?.success && res.data.videos) {
            setGrabacionesServidor(res.data.videos);
            if (res.data.rutaCarpeta) setRutaCarpetaServidor(res.data.rutaCarpeta);
            if (res.data.videos.length > 0) {
              setNuevoVideo(prev => ({
                ...prev,
                videoUrl: prev.videoUrl || res.data.videos[0].url
              }));
            }
          }
        })
        .catch(err => {
          console.warn('No se pudieron obtener grabaciones automáticas:', err.message);
        });
    }
  }, [isOpen, mostrarModalNuevoVideo]);

  const handleAbrirCarpetaWindows = async () => {
    try {
      await axiosInstance.post('/tutoriales/abrir-carpeta');
    } catch (err) {
      console.warn('Error al solicitar abrir carpeta:', err.message);
    }
  };

  const handleCopiarRuta = () => {
    const ruta = rutaCarpetaServidor || 'frontend/public/tutoriales';
    navigator.clipboard.writeText(ruta);
    setCopiadoExito(true);
    setTimeout(() => setCopiadoExito(false), 2500);
  };

  const tabs = [
    { id: 'asistente', label: 'Pregúntale al Asistente', icon: SparklesIcon },
    { id: 'videoguias', label: 'Videoguías & Grabaciones', icon: VideoCameraIcon },
    { id: 'faq', label: 'Dudas Frecuentes (FAQ)', icon: QuestionMarkCircleIcon },
    { id: 'atajos', label: 'Atajos de Teclado', icon: CommandLineIcon },
    { id: 'tour', label: 'Tour por Pantalla', icon: PlayCircleIcon }
  ];

  // Detener la síntesis de voz al cerrar el modal o cambiar de pestaña
  useEffect(() => {
    return () => {
      detenerVoz();
    };
  }, []);

  useEffect(() => {
    if (!isOpen || activeTab !== 'videoguias') {
      detenerVoz();
      setNarrandoVideo(false);
    }
  }, [isOpen, activeTab]);

  const handleReproducirNarracion = (video) => {
    detenerVoz();
    setNarrandoVideo(true);
    setPasoActivoDemo(0);

    const guion = `Videotutorial de ${video.titulo}. Módulo: ${video.modulo}. ${video.descripcion}. Paso uno: ${video.puntosClave[0]}. Paso dos: ${video.puntosClave[1]}. Paso tres: ${video.puntosClave[2]}. Puedes practicar este flujo ahora mismo haciendo clic en el botón inferior.`;

    hablarTextoNatural(guion, {
      rate: 0.98,
      onEnd: () => {
        setNarrandoVideo(false);
      }
    });

    let paso = 0;
    const interval = setInterval(() => {
      paso++;
      if (paso < video.puntosClave.length) {
        setPasoActivoDemo(paso);
      } else {
        clearInterval(interval);
      }
    }, 4500);
  };

  const handleDetenerNarracion = () => {
    detenerVoz();
    setNarrandoVideo(false);
  };

  const handleGuardarNuevoVideo = (e) => {
    e.preventDefault();
    if (!nuevoVideo.titulo.trim() || !nuevoVideo.videoUrl.trim()) return;

    const nuevaGuia = {
      id: 'vid_custom_' + Date.now(),
      titulo: nuevoVideo.titulo.trim(),
      modulo: nuevoVideo.modulo || 'General',
      duracion: nuevoVideo.duracion || '2:00 min',
      categoria: 'custom',
      descripcion: nuevoVideo.descripcion.trim() || 'Grabación tutorial personalizada para el personal de la clínica.',
      puntosClave: [
        'Reproduce el video grabado para seguir el procedimiento.',
        'Aplica las buenas prácticas internas indicadas por el supervisor.',
        'Navega al módulo correspondiente para completar la tarea.'
      ],
      ruta: nuevoVideo.ruta || '/',
      videoUrl: nuevoVideo.videoUrl.trim(),
      gradiente: 'from-slate-800 via-indigo-900 to-slate-950',
      esPersonalizado: true
    };

    const actualizadas = [nuevaGuia, ...videoguias];
    setVideoguias(actualizadas);
    setVideoActivo(nuevaGuia);

    try {
      const customs = actualizadas.filter(v => v.esPersonalizado);
      localStorage.setItem('labsys_videoguias', JSON.stringify(customs));
    } catch (err) {
      console.warn('Error guardando en localStorage:', err);
    }

    setMostrarModalNuevoVideo(false);
    setNuevoVideo({
      titulo: '',
      modulo: 'Pacientes y Expedientes',
      duracion: '2:00 min',
      descripcion: '',
      videoUrl: '',
      ruta: '/pacientes'
    });
  };

  const handleEliminarVideo = (id, e) => {
    e.stopPropagation();
    const filtradas = videoguias.filter(v => v.id !== id);
    setVideoguias(filtradas);
    if (videoActivo?.id === id) {
      setVideoActivo(filtradas[0] || VIDEOGUIAS_INICIALES[0]);
    }
    try {
      const customs = filtradas.filter(v => v.esPersonalizado);
      localStorage.setItem('labsys_videoguias', JSON.stringify(customs));
    } catch (err) {
      console.warn('Error al actualizar localStorage:', err);
    }
  };

  // Filtrado de videoguias por módulo
  const videoguiasFiltradas = useMemo(() => {
    if (filtroModuloVideo === 'todos') return videoguias;
    return videoguias.filter(v => v.categoria === filtroModuloVideo || (filtroModuloVideo === 'custom' && v.esPersonalizado));
  }, [videoguias, filtroModuloVideo]);

  // Filtro dinámico en lenguaje cotidiano
  const tareasFiltradas = useMemo(() => {
    if (!busqueda.trim()) return GUIA_TAREAS;
    const terminos = busqueda.toLowerCase().trim().split(/\s+/);
    return GUIA_TAREAS.filter(tarea => {
      const textoCompleto = `${tarea.pregunta} ${tarea.categoria} ${tarea.resumen} ${tarea.keywords.join(' ')}`.toLowerCase();
      return terminos.some(t => textoCompleto.includes(t));
    });
  }, [busqueda]);

  const handleNavegar = (ruta) => {
    onClose();
    navigate(ruta);
  };

  const handleStartTour = () => {
    onClose();
    setTimeout(() => {
      iniciarTourGlobal();
    }, 400);
  };

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="Asistente y Centro de Ayuda de la Plataforma"
      tamano="4xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <LightBulbIcon className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Presiona <b>Alt + G</b> en cualquier momento para volver a consultar este asistente.</span>
          </div>
          <UI.Btn variant="secondary" onClick={onClose}>
            Cerrar Guía
          </UI.Btn>
        </div>
      }
    >
      <UI.Stack gap={6}>
        {/* Navegación por Tabs */}
        <UI.NavTabs 
          tabs={tabs} 
          active={activeTab} 
          onChange={setActiveTab} 
        />

        <UI.AnimatePresence mode="wait">
          {/* TAB 1: ASISTENTE INTERACTIVO EN LENGUAJE COTIDIANO (OPCIÓN 4) */}
          {activeTab === 'asistente' && (
            <UI.AnimatedBox key="asistente" animation="entrance">
              <UI.Stack gap={6}>
                {/* Buscador Interactivo */}
                <div className="relative">
                  <div className="flex items-center gap-3 p-3.5 bg-gradient-to-r from-indigo-50/90 via-purple-50/50 to-white rounded-2xl border-2 border-indigo-200/80 shadow-sm focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100 transition-all">
                    <SparklesIcon className="w-6 h-6 text-indigo-600 shrink-0 animate-pulse" />
                    <input
                      type="text"
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                      placeholder="Escribe lo que deseas hacer... (ej. cómo surtir receta, registrar con INE, mandar WhatsApp)"
                      className="w-full text-sm font-medium bg-transparent text-slate-800 placeholder-slate-400 focus:outline-hidden"
                      autoFocus
                    />
                    {busqueda && (
                      <button 
                        onClick={() => setBusqueda('')} 
                        className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-200/50 transition-colors"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Chips / Preguntas Frecuentes Rápidas */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
                      Preguntas rápidas:
                    </span>
                    {[
                      { label: '👤 Crear Usuario', id: 'usuario_crear' },
                      { label: '📋 Orden & Cotización', id: 'orden_laboratorio_cotizacion' },
                      { label: '🧪 Exámenes Laboratorio', id: 'laboratorio_validar' },
                      { label: '🆔 Alta con INE', id: 'paciente_ine' },
                      { label: '💊 Surtir Receta (FEFO)', id: 'receta_fefo' },
                      { label: '🏢 Clientes & Convenio', id: 'clientes_convenios' }
                    ].map(chip => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => {
                          const item = GUIA_TAREAS.find(t => t.id === chip.id);
                          if (item) {
                            setTareaSeleccionada(item);
                            setBusqueda('');
                          }
                        }}
                        className="text-xs px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 font-semibold text-slate-700 transition-all border border-slate-200/70 hover:border-indigo-200 cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Panel de Preguntas Coincidentes y Respuesta Seleccionada */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Lista Izquierda de Tareas / Dudas */}
                  <div className="lg:col-span-5 space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {tareasFiltradas.length > 0 ? (
                      tareasFiltradas.map((tarea) => {
                        const isSelected = tareaSeleccionada?.id === tarea.id;
                        const IconComponent = tarea.icono;
                        return (
                          <div
                            key={tarea.id}
                            onClick={() => setTareaSeleccionada(tarea)}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 text-left ${
                              isSelected 
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100' 
                                : 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-800'
                            }`}
                          >
                            <div className={`p-2 rounded-xl shrink-0 ${
                              isSelected ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-600'
                            }`}>
                              <IconComponent className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-[10px] font-black uppercase tracking-wider ${
                                isSelected ? 'text-indigo-200' : 'text-slate-400'
                              }`}>
                                {tarea.categoria}
                              </p>
                              <h5 className="text-xs font-bold leading-snug mt-0.5 truncate">
                                {tarea.pregunta}
                              </h5>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                        <QuestionMarkCircleIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-xs font-bold text-slate-600">No encontramos una guía exacta para esa búsqueda.</p>
                        <p className="text-[11px] text-slate-400 mt-1">Intenta con palabras como: "receta", "cita", "laboratorio" o "INE".</p>
                      </div>
                    )}
                  </div>

                  {/* Panel Derecho con la Respuesta Directa (2-3 Líneas) y Botón de Navegación */}
                  <div className="lg:col-span-7">
                    {tareaSeleccionada ? (
                      <div className="bg-gradient-to-br from-white via-slate-50/50 to-indigo-50/30 p-6 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col justify-between h-full space-y-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                              {tareaSeleccionada.categoria}
                            </span>
                          </div>

                          <h4 className="text-base font-black text-slate-800 leading-snug mb-3">
                            {tareaSeleccionada.pregunta}
                          </h4>

                          {/* Respuesta Directa en 2-3 Líneas */}
                          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                            <p className="text-xs text-slate-700 font-medium leading-relaxed">
                              {tareaSeleccionada.resumen}
                            </p>
                          </div>

                          {/* 🎬 Grabación de Pantalla en Bucle (Sin Audio) mostrando cómo se hace la operación */}
                          <ScreencastPlayer tarea={tareaSeleccionada} />

                          {/* Pasos Rápidos 1, 2, 3 */}
                          <div className="mt-4 space-y-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Pasos para realizarlo:
                            </span>
                            <div className="space-y-1.5">
                              {tareaSeleccionada.pasos.map((paso, idx) => (
                                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-600">
                                  <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                    {idx + 1}
                                  </span>
                                  <span className="leading-snug">{paso}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Botón de Acción Inmediata: Llevar al Usuario al Módulo */}
                        <div className="pt-4 border-t border-slate-200/70 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleNavegar(tareaSeleccionada.ruta)}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer"
                          >
                            <span>{tareaSeleccionada.botonTexto}</span>
                            <ArrowRightIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-12 text-center bg-slate-50 rounded-3xl border border-slate-200 h-full flex flex-col items-center justify-center">
                        <BookOpenIcon className="w-12 h-12 text-slate-300 mb-2" />
                        <p className="text-xs font-bold text-slate-500">Selecciona una pregunta de la izquierda o escribe tu duda arriba.</p>
                      </div>
                    )}
                  </div>
                </div>
              </UI.Stack>
            </UI.AnimatedBox>
          )}

          {/* TAB: VIDEOGUÍAS, CLIPS DEMOSTRATIVOS Y GRABACIONES */}
          {activeTab === 'videoguias' && (
            <UI.AnimatedBox key="videoguias" animation="entrance">
              <UI.Stack gap={6}>
                {/* Barra de Filtros y Botón para Agregar Grabación Propia */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50/90 rounded-2xl border border-slate-200/80">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'todos', label: 'Todos' },
                      { id: 'pacientes', label: 'Pacientes & INE' },
                      { id: 'farmacia', label: 'Farmacia & FEFO' },
                      { id: 'laboratorio', label: 'Laboratorio LIS' },
                      { id: 'citas', label: 'Agenda Citas' },
                      { id: 'turnos', label: 'Turnos TV' },
                      { id: 'facturas', label: 'Facturación SAT' },
                      { id: 'custom', label: 'Mis Grabaciones' }
                    ].map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFiltroModuloVideo(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          filtroModuloVideo === f.id
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-white text-slate-600 hover:bg-slate-200/60 border border-slate-200/60'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setMostrarModalNuevoVideo(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-xs transition-colors cursor-pointer border border-indigo-200"
                  >
                    <PlusIcon className="w-4 h-4" />
                    <span>Añadir Video Propio</span>
                  </button>
                </div>

                {/* Contenido Principal: Reproductor y Catálogo */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* COLUMNA 1: REPRODUCTOR & DETALLES DEL VIDEO SELECCIONADO (7 cols) */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Pantalla del Reproductor de Video */}
                    <div className="relative aspect-video w-full rounded-3xl overflow-hidden bg-slate-950 shadow-xl border border-slate-800 flex flex-col items-center justify-center text-white">
                      {videoActivo?.videoUrl ? (
                        videoActivo.videoUrl.endsWith('.webp') ? (
                          <img
                            src={videoActivo.videoUrl}
                            alt={videoActivo.titulo}
                            className="w-full h-full object-cover"
                          />
                        ) : videoActivo.videoUrl.includes('youtube') || videoActivo.videoUrl.includes('youtu.be') ? (
                          <iframe
                            src={obtenerUrlEmbed(videoActivo.videoUrl)}
                            title={videoActivo.titulo}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : (
                          <video
                            src={videoActivo.videoUrl}
                            controls
                            className="w-full h-full object-cover"
                          />
                        )
                      ) : (
                        /* Modo Demostración Guiada con Animación y Narración */
                        <div className={`w-full h-full p-6 flex flex-col justify-between bg-gradient-to-br ${videoActivo?.gradiente || 'from-indigo-900 to-slate-950'} relative overflow-hidden`}>
                          {/* Insignias superiores */}
                          <div className="flex items-center justify-between z-10">
                            <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-black uppercase tracking-wider text-white">
                              {videoActivo?.modulo}
                            </span>
                            <span className="px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md text-[11px] font-bold text-slate-200">
                              ⏱️ {videoActivo?.duracion}
                            </span>
                          </div>

                          {/* Centro: Título y Botón de Narración / Reproducción */}
                          <div className="text-center my-auto z-10 px-4">
                            <h4 className="text-lg sm:text-xl font-black text-white drop-shadow-md mb-3 leading-snug">
                              {videoActivo?.titulo}
                            </h4>

                            {narrandoVideo ? (
                              <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-amber-500/90 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg animate-pulse">
                                <SpeakerWaveIcon className="w-5 h-5" />
                                <span>Narrando Explicación Guiada...</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleReproducirNarracion(videoActivo)}
                                className="group inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-white text-indigo-900 font-black text-xs uppercase tracking-wider hover:bg-indigo-50 shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer"
                              >
                                <PlayIcon className="w-5 h-5 text-indigo-600 group-hover:scale-110 transition-transform fill-indigo-600" />
                                <span>Iniciar Guía Narrada con Voz</span>
                              </button>
                            )}
                          </div>

                          {/* Barra de progreso inferior si está narrando */}
                          <div className="z-10 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-white/80">
                            <span>Modo Demostración Guiada</span>
                            {narrandoVideo && (
                              <button
                                type="button"
                                onClick={handleDetenerNarracion}
                                className="text-amber-300 hover:text-white font-bold underline cursor-pointer"
                              >
                                Detener Narración
                              </button>
                            )}
                          </div>

                          {/* Marca decorativa de fondo */}
                          <FilmIcon className="absolute -right-10 -bottom-10 w-60 h-60 text-white/5 pointer-events-none" />
                        </div>
                      )}
                    </div>

                    {/* Información y Pasos Clave del Tutorial */}
                    <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                              {videoActivo?.modulo}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              Nivel: {videoActivo?.nivel}
                            </span>
                          </div>
                          <h4 className="text-base font-black text-slate-900 leading-tight">
                            {videoActivo?.titulo}
                          </h4>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleNavegar(videoActivo?.ruta)}
                          className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
                        >
                          <span>Practicar en Módulo</span>
                          <ArrowRightIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed font-medium">
                        {videoActivo?.descripcion}
                      </p>

                      {/* Lista de Pasos / Checklist */}
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                          Puntos Clave del Procedimiento:
                        </span>
                        <div className="space-y-1.5">
                          {videoActivo?.puntosClave?.map((punto, idx) => (
                            <div
                              key={idx}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl transition-all ${
                                narrandoVideo && pasoActivoDemo === idx
                                  ? 'bg-amber-50 border border-amber-200 text-amber-900 font-bold'
                                  : 'bg-slate-50 text-slate-700 text-xs'
                              }`}
                            >
                              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                                narrandoVideo && pasoActivoDemo === idx
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-indigo-100 text-indigo-700'
                              }`}>
                                {idx + 1}
                              </span>
                              <span className="text-xs leading-snug">{punto}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Botón de control de voz alternativo */}
                      <div className="pt-2 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            if (narrandoVideo) handleDetenerNarracion();
                            else handleReproducirNarracion(videoActivo);
                          }}
                          className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          {narrandoVideo ? (
                            <>
                              <SpeakerXMarkIcon className="w-4 h-4 text-rose-500" />
                              <span className="text-rose-600">Pausar locución por voz</span>
                            </>
                          ) : (
                            <>
                              <SpeakerWaveIcon className="w-4 h-4" />
                              <span>Escuchar explicación narrada por voz (Audioguía)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* COLUMNA 2: CATÁLOGO Y LISTADO DE VIDEOGUÍAS (5 cols) */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                        Tutoriales Disponibles ({videoguiasFiltradas.length})
                      </span>
                    </div>

                    <div className="max-h-[520px] overflow-y-auto space-y-2.5 pr-1">
                      {videoguiasFiltradas.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                          <FilmIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs font-bold text-slate-500">No hay videos en esta categoría.</p>
                        </div>
                      ) : (
                        videoguiasFiltradas.map((video) => {
                          const esActivo = videoActivo?.id === video.id;
                          return (
                            <div
                              key={video.id}
                              onClick={() => {
                                handleDetenerNarracion();
                                setVideoActivo(video);
                              }}
                              className={`p-3 rounded-2xl border transition-all cursor-pointer relative group flex items-center gap-3.5 ${
                                esActivo
                                  ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-200 shadow-sm'
                                  : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-xs'
                              }`}
                            >
                              {/* Miniatura Cuadrada / Gradiente con Icono Play */}
                              <div className={`w-16 h-14 rounded-xl shrink-0 flex items-center justify-center relative overflow-hidden bg-gradient-to-br ${video.gradiente || 'from-indigo-600 to-purple-800'} text-white shadow-xs`}>
                                <PlayIcon className="w-6 h-6 fill-white opacity-90 group-hover:scale-110 transition-transform" />
                                <span className="absolute bottom-1 right-1 text-[9px] font-black bg-black/60 px-1 rounded text-white">
                                  {video.duracion.split(' ')[0]}
                                </span>
                              </div>

                              {/* Información del Video */}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                    {video.modulo}
                                  </span>
                                  {video.esPersonalizado && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                                      Propio
                                    </span>
                                  )}
                                </div>
                                <h5 className="text-xs font-bold text-slate-900 truncate leading-snug">
                                  {video.titulo}
                                </h5>
                                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                  {video.descripcion}
                                </p>
                              </div>

                              {/* Botón eliminar si es personalizado */}
                              {video.esPersonalizado && (
                                <button
                                  type="button"
                                  onClick={(e) => handleEliminarVideo(video.id, e)}
                                  title="Eliminar este video tutorial"
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <TrashIcon className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* MODAL / FORMULARIO PARA REGISTRAR VIDEO PROPIO */}
                {mostrarModalNuevoVideo && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
                      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                        <div className="flex items-center gap-2">
                          <VideoCameraIcon className="w-6 h-6 text-indigo-600" />
                          <h4 className="text-base font-black text-slate-900">
                            Añadir Grabación / Videotutorial
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMostrarModalNuevoVideo(false)}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded-full"
                        >
                          <XMarkIcon className="w-5 h-5" />
                        </button>
                      </div>

                      <form onSubmit={handleGuardarNuevoVideo} className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Título del Tutorial *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Ej. Cómo dar de alta médicos y firmas digitales"
                            value={nuevoVideo.titulo}
                            onChange={(e) => setNuevoVideo({ ...nuevoVideo, titulo: e.target.value })}
                            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Módulo
                            </label>
                            <select
                              value={nuevoVideo.modulo}
                              onChange={(e) => setNuevoVideo({ ...nuevoVideo, modulo: e.target.value })}
                              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-white"
                            >
                              <option value="Pacientes y Expedientes">Pacientes y Expedientes</option>
                              <option value="Farmacia e Inventario">Farmacia e Inventario</option>
                              <option value="Laboratorio Clínico">Laboratorio Clínico</option>
                              <option value="Agenda Médica">Agenda Médica</option>
                              <option value="Turnos y Kiosco">Turnos y Kiosco</option>
                              <option value="Facturación SAT">Facturación SAT</option>
                              <option value="General">General / Capacitación</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Duración estimada
                            </label>
                            <input
                              type="text"
                              placeholder="Ej. 2:30 min"
                              value={nuevoVideo.duracion}
                              onChange={(e) => setNuevoVideo({ ...nuevoVideo, duracion: e.target.value })}
                              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                            />
                          </div>
                        </div>

                        {/* Selector de Origen de Video */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Origen del Video *
                          </label>
                          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl mb-3">
                            <button
                              type="button"
                              onClick={() => {
                                setTipoOrigenVideo('grabacion');
                                setNuevoVideo(prev => ({ ...prev, videoUrl: '/tutoriales/page@8b168b857a9921b09f36bf2ec920d48f.webm' }));
                              }}
                              className={`py-1.5 px-2 rounded-lg text-[10px] sm:text-[11px] font-black transition-all cursor-pointer ${
                                tipoOrigenVideo === 'grabacion' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              🎥 Grabaciones del Sistema
                            </button>
                            <button
                              type="button"
                              onClick={() => setTipoOrigenVideo('archivo')}
                              className={`py-1.5 px-2 rounded-lg text-[10px] sm:text-[11px] font-black transition-all cursor-pointer ${
                                tipoOrigenVideo === 'archivo' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              📁 Subir desde mi PC
                            </button>
                            <button
                              type="button"
                              onClick={() => setTipoOrigenVideo('enlace')}
                              className={`py-1.5 px-2 rounded-lg text-[10px] sm:text-[11px] font-black transition-all cursor-pointer ${
                                tipoOrigenVideo === 'enlace' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              🔗 Enlace Web (URL)
                            </button>
                          </div>

                          {/* 1. Grabaciones del Sistema */}
                          {tipoOrigenVideo === 'grabacion' && (
                            <div className="space-y-2">
                              <select
                                value={nuevoVideo.videoUrl}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setNuevoVideo(prev => ({
                                    ...prev,
                                    videoUrl: val,
                                    titulo: prev.titulo || (grabacionesServidor.find(g => g.url === val)?.nombre.replace(/\.[^/.]+$/, "") || '')
                                  }));
                                }}
                                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden bg-white font-medium text-slate-800"
                              >
                                {grabacionesServidor.length > 0 ? (
                                  grabacionesServidor.map((vid, idx) => (
                                    <option key={vid.url} value={vid.url}>
                                      {idx === 0 ? '⭐ [Más Reciente] ' : '📹 '}
                                      {vid.nombre} ({vid.tamanoMb} MB)
                                    </option>
                                  ))
                                ) : (
                                  <>
                                    <option value="/tutoriales/page@8b168b857a9921b09f36bf2ec920d48f.webm">
                                      ⭐ Última Grabación (page@8b168b857a9921b09f36bf2ec920d48f.webm)
                                    </option>
                                    <option value="/tutoriales/page@d7be53f415710e3d1a50df5c00f7a613.webm">
                                      📹 Grabación Extendida (page@d7be53f415710e3d1a50df5c00f7a613.webm)
                                    </option>
                                    <option value="/tutoriales/video_paciente_ine.mp4">
                                      Pacientes y Expedientes (video_paciente_ine.mp4)
                                    </option>
                                    <option value="/tutoriales/video_usuario_crear.mp4">
                                      Usuarios y Permisos (video_usuario_crear.mp4)
                                    </option>
                                    <option value="/tutoriales/video_orden_cotizacion.mp4">
                                      Órdenes y Cotizaciones (video_orden_cotizacion.mp4)
                                    </option>
                                    <option value="/tutoriales/video_receta_farmacia.mp4">
                                      Dispensación Farmacia FEFO (video_receta_farmacia.mp4)
                                    </option>
                                    <option value="/tutoriales/video_laboratorio_validar.mp4">
                                      Laboratorio Clínico LIS (video_laboratorio_validar.mp4)
                                    </option>
                                    <option value="/tutoriales/video_citas_crear.mp4">
                                      Agenda Médica y Citas (video_citas_crear.mp4)
                                    </option>
                                  </>
                                )}
                              </select>

                              {/* Barra de herramientas de la carpeta local */}
                              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                <button
                                  type="button"
                                  onClick={handleAbrirCarpetaWindows}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition-colors cursor-pointer border border-indigo-200/80 shadow-2xs"
                                  title="Abre la carpeta en tu explorador de Windows"
                                >
                                  <FolderOpenIcon className="w-4 h-4 text-indigo-600" />
                                  <span>Abrir carpeta en Windows</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={handleCopiarRuta}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer border border-slate-200"
                                  title="Copiar ruta de la carpeta para buscarla en el explorador"
                                >
                                  {copiadoExito ? (
                                    <>
                                      <ClipboardDocumentCheckIcon className="w-4 h-4 text-emerald-600" />
                                      <span className="text-emerald-700 font-black">¡Ruta copiada!</span>
                                    </>
                                  ) : (
                                    <>
                                      <ClipboardDocumentIcon className="w-4 h-4 text-slate-500" />
                                      <span>Copiar ruta de carpeta</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <p className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                                ✓ Grabación detectada automáticamente en tu sistema. Se reproducirá de inmediato.
                              </p>
                            </div>
                          )}

                          {/* 2. Subir archivo desde mi PC */}
                          {tipoOrigenVideo === 'archivo' && (
                            <div className="p-4 border-2 border-dashed border-indigo-300 rounded-2xl bg-indigo-50/50 text-center hover:bg-indigo-50 transition-colors">
                              <label className="cursor-pointer block">
                                <span className="text-xs font-black text-indigo-700 block mb-1">
                                  {archivoNombreSeleccionado ? `✅ Archivo cargado: ${archivoNombreSeleccionado}` : '📁 Haz clic aquí para buscar el video en tu computadora'}
                                </span>
                                <span className="text-[11px] text-slate-500 block">
                                  Se abrirá tu explorador de Windows para que elijas tu archivo (.webm o .mp4)
                                </span>
                                <input
                                  type="file"
                                  accept="video/webm,video/mp4,video/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      const urlBlob = URL.createObjectURL(file);
                                      setArchivoNombreSeleccionado(file.name);
                                      setNuevoVideo(prev => ({
                                        ...prev,
                                        videoUrl: urlBlob,
                                        titulo: prev.titulo || file.name.replace(/\.[^/.]+$/, "")
                                      }));
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          )}

                          {/* 3. Enlace Web */}
                          {tipoOrigenVideo === 'enlace' && (
                            <div>
                              <input
                                type="text"
                                placeholder="https://www.youtube.com/watch?v=... o https://www.loom.com/share/..."
                                value={nuevoVideo.videoUrl}
                                onChange={(e) => setNuevoVideo({ ...nuevoVideo, videoUrl: e.target.value })}
                                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                              />
                              <p className="text-[11px] text-slate-500 mt-1">
                                Puedes pegar enlaces de YouTube, Loom o URLs web externas.
                              </p>
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Descripción
                          </label>
                          <textarea
                            rows="2"
                            placeholder="Indica de forma breve qué aprenderán en este video..."
                            value={nuevoVideo.descripcion}
                            onChange={(e) => setNuevoVideo({ ...nuevoVideo, descripcion: e.target.value })}
                            className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden resize-none"
                          />
                        </div>

                        <div className="pt-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setMostrarModalNuevoVideo(false)}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-sm"
                          >
                            Guardar Tutorial
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </UI.Stack>
            </UI.AnimatedBox>
          )}

          {/* TAB 2: PREGUNTAS Y DUDAS FRECUENTES (FAQ) */}
          {activeTab === 'faq' && (
            <UI.AnimatedBox key="faq" animation="entrance">
              <UI.Stack gap={3}>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-3 mb-2">
                  <QuestionMarkCircleIcon className="w-6 h-6 text-indigo-600 shrink-0" />
                  <p className="text-xs text-slate-600 font-medium">
                    Consulta las respuestas a las preguntas más habituales sobre la operación de la clínica. Haz clic en cada pregunta para desplegar la respuesta.
                  </p>
                </div>

                {GUIA_TAREAS.map((item, index) => {
                  const isOpen = openFaqIndex === index;
                  return (
                    <div 
                      key={index} 
                      className="border border-slate-200 rounded-2xl overflow-hidden transition-all bg-white"
                    >
                      <button
                        onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                        className="w-full p-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-slate-900 leading-snug">
                            {item.pregunta}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 hidden sm:inline-block">
                            {item.categoria}
                          </span>
                          {isOpen ? (
                            <ChevronUpIcon className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDownIcon className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50 space-y-3">
                          <p>{item.resumen}</p>
                          <div className="pt-2 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleNavegar(item.ruta)}
                              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                            >
                              <span>{item.botonTexto}</span>
                              <ArrowRightIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </UI.Stack>
            </UI.AnimatedBox>
          )}

          {/* TAB 3: ATAJOS DE TECLADO */}
          {activeTab === 'atajos' && (
            <UI.AnimatedBox key="atajos" animation="entrance">
              <UI.Stack gap={4}>
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center gap-3">
                  <CommandLineIcon className="w-6 h-6 text-indigo-600 shrink-0" />
                  <p className="text-xs text-indigo-950 font-medium">
                    Usa estos atajos de teclado en cualquier momento para agilizar tu flujo de trabajo sin usar el ratón.
                  </p>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black text-slate-500 uppercase tracking-wider">
                        <th className="p-4">Atajo de Teclado</th>
                        <th className="p-4">Acción Realizada</th>
                        <th className="p-4 text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                      {[
                        { tecla: 'Alt + G', descripcion: 'Abrir este Asistente y Centro de Ayuda' },
                        { tecla: 'Alt + H', descripcion: 'Iniciar Tour Interactivo específico del Laboratorio' },
                        { tecla: 'Alt + J', descripcion: 'Abrir / Activar Asistente de Voz Inteligente Jarvis' },
                        { tecla: 'Esc', descripcion: 'Cerrar cualquier ventana modal o menú emergente abierto' }
                      ].map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-4 font-mono font-bold text-indigo-600">
                            <kbd className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-300 shadow-xs text-xs font-semibold text-slate-800">
                              {item.tecla}
                            </kbd>
                          </td>
                          <td className="p-4 font-medium text-slate-700">
                            {item.descripcion}
                          </td>
                          <td className="p-4 text-right">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                              <CheckCircleIcon className="w-3.5 h-3.5" /> Activo
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </UI.Stack>
            </UI.AnimatedBox>
          )}

          {/* TAB 4: TOUR VISUAL POR PANTALLA */}
          {activeTab === 'tour' && (
            <UI.AnimatedBox key="tour" animation="entrance">
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 p-8 text-white shadow-xl shadow-indigo-100">
                <div className="relative z-10 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-black uppercase tracking-wider text-indigo-100 mb-4">
                    <SparklesIcon className="w-4 h-4 text-amber-300" /> Recorrido Guiado
                  </span>
                  <h3 className="text-2xl font-black tracking-tight mb-2">
                    Recorrido Paso a Paso por la Interfaz
                  </h3>
                  <p className="text-sm text-indigo-100 leading-relaxed mb-6 font-medium">
                    Si prefieres un recorrido visual guiado que resalte los elementos de la barra lateral y los botones principales, presiona el botón inferior para comenzar.
                  </p>
                  <button
                    type="button"
                    onClick={handleStartTour}
                    className="inline-flex items-center gap-3 px-6 py-3 rounded-2xl bg-white text-indigo-700 font-black text-sm uppercase tracking-wider hover:bg-indigo-50 transition-all shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <PlayCircleIcon className="w-5 h-5 text-indigo-600" /> Comenzar Tour por la Pantalla
                  </button>
                </div>
                <div className="absolute right-4 bottom-4 opacity-15 pointer-events-none">
                  <SparklesIcon className="w-64 h-64 text-white" />
                </div>
              </div>
            </UI.AnimatedBox>
          )}
        </UI.AnimatePresence>
      </UI.Stack>
    </UI.ModalGeneral>
  );
}
