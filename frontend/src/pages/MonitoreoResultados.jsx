import { 
  ArrowPathIcon, 
  ArrowsUpDownIcon, 
  ChartBarIcon, 
  CheckCircleIcon, 
  ChevronDownIcon, 
  ChevronUpIcon, 
  ClockIcon, 
  ExclamationTriangleIcon, 
  FolderIcon, 
  SparklesIcon,
  BeakerIcon,
  MagnifyingGlassIcon,
  CpuChipIcon,
  SignalIcon,
  ShieldCheckIcon,
  EyeIcon,
  PlayIcon,
  PlusIcon,
  ComputerDesktopIcon,
  ArrowTopRightOnSquareIcon,
  FunnelIcon,
  XMarkIcon,
  GlobeAltIcon,
  WifiIcon,
  ServerStackIcon,
  ClipboardDocumentCheckIcon,
  CheckIcon,
  CommandLineIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { io } from 'socket.io-client';
import axiosInstance from '@/api/axiosInstance';
import { 
  importarHL7, 
  listarResultados, 
  validarResultado, 
  vistaPreviaPDF,
  obtenerEquiposDetectados,
  obtenerInfoServidor,
  escanearRedLAN,
  probarConexionEquipo,
  conectarEquipo,
  desconectarEquipo,
  listarProcesosActivos
} from '@/api/resultados';
import VistaPreviaModal from '@/components/VistaPreviaModal';
import ExtractionModal from '@/components/ui/ExtractionModal';
import HL7RawViewerModal from '@/components/ui/HL7RawViewerModal';
import HistorialPacienteModal from '@/components/ui/HistorialPacienteModal';
import MachineMonitorModal from '@/components/ui/MachineMonitorModal';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';

const nuevoEquipoSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre del equipo es obligatorio'),
  fabricante: z.string().optional().default('Mindray Medical'),
  area: z.string().optional().default('Hematología Automatizada'),
  ip: z.string().trim().min(1, 'La dirección IP del analizador es obligatoria'),
  puerto: z
    .union([z.number(), z.string()])
    .refine((v) => !isNaN(Number(v)) && Number(v) >= 1 && Number(v) <= 65535, 'Puerto TCP inválido (1-65535)'),
  protocolo: z.string().optional().default('HL7 v2.5 / MLLP')
});

const defaultEquipoValues = {
  nombre: '',
  fabricante: 'Mindray Medical',
  area: 'Hematología Automatizada',
  ip: '',
  puerto: 2575,
  protocolo: 'HL7 v2.5 / MLLP'
};

// Analizadores clínicos predeterminados para inicialización rápida / demostración
const ANALIZADORES_DEMO = [
  {
    id: 'EQ-MINDRAY-BC5000',
    nombre: 'Mindray BC-5000',
    fabricante: 'Mindray Medical',
    area: 'Hematología Automatizada (5-Partes)',
    tipoConexion: 'Ethernet LAN (192.168.1.120)',
    puertoOIp: '192.168.1.120:2575',
    protocolo: 'HL7 v2.5 / MLLP',
    estado: 'online',
    icon: '🩸'
  },
  {
    id: 'EQ-COBAS-C311',
    nombre: 'Roche Cobas c311',
    fabricante: 'Roche Diagnostics',
    area: 'Química Clínica & Enzimática',
    tipoConexion: 'Serie RS-232 (COM3)',
    puertoOIp: 'COM3 (9600-8-N-1)',
    protocolo: 'ASTM 1381 / E1394',
    estado: 'online',
    icon: '🧪'
  },
  {
    id: 'EQ-SYSMEX-XN550',
    nombre: 'Sysmex XN-550',
    fabricante: 'Sysmex Corporation',
    area: 'Hematimetría & Reticulocitos',
    tipoConexion: 'Ethernet LAN (192.168.1.145)',
    puertoOIp: '192.168.1.145:2575',
    protocolo: 'HL7 v2.4 / TCP',
    estado: 'online',
    icon: '🔬'
  }
];

