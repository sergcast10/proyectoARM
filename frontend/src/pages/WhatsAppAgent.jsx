import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import {
  ArrowPathIcon,
  BellAlertIcon,
  BoltIcon,
  ChatBubbleLeftRightIcon,
  CheckBadgeIcon,
  CheckCircleIcon,
  ClockIcon,
  DocumentCheckIcon,
  ExclamationTriangleIcon,
  MegaphoneIcon,
  PaperAirplaneIcon,
  PauseCircleIcon,
  PlayCircleIcon,
  PlusIcon,
  QrCodeIcon,
  QueueListIcon,
  SparklesIcon,
  TrashIcon,
  UserCircleIcon,
  UserIcon,
  UsersIcon,
  XCircleIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { useEffect, useRef, useReducer, useMemo } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import io from 'socket.io-client';
import {
  actualizarConfiguracionBot,
  conectarWhatsApp,
  desconectarWhatsApp,
  enviarMensajeWhatsApp,
  obtenerChatsWhatsApp,
  obtenerEstadoWhatsApp,
  obtenerMensajesChatWhatsApp,
  toggleAtencionHumanaWhatsApp,
  enviarDifusionWhatsApp
} from '../api/whatsapp';

const WhatsAppBrandIcon = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
  </svg>
);

const getAvatarColor = (name = '') => {
  const colors = [
    'bg-indigo-100 text-indigo-700 border-indigo-200',
    'bg-emerald-100 text-emerald-700 border-emerald-200',
    'bg-sky-100 text-sky-700 border-sky-200',
    'bg-purple-100 text-purple-700 border-purple-200',
    'bg-amber-100 text-amber-700 border-amber-200',
    'bg-rose-100 text-rose-700 border-rose-200'
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const initialWhatsAppState = {
  activeTab: 'inbox',
  estado: 'desconectado',
  qrCode: null,
  infoConexion: null,
  tieneSesionGuardada: false,
  loading: false,
  enviando: false,
  numeroPrueba: '',
  mensajePrueba: '',
  chats: [],
  chatSeleccionado: null,
  mensajesChat: [],
  nuevoMensajeTexto: '',
  cargandoMensajes: false,
  estadoPausaActual: { pausado: false, expira: null },
  filtroChatTexto: '',
  filtroChatTipo: 'todos',
  mostrarFormNuevaOpcion: false,
  nuevaOpcionTitulo: '',
  nuevaOpcionDesc: '',
  nuevaOpcionRespuesta: '',
  audienciaDifusion: 'pacientes',
  mensajeDifusion: 'Hola {nombre}, le saludamos de Clínica & Laboratorio. Le recordamos que este mes contamos con promociones especiales en chequeos médicos y análisis clínicos. Si desea cotizar o programar su visita, responda con gusto a este mensaje. 🏥✨',
  progresoDifusion: null,
  enviandoDifusion: false,
  configBot: {
    botActivo: true,
    nombreClinica: 'Clínica & Laboratorio LABSYS',
    mensajeBienvenida: '👋 ¡Hola! Bienvenido al asistente virtual de Clínica & Laboratorio. Por favor responde con el número de la opción que necesitas:',
    horarios: 'Lunes a Viernes de 7:00 AM a 7:00 PM. Sábados de 7:00 AM a 2:00 PM.',
    ubicacion: 'Av. Principal #123, Colonia Centro, Mérida, Yucatán.',
    instruccionesAyuno: 'Para análisis de Sangre, Perfil Lipídico y Glucosa se requieren de 8 a 12 horas de ayuno con agua simple únicamente.',
    notificarLlamadoTurno: true,
    notificarResultadoValidado: true,
    tiempoPausaHumanaMinutos: 30,
    opcionesMenu: []
  }
};

function whatsAppAgentReducer(state, action) {
  switch (action.type) {
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.payload };
    case 'SET_FILTRO_CHAT_TEXTO':
      return { ...state, filtroChatTexto: action.payload };
    case 'SET_FILTRO_CHAT_TIPO':
      return { ...state, filtroChatTipo: action.payload };
    case 'SET_AUDIENCIA_DIFUSION':
      return { ...state, audienciaDifusion: action.payload };
    case 'SET_MENSAJE_DIFUSION':
      return { ...state, mensajeDifusion: action.payload };
    case 'SET_PROGRESO_DIFUSION':
      return { ...state, progresoDifusion: action.payload };
    case 'SET_ENVIANDO_DIFUSION':
      return { ...state, enviandoDifusion: action.payload };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ENVIANDO':
      return { ...state, enviando: action.payload };
    case 'SET_ESTADO_CONEXION':
      return { ...state, estado: action.payload };
    case 'SET_WHATSAPP_STATUS': {
      const data = action.payload;
      return {
        ...state,
        estado: data.estado !== undefined ? data.estado : state.estado,
        qrCode: data.qrCode !== undefined ? data.qrCode : state.qrCode,
        infoConexion: data.infoConexion !== undefined ? data.infoConexion : state.infoConexion,
        tieneSesionGuardada: data.tieneSesionGuardada !== undefined ? !!data.tieneSesionGuardada : state.tieneSesionGuardada,
        configBot: data.configBot ? data.configBot : state.configBot
      };
    }
    case 'DESCONECTAR_EXITO':
      return {
        ...state,
        estado: 'desconectado',
        qrCode: null,
        infoConexion: null
      };
    case 'SET_CHATS':
      return {
        ...state,
        chats: typeof action.payload === 'function' ? action.payload(state.chats) : action.payload
      };
    case 'SELECCIONAR_CHAT':
      return {
        ...state,
        chatSeleccionado: action.payload,
        chats: state.chats.map((c) => (c.telefono === action.payload.telefono ? { ...c, noLeidos: 0 } : c))
      };
    case 'SET_CARGANDO_MENSAJES':
      return { ...state, cargandoMensajes: action.payload };
    case 'SET_MENSAJES_Y_PAUSA':
      return {
        ...state,
        mensajesChat: action.payload.mensajes,
        estadoPausaActual: action.payload.atencionHumana,
        cargandoMensajes: false
      };
    case 'AGREGAR_MENSAJE_CHAT':
      return {
        ...state,
        mensajesChat: [...state.mensajesChat, action.payload]
      };
    case 'SET_NUEVO_MENSAJE_TEXTO':
      return { ...state, nuevoMensajeTexto: action.payload };
    case 'ENVIAR_RESPUESTA_ASESOR_EXITO':
      return {
        ...state,
        nuevoMensajeTexto: '',
        estadoPausaActual: { pausado: true, expira: new Date(Date.now() + 30 * 60000) }
      };
    case 'SET_ESTADO_PAUSA_ACTUAL':
      return { ...state, estadoPausaActual: action.payload };
    case 'SET_NUMERO_PRUEBA':
      return { ...state, numeroPrueba: action.payload };
    case 'SET_MENSAJE_PRUEBA':
      return { ...state, mensajePrueba: action.payload };
    case 'SET_MOSTRAR_FORM_NUEVA_OPCION':
      return {
        ...state,
        mostrarFormNuevaOpcion: typeof action.payload === 'function'
          ? action.payload(state.mostrarFormNuevaOpcion)
          : action.payload
      };
    case 'SET_NUEVA_OPCION_TITULO':
      return { ...state, nuevaOpcionTitulo: action.payload };
    case 'SET_NUEVA_OPCION_DESC':
      return { ...state, nuevaOpcionDesc: action.payload };
    case 'SET_NUEVA_OPCION_RESPUESTA':
      return { ...state, nuevaOpcionRespuesta: action.payload };
    case 'SET_CONFIG_BOT':
      return {
        ...state,
        configBot: typeof action.payload === 'function' ? action.payload(state.configBot) : action.payload
      };
    case 'AGREGAR_OPCION_MENU': {
      const nuevasOpciones = [...(state.configBot.opcionesMenu || []), action.payload];
      return {
        ...state,
        configBot: { ...state.configBot, opcionesMenu: nuevasOpciones },
        nuevaOpcionTitulo: '',
        nuevaOpcionDesc: '',
        nuevaOpcionRespuesta: '',
        mostrarFormNuevaOpcion: false
      };
    }
    case 'ELIMINAR_OPCION_MENU': {
      const filtradas = (state.configBot.opcionesMenu || []).filter((op) => op.id !== action.payload);
      return {
        ...state,
        configBot: { ...state.configBot, opcionesMenu: filtradas }
      };
    }
    case 'TOGGLE_OPCION_MENU': {
      const actualizadas = (state.configBot.opcionesMenu || []).map((op) =>
        op.id === action.payload ? { ...op, activo: !op.activo } : op
      );
      return {
        ...state,
        configBot: { ...state.configBot, opcionesMenu: actualizadas }
      };
    }
    default:
      return state;
  }
}

export default function WhatsAppAgent() {
  const [state, dispatch] = useReducer(whatsAppAgentReducer, initialWhatsAppState);
  const {
    activeTab,
    estado,
    qrCode,
    infoConexion,
    tieneSesionGuardada,
    loading,
    enviando,
    numeroPrueba,
    mensajePrueba,
    chats,
    chatSeleccionado,
    mensajesChat,
    nuevoMensajeTexto,
    cargandoMensajes,
    estadoPausaActual,
    filtroChatTexto,
    filtroChatTipo,
    mostrarFormNuevaOpcion,
    nuevaOpcionTitulo,
    nuevaOpcionDesc,
    nuevaOpcionRespuesta,
    audienciaDifusion,
    mensajeDifusion,
    progresoDifusion,
    enviandoDifusion,
    configBot
  } = state;
  const chatBottomRef = useRef(null);

  // 📊 Métricas para la barra superior compacta
  const metricas = useMemo(() => {
    const totalChats = (chats || []).length;
    const totalNoLeidos = (chats || []).reduce((sum, c) => sum + (c.noLeidos || 0), 0);
    const chatsHumano = (chats || []).filter(c => !!c.atencionHumanaPausada).length;
    const botActivo = configBot?.botActivo !== false;
    return { totalChats, totalNoLeidos, chatsHumano, botActivo };
  }, [chats, configBot]);

  // 🔍 Lista de chats filtrada por búsqueda en vivo y chips de estado
  const chatsFiltrados = useMemo(() => {
    return (chats || []).filter((c) => {
      if (filtroChatTexto && filtroChatTexto.trim()) {
        const query = filtroChatTexto.toLowerCase().trim();
        const coincideNombre = (c.nombre || '').toLowerCase().includes(query);
        const coincideTel = (c.telefono || '').toLowerCase().includes(query);
        if (!coincideNombre && !coincideTel) return false;
      }
      if (filtroChatTipo === 'noLeidos' && (!c.noLeidos || c.noLeidos === 0)) return false;
      if (filtroChatTipo === 'humano' && !c.atencionHumanaPausada) return false;
      if (filtroChatTipo === 'bot' && c.atencionHumanaPausada) return false;
      return true;
    });
  }, [chats, filtroChatTexto, filtroChatTipo]);

  // Cargar estado inicial y configuración desde BD
  const cargarEstado = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const res = await obtenerEstadoWhatsApp();
      const data = res.data?.data;
      if (data) {
        dispatch({ type: 'SET_WHATSAPP_STATUS', payload: data });
      }
    } catch (err) {
      console.error(err);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // Cargar lista de chats activos
  const cargarChats = async () => {
    try {
      const res = await obtenerChatsWhatsApp();
      if (res.data?.data) {
        dispatch({ type: 'SET_CHATS', payload: res.data.data });
      }
    } catch (err) {
      console.error('Error cargando chats:', err);
    }
  };

  // Cargar mensajes de un chat seleccionado
  const cargarMensajes = async (telefono) => {
    dispatch({ type: 'SET_CARGANDO_MENSAJES', payload: true });
    try {
      const res = await obtenerMensajesChatWhatsApp(telefono);
      if (res.data?.data) {
        dispatch({
          type: 'SET_MENSAJES_Y_PAUSA',
          payload: {
            mensajes: res.data.data.mensajes || [],
            atencionHumana: res.data.data.atencionHumana || { pausado: false, expira: null }
          }
        });
      }
    } catch (err) {
      console.error('Error cargando mensajes:', err);
      dispatch({ type: 'SET_CARGANDO_MENSAJES', payload: false });
    }
  };

  useEffect(() => {
    cargarEstado();
    cargarChats();

    // Conexión con WebSockets
    const socketUrl = typeof window !== 'undefined' ? window.location.origin : (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/api\/?$/, '');
    const currentTenantId = localStorage.getItem('tenantId');
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      query: {
        tenantId: currentTenantId || ''
      },
      auth: {
        tenantId: currentTenantId || ''
      }
    });

    if (currentTenantId) {
      socket.emit('join-tenant', currentTenantId);
    }

    const onWhatsAppStatus = (data) => {
      if (data) {
        // Filtrar por clínica si viene especificado el tenantId
        if (data.tenantId && currentTenantId && data.tenantId !== currentTenantId) {
          return;
        }
        dispatch({ type: 'SET_WHATSAPP_STATUS', payload: data });
        if (data.estado === 'conectado') {
          toast.success('🟢 ¡WhatsApp Conectado Exitosamente!');
        }
      }
    };

    const onWhatsAppMensajeNuevo = (nuevoMsg) => {
      if (nuevoMsg.tenantId && currentTenantId && String(nuevoMsg.tenantId) !== String(currentTenantId)) {
        return;
      }
      // Actualizar lista de chats
      cargarChats();

      // Si el mensaje pertenece al chat actualmente abierto, anexarlo
      if (chatSeleccionado && chatSeleccionado.telefono === nuevoMsg.telefono) {
        dispatch({ type: 'AGREGAR_MENSAJE_CHAT', payload: nuevoMsg });
      }
    };

    const onWhatsAppSolicitudHumana = (solicitud) => {
      if (solicitud.tenantId && currentTenantId && String(solicitud.tenantId) !== String(currentTenantId)) {
        return;
      }
      toast.info(`🔔 El paciente ${solicitud.nombre || solicitud.telefono} ha solicitado atención con Recepción.`);
      cargarChats();
    };

    const onWhatsAppDifusionProgreso = (progreso) => {
      dispatch({ type: 'SET_PROGRESO_DIFUSION', payload: progreso });
      if (progreso.completado) {
        dispatch({ type: 'SET_ENVIANDO_DIFUSION', payload: false });
        toast.success(`📢 ¡Difusión completada! Se enviaron ${progreso.enviados} de ${progreso.total} mensajes.`);
      }
    };

    socket.on('whatsapp:status', onWhatsAppStatus);
    socket.on('whatsapp:mensaje_nuevo', onWhatsAppMensajeNuevo);
    socket.on('whatsapp:solicitud_humana', onWhatsAppSolicitudHumana);
    socket.on('whatsapp:difusion_progreso', onWhatsAppDifusionProgreso);

    // Polling ligero para estado y lista de chats
    const interval = setInterval(() => {
      if (estado === 'esperando_qr' || estado === 'inicializando') {
        cargarEstado();
      }
    }, 3000);

    return () => {
      socket.off('whatsapp:status', onWhatsAppStatus);
      socket.off('whatsapp:mensaje_nuevo', onWhatsAppMensajeNuevo);
      socket.off('whatsapp:solicitud_humana', onWhatsAppSolicitudHumana);
      socket.off('whatsapp:difusion_progreso', onWhatsAppDifusionProgreso);
      socket.disconnect();
      clearInterval(interval);
    };
  }, [chatSeleccionado, estado]);

  // Scroll automático al último mensaje
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [mensajesChat]);

  const handleSeleccionarChat = (chat) => {
    dispatch({ type: 'SELECCIONAR_CHAT', payload: chat });
    cargarMensajes(chat.telefono);
  };

  const handleConectar = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ESTADO_CONEXION', payload: 'inicializando' });
    try {
      await conectarWhatsApp();
      toast.info('📱 Inicializando Agente WhatsApp. Espere la generación del Código QR...');
    } catch (err) {
      toast.error('Error al iniciar vinculación de WhatsApp');
      dispatch({ type: 'SET_ESTADO_CONEXION', payload: 'desconectado' });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const handleDesconectar = async () => {
    if (!window.confirm('¿Está seguro de cerrar la sesión de WhatsApp de la clínica?')) return;
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      await desconectarWhatsApp();
      toast.success('Sesión de WhatsApp cerrada');
      dispatch({ type: 'DESCONECTAR_EXITO' });
    } catch (err) {
      toast.error('Error al desconectar WhatsApp');
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const handleEnviarPrueba = async (e) => {
    e.preventDefault();
    if (!numeroPrueba || !mensajePrueba) {
      toast.warning('Por favor ingrese un número y un mensaje');
      return;
    }
    dispatch({ type: 'SET_ENVIANDO', payload: true });
    try {
      await enviarMensajeWhatsApp({
        numero: numeroPrueba,
        mensaje: mensajePrueba,
        esAsesor: false
      });
      toast.success(`📤 Mensaje enviado correctamente a ${numeroPrueba}`);
      dispatch({ type: 'SET_MENSAJE_PRUEBA', payload: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al enviar mensaje por WhatsApp');
    } finally {
      dispatch({ type: 'SET_ENVIANDO', payload: false });
    }
  };

  // Enviar mensaje en vivo desde la Bandeja de Entrada (como asesor humano)
  const handleEnviarRespuestaAsesor = async (e) => {
    if (e) e.preventDefault();
    if (!chatSeleccionado || !nuevoMensajeTexto.trim()) return;

    const textoAEnviar = nuevoMensajeTexto.trim();
    dispatch({ type: 'SET_NUEVO_MENSAJE_TEXTO', payload: '' });

    try {
      await enviarMensajeWhatsApp({
        numero: chatSeleccionado.telefono,
        mensaje: textoAEnviar,
        esAsesor: true
      });
      // Actualizar estado de pausa localmente a activo
      dispatch({
        type: 'SET_ESTADO_PAUSA_ACTUAL',
        payload: { pausado: true, expira: new Date(Date.now() + 30 * 60000) }
      });
      cargarChats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al enviar mensaje');
    }
  };

  // Alternar pausa de Bot / Atención Humana para el chat seleccionado
  const handleTogglePausaHumana = async () => {
    if (!chatSeleccionado) return;
    const nuevoEstado = !estadoPausaActual.pausado;
    try {
      const res = await toggleAtencionHumanaWhatsApp({
        telefono: chatSeleccionado.telefono,
        activar: nuevoEstado,
        minutosPausa: configBot.tiempoPausaHumanaMinutos || 30
      });
      dispatch({ type: 'SET_ESTADO_PAUSA_ACTUAL', payload: res.data?.data || { pausado: nuevoEstado } });
      toast.info(res.data?.message || (nuevoEstado ? 'Bot pausado' : 'Bot reanudado'));
      cargarChats();
    } catch (err) {
      toast.error('Error al cambiar estado de atención humana');
    }
  };

  const handleGuardarBot = async (e) => {
    if (e) e.preventDefault();
    try {
      const res = await actualizarConfiguracionBot(configBot);
      if (res.data?.data) {
        dispatch({ type: 'SET_CONFIG_BOT', payload: res.data.data });
      }
      toast.success('🤖 Configuración del Bot y Menú de WhatsApp guardada en BD');
    } catch (err) {
      toast.error('Error al guardar configuración del Bot');
    }
  };

  const handleAgregarOpcion = (e) => {
    e.preventDefault();
    if (!nuevaOpcionTitulo || !nuevaOpcionRespuesta) {
      toast.warning('El título y la respuesta de la opción son obligatorios');
      return;
    }

    const nueva = {
      id: `opt-${Date.now()}`,
      clave: String((configBot.opcionesMenu || []).length + 1),
      titulo: nuevaOpcionTitulo.trim(),
      descripcion: nuevaOpcionDesc.trim(),
      respuesta: nuevaOpcionRespuesta.trim(),
      activo: true
    };

    dispatch({ type: 'AGREGAR_OPCION_MENU', payload: nueva });
    toast.info('Opción agregada. Haga clic en "Guardar en Base de Datos" para aplicar.');
  };

  const handleEliminarOpcion = (id) => {
    dispatch({ type: 'ELIMINAR_OPCION_MENU', payload: id });
    toast.info('Opción eliminada. Guarde los cambios.');
  };

  const handleToggleOpcion = (id) => {
    dispatch({ type: 'TOGGLE_OPCION_MENU', payload: id });
  };

  const handleEnviarDifusion = async (e) => {
    if (e) e.preventDefault();
    if (!mensajeDifusion.trim()) {
      return toast.warn('Por favor redacta el mensaje de la campaña de difusión.');
    }
    if (estado !== 'conectado') {
      return toast.error('El Agente de WhatsApp debe estar CONECTADO para realizar envíos de difusión.');
    }

    const audienciaNombres = {
      pacientes: 'Todos los Pacientes Registrados',
      medicos: 'Todos los Médicos Especialistas',
      todos: 'Audiencia Completa (Pacientes y Médicos)'
    };

    const confirm = await Swal.fire({
      title: '¿Iniciar Difusión Masiva?',
      html: `
        <div class="text-left text-xs text-slate-600 space-y-3">
          <p>Se enviará el mensaje personalizado a: <b class="text-indigo-600">${audienciaNombres[audienciaDifusion]}</b>.</p>
          <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800">
            🛡️ <b>Protección Anti-Spam Activa:</b> Se incluirán pausas automáticas de 2.5 segundos entre cada destinatario para evitar penalizaciones de WhatsApp.
          </div>
          <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] text-slate-700">
            ${mensajeDifusion.replace(/{nombre}/gi, 'Juan Pérez')}
          </div>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: '🚀 Iniciar Envío Masivo',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#4F46E5',
      cancelButtonColor: '#94A3B8'
    });

    if (!confirm.isConfirmed) return;

    try {
      dispatch({ type: 'SET_ENVIANDO_DIFUSION', payload: true });
      dispatch({ 
        type: 'SET_PROGRESO_DIFUSION', 
        payload: { enviados: 0, fallidos: 0, total: 1, porcentaje: 0, completado: false } 
      });

      const res = await enviarDifusionWhatsApp({
        audiencia: audienciaDifusion,
        mensaje: mensajeDifusion.trim()
      });

      toast.info(res.data?.data?.message || 'Difusión iniciada en segundo plano.');
    } catch (err) {
      dispatch({ type: 'SET_ENVIANDO_DIFUSION', payload: false });
      toast.error(err.response?.data?.message || 'Error al iniciar campaña de difusión');
    }
  };

  const styles = UIClasses.whatsapp;

  return (
    <UI.Shell
      title="Agente Inteligente de WhatsApp 2.0"
      subtitle="Bandeja de atención en vivo, entrega de resultados en PDF, turnos en sala y Bot IA 24/7"
      icon={ChatBubbleLeftRightIcon}
      actions={
        <UI.Btn
          variant="secondary"
          icon={ArrowPathIcon}
          onClick={() => {
            cargarEstado();
            cargarChats();
            if (chatSeleccionado) cargarMensajes(chatSeleccionado.telefono);
          }}
          disabled={loading}
        >
          Actualizar
        </UI.Btn>
      }
    >
      <div className={styles.container}>
        {/* 🧭 Command Strip: Estado de Conexión & Métricas KPIs */}
        <UI.AnimatedBox animation="entrance" className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs mb-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Lado Izquierdo: Estado de Conexión de WhatsApp */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shadow-2xs shrink-0">
                <WhatsAppBrandIcon className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">
                    WhatsApp Clínico Institucional
                  </h3>
                  {estado === 'conectado' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      En Línea
                    </span>
                  )}
                  {estado === 'esperando_qr' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      Esperando Escaneo QR
                    </span>
                  )}
                  {estado === 'inicializando' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700 border border-indigo-200">
                      <ArrowPathIcon className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                      Inicializando...
                    </span>
                  )}
                  {estado === 'desconectado' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                      Desconectado
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  {infoConexion?.numero 
                    ? `Línea activa: ${infoConexion.nombre || 'Clínica'} (${infoConexion.numero})`
                    : 'Atención automatizada 24/7, confirmación de citas y entrega de estudios'}
                </p>
              </div>
            </div>

            {/* Lado Derecho: 4 Mini KPIs */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 rounded-xl border border-slate-200">
                <ChatBubbleLeftRightIcon className="w-4 h-4 text-indigo-600" />
                <div className="text-left">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block leading-none">Chats</span>
                  <span className="text-xs font-black text-slate-800 font-mono leading-tight">{metricas.totalChats}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 rounded-xl border border-slate-200">
                <BellAlertIcon className={`w-4 h-4 ${metricas.totalNoLeidos > 0 ? 'text-rose-500 animate-bounce' : 'text-slate-400'}`} />
                <div className="text-left">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block leading-none">No Leídos</span>
                  <span className={`text-xs font-black font-mono leading-tight ${metricas.totalNoLeidos > 0 ? 'text-rose-600 font-bold' : 'text-slate-800'}`}>
                    {metricas.totalNoLeidos}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 rounded-xl border border-slate-200">
                <UserIcon className="w-4 h-4 text-amber-500" />
                <div className="text-left">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block leading-none">Recepción</span>
                  <span className="text-xs font-black text-slate-800 font-mono leading-tight">{metricas.chatsHumano}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 rounded-xl border border-slate-200">
                <SparklesIcon className="w-4 h-4 text-emerald-500" />
                <div className="text-left">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block leading-none">Bot IA</span>
                  <span className="text-xs font-black text-emerald-600 font-mono leading-tight">
                    {metricas.botActivo ? 'Activo' : 'Pausado'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </UI.AnimatedBox>

        {/* Barra de Pestañas de Navegación */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-4">
          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'inbox' })}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'inbox'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <ChatBubbleLeftRightIcon className="w-4 h-4" />
            Bandeja en Vivo
            {metricas.totalNoLeidos > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none">
                {metricas.totalNoLeidos}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'conexion' })}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'conexion'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <QrCodeIcon className="w-4 h-4" />
            Vinculación QR & Pruebas
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'configuracion' })}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'configuracion'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <SparklesIcon className="w-4 h-4" />
            Configuración del Bot
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'difusion' })}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'difusion'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <MegaphoneIcon className="w-4 h-4" />
            Difusión Masiva
            {enviandoDifusion && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block ml-1"></span>
            )}
          </button>
        </div>

        {/* 💬 TAB 1: BANDEJA DE ENTRADA Y LIVE CHAT */}
        {activeTab === 'inbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-270px)] min-h-[620px] max-h-[760px]">
            {/* 📋 Columna Izquierda: Lista de Conversaciones con Buscador y Filtros */}
            <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 shadow-xs flex flex-col h-full overflow-hidden">
              {/* Encabezado y Buscador */}
              <div className="p-4 border-b border-slate-100 space-y-3 shrink-0 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <ChatBubbleLeftRightIcon className="w-4 h-4 text-indigo-600" /> Conversaciones
                  </h3>
                  <span className="text-[11px] font-bold text-slate-400 font-mono">
                    {chatsFiltrados.length} / {chats.length}
                  </span>
                </div>

                {/* Barra de Búsqueda */}
                <div className="relative">
                  <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={filtroChatTexto}
                    onChange={(e) => dispatch({ type: 'SET_FILTRO_CHAT_TEXTO', payload: e.target.value })}
                    placeholder="Buscar por paciente o teléfono..."
                    className="w-full pl-9 pr-7 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-2xs"
                  />
                  {filtroChatTexto && (
                    <button
                      onClick={() => dispatch({ type: 'SET_FILTRO_CHAT_TEXTO', payload: '' })}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Chips de Filtro Rápido */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                  {[
                    { id: 'todos', label: 'Todos' },
                    { id: 'noLeidos', label: 'Sin Leer' },
                    { id: 'humano', label: 'Recepción' },
                    { id: 'bot', label: 'Bot IA' }
                  ].map((filtro) => (
                    <button
                      key={filtro.id}
                      type="button"
                      onClick={() => dispatch({ type: 'SET_FILTRO_CHAT_TIPO', payload: filtro.id })}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all border ${
                        filtroChatTipo === filtro.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {filtro.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Lista Scrollable de Chats */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                {chatsFiltrados.length === 0 ? (
                  <div className="text-center py-16 text-slate-400 space-y-2">
                    <ChatBubbleLeftRightIcon className="w-10 h-10 mx-auto stroke-1 text-slate-300" />
                    <p className="text-xs font-bold text-slate-600">No se encontraron conversaciones</p>
                    <p className="text-[11px] text-slate-400">
                      {filtroChatTexto ? 'Pruebe con otro término de búsqueda.' : 'Los mensajes entrantes aparecerán aquí en vivo.'}
                    </p>
                  </div>
                ) : (
                  chatsFiltrados.map((c) => {
                    const isSelected = chatSeleccionado?.telefono === c.telefono;
                    const avatarStyle = getAvatarColor(c.nombre || c.telefono);
                    return (
                      <div
                        key={c.telefono}
                        onClick={() => handleSeleccionarChat(c)}
                        className={`p-3 rounded-2xl cursor-pointer transition-all border ${
                          isSelected
                            ? 'bg-indigo-50/90 border-indigo-300 shadow-sm ring-2 ring-indigo-500/20'
                            : 'bg-white border-slate-100 hover:bg-slate-50/80 hover:border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Avatar con Iniciales y Color */}
                            <div className={`w-10 h-10 rounded-2xl ${avatarStyle} border flex items-center justify-center font-black text-xs shrink-0 shadow-2xs`}>
                              {c.nombre?.charAt(0)?.toUpperCase() || 'P'}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-black text-slate-800 truncate">
                                {c.nombre || 'Paciente'}
                              </h4>
                              <p className="text-[10px] font-mono text-slate-400">
                                {c.telefono}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0 space-y-1">
                            <span className="text-[9px] font-semibold text-slate-400 block font-mono">
                              {c.ultimaFecha ? new Date(c.ultimaFecha).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                            {c.noLeidos > 0 && (
                              <span className="inline-block px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black leading-none shadow-2xs animate-pulse">
                                {c.noLeidos}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Snippet del Último Mensaje */}
                        <p className="text-[11px] text-slate-500 truncate mt-2 font-medium">
                          {c.emisorUltimo === 'bot' && '🤖 '}
                          {c.emisorUltimo === 'asesor' && '👨‍💼 '}
                          {c.ultimoMensaje || 'Sin mensajes aún'}
                        </p>

                        {/* Badge de Estado del Chat */}
                        <div className="mt-2 flex items-center gap-1.5">
                          {c.atencionHumanaPausada ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                              <PauseCircleIcon className="w-3 h-3 text-amber-600" /> Recepción Atendiendo
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                              <SparklesIcon className="w-3 h-3 text-emerald-600" /> Bot IA Activo
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* 💬 Columna Derecha: Consola Activa de Conversación */}
            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs flex flex-col h-full overflow-hidden">
              {chatSeleccionado ? (
                <>
                  {/* Encabezado del Chat Seleccionado */}
                  <div className="p-3.5 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-2xl ${getAvatarColor(chatSeleccionado.nombre)} border flex items-center justify-center font-black text-sm shadow-2xs`}>
                        {chatSeleccionado.nombre?.charAt(0)?.toUpperCase() || 'P'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-black text-slate-800">
                            {chatSeleccionado.nombre}
                          </h3>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                            estadoPausaActual.pausado
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          }`}>
                            {estadoPausaActual.pausado ? '👨‍💼 Atención Asesor' : '🤖 Asistente Bot IA'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-400">
                          {chatSeleccionado.telefono}
                        </p>
                      </div>
                    </div>

                    {/* Botón de Handoff (Pausar / Reanudar Bot) */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleTogglePausaHumana}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border ${
                          estadoPausaActual.pausado
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
                        }`}
                        title={estadoPausaActual.pausado ? 'Reanudar respuestas del bot' : 'Pausar bot para responder manualmente'}
                      >
                        {estadoPausaActual.pausado ? (
                          <>
                            <PlayCircleIcon className="w-4 h-4 text-emerald-600" /> Reanudar Bot IA
                          </>
                        ) : (
                          <>
                            <PauseCircleIcon className="w-4 h-4 text-amber-600" /> Pausar Bot (Atender Asesor)
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Cuerpo de Mensajes */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
                    {cargandoMensajes ? (
                      <div className="py-24 text-center text-slate-400">
                        <ArrowPathIcon className="w-8 h-8 animate-spin mx-auto text-indigo-600" />
                        <p className="text-xs font-bold mt-2">Cargando conversación...</p>
                      </div>
                    ) : mensajesChat.length === 0 ? (
                      <div className="py-24 text-center text-slate-400">
                        <p className="text-xs font-bold">No hay mensajes previos en este chat.</p>
                      </div>
                    ) : (
                      mensajesChat.map((m, idx) => {
                        const esEntrante = m.direccion === 'entrante';
                        const esAudio = m.tipoMensaje === 'audio' || (m.mensaje && (m.mensaje.startsWith('🎤') || m.mensaje.startsWith('[Nota de voz]') || m.mensaje.startsWith('[Audio')));
                        const esImagen = m.tipoMensaje === 'imagen' || (m.mensaje && (m.mensaje.startsWith('🖼️') || m.mensaje.startsWith('[Foto:')));

                        return (
                          <div
                            key={m._id || idx}
                            className={`flex ${esEntrante ? 'justify-start' : 'justify-end'}`}
                          >
                            <div
                              className={`max-w-[76%] p-3.5 rounded-2xl text-xs shadow-2xs space-y-1.5 ${
                                esEntrante
                                  ? 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                                  : m.emisor === 'asesor'
                                  ? 'bg-indigo-600 text-white rounded-tr-sm'
                                  : m.emisor === 'bot'
                                  ? 'bg-emerald-600 text-white rounded-tr-sm'
                                  : 'bg-slate-800 text-white rounded-tr-sm'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3 text-[10px] opacity-80 pb-0.5 border-b border-black/5 dark:border-white/10">
                                <span className="font-bold uppercase tracking-wider flex items-center gap-1">
                                  {esEntrante ? 'Paciente' : (m.emisor === 'asesor' ? '👨‍💼 Recepción' : (m.emisor === 'bot' ? '🤖 Bot IA' : '🔔 Sistema'))}
                                </span>
                                <span className="font-mono">
                                  {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                </span>
                              </div>

                              {/* Badges para Audio e Imagen */}
                              {esAudio && (
                                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                  esEntrante ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-white/20 text-white'
                                }`}>
                                  <span>🎙️ Nota de voz transcrita</span>
                                </div>
                              )}

                              {esImagen && (
                                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                                  esEntrante ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-white/20 text-white'
                                }`}>
                                  <span>🖼️ Imagen analizada</span>
                                </div>
                              )}

                              <p className="whitespace-pre-line leading-relaxed font-medium">
                                {m.mensaje}
                              </p>
                              {m.archivoUrl && (
                                <div className="pt-1 text-[10px] underline font-mono opacity-90">
                                  📎 {m.archivoUrl}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatBottomRef} />
                  </div>

                  {/* ⚡ Barra de Respuestas Rápidas (Canned Responses) */}
                  <div className="px-4 py-2 bg-slate-50 border-t border-slate-200/80 flex items-center gap-1.5 overflow-x-auto scrollbar-thin shrink-0">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
                      <BoltIcon className="w-3.5 h-3.5 text-amber-500" /> Respuestas:
                    </span>
                    {[
                      { label: '📍 Horarios y Dirección', texto: `📍 *Ubicación y Horarios de Atención*\n\nNuestra clínica está ubicada en: ${configBot?.ubicacion || 'Av. Principal #123'}\nHorarios: ${configBot?.horarios || 'Lunes a Viernes de 7:00 AM a 7:00 PM'}.\n\n¡Le esperamos!` },
                      { label: '🧪 Ayuno para Laboratorio', texto: `🧪 *Indicaciones de Ayuno para Análisis Clínicos*\n\n${configBot?.instruccionesAyuno || 'Para análisis de sangre y glucosa se requieren de 8 a 12 horas de ayuno con agua simple únicamente.'}` },
                      { label: '💳 Datos de Pago', texto: '💳 *Cuentas Bancarias y Transferencias*\n\nBanco: BBVA\nBeneficiario: Clínica y Laboratorio\nCLABE: 012345678901234567\n\nPor favor envíe su comprobante de pago por este medio para validar su orden.' },
                      { label: '⏳ En 5 min le atiendo', texto: 'Estimado(a) paciente, un asesor médico está revisando su expediente y le responderá con todo detalle en los próximos 5 minutos. Agradecemos su paciencia.' },
                      { label: '📄 Solicitud de Orden', texto: 'Para poder cotizarle o programar sus estudios de forma exacta, ¿podría compartirnos una fotografía nítida de su receta u orden médica? Con gusto le orientamos.' }
                    ].map((plantilla, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => dispatch({ type: 'SET_NUEVO_MENSAJE_TEXTO', payload: plantilla.texto })}
                        className="px-2.5 py-1 bg-white hover:bg-indigo-50 hover:border-indigo-300 text-slate-700 hover:text-indigo-700 border border-slate-200 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all shadow-2xs cursor-pointer flex items-center gap-1 shrink-0"
                        title="Clic para insertar en el mensaje"
                      >
                        {plantilla.label}
                      </button>
                    ))}
                  </div>

                  {/* Barra de Entrada de Mensajes */}
                  <form onSubmit={handleEnviarRespuestaAsesor} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
                    <input
                      type="text"
                      value={nuevoMensajeTexto}
                      onChange={(e) => dispatch({ type: 'SET_NUEVO_MENSAJE_TEXTO', payload: e.target.value })}
                      placeholder="Escribe una respuesta como asesor de recepción..."
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-xs font-medium text-slate-800 transition-all shadow-inner"
                    />
                    <UI.Btn
                      type="submit"
                      variant="primary"
                      icon={PaperAirplaneIcon}
                      disabled={!nuevoMensajeTexto.trim() || estado !== 'conectado'}
                      className="shrink-0"
                    >
                      Enviar
                    </UI.Btn>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4 bg-slate-50/30">
                  <div className="w-20 h-20 rounded-3xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shadow-sm">
                    <WhatsAppBrandIcon className="w-10 h-10 text-emerald-600" />
                  </div>
                  <div className="space-y-1.5 max-w-md">
                    <h4 className="text-base font-black text-slate-800 tracking-tight">
                      Bandeja de Atención Médica por WhatsApp
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">
                      Seleccione una conversación del panel lateral izquierdo para ver el historial clínico del paciente, responder en tiempo real o enviar recetas y resultados en PDF.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'conexion' })}
                      className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <QrCodeIcon className="w-4 h-4 text-slate-500" /> Estado de Conexión
                    </button>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: 'difusion' })}
                      className="px-3.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-100 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <MegaphoneIcon className="w-4 h-4 text-indigo-600" /> Iniciar Difusión
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 📱 TAB 2: VINCULACIÓN QR Y CONSOLA DE PRUEBAS */}
        {activeTab === 'conexion' && (
          <div className={styles.gridMain}>
            {/* Tarjeta de Vinculación QR */}
            <UI.Box variant="bordered" className={styles.cardStatus}>
              <div className={styles.cardHeaderWrapper}>
                <h3 className={styles.cardHeaderTitle}>
                  <QrCodeIcon className={styles.cardHeaderTitleIcon} /> Vinculación por Código QR
                </h3>
                <p className={styles.cardHeaderSubtitle}>
                  Abra WhatsApp en el teléfono institucional, ingrese a <b>Dispositivos Vinculados</b> y escanee el código:
                </p>
              </div>

              {/* Visor de Código QR */}
              <div className={styles.qrBox}>
                {estado === 'conectado' ? (
                  <div className={styles.qrConnectedWrapper}>
                    <div className={styles.qrConnectedIconWrapper}>
                      <CheckCircleIcon className={styles.qrConnectedIcon} />
                    </div>
                    <div>
                      <span className={styles.qrConnectedTitle}>¡SESIÓN VINCULADA!</span>
                      {infoConexion && (
                        <p className={styles.qrConnectedSubtitle}>
                          {infoConexion.nombre} ({infoConexion.numero})
                        </p>
                      )}
                    </div>
                  </div>
                ) : qrCode ? (
                  <img src={qrCode} alt="Código QR de WhatsApp" className={styles.qrImage} />
                ) : estado === 'inicializando' ? (
                  <div className={styles.qrPlaceholderWrapper}>
                    <ArrowPathIcon className={styles.qrSpinner} />
                    <p className={styles.qrPlaceholderText}>Iniciando navegador y generando QR...</p>
                  </div>
                ) : (
                  <div className={styles.qrPlaceholderWrapper}>
                    {tieneSesionGuardada && infoConexion?.numero ? (
                      <div className="space-y-2.5 p-4 text-center">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black border border-emerald-100 shadow-sm">
                          <CheckCircleIcon className="w-6 h-6" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Dispositivo Guardado en Memoria</p>
                          <h4 className="text-sm font-black text-slate-800">
                            {infoConexion.nombre || 'WhatsApp Clínica'}
                          </h4>
                          <p className="text-xs font-mono font-black text-emerald-600">
                            +{infoConexion.numero}
                          </p>
                        </div>
                        <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                          La sesión y credenciales están guardadas. Haz clic en <b>Reconectar Sesión</b> para activar el bot sin escanear el QR.
                        </p>
                      </div>
                    ) : (
                      <>
                        <QrCodeIcon className={styles.qrPlaceholderIcon} />
                        <p className={styles.qrPlaceholderText}>Presione Conectar para generar QR</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Acciones de Vinculación */}
              <div className={styles.qrActionsWrapper}>
                {estado === 'conectado' ? (
                  <UI.Btn 
                    variant="danger"
                    icon={XCircleIcon}
                    onClick={handleDesconectar} 
                    disabled={loading} 
                    className={styles.btnDisconnectUI}
                  >
                    Desconectar Sesión de WhatsApp
                  </UI.Btn>
                ) : (
                  <UI.Btn 
                    variant="success"
                    icon={tieneSesionGuardada ? ArrowPathIcon : QrCodeIcon}
                    onClick={handleConectar} 
                    disabled={loading || estado === 'inicializando'} 
                    className={styles.btnConnectUI}
                  >
                    {estado === 'inicializando' 
                      ? 'Conectando WhatsApp...' 
                      : tieneSesionGuardada 
                        ? 'Reconectar Sesión Guardada (Sin QR)' 
                        : 'Generar Código QR de Vinculación'}
                  </UI.Btn>
                )}
              </div>
            </UI.Box>

            {/* Consola de Envío de Mensajes de Prueba */}
            <UI.Box variant="bordered" className={styles.cardConsola}>
              <form onSubmit={handleEnviarPrueba} className={styles.testForm}>
                <h3 className={styles.testFormTitle}>
                  <PaperAirplaneIcon className={styles.testFormTitleIcon} /> Enviar Mensaje de Prueba
                </h3>

                <div className={styles.testFormGrid}>
                  <UI.Input
                    label="Número de Celular (10 Dígitos)"
                    value={numeroPrueba}
                    onChange={(e) => dispatch({ type: 'SET_NUMERO_PRUEBA', payload: e.target.value })}
                    placeholder="Ej. 9991234567"
                    className={styles.inputFull}
                  />
                  <UI.Input
                    label="Mensaje a Enviar"
                    value={mensajePrueba}
                    onChange={(e) => dispatch({ type: 'SET_MENSAJE_PRUEBA', payload: e.target.value })}
                    placeholder="Ej. Hola, mensaje de verificación del sistema..."
                    className={styles.inputFull}
                  />
                </div>

                <UI.Btn
                  type="submit"
                  variant="success"
                  icon={PaperAirplaneIcon}
                  disabled={enviando || estado !== 'conectado'}
                  className={styles.btnSendTestUI}
                >
                  Enviar por WhatsApp
                </UI.Btn>
              </form>

              {/* Parámetros Rápidos de Notificación Automática */}
              <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-4">
                <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-2">
                  <BellAlertIcon className="w-4 h-4 text-indigo-600" /> Disparadores Automáticos (Triggers)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={configBot.notificarLlamadoTurno}
                      onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, notificarLlamadoTurno: e.target.checked }) })}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800 block">Aviso de Turno Llamado</span>
                      <span className="text-[11px] text-slate-500">Notifica cuando el médico llama al paciente.</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={configBot.notificarResultadoValidado}
                      onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, notificarResultadoValidado: e.target.checked }) })}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800 block">Envío de Resultados en PDF</span>
                      <span className="text-[11px] text-slate-500">Envía PDF automático al validar estudios.</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={configBot.notificarCitaPaciente !== false}
                      onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, notificarCitaPaciente: e.target.checked }) })}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800 block">Confirmación de Cita al Paciente</span>
                      <span className="text-[11px] text-slate-500">Envía fecha, hora y consultorio por WhatsApp.</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={configBot.notificarCitaDoctor !== false}
                      onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, notificarCitaDoctor: e.target.checked }) })}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800 block">Aviso de Pacientes del Día al Doctor</span>
                      <span className="text-[11px] text-slate-500">Alerta al médico sobre citas de hoy para organizarse.</span>
                    </div>
                  </label>
                </div>
              </div>
            </UI.Box>
          </div>
        )}

        {/* ⚙️ TAB 3: CONFIGURACIÓN DEL BOT IA & MENÚ DE OPCIONES (PERSISTIDO EN MONGODB) */}
        {activeTab === 'configuracion' && (
          <UI.Box variant="bordered" className="p-6 sm:p-8 rounded-[2rem] space-y-8 max-w-5xl mx-auto">
            <form onSubmit={handleGuardarBot} className={styles.botForm}>
              <div className={styles.botHeaderWrapper}>
                <h3 className={styles.botHeaderTitle}>
                  <SparklesIcon className={styles.botHeaderTitleIcon} /> Parámetros del Asistente Virtual & IA
                </h3>
                <label className={styles.botCheckboxLabel}>
                  <input
                    type="checkbox"
                    checked={configBot.botActivo}
                    onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, botActivo: e.target.checked }) })}
                    className={styles.botCheckbox}
                  />
                  <span className={styles.botCheckboxText}>Bot IA Activo</span>
                </label>
              </div>

              <UI.Stack gap={4}>
                <div className={styles.twoColGrid}>
                  <UI.Input
                    label="Nombre Oficial de la Clínica / Laboratorio"
                    value={configBot.nombreClinica}
                    onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, nombreClinica: e.target.value }) })}
                  />
                  <UI.Input
                    label="Minutos de Pausa del Bot en Atención Humana"
                    type="number"
                    value={configBot.tiempoPausaHumanaMinutos || 30}
                    onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, tiempoPausaHumanaMinutos: Number(e.target.value) }) })}
                  />
                </div>

                <UI.Input
                  label="Mensaje de Bienvenida del Bot"
                  value={configBot.mensajeBienvenida || ''}
                  onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, mensajeBienvenida: e.target.value }) })}
                />

                <div className={styles.twoColGrid}>
                  <UI.Input
                    label="Horarios de Atención"
                    value={configBot.horarios}
                    onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, horarios: e.target.value }) })}
                  />
                  <UI.Input
                    label="Ubicación de la Clínica"
                    value={configBot.ubicacion}
                    onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, ubicacion: e.target.value }) })}
                  />
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-indigo-900 flex items-center gap-2">
                        <SparklesIcon className="w-4 h-4 text-indigo-600" /> Motor IA Autónomo (Gemini)
                      </h4>
                      <p className="text-[11px] text-indigo-700/80 font-medium">
                        Responde preguntas en lenguaje natural, analiza dudas y orienta a los pacientes 24/7.
                      </p>
                    </div>
                    <div className="flex items-center gap-6">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                        <input
                          type="checkbox"
                          checked={configBot.iaActiva !== false}
                          onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, iaActiva: e.target.checked }) })}
                          className="w-4 h-4 text-indigo-600 rounded"
                        />
                        <span>IA Conversacional</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                        <input
                          type="checkbox"
                          checked={configBot.agendarCitasConIA !== false}
                          onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, agendarCitasConIA: e.target.checked }) })}
                          className="w-4 h-4 text-indigo-600 rounded"
                        />
                        <span>Auto-Agendar Citas</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <UI.Label variant="small">Instrucciones Personalizadas para la IA (Prompt del Sistema)</UI.Label>
                    <textarea
                      rows={3}
                      placeholder="Ej: Recuerda a los pacientes que los domingos no hay servicio de toma de muestras. Sé siempre muy empático y usa emojis..."
                      value={configBot.promptPersonalizadoIA || ''}
                      onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, promptPersonalizadoIA: e.target.value }) })}
                      className="w-full text-xs font-mono p-3 rounded-xl border border-indigo-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm"
                    />
                  </div>
                </div>

                <div>
                  <UI.Label variant="small">Instrucciones de Ayuno para Análisis Clínicos</UI.Label>
                  <textarea
                    rows={2}
                    value={configBot.instruccionesAyuno}
                    onChange={(e) => dispatch({ type: 'SET_CONFIG_BOT', payload: prev => ({ ...prev, instruccionesAyuno: e.target.value }) })}
                    className={styles.botTextarea}
                  />
                </div>
              </UI.Stack>

              {/* 📋 MENÚ INTERACTIVO DE OPCIONES DE SELECCIÓN */}
              <div className={styles.menuSectionWrapper}>
                <div className={styles.menuHeaderWrapper}>
                  <div>
                    <h4 className={styles.menuTitle}>
                      <QueueListIcon className={styles.menuTitleIcon} /> Opciones del Menú de WhatsApp
                    </h4>
                    <p className={styles.menuSubtitle}>
                      Opciones interactivas que el paciente puede elegir (Citas, Laboratorio, Urgencias, etc.)
                    </p>
                  </div>

                  <UI.Btn
                    type="button"
                    variant="info"
                    size="sm"
                    icon={PlusIcon}
                    onClick={() => dispatch({ type: 'SET_MOSTRAR_FORM_NUEVA_OPCION', payload: (prev) => !prev })}
                  >
                    {mostrarFormNuevaOpcion ? 'Cancelar' : 'Agregar Opción'}
                  </UI.Btn>
                </div>

                {/* Formulario para agregar una nueva opción */}
                {mostrarFormNuevaOpcion && (
                  <UI.Box variant="highlight" className={styles.newOptionModalWrapper}>
                    <h5 className={styles.newOptionHeader}>
                      <PlusIcon className={styles.newOptionHeaderIcon} /> Nueva Opción para el Menú
                    </h5>

                    <div className={styles.twoColGrid}>
                      <UI.Input
                        label="Título de la Opción (con Emoji)"
                        value={nuevaOpcionTitulo}
                        onChange={(e) => dispatch({ type: 'SET_NUEVA_OPCION_TITULO', payload: e.target.value })}
                        placeholder="Ej. 📅 Consulta Médica General"
                      />
                      <UI.Input
                        label="Descripción Corta"
                        value={nuevaOpcionDesc}
                        onChange={(e) => dispatch({ type: 'SET_NUEVA_OPCION_DESC', payload: e.target.value })}
                        placeholder="Ej. Información y agendamiento de citas"
                      />
                    </div>

                    <div>
                      <UI.Label variant="small">Respuesta Automática del Bot</UI.Label>
                      <textarea
                        rows={3}
                        value={nuevaOpcionRespuesta}
                        onChange={(e) => dispatch({ type: 'SET_NUEVA_OPCION_RESPUESTA', payload: e.target.value })}
                        placeholder="Mensaje que enviará el bot cuando el paciente seleccione esta opción..."
                        className={styles.botTextarea}
                      />
                    </div>

                    <div className={styles.newOptionFooter}>
                      <UI.Btn
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleAgregarOpcion}
                      >
                        Guardar en Lista
                      </UI.Btn>
                    </div>
                  </UI.Box>
                )}

                {/* Lista de Opciones */}
                <div className={styles.optionsListGrid}>
                  {(configBot.opcionesMenu || []).map((op, index) => (
                    <div key={op.id || index} className={styles.optionCard}>
                      <div className={styles.optionCardHeader}>
                        <div className={styles.optionLeftCol}>
                          <span className={styles.optionNumberPill}>
                            {index + 1}
                          </span>
                          <div>
                            <span className={styles.optionTitleText}>{op.titulo}</span>
                            {op.descripcion && (
                              <p className={styles.optionDescText}>{op.descripcion}</p>
                            )}
                          </div>
                        </div>

                        <div className={styles.optionActionsWrapper}>
                          <label className={styles.optionToggleActive}>
                            <input
                              type="checkbox"
                              checked={op.activo}
                              onChange={() => handleToggleOpcion(op.id)}
                              className={styles.optionCheckbox}
                            />
                            <span>{op.activo ? 'Activa' : 'Inactiva'}</span>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleEliminarOpcion(op.id)}
                            className={styles.optionDeleteBtn}
                            title="Eliminar opción"
                          >
                            <TrashIcon className={styles.optionDeleteIcon} />
                          </button>
                        </div>
                      </div>

                      <div className={styles.optionResponseBox}>
                        {op.respuesta}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botón de Guardado en BD */}
              <div className={styles.botActionsWrapper}>
                <UI.Btn
                  type="submit"
                  variant="primary"
                  icon={DocumentCheckIcon}
                  className={styles.btnSaveBotUI}
                >
                  Guardar en Base de Datos
                </UI.Btn>
              </div>
            </form>
          </UI.Box>
        )}

        {/* 📢 TAB 4: CAMPAÑAS DE DIFUSIÓN MASIVA (BROADCAST) */}
        {activeTab === 'difusion' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Columna Izquierda: Selección de Audiencia y Parámetros */}
              <div className="lg:col-span-5 space-y-6">
                <UI.Box variant="bordered" className="p-6 rounded-[2rem] space-y-5">
                  <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                    <div className="p-2.5 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                      <UsersIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                        1. Segmento de Audiencia
                      </h3>
                      <p className="text-xs text-slate-400">
                        Seleccione los destinatarios que recibirán el comunicado oficial.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        id: 'pacientes',
                        titulo: '👥 Pacientes Registrados',
                        desc: 'Todos los pacientes activos que cuentan con número telefónico registrado.',
                        badge: 'Recomendado para Promociones'
                      },
                      {
                        id: 'medicos',
                        titulo: '👨‍⚕️ Médicos Especialistas',
                        desc: 'Todos los médicos activos en el catálogo institucional.',
                        badge: 'Avisos y Circulares'
                      },
                      {
                        id: 'todos',
                        titulo: '🌐 Audiencia Global (Pacientes y Médicos)',
                        desc: 'Envío general a todos los contactos registrados en la base de datos.',
                        badge: 'Comunicados Institucionales'
                      }
                    ].map((aud) => {
                      const isSelected = audienciaDifusion === aud.id;
                      return (
                        <div
                          key={aud.id}
                          onClick={() => dispatch({ type: 'SET_AUDIENCIA_DIFUSION', payload: aud.id })}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-indigo-50/60 border-indigo-500 shadow-md shadow-indigo-100 ring-2 ring-indigo-500/20'
                              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-800">
                              {aud.titulo}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {aud.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                            {aud.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tarjeta Informativa de Etiquetas y Anti-Spam */}
                  <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
                      <ExclamationTriangleIcon className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Salvaguarda Anti-Spam Inteligente</span>
                    </div>
                    <p className="text-[11px] text-amber-700 leading-relaxed">
                      Para evitar bloqueos temporales de Meta/WhatsApp, los envíos se procesan secuencialmente con pausas de <b>2.5 segundos</b>. Podrá monitorear el progreso en tiempo real.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 space-y-1.5">
                    <span className="text-xs font-black text-indigo-900 flex items-center gap-1.5">
                      <SparklesIcon className="w-3.5 h-3.5 text-indigo-600" /> Etiqueta Dinámica:
                    </span>
                    <p className="text-[11px] text-indigo-800 leading-relaxed">
                      Utilice <code className="bg-indigo-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono font-bold">{"{nombre}"}</code> en su mensaje. El sistema reemplazará automáticamente la etiqueta con el nombre real de cada persona.
                    </p>
                  </div>
                </UI.Box>
              </div>

              {/* Columna Derecha: Redactor de Mensaje y Vista Previa */}
              <div className="lg:col-span-7 space-y-6">
                <UI.Box variant="bordered" className="p-6 rounded-[2rem] space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                        <MegaphoneIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                          2. Contenido del Mensaje
                        </h3>
                        <p className="text-xs text-slate-400">
                          Redacte el comunicado oficial para la audiencia.
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-slate-400">
                      {mensajeDifusion.length} caracteres
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Texto del Comunicado (con formato WhatsApp *negrita*, _cursiva_):
                    </label>
                    <textarea
                      rows={5}
                      value={mensajeDifusion}
                      onChange={(e) => dispatch({ type: 'SET_MENSAJE_DIFUSION', payload: e.target.value })}
                      placeholder="Escriba su mensaje aquí... Use {nombre} para personalizar."
                      className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-xs font-medium text-slate-800 transition-all shadow-inner leading-relaxed resize-none"
                    />
                  </div>

                  {/* Vista Previa en Vivo estilo Burbuja de WhatsApp */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">
                      Vista previa de cómo lo recibirá el destinatario:
                    </span>
                    <div className="p-4 rounded-2xl bg-slate-100/80 border border-slate-200">
                      <div className="max-w-[85%] bg-white p-3.5 rounded-2xl rounded-tl-sm border border-slate-200 shadow-sm space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 pb-1 border-b border-slate-100">
                          <span className="font-bold text-emerald-700">🏥 {configBot?.nombreClinica || 'Clínica & Laboratorio'}</span>
                          <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                          {mensajeDifusion.replace(/{nombre}/gi, 'María González')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Barra de Progreso en Vivo con Socket.io */}
                  {progresoDifusion && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-700 flex items-center gap-2">
                          {progresoDifusion.completado ? (
                            <>
                              <CheckBadgeIcon className="w-4 h-4 text-emerald-600" />
                              <span className="text-emerald-700 font-bold">Campaña Completada Exitosamente</span>
                            </>
                          ) : (
                            <>
                              <ArrowPathIcon className="w-4 h-4 text-indigo-600 animate-spin" />
                              <span>Transmitiendo en tiempo real...</span>
                            </>
                          )}
                        </span>
                        <span className="text-xs font-black font-mono text-indigo-600">
                          {progresoDifusion.porcentaje || 0}%
                        </span>
                      </div>

                      {/* Barra de Progreso visual */}
                      <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-600 h-full rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${progresoDifusion.porcentaje || 0}%` }}
                        />
                      </div>

                      {/* Métricas de Envío */}
                      <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                          <span className="block text-[10px] font-bold text-emerald-600 uppercase">Enviados</span>
                          <span className="text-sm font-black text-emerald-700 font-mono">{progresoDifusion.enviados || 0}</span>
                        </div>
                        <div className="p-2 rounded-xl bg-rose-50 border border-rose-100">
                          <span className="block text-[10px] font-bold text-rose-600 uppercase">Fallidos</span>
                          <span className="text-sm font-black text-rose-700 font-mono">{progresoDifusion.fallidos || 0}</span>
                        </div>
                        <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-100">
                          <span className="block text-[10px] font-bold text-indigo-600 uppercase">Total</span>
                          <span className="text-sm font-black text-indigo-700 font-mono">{progresoDifusion.total || 0}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Botón de Envío */}
                  <div className="pt-2">
                    <UI.Btn
                      variant="primary"
                      icon={MegaphoneIcon}
                      onClick={handleEnviarDifusion}
                      disabled={enviandoDifusion || estado !== 'conectado' || !mensajeDifusion.trim()}
                      className="w-full py-3.5 text-xs font-black tracking-wider uppercase shadow-lg shadow-indigo-600/20"
                    >
                      {enviandoDifusion ? 'Enviando Difusión en Segundo Plano...' : 'Iniciar Transmisión Masiva'}
                    </UI.Btn>
                  </div>
                </UI.Box>
              </div>
            </div>
          </div>
        )}
      </div>
    </UI.Shell>
  );
}