export default function MonitoreoResultados() {
  const navigate = useNavigate();

  // Estados de datos
  const [resultados, setResultados] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [procesos, setProcesos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingEquipos, setLoadingEquipos] = useState(false);

  // Paginación y búsqueda
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("todos"); // 'todos' | 'pendientes' | 'validados' | 'criticos'
  const itemsPerPage = 8;

  // Modales
  const [isExtractionModalOpen, setIsExtractionModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isMachineMonitorOpen, setIsMachineMonitorOpen] = useState(false);
  const [selectedPaciente, setSelectedPaciente] = useState('');
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [selectedResultado, setSelectedResultado] = useState(null);
  const [isRawModalOpen, setIsRawModalOpen] = useState(false);

  // Estados de Detección de Red y Configuración LIS
  const [serverInfo, setServerInfo] = useState(null);
  const [copiedIp, setCopiedIp] = useState(false);
  const [isScanningNetwork, setIsScanningNetwork] = useState(false);
  const [dispositivosDescubiertos, setDispositivosDescubiertos] = useState([]);
  const [showDispositivosModal, setShowDispositivosModal] = useState(false);

  // Modal para Conectar Analizador por IP / Socket TCP validado con React Hook Form + Zod
  const [isAddEquipoModalOpen, setIsAddEquipoModalOpen] = useState(false);
  const [testingSocket, setTestingSocket] = useState(false);
  const [socketTestResult, setSocketTestResult] = useState(null);
  const {
    register: registerEquipo,
    handleSubmit: handleSubmitEquipo,
    setValue: setValueEquipo,
    getValues: getValuesEquipo,
    watch: watchEquipo,
    reset: resetEquipo,
    formState: { errors: errorsEquipo }
  } = useForm({
    resolver: zodResolver(nuevoEquipoSchema),
    defaultValues: defaultEquipoValues
  });

  const ipEquipoActual = watchEquipo('ip');

  // Cargar Resultados de Laboratorio
  const cargarResultados = async () => {
    setLoading(true);
    try {
      const response = await listarResultados();
      setResultados(response.data || []);
    } catch (error) {
      console.error('Error al cargar resultados:', error);
      toast.error('Error al conectar con el servidor de resultados');
    } finally {
      setLoading(false);
    }
  };

  // Cargar Información de Red del Servidor LIS
  const cargarInfoServidorData = async () => {
    try {
      const res = await obtenerInfoServidor();
      if (res.data?.success) {
        setServerInfo(res.data.data);
      }
    } catch (err) {
      console.warn('No se pudo obtener info de red del servidor:', err);
    }
  };

  // Cargar Equipos / Analizadores Detectados
  const cargarEquipos = async () => {
    setLoadingEquipos(true);
    try {
      const res = await obtenerEquiposDetectados();
      const lista = res.data?.data || [];
      setEquipos(lista.length > 0 ? lista : ANALIZADORES_DEMO);
    } catch (error) {
      console.warn('Usando analizadores clínicos predeterminados:', error);
      setEquipos(ANALIZADORES_DEMO);
    } finally {
      setLoadingEquipos(false);
    }
  };

  // Cargar Procesos Activos en Analizadores
  const cargarProcesos = async () => {
    try {
      const res = await listarProcesosActivos();
      setProcesos(res.data || []);
    } catch (error) {
      console.error('Error al cargar procesos activos:', error);
    }
  };

  // Conexión WebSockets y Escucha en Tiempo Real
  useEffect(() => {
    cargarResultados();
    cargarEquipos();
    cargarProcesos();
    cargarInfoServidorData();

    const defaultApiHost = `${window.location.protocol}//${window.location.hostname}:3000`;
    const socket = io((import.meta.env.VITE_API_URL || defaultApiHost).replace(/\/api$/, ''), {
      auth: { token: localStorage.getItem('token') },
      transports: ['polling', 'websocket'],
      withCredentials: true,
      reconnection: true
    });

    const onConnectError = () => {
      // Silencioso ante reconexiones
    };

    const onNuevoResultado = (data) => {
      const typeStr = data.isSimulated ? '📦 [SIMULACIÓN]' : '📡 [ANALIZADOR LIS]';
      toast.info(`${typeStr} Resultados de ${data.paciente || data.folioOrden} recibidos`, {
        position: "top-right",
        autoClose: 3500
      });
      
      if (data.resultado) {
        setResultados(prev => [data.resultado, ...prev]);
      } else {
        cargarResultados();
      }
      cargarProcesos();
    };

    const onMaquinasDetectadas = (lista) => {
      if (Array.isArray(lista) && lista.length > 0) {
        setEquipos(lista);
      }
    };

    const onMaquinaConectada = (nuevaMaquina) => {
      toast.success(`🔌 Analizador en línea: ${nuevaMaquina.nombre}`);
      setEquipos(prev => {
        const existe = prev.some(m => m.id === nuevaMaquina.id);
        return existe ? prev.map(m => m.id === nuevaMaquina.id ? nuevaMaquina : m) : [nuevaMaquina, ...prev];
      });
    };

    const onMaquinaDesconectada = (data) => {
      toast.warning(`⚠️ Analizador desconectado: ${data.nombre || data.id}`);
      setEquipos(prev => prev.filter(m => m.id !== data.id));
    };

    const onProcesoInicio = (proc) => {
      setProcesos(prev => [proc, ...prev.filter(p => p._id !== proc._id)]);
    };

    const onProcesoUpdate = (procActualizado) => {
      setProcesos(prev => prev.map(p => p._id === procActualizado._id ? procActualizado : p));
    };

    socket.on('connect_error', onConnectError);
    socket.on('laboratorio:nuevo_resultado', onNuevoResultado);
    socket.on('maquinas:detectadas', onMaquinasDetectadas);
    socket.on('maquina:conectada', onMaquinaConectada);
    socket.on('maquina:desconectada', onMaquinaDesconectada);
    socket.on('laboratorio:proceso_inicio', onProcesoInicio);
    socket.on('laboratorio:proceso_update', onProcesoUpdate);

    return () => {
      socket.off('connect_error', onConnectError);
      socket.off('laboratorio:nuevo_resultado', onNuevoResultado);
      socket.off('maquinas:detectadas', onMaquinasDetectadas);
      socket.off('maquina:conectada', onMaquinaConectada);
      socket.off('maquina:desconectada', onMaquinaDesconectada);
      socket.off('laboratorio:proceso_inicio', onProcesoInicio);
      socket.off('laboratorio:proceso_update', onProcesoUpdate);
      socket.disconnect();
    };
  }, []);

  // Validación clínica de resultado
  const handleValidar = async (id) => {
    try {
      await validarResultado(id);
      toast.success('Resultado validado y firmado clínicamente');
      cargarResultados();
    } catch (error) {
      toast.error('No se pudo validar el resultado');
    }
  };

  // Guardar resultados extraídos por IA
  const handleExtractionComplete = async (extractedResults) => {
    try {
      await axiosInstance.post('/resultados/maquina', {
        folioOrden: "MANUAL-" + Date.now().toString().slice(-4),
        idMaquina: "EXTRACCION_MANUAL",
        resultados: extractedResults,
        pacienteNombre: "Ingreso Asistido por IA",
        rawOutput: "Extracción automática mediante modelo de lenguaje"
      }, {
        headers: {
          'x-api-key': 'DEV_SECRET_TOKEN'
        }
      });
      
      toast.success('Resultados extraídos y guardados como pendientes');
      cargarResultados();
    } catch (error) {
      console.error('Error saving extracted results:', error);
      toast.error('Error al guardar los resultados extraídos');
    }
  };

  // Abrir historial de paciente
  const openHistory = (paciente) => {
    setSelectedPaciente(paciente);
    setIsHistoryModalOpen(true);
  };

  // Ver PDF
  const handleVerPDF = async (resultado) => {
    try {
      const response = await vistaPreviaPDF(resultado._id);
      const url = URL.createObjectURL(response.data);
      setPdfUrl(url);
      setReportTitle(`Resultado ${resultado.folioOrden} - ${resultado.paciente}`);
      setIsPreviewModalOpen(true);
    } catch (error) {
      console.error('Error al cargar PDF:', error);
      toast.error('No se pudo generar la vista previa del PDF');
    }
  };

  // Ver trama HL7 Raw
  const handleVerRaw = (resultado) => {
    setSelectedResultado(resultado);
    setIsRawModalOpen(true);
  };

  // Simular envío de trama HL7 de analizador
  const handleSimulateHL7 = async (maquinaNombre = 'MINDRAY-BC5000') => {
    const testData = [
      { code: 'GLU', name: 'Glucosa en Suero', unit: 'mg/dL', low: 70, high: 100 },
      { code: 'COL', name: 'Colesterol Total', unit: 'mg/dL', low: 120, high: 200 },
      { code: 'HB', name: 'Hemoglobina', unit: 'g/dL', low: 12, high: 16 },
      { code: 'PLT', name: 'Plaquetas', unit: '/µL', low: 150, high: 450 },
      { code: 'TRIG', name: 'Triglicéridos', unit: 'mg/dL', low: 40, high: 150 },
      { code: 'CREA', name: 'Creatinina Sérica', unit: 'mg/dL', low: 0.7, high: 1.3 },
      { code: 'LEUC', name: 'Leucocitos Totales', unit: 'x10³/µL', low: 4.5, high: 11.0 }
    ];

    const randomCount = Math.floor(Math.random() * 3) + 3;
    const shuffled = [...testData].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, randomCount);

    const generatedResults = selected.map(item => {
      const isPanic = Math.random() < 0.25; // 25% chance de valor pánico para testear
      const isOut = isPanic || Math.random() > 0.5;
      let val;
      if (isPanic) {
        // Generar valor de riesgo vital
        val = item.code === 'GLU' ? 440 : (item.code === 'HB' ? 6.2 : item.high * 1.8);
      } else if (isOut) {
        val = Math.random() > 0.5 ? (item.high + Math.floor(Math.random() * 35)) : Math.max(1, item.low - Math.floor(Math.random() * 15));
      } else {
        val = item.low + Math.floor(Math.random() * (item.high - item.low));
      }

      let flag = 'N';
      if (isPanic) flag = 'PANIC';
      else if (val > item.high) flag = 'H';
      else if (val < item.low) flag = 'L';

      return {
        codigo: item.code,
        nombre: item.name,
        valor: val.toString(),
        unidad: item.unit,
        rangosReferencia: `${item.low} - ${item.high}`,
        flag
      };
    });

    const nombresPacientes = ['CARLOS MENDOZA', 'VALERIA RÍOS', 'ROBERTO SOTO', 'MARIANA GUZMÁN', 'FERNANDO ALARCÓN'];
    const pacienteAleatorio = nombresPacientes[Math.floor(Math.random() * nombresPacientes.length)];
    const idOrden = `ORD-${Date.now().toString().slice(-5)}`;

    const mockHL7 = `MSH|^~\\&|${maquinaNombre}|LAB_CENTRAL|LIS_SERVER|HOSPITAL|${new Date().toISOString().replace(/[-T:\.Z]/g, '').slice(0, 14)}||ORU^R01|MSG${Date.now()}|P|2.5
PID|1||P${Math.floor(Math.random()*8999+1000)}||${pacienteAleatorio.replace(' ', '^')}||M
OBR|1|${idOrden}|LAB${Date.now().toString().slice(-4)}|PERFIL_ANALIZADOR^PERFIL METABÓLICO COMPLETO|||${new Date().toISOString().replace(/[-T:\.Z]/g, '').slice(0, 14)}
${generatedResults.map((r, i) => `OBX|${i+1}|NM|${r.codigo}^${r.nombre}||${r.valor}|${r.unidad}|${r.rangosReferencia}|${r.flag}|||F`).join('\n')}`;

    try {
      await importarHL7(mockHL7);
      toast.success(`Trama HL7 enviada desde ${maquinaNombre} para orden ${idOrden}`);
      cargarResultados();
    } catch (error) {
      console.error('Error al simular HL7:', error);
      toast.error('Error al enviar la simulación del analizador');
    }
  };

  // Registrar un analizador clínico en el servicio backend
  const handleRegistrarDemoEquipo = async (item) => {
    try {
      await conectarEquipo(item);
      toast.success(`Analizador ${item.nombre} registrado en el bus LIS`);
      cargarEquipos();
    } catch (error) {
      console.error('Error al registrar equipo:', error);
      toast.error('Error al registrar analizador');
    }
  };

  // Desconectar analizador
  const handleDesconectarEquipo = async (id, nombre) => {
    try {
      await desconectarEquipo(id);
      toast.info(`Analizador ${nombre || id} desconectado`);
      setEquipos(prev => prev.filter(e => e.id !== id));
    } catch (error) {
      console.error('Error al desconectar:', error);
      setEquipos(prev => prev.filter(e => e.id !== id));
    }
  };

  // Copiar IP y Puerto de escucha del Servidor LIS
  const handleCopiarIpServidor = () => {
    const ip = serverInfo?.ipPrincipal || window.location.hostname;
    const puerto = serverInfo?.puertoHL7 || 2575;
    const hostStr = `${ip}:${puerto}`;
    navigator.clipboard.writeText(hostStr);
    setCopiedIp(true);
    toast.success(`Copiado al portapapeles: ${hostStr}`);
    setTimeout(() => setCopiedIp(false), 3000);
  };

  // Escaneo activo de la subred local (ARP + puertos clínicos)
  const handleEscanearRed = async () => {
    setIsScanningNetwork(true);
    try {
      toast.info('Escaneando subred LAN (ARP + puertos clínicos)...', { autoClose: 2000 });
      const res = await escanearRedLAN();
      if (res.data?.success) {
        const lista = res.data.dispositivos || [];
        setDispositivosDescubiertos(lista);
        await cargarEquipos();
        const equiposDetectados = lista.filter(d => d.esAnalizador);
        if (equiposDetectados.length > 0) {
          toast.success(`¡Se detectaron ${equiposDetectados.length} analizador(es) con puertos abiertos!`);
        } else {
          toast.info(`Escaneo finalizado: ${lista.length} host(s) en subred descubiertos.`);
        }
        setShowDispositivosModal(true);
      }
    } catch (error) {
      console.error('Error al escanear red:', error);
      toast.error('Error al escanear la red local');
    } finally {
      setIsScanningNetwork(false);
    }
  };

  // Probar socket TCP contra la IP del analizador
  const handleProbarSocket = async () => {
    const currentEquipo = getValuesEquipo();
    if (!currentEquipo.ip || !String(currentEquipo.ip).trim()) {
      toast.warning('Ingresa la dirección IP del analizador');
      return;
    }
    setTestingSocket(true);
    setSocketTestResult(null);
    try {
      const res = await probarConexionEquipo({
        ...currentEquipo,
        ip: String(currentEquipo.ip).trim(),
        puerto: Number(currentEquipo.puerto) || 2575
      });
      if (res.data?.success) {
        setSocketTestResult(res.data.data);
        if (res.data.data?.socketAbierto) {
          toast.success('¡Conexión TCP verificada con éxito con el analizador!');
        } else {
          toast.warning('El puerto no respondió de inmediato, pero el equipo ha sido registrado.');
        }
        await cargarEquipos();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'No se pudo contactar el analizador');
    } finally {
      setTestingSocket(false);
    }
  };

  // Guardar nuevo analizador vinculado validado con Zod
  const onGuardarNuevoEquipo = async (data) => {
    setTestingSocket(true);
    try {
      const res = await probarConexionEquipo({
        ...data,
        ip: data.ip.trim(),
        puerto: Number(data.puerto)
      });
      if (res.data?.success) {
        toast.success(`Analizador ${data.nombre} vinculado al LIS`);
        await cargarEquipos();
        setIsAddEquipoModalOpen(false);
        resetEquipo(defaultEquipoValues);
        setSocketTestResult(null);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al conectar analizador');
    } finally {
      setTestingSocket(false);
    }
  };

  // Conectar un dispositivo encontrado en el escaneo ARP
  const handleConectarDispositivoDescubierto = async (dispositivo) => {
    try {
      const puerto = dispositivo.puertosAbiertos?.[0] || 2575;
      await probarConexionEquipo({
        ip: dispositivo.ip,
        puerto,
        nombre: dispositivo.sugerenciaNombre,
        fabricante: dispositivo.tipoDetectado,
        area: 'Laboratorio Clínico',
        protocolo: dispositivo.protocolo
      });
      toast.success(`Analizador en ${dispositivo.ip} vinculado con éxito`);
      await cargarEquipos();
    } catch (err) {
      toast.error('Error al vincular el dispositivo');
    }
  };

  // -------------------------------------------------------------
  // 📊 CÁLCULO DE MÉTRICAS KPI EN TIEMPO REAL
  // -------------------------------------------------------------
  const metrics = useMemo(() => {
    const totalResultados = resultados.length;
    const validados = resultados.filter(r => r.estadoValidacion === 'validado' || r.estado === 'VALIDADO').length;
    const pendientes = resultados.filter(r => r.estadoValidacion !== 'validado' && r.estado !== 'VALIDADO').length;
    const tasaValidacion = totalResultados > 0 ? Math.round((validados / totalResultados) * 100) : 100;

    // Conteo de resultados críticos / valores de pánico o fuera de rango
    const criticos = resultados.filter(r => {
      if (r.estado === 'ALERTA_CRITICA') return true;
      return r.resultados?.some(item => item.flag === 'PANIC' || item.flag === 'H' || item.flag === 'L');
    }).length;

    // Equipos online
    const totalEquipos = equipos.length;
    const equiposOnline = equipos.filter(e => e.estado === 'online' || !e.estado).length;

    // Muestras en proceso activo
    const procesosActivos = procesos.filter(p => p.estado === 'INICIADO' || p.estado === 'ANALIZANDO').length;

    return {
      totalResultados,
      validados,
      pendientes,
      tasaValidacion,
      criticos,
      totalEquipos,
      equiposOnline,
      procesosActivos
    };
  }, [resultados, equipos, procesos]);

  // -------------------------------------------------------------
  // 🔍 FILTRADO Y ORDENACIÓN DE RESULTADOS
  // -------------------------------------------------------------
  const { items: sortedResultados, requestSort, sortConfig } = useSortableData(resultados);

  const filteredResultados = useMemo(() => {
    return sortedResultados.filter(r => {
      // Filtro de búsqueda por texto
      const matchText = 
        r.paciente?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.folioOrden?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.idMaquina?.toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchText) return false;

      // Filtro de estado
      if (activeFilter === 'pendientes') {
        return r.estadoValidacion !== 'validado' && r.estado !== 'VALIDADO';
      }
      if (activeFilter === 'validados') {
        return r.estadoValidacion === 'validado' || r.estado === 'VALIDADO';
      }
      if (activeFilter === 'criticos') {
        return r.estado === 'ALERTA_CRITICA' || r.resultados?.some(item => item.flag === 'PANIC' || item.flag === 'H' || item.flag === 'L');
      }

      return true; // 'todos'
    });
  }, [sortedResultados, searchTerm, activeFilter]);

  const totalPages = Math.ceil(filteredResultados.length / itemsPerPage);
  const currentFilas = filteredResultados.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getSortIcon = (field) => {
    if (sortConfig.key !== field) return <ArrowsUpDownIcon className="w-3 h-3 text-slate-300 ml-1 inline opacity-0 group-hover:opacity-100 transition-opacity" />;
    return sortConfig.direction === 'ascending' 
      ? <ChevronUpIcon className="w-3 h-3 text-indigo-600 ml-1 inline" /> 
      : <ChevronDownIcon className="w-3 h-3 text-indigo-600 ml-1 inline" />;
  };

  return (
    <UI.Shell
      title="Monitoreo de Equipos & LIS"
      subtitle="Supervisión en tiempo real de analizadores clínicos, tramas HL7 / ASTM y validación"
      icon={ChartBarIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <UI.Btn 
            variant="secondary" 
            icon={ArrowTopRightOnSquareIcon} 
            onClick={() => navigate('/laboratorio')}
            title="Ir al Catálogo y Reportes de Laboratorio"
          >
            Catálogo & Reportes
          </UI.Btn>
          <UI.Btn 
            variant="secondary" 
            icon={ComputerDesktopIcon} 
            onClick={() => setIsMachineMonitorOpen(true)}
            className="!bg-slate-900 !text-white hover:!bg-slate-800"
            title="Abrir monitor de procesos en vivo"
          >
            Monitor de Procesos ({metrics.procesosActivos})
          </UI.Btn>
          <UI.Btn 
            variant="secondary" 
            icon={BeakerIcon} 
            onClick={() => handleSimulateHL7()}
            title="Inyectar muestra simulada mediante protocolo HL7"
          >
            Simular HL7
          </UI.Btn>
          <UI.Btn 
            variant="primary" 
            icon={SparklesIcon} 
            onClick={() => setIsExtractionModalOpen(true)}
            title="Extraer resultados desde texto libre con IA"
          >
            Extracción IA
          </UI.Btn>
        </div>
      }
    >
      <div className="space-y-6">

        {/* ========================================================================= */}
        {/* 📊 1. DASHBOARD VISUAL DE MÉTRICAS KPI EN TIEMPO REAL                       */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Tarjeta 1: Analizadores Conectados */}
          <Motion.div 
            whileHover={{ y: -3 }}
            className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600">
                <CpuChipIcon className="w-6 h-6" />
              </div>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-600 border border-emerald-100">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {metrics.equiposOnline} ONLINE
              </span>
            </div>
            <div className="mt-4">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-800 font-mono">
                  {loadingEquipos ? '...' : metrics.equiposOnline}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  / {metrics.totalEquipos} analizadores
                </span>
              </div>
              <span className="text-xs font-bold text-slate-600 mt-1 block">
                Analizadores LIS Conectados
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                TCP:2575 (HL7) • Puertos Serie ASTM
              </p>
            </div>
          </Motion.div>

          {/* Tarjeta 2: Muestras en Proceso Activo */}
          <Motion.div 
            whileHover={{ y: -3 }}
            onClick={() => setIsMachineMonitorOpen(true)}
            className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-blue-50 text-blue-600 group-hover:scale-105 transition-transform">
                <ClockIcon className="w-6 h-6" />
              </div>
              {metrics.procesosActivos > 0 ? (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-blue-50 text-blue-600 border border-blue-100 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
                  ANALIZANDO
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-slate-50 text-slate-400 border border-slate-100">
                  EN ESPERA
                </span>
              )}
            </div>
            <div className="mt-4">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-800 font-mono">
                  {metrics.procesosActivos}
                </span>
                <span className="text-xs font-bold text-slate-400">muestras vivas</span>
              </div>
              <span className="text-xs font-bold text-slate-600 mt-1 block">
                Corridas en Proceso
              </span>
              <p className="text-[11px] text-blue-600 font-medium mt-0.5 group-hover:underline">
                {metrics.procesosActivos > 0 ? 'Ver progreso en tiempo real ➔' : 'Sin muestras activas'}
              </p>
            </div>
          </Motion.div>

          {/* Tarjeta 3: Tasa de Validación Clínica */}
          <Motion.div 
            whileHover={{ y: -3 }}
            onClick={() => setActiveFilter(activeFilter === 'validados' ? 'todos' : 'validados')}
            className={`bg-white p-5 rounded-3xl border shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer ${
              activeFilter === 'validados' ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-slate-100'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
                <ShieldCheckIcon className="w-6 h-6" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                {metrics.validados} Validados
              </span>
            </div>
            <div className="mt-4">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-800 font-mono">
                  {loading ? '...' : `${metrics.tasaValidacion}%`}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  ({metrics.pendientes} pendientes)
                </span>
              </div>
              {/* Barra de progreso de validación */}
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${metrics.tasaValidacion}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-600 mt-1.5 block">
                Tasa de Validación Clínica
              </span>
            </div>
          </Motion.div>

          {/* Tarjeta 4: Alertas de Valores Críticos / Pánico */}
          <Motion.div 
            whileHover={{ y: -3 }}
            onClick={() => setActiveFilter(activeFilter === 'criticos' ? 'todos' : 'criticos')}
            className={`bg-white p-5 rounded-3xl border shadow-sm hover:shadow-md transition-all flex flex-col justify-between cursor-pointer ${
              activeFilter === 'criticos' ? 'border-rose-300 ring-2 ring-rose-100' : 'border-slate-100'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-rose-50 text-rose-600">
                <ExclamationTriangleIcon className="w-6 h-6" />
              </div>
              {metrics.criticos > 0 ? (
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-50 text-rose-600 border border-rose-200 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  REQUIERE ACCIÓN
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-slate-50 text-slate-400 border border-slate-100">
                  0 CRÍTICOS
                </span>
              )}
            </div>
            <div className="mt-4">
              <div className="flex items-baseline gap-2">
                <span className={`text-3xl font-black font-mono ${metrics.criticos > 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                  {metrics.criticos}
                </span>
                <span className="text-xs font-bold text-slate-400">valores de riesgo</span>
              </div>
              <span className="text-xs font-bold text-slate-600 mt-1 block">
                Alertas de Riesgo Vital / Pánico
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {metrics.criticos > 0 ? 'Clic para filtrar órdenes críticas' : 'Todos los parámetros en rango'}
              </p>
            </div>
          </Motion.div>

        </div>

        {/* ========================================================================= */}
        {/* 🔬 2. CARRUSEL / DOCK DE ESTADO DE ANALIZADORES EN VIVO                   */}
        {/* ========================================================================= */}
        {/* ========================================================================= */}
        {/* 🔬 2. CARRUSEL / DOCK DE ESTADO DE ANALIZADORES EN VIVO                   */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-5">
          {/* Banner de Conexión del Servidor LIS (IP y Puerto de escucha de la máquina) */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 border border-slate-800 shadow-inner">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 shrink-0">
                <ServerStackIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-300">
                    Servidor LIS de Laboratorio Activo
                  </span>
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    ESCUCHANDO TCP
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Configure esta dirección IP y puerto en la pantalla de su analizador (Mindray, Sysmex, Cobas) para transmisión automática:
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
              <div className="px-3 py-1.5 rounded-xl bg-black/40 border border-indigo-500/30 flex items-center gap-2">
                <GlobeAltIcon className="w-4 h-4 text-indigo-400" />
                <span className="font-mono font-bold text-xs text-indigo-200">
                  {serverInfo?.ipPrincipal || window.location.hostname}:{serverInfo?.puertoHL7 || 2575}
                </span>
                <span className="text-[10px] font-bold text-slate-400 border-l border-slate-700 pl-2">
                  HL7 MLLP
                </span>
              </div>
              <button
                onClick={handleCopiarIpServidor}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
                title="Copiar IP y Puerto para configurar en el analizador"
              >
                {copiedIp ? (
                  <>
                    <CheckIcon className="w-4 h-4 text-emerald-300" />
                    <span>¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <ClipboardDocumentCheckIcon className="w-4 h-4" />
                    <span>Copiar IP:Puerto</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Cabecera del Dock de Analizadores */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                <SignalIcon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-800 tracking-wide flex items-center gap-2">
                  Analizadores Clínicos & Hardware LIS en Vivo
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                    {equipos.length} Conectados
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Detección USB Serial (RS-232) y sockets TCP/MLLP en tiempo real
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleEscanearRed}
                disabled={isScanningNetwork}
                className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/60 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                title="Escanear la red local LAN para descubrir analizadores conectados"
              >
                <WifiIcon className={`w-4 h-4 ${isScanningNetwork ? 'animate-spin' : ''}`} />
                <span>{isScanningNetwork ? 'Escaneando LAN...' : 'Escanear Red LAN'}</span>
              </button>

              <button
                onClick={() => setIsAddEquipoModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
                title="Conectar un analizador por IP y puerto TCP"
              >
                <PlusIcon className="w-4 h-4" />
                <span>+ Conectar por IP</span>
              </button>

              <button
                onClick={() => {
                  ANALIZADORES_DEMO.forEach(demo => handleRegistrarDemoEquipo(demo));
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                title="Cargar analizadores predeterminados (Mindray, Cobas, Sysmex)"
              >
                Analizadores Base
              </button>

              <button
                onClick={cargarEquipos}
                className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 transition-all border border-slate-200/60"
                title="Refrescar puertos y hardware ahora"
              >
                <ArrowPathIcon className={`w-4 h-4 ${loadingEquipos ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Grid de analizadores */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {equipos.map((eq, i) => {
              const tieneProceso = procesos.some(p => p.idMaquina === eq.nombre || p.idMaquina === eq.id);
              return (
                <Motion.div
                  key={eq.id || i}
                  whileHover={{ y: -2 }}
                  className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 hover:bg-white hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl p-2 rounded-xl bg-white shadow-2xs border border-slate-100">
                          {eq.icon || '🔬'}
                        </span>
                        <div>
                          <h4 className="text-sm font-black text-slate-800 leading-tight">
                            {eq.nombre}
                          </h4>
                          <span className="text-[10px] text-slate-500 font-bold">
                            {eq.fabricante}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {tieneProceso ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-blue-100 text-blue-700 animate-pulse flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
                            ANALIZANDO
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-100 text-emerald-700 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            ONLINE
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 space-y-1 text-xs">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium">Área:</span>
                        <span className="font-bold text-slate-700 text-right">{eq.area}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium">Puerto / IP:</span>
                        <span className="font-mono font-bold text-indigo-600">{eq.puertoOIp}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium">Protocolo:</span>
                        <span className="font-mono text-slate-500">{eq.protocolo}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/50 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleSimulateHL7(eq.nombre)}
                      className="flex-1 py-1.5 px-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-xs"
                      title="Generar resultado de prueba desde este analizador"
                    >
                      <PlayIcon className="w-3.5 h-3.5" />
                      Simular Muestra
                    </button>
                    <button
                      onClick={() => handleDesconectarEquipo(eq.id, eq.nombre)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                      title="Desconectar este analizador"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </div>
                </Motion.div>
              );
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 🧪 3. FEED DE MUESTRAS EN PROCESO ACTIVO (Si existen)                     */}
        {/* ========================================================================= */}
        <AnimatePresence>
          {procesos.filter(p => p.estado !== 'COMPLETADO').length > 0 && (
            <Motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-indigo-900 text-white rounded-3xl p-6 shadow-lg shadow-indigo-950/20"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                    <ClockIcon className="w-5 h-5 text-indigo-300 animate-spin" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black tracking-wide">
                      Muestras en Corrida Activa ({procesos.filter(p => p.estado !== 'COMPLETADO').length})
                    </h4>
                    <p className="text-xs text-indigo-200">
                      Lectura de tubos de ensayo y decodificación de tramas en tiempo real
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsMachineMonitorOpen(true)}
                  className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-bold transition-all"
                >
                  Abrir Monitor Completo ➔
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {procesos.filter(p => p.estado !== 'COMPLETADO').slice(0, 4).map(proc => (
                  <div key={proc._id} className="bg-white/10 p-3.5 rounded-2xl border border-white/10">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-black text-white uppercase">{proc.paciente}</span>
                      <span className="text-[10px] font-mono text-indigo-200 font-bold">
                        {proc.progreso || 0}%
                      </span>
                    </div>
                    <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden mb-2">
                      <div 
                        className="bg-emerald-400 h-full rounded-full transition-all duration-300"
                        style={{ width: `${proc.progreso || 0}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-indigo-200">
                      <span>{proc.idMaquina} • {proc.analisis || 'Hemograma'}</span>
                      <span className="font-mono">Folio: #{proc.folioOrden}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Motion.div>
          )}
        </AnimatePresence>

        {/* ========================================================================= */}
        {/* 📋 4. TABLA DE RESULTADOS DE ANALIZADORES & FILTROS                      */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          
          {/* Barra de Filtros Rápidos */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-400 mr-1 flex items-center gap-1">
                <FunnelIcon className="w-3.5 h-3.5" /> Filtrar:
              </span>
              {[
                { id: 'todos', label: 'Todos los Resultados', count: metrics.totalResultados },
                { id: 'pendientes', label: 'Pendientes de Firma', count: metrics.pendientes },
                { id: 'validados', label: 'Validados', count: metrics.validados },
                { id: 'criticos', label: 'Alertas Críticas / Pánico', count: metrics.criticos, alert: true }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => { setActiveFilter(f.id); setCurrentPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeFilter === f.id
                      ? f.alert 
                        ? 'bg-rose-600 text-white shadow-xs' 
                        : 'bg-indigo-600 text-white shadow-xs'
                      : f.alert && f.count > 0
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    activeFilter === f.id ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                  }`}>
                    {f.count}
                  </span>
                </button>
              ))}
            </div>

            <span className="text-xs font-medium text-slate-400">
              Mostrando {currentFilas.length} de {filteredResultados.length} órdenes
            </span>
          </div>

          {/* Tabla de Resultados */}
          <UI.Table
            headers={["Folio / Orden", "Paciente", "Analizador LIS", "Parámetros & Valores", "Validación", "Acciones"]}
            loading={loading}
            isEmpty={filteredResultados.length === 0}
            emptyIcon={ChartBarIcon}
            emptyMessage={searchTerm ? `No hay resultados para "${searchTerm}"` : "No se han recibido resultados de analizadores"}
            pagination={
              <UI.Pagination 
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            }
          >
            {currentFilas.map((r, idx) => {
              const tienePanico = r.estado === 'ALERTA_CRITICA' || r.resultados?.some(item => item.flag === 'PANIC');
              const tieneFueraRango = r.resultados?.some(item => item.flag === 'H' || item.flag === 'L');
              const estaValidado = r.estadoValidacion === 'validado' || r.estado === 'VALIDADO';

              return (
                <UI.Row key={r?._id ? `${r._id}-${idx}` : idx} index={idx}>
                  
                  {/* Folio */}
                  <UI.TD_TitleDesc 
                    title={r.folioOrden || 'S/F'} 
                    desc={new Date(r.createdAt || Date.now()).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} 
                  />

                  {/* Paciente */}
                  <UI.TD_TitleDesc 
                    title={r.paciente || 'Paciente General'} 
                    desc="Orden de Trabajo" 
                  />

                  {/* Analizador */}
                  <UI.Col>
                    <div className="flex flex-col">
                      <span className="font-black text-xs text-slate-800">{r.idMaquina || 'LIS_GENERICO'}</span>
                      <span className="text-[10px] text-slate-400 font-mono">Protocolo HL7 / ASTM</span>
                    </div>
                  </UI.Col>

                  {/* Parámetros & Valores Resumen */}
                  <UI.Col>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {r.resultados?.length || 0} parámetro(s)
                        </span>

                        {tienePanico ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-rose-100 text-rose-700 border border-rose-200 animate-pulse flex items-center gap-1">
                            <ExclamationTriangleIcon className="w-3 h-3 text-rose-600" />
                            CRÍTICO / PÁNICO
                          </span>
                        ) : tieneFueraRango ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-100 text-amber-700">
                            Fuera de Rango
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-50 text-emerald-600">
                            Normal
                          </span>
                        )}
                      </div>

                      {/* Chips de vista previa de parámetros */}
                      {r.resultados && r.resultados.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {r.resultados.slice(0, 3).map((res, pIdx) => (
                            <span 
                              key={pIdx} 
                              className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                                res.flag === 'PANIC' 
                                  ? 'bg-rose-50 text-rose-700 border-rose-200 font-black' 
                                  : res.flag === 'H' || res.flag === 'L'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200 font-bold'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                              }`}
                            >
                              {res.codigoPrueba || res.codigo}: {res.valor} {res.unidad || res.unidades || ''}
                            </span>
                          ))}
                          {r.resultados.length > 3 && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              +{r.resultados.length - 3} más
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </UI.Col>

                  {/* Estado de Validación */}
                  <UI.TD_Badge 
                    label={estaValidado ? 'Validado' : 'Pendiente'} 
                    variant={estaValidado ? 'success' : 'warning'} 
                  />

                  {/* Acciones */}
                  <UI.TD_Actions 
                    actions={[
                      ...(!estaValidado ? [
                        { icon: CheckCircleIcon, onClick: () => handleValidar(r._id), title: "Aprobar y Validar Resultado" }
                      ] : []),
                      { icon: BeakerIcon, onClick: () => handleVerRaw(r), title: "Inspeccionar Trama HL7 / XML Raw" },
                      { icon: FolderIcon, onClick: () => handleVerPDF(r), title: "Previsualizar Reporte PDF" }
                    ]}
                  />
                </UI.Row>
              );
            })}
          </UI.Table>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 🔲 MODALES DE EXTRACCIÓN, HL7, HISTORIAL Y MONITOR                         */}
      {/* ========================================================================= */}
      <ExtractionModal
        isOpen={isExtractionModalOpen}
        onClose={() => setIsExtractionModalOpen(false)}
        onComplete={handleExtractionComplete}
      />
      <HistorialPacienteModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        pacienteNombre={selectedPaciente}
        onVerPDF={handleVerPDF}
      />
      <MachineMonitorModal
        isOpen={isMachineMonitorOpen}
        onClose={() => setIsMachineMonitorOpen(false)}
      />
      <VistaPreviaModal
        visible={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        previewUrl={pdfUrl}
        tipo="pdf"
        titulo={reportTitle}
      />
      <HL7RawViewerModal
        isOpen={isRawModalOpen}
        onClose={() => setIsRawModalOpen(false)}
        resultado={selectedResultado}
      />

      {/* Modal 1: Conectar Analizador por IP / Socket TCP */}
      <AnimatePresence>
        {isAddEquipoModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <Motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-100"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <WifiIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800">
                      Conectar Analizador por Red (TCP / IP)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Vincule un equipo de laboratorio indicando su IP y puerto clínico
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAddEquipoModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-all"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              {/* Plantillas Rápidas */}
              <div className="my-4">
                <label className="text-[11px] font-black uppercase text-slate-400 mb-1.5 block">
                  Plantillas de Analizadores Comunes:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { nombre: 'Mindray BC-5000', fabricante: 'Mindray Medical', area: 'Hematología Automatizada', puerto: 5100, protocolo: 'Mindray TCP / HL7' },
                    { nombre: 'Roche Cobas c311', fabricante: 'Roche Diagnostics', area: 'Química Clínica', puerto: 2575, protocolo: 'ASTM / HL7 v2.5' },
                    { nombre: 'Sysmex XN-550', fabricante: 'Sysmex Corporation', area: 'Hematimetría', puerto: 2575, protocolo: 'HL7 v2.4 / TCP' },
                    { nombre: 'Moxa NPort Gateway', fabricante: 'Moxa Inc.', area: 'Conversor Serie-Ethernet', puerto: 4001, protocolo: 'ASTM Raw TCP' }
                  ].map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setValueEquipo('nombre', p.nombre, { shouldValidate: true });
                        setValueEquipo('fabricante', p.fabricante);
                        setValueEquipo('area', p.area);
                        setValueEquipo('puerto', p.puerto, { shouldValidate: true });
                        setValueEquipo('protocolo', p.protocolo);
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 transition-all"
                    >
                      {p.nombre}
                    </button>
                  ))}
                </div>
              </div>

              {/* Formulario */}
              <form onSubmit={handleSubmitEquipo(onGuardarNuevoEquipo)} noValidate className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Nombre del Equipo *
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Mindray BC-5000"
                      {...registerEquipo('nombre')}
                      className={`w-full px-3 py-2 rounded-xl border text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden ${errorsEquipo.nombre ? 'border-rose-400' : 'border-slate-200'}`}
                    />
                    {errorsEquipo.nombre && <p className={UIClasses.forms.error}>{errorsEquipo.nombre.message}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Fabricante
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Mindray Medical"
                      {...registerEquipo('fabricante')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Dirección IP del Analizador *
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. 192.168.1.120"
                      {...registerEquipo('ip')}
                      className={`w-full px-3 py-2 rounded-xl border font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden ${errorsEquipo.ip ? 'border-rose-400' : 'border-slate-200'}`}
                    />
                    {errorsEquipo.ip && <p className={UIClasses.forms.error}>{errorsEquipo.ip.message}</p>}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Puerto TCP *
                    </label>
                    <input
                      type="number"
                      placeholder="2575"
                      {...registerEquipo('puerto')}
                      className={`w-full px-3 py-2 rounded-xl border font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden ${errorsEquipo.puerto ? 'border-rose-400' : 'border-slate-200'}`}
                    />
                    {errorsEquipo.puerto && <p className={UIClasses.forms.error}>{errorsEquipo.puerto.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Área de Laboratorio
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Hematología"
                      {...registerEquipo('area')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Protocolo de Comunicación
                    </label>
                    <input
                      type="text"
                      placeholder="HL7 v2.5 / MLLP"
                      {...registerEquipo('protocolo')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* Feedback del Test de Socket */}
                {socketTestResult && (
                  <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    socketTestResult.socketAbierto 
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {socketTestResult.socketAbierto ? (
                      <CheckCircleIcon className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 shrink-0" />
                    )}
                    <span>{socketTestResult.mensaje}</span>
                  </div>
                )}

                {/* Botones de acción */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleProbarSocket}
                    disabled={testingSocket || !ipEquipoActual}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CommandLineIcon className={`w-4 h-4 ${testingSocket ? 'animate-spin' : ''}`} />
                    <span>{testingSocket ? 'Probando...' : '⚡ Probar Socket TCP'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddEquipoModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 text-xs font-bold transition-all"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={testingSocket}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs"
                    >
                      Vincular Analizador
                    </button>
                  </div>
                </div>
              </form>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 2: Resultados del Escaneo de Red Local LAN */}
      <AnimatePresence>
        {showDispositivosModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <Motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl p-6 sm:p-7 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-100"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <WifiIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800">
                      Dispositivos Descubiertos en la Red LAN
                    </h3>
                    <p className="text-xs text-slate-400">
                      Subred local examinada mediante ARP y sondeo de puertos de analizador
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDispositivosModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-all"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              {/* Lista scrollable de hosts */}
              <div className="overflow-y-auto py-4 space-y-2.5 flex-1 pr-1">
                {dispositivosDescubiertos.length === 0 ? (
                  <div className="p-8 text-center text-slate-400">
                    <WifiIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-xs">No se detectaron hosts respondiendo en la tabla ARP.</p>
                  </div>
                ) : (
                  dispositivosDescubiertos.map((d, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                        d.esAnalizador 
                          ? 'bg-emerald-50/60 border-emerald-200/80 shadow-xs' 
                          : 'bg-slate-50/70 border-slate-200/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl p-2 rounded-xl bg-white shadow-2xs border border-slate-100">
                          {d.esAnalizador ? '🔬' : '💻'}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-slate-800">{d.ip}</span>
                            {d.esAnalizador && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-100 text-emerald-800">
                                PUERTO LIS DETECTADO
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 font-medium block">
                            {d.tipoDetectado}
                            {d.puertosAbiertos?.length > 0 && ` • Puertos abiertos: ${d.puertosAbiertos.join(', ')}`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {d.esAnalizador ? (
                          <button
                            onClick={() => {
                              handleConectarDispositivoDescubierto(d);
                              setShowDispositivosModal(false);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                          >
                            <CheckIcon className="w-3.5 h-3.5" />
                            <span>Vincular al LIS</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setNuevoEquipoForm(prev => ({
                                ...prev,
                                ip: d.ip,
                                nombre: `Analizador en ${d.ip}`
                              }));
                              setShowDispositivosModal(false);
                              setIsAddEquipoModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-all"
                          >
                            Usar esta IP
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between shrink-0">
                <span className="text-xs text-slate-400">
                  Total de hosts analizados: {dispositivosDescubiertos.length}
                </span>
                <button
                  onClick={() => setShowDispositivosModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                >
                  Cerrar
                </button>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </UI.Shell>
  );
}
