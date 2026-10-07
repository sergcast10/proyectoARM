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

// 📚 Base de Conocimiento de Respuestas Directas con Simulaciones de Pantalla
const GUIA_TAREAS = [
  {
    id: 'usuario_crear',
    pregunta: '¿Cómo crear y registrar un nuevo usuario con roles y permisos?',
    categoria: 'Usuarios y Seguridad',
    icono: ShieldCheckIcon,
    color: 'indigo',
    ruta: '/usuarios',
    botonTexto: 'Ir a Gestión de Usuarios',
    keywords: ['usuario', 'crear', 'alta', 'permiso', 'rol', 'medico', 'password', 'clave', 'seguridad', 'llenar'],
    resumen: 'Ve al módulo de Usuarios y pulsa "+ Nuevo Usuario". Completa nombre completo, nickname, correo institucional, contraseña segura y selecciona el rol (Administrador, Médico, Recepción, Laboratorio) para habilitar su acceso.',
    pasos: [
      'Entra al módulo "Usuarios" en el menú de Configuración.',
      'Presiona el botón "+ Nuevo Usuario" en la parte superior derecha.',
      'Captura el nombre, nickname, correo, contraseña y asigna su rol.',
      'Presiona "Guardar Usuario" para activar inmediatamente sus permisos.'
    ],
    videoUrl: '/tutoriales/video_usuario_crear.mp4',
    capturasReales: [
      { img: '/tutoriales/usuarios_1_lista.png', titulo: 'Paso 1: Menú lateral e ingreso al módulo Gestión de Usuarios y Accesos' },
      { img: '/tutoriales/usuarios_2_modal_abierto.png', titulo: 'Paso 2: Clic en "+ Nuevo Usuario" y apertura del formulario de registro' },
      { img: '/tutoriales/usuarios_3_modal_lleno.png', titulo: 'Paso 3: Llenado de Nombre, Nickname, Correo, Contraseña y asignación de Rol' }
    ],
    simulacion: {
      moduloActivo: 'Usuarios',
      botonAccion: '+ Nuevo Usuario',
      modalTitulo: 'Alta de Usuario y Permisos',
      campos: [
        { label: 'Nombre Completo', valor: 'Dra. Mariana Vega' },
        { label: 'Nickname / Usuario', valor: 'mvega' },
        { label: 'Correo Institucional', valor: 'm.vega@clinica.com' },
        { label: 'Rol Asignado', valor: 'Médico Especialista' }
      ],
      accionFinal: 'Guardar Usuario',
      resultadoExito: '¡Usuario registrado y activo en el sistema!'
    }
  },
  {
    id: 'orden_laboratorio_cotizacion',
    pregunta: '¿Cómo crear una orden de servicio o laboratorio y usarla en cotización?',
    categoria: 'Órdenes y Cotizaciones',
    icono: DocumentPlusIcon,
    color: 'blue',
    ruta: '/ordenes',
    botonTexto: 'Ir a Órdenes y Cotizaciones',
    keywords: ['orden', 'cotizacion', 'servicio', 'laboratorio', 'presupuesto', 'estudios', 'precio', 'cotizar', 'crear orden'],
    resumen: 'En el módulo de Órdenes, haz clic en "+ Nueva Orden". Elige al paciente registrado, añade los estudios de laboratorio o servicios médicos que requiera, y presiona "Generar Cotización" para emitir el presupuesto con precios desglosados e IVA.',
    pasos: [
      'Ve a "Órdenes" o "Cotización" en el menú principal.',
      'Presiona el botón "+ Nueva Orden de Servicio".',
      'Selecciona al paciente y añade los estudios requeridos (ej. Biometría, Química).',
      'Haz clic en "Generar Cotización" para descargar o enviar el presupuesto.'
    ],
    videoUrl: '/tutoriales/video_orden_cotizacion.mp4',
    capturasReales: [
      { img: '/tutoriales/ordenes_1_lista.png', titulo: 'Paso 1: Módulo de Órdenes de Trabajo y botón "+ Nueva Orden de Laboratorio"' },
      { img: '/tutoriales/ordenes_2_modal.png', titulo: 'Paso 2: Modal de orden con selección de Paciente, Médico y Estudios clínicos' },
      { img: '/tutoriales/ordenes_3_cotizacion.png', titulo: 'Paso 3: Cotizaciones y Presupuestos generados con desglose de precios e IVA' }
    ],
    simulacion: {
      moduloActivo: 'Órdenes',
      botonAccion: '+ Nueva Orden',
      modalTitulo: 'Crear Orden Médica / Laboratorio',
      campos: [
        { label: 'Paciente', valor: 'Carlos Alberto Santana' },
        { label: 'Estudio Solicitado', valor: 'Química Sanguínea (6 El.) + Biometría' },
        { label: 'Médico Solicitante', valor: 'Dr. Roberto Mendoza' },
        { label: 'Monto Estimado', valor: '$850.00 MXN (Con IVA)' }
      ],
      accionFinal: 'Generar Cotización Formal',
      resultadoExito: '¡Orden vinculada a Cotización #COT-1042 lista!'
    }
  },
  {
    id: 'laboratorio_validar',
    pregunta: '¿Cómo capturar resultados y validar estudios en el laboratorio de exámenes?',
    categoria: 'Laboratorio Clínico',
    icono: BeakerIcon,
    color: 'purple',
    ruta: '/laboratorio',
    botonTexto: 'Ir al Laboratorio Clínico',
    keywords: ['laboratorio', 'analisis', 'estudio', 'validar', 'resultado', 'reporte', 'biometria', 'quimica', 'examenes', 'capturar'],
    resumen: 'En Laboratorio, ve a la pestaña "Reportes de Laboratorio", busca la orden del paciente y pulsa "Capturar Resultados". Digita los valores clínicos y al presionar "Validar Estudio", el sistema genera el PDF oficial con rangos de referencia, firma electrónica y código QR verificado.',
    pasos: [
      'Ingresa a "Laboratorio" > pestaña "Reportes de Laboratorio".',
      'Localiza la orden analítica y haz clic en "Capturar Resultados".',
      'Introduce los valores numéricos y verifica los rangos normales.',
      'Presiona "Validar y Firmar" para emitir el informe oficial descargable.'
    ],
    videoUrl: '/tutoriales/video_laboratorio_validar.mp4',
    capturasReales: [
      { img: '/tutoriales/laboratorio_1_catalogo.png', titulo: 'Paso 1: Catálogo analítico y conexión con analizadores LIS en vivo' },
      { img: '/tutoriales/laboratorio_2_reportes.png', titulo: 'Paso 2: Pestaña Reportes y Resultados para capturar valores y validar' }
    ],
    simulacion: {
      moduloActivo: 'Laboratorio',
      botonAccion: 'Capturar Resultados',
      modalTitulo: 'Captura y Validación Analítica LIS',
      campos: [
        { label: 'Paciente / Folio', valor: 'Ana Gómez · #LAB-058' },
        { label: 'Glucosa en Ayunas', valor: '94 mg/dL (70 - 100 mg/dL Normal)' },
        { label: 'Colesterol Total', valor: '175 mg/dL (Deseable)' },
        { label: 'Triglicéridos', valor: '128 mg/dL (Normal)' }
      ],
      accionFinal: 'Validar y Firmar con QR',
      resultadoExito: '¡Estudio validado y certificado PDF generado!'
    }
  },
  {
    id: 'paciente_ine',
    pregunta: '¿Cómo registrar un paciente con foto del INE o credencial?',
    categoria: 'Pacientes y Expedientes',
    icono: UserGroupIcon,
    color: 'emerald',
    ruta: '/pacientes',
    botonTexto: 'Ir a Expedientes de Pacientes',
    keywords: ['ine', 'paciente', 'registrar', 'alta', 'credencial', 'ife', 'escanear', 'curp', 'foto'],
    resumen: 'Ve al módulo de Expedientes y haz clic en "Extraer con INE (IA)". Sube la fotografía de la identificación y la Inteligencia Artificial rellenará de inmediato el nombre, apellidos, CURP y domicilio.',
    pasos: [
      'Entra al módulo "Expedientes" en el menú lateral.',
      'Presiona el botón verde "Extraer con INE (IA)".',
      'Selecciona o arrastra la foto de la credencial de elector y confirma el guardado.'
    ],
    videoUrl: '/tutoriales/video_paciente_ine.mp4',
    capturasReales: [
      { img: '/tutoriales/pacientes_1_lista.png', titulo: 'Paso 1: Padrón de Pacientes y botón "+ Nuevo Paciente" / "Escanear INE"' },
      { img: '/tutoriales/pacientes_2_modal.png', titulo: 'Paso 2: Formulario de expediente y captura rápida con INE' }
    ],
    simulacion: {
      moduloActivo: 'Expedientes',
      botonAccion: 'Extraer con INE (IA)',
      modalTitulo: 'Extracción Inteligente de Credencial INE',
      campos: [
        { label: 'Fotografía INE', valor: 'credencial_elector.jpg 📷' },
        { label: 'CURP Extraído', valor: 'ROLR850315HDFRMN02' },
        { label: 'Nombre Completo', valor: 'Rodrigo López Ramos' },
        { label: 'Domicilio Detectado', valor: 'Av. Hidalgo 142, Col. Centro' }
      ],
      accionFinal: 'Guardar Expediente Paciente',
      resultadoExito: '¡Paciente registrado con CURP verificado!'
    }
  },
  {
    id: 'receta_fefo',
    pregunta: '¿Cómo surtir o dispensar una receta médica en farmacia?',
    categoria: 'Farmacia e Inventario',
    icono: DocumentCheckIcon,
    color: 'indigo',
    ruta: '/farmacos',
    botonTexto: 'Ir a Farmacia y Surtir',
    keywords: ['surtir', 'receta', 'fefo', 'dispensar', 'farmacia', 'medicamento', 'lote', 'descontar', 'entregar'],
    resumen: 'En el módulo de Fármacos, haz clic en el botón verde "Surtir Receta". Selecciona la receta del paciente y el sistema descontará automáticamente de los lotes más próximos a caducar (algoritmo FEFO), registrándolo en el Kardex.',
    pasos: [
      'Abre el módulo "Fármacos" en el menú lateral.',
      'Presiona el botón "Surtir Receta" en la parte superior derecha.',
      'Elige la receta del paciente, verifica los lotes asignados y confirma con "Surtir Receta en Farmacia".'
    ],
    videoUrl: '/tutoriales/video_receta_farmacia.mp4',
    capturasReales: [
      { img: '/tutoriales/farmacos_1_lista.png', titulo: 'Paso 1: Catálogo de Medicamentos, stock y dispensación FEFO' },
      { img: '/tutoriales/farmacos_2_semaforo.png', titulo: 'Paso 2: Semáforo de caducidades y alertas automáticas' }
    ],
    simulacion: {
      moduloActivo: 'Fármacos',
      botonAccion: 'Surtir Receta',
      modalTitulo: 'Dispensación Automatizada FEFO',
      campos: [
        { label: 'Receta Médica', valor: 'Receta #REC-8921 · Laura Méndez' },
        { label: 'Medicamento', valor: 'Amoxicilina 500mg (12 Cáps.)' },
        { label: 'Lote Asignado', valor: 'Lote #L-2408 (Vence en 45 días)' },
        { label: 'Movimiento Kardex', valor: 'Salida automática por surtido' }
      ],
      accionFinal: 'Confirmar Entrega en Farmacia',
      resultadoExito: '¡Receta dispensada y Kardex actualizado!'
    }
  },
  {
    id: 'clientes_convenios',
    pregunta: '¿Cómo registrar empresas o clientes para convenios y facturación?',
    categoria: 'Clientes y Empresas',
    icono: BuildingOfficeIcon,
    color: 'cyan',
    ruta: '/clientes',
    botonTexto: 'Ir a Catálogo de Clientes',
    keywords: ['cliente', 'empresa', 'convenio', 'facturacion', 'descuento', 'alta cliente', 'rfc'],
    resumen: 'En el módulo Clientes, pulsa "+ Nuevo Cliente / Empresa". Ingresa la razón social, RFC fiscal y porcentaje de descuento por convenio para que se aplique automáticamente a sus pacientes.',
    pasos: [
      'Ve a "Clientes" en el menú principal.',
      'Haz clic en el botón "+ Nuevo Cliente / Empresa".',
      'Captura los datos fiscales, RFC y el descuento de convenio.',
      'Guarda el registro para asociarlo en órdenes y facturación.'
    ],
    videoUrl: '/tutoriales/video_clientes_convenio.mp4',
    capturasReales: [
      { img: '/tutoriales/clientes_1_lista.png', titulo: 'Paso 1: Módulo Empresas y Convenios en el menú principal' },
      { img: '/tutoriales/clientes_2_modal.png', titulo: 'Paso 2: Modal de registro de empresa, RFC fiscal y descuento' }
    ],
    simulacion: {
      moduloActivo: 'Clientes',
      botonAccion: '+ Nuevo Cliente / Empresa',
      modalTitulo: 'Registro de Empresa / Convenio',
      campos: [
        { label: 'Razón Social', valor: 'Constructora del Norte S.A. de C.V.' },
        { label: 'RFC Fiscal', valor: 'CNO180412AA3' },
        { label: 'Descuento Convenio', valor: '15% en Análisis Clínicos' },
        { label: 'Correo de Contacto', valor: 'rh@constructoradelnorte.mx' }
      ],
      accionFinal: 'Guardar Cliente',
      resultadoExito: '¡Empresa registrada con convenio activo!'
    }
  },
  {
    id: 'whatsapp_envio',
    pregunta: '¿Cómo enviar recetas o resultados por WhatsApp al paciente?',
    categoria: 'WhatsApp y Notificaciones',
    icono: DevicePhoneMobileIcon,
    color: 'green',
    ruta: '/whatsapp',
    botonTexto: 'Ir al Agente de WhatsApp',
    keywords: ['whatsapp', 'enviar', 'pdf', 'celular', 'mensaje', 'notificar', 'bot', 'receta', 'resultado'],
    resumen: 'En la lista de Recetas o Reportes de Laboratorio, pulsa el botón de WhatsApp en la fila del paciente. El sistema enviará el documento PDF oficial con código QR verificado directamente a su teléfono celular.',
    pasos: [
      'Asegúrate de que el Agente de WhatsApp esté conectado escaneando el código QR en "Agente WhatsApp".',
      'En "Recetas" o "Laboratorio", presiona el icono de WhatsApp sobre el estudio o receta deseada.',
      'Confirma el número telefónico y el mensaje se enviará al instante.'
    ],
    simulacion: {
      moduloActivo: 'WhatsApp',
      botonAccion: 'Enviar por WhatsApp 📲',
      modalTitulo: 'Envío Automatizado con IA',
      campos: [
        { label: 'Paciente Receptor', valor: 'Gabriel Morales · 55 4123 9981' },
        { label: 'Documento Adjunto', valor: 'Estudio_Laboratorio_LAB-058.pdf' },
        { label: 'Mensaje Generado', valor: 'Hola Gabriel, tus resultados están listos.' },
        { label: 'Estado del Bot', valor: 'Conectado y En Línea ✅' }
      ],
      accionFinal: 'Confirmar y Enviar PDF',
      resultadoExito: '¡Mensaje y PDF entregados al WhatsApp!'
    }
  },
  {
    id: 'agenda_citas',
    pregunta: '¿Cómo agendar o confirmar una cita médica?',
    categoria: 'Agenda Médica',
    icono: CalendarDaysIcon,
    color: 'blue',
    ruta: '/citas',
    botonTexto: 'Ir a la Agenda Médica',
    keywords: ['cita', 'agendar', 'agenda', 'calendario', 'doctor', 'medico', 'horario', 'hora', 'consultorio'],
    resumen: 'En el módulo de Agenda Médica presiona "Nueva Cita". Elige al médico especialista, al paciente y selecciona el consultorio y la fecha. El sistema valida en vivo que el horario esté libre para evitar empalmes.',
    pasos: [
      'Ve a "Agenda Médica" en el menú principal.',
      'Haz clic en el botón "+ Nueva Cita" o selecciona un médico.',
      'Selecciona paciente, fecha y horario de consulta.',
      'Haz clic en "Agendar Cita Médica" para confirmar.'
    ],
    videoUrl: '/tutoriales/video_citas_crear.mp4',
    capturasReales: [
      { img: '/tutoriales/citas_1_calendario.png', titulo: 'Paso 1: Agenda Médica, vista de calendario y disponibilidad de consultorios' }
    ],
    simulacion: {
      moduloActivo: 'Agenda',
      botonAccion: '+ Nueva Cita',
      modalTitulo: 'Agendamiento de Cita Médica',
      campos: [
        { label: 'Paciente', valor: 'Sofía Valenzuela' },
        { label: 'Especialista', valor: 'Dr. Alejandro Ruiz · Cardiología' },
        { label: 'Fecha y Horario', valor: 'Mañana · 11:30 AM (Consultorio 3)' },
        { label: 'Disponibilidad', valor: 'Libre sin empalmes ✅' }
      ],
      accionFinal: 'Agendar Cita Médica',
      resultadoExito: '¡Cita confirmada y agendada!'
    }
  },
  {
    id: 'farmacos_registrar',
    pregunta: '¿Cómo registrar un nuevo fármaco o medicamento en el catálogo?',
    categoria: 'Farmacia e Inventario',
    icono: ArchiveBoxIcon,
    color: 'emerald',
    ruta: '/farmacos',
    botonTexto: 'Ir a Catálogo de Medicamentos',
    keywords: ['farmaco', 'medicamento', 'registrar', 'alta', 'precio', 'lote', 'catalogo', 'vademecum', 'stock'],
    resumen: 'En el módulo Fármacos, pulsa el botón "+ Nuevo Fármaco". Captura el nombre comercial, genérico, presentación, precio de costo y venta, y stock mínimo para darlo de alta en inventario.',
    pasos: [
      'Entra a "Fármacos" en el menú principal.',
      'Presiona el botón "+ Nuevo Fármaco" en la parte superior.',
      'Completa nombre comercial, genérico, presentación y precios.',
      'Guarda el medicamento para incorporarlo al stock y punto de reorden.'
    ],
    videoUrl: '/tutoriales/video_farmaco_registrar.mp4',
    capturasReales: [
      { img: '/tutoriales/farmacos_1_lista.png', titulo: 'Paso 1: Catálogo de Medicamentos y botón "+ Nuevo Fármaco"' }
    ],
    simulacion: {
      moduloActivo: 'Fármacos',
      botonAccion: '+ Nuevo Fármaco',
      modalTitulo: 'Alta de Medicamento en Catálogo',
      campos: [
        { label: 'Nombre Comercial', valor: 'Amoxicilina Clavulánico' },
        { label: 'Genérico', valor: 'Amoxicilina / Ác. Clavulánico 500/125mg' },
        { label: 'Presentación', valor: 'Caja con 14 Tabletas' },
        { label: 'Precio Venta', valor: '$385.00 MXN' }
      ],
      accionFinal: 'Guardar Medicamento',
      resultadoExito: '¡Fármaco registrado en inventario activo!'
    }
  },
  {
    id: 'caducidades_farmacia',
    pregunta: '¿Cómo ver qué medicamentos están por caducar o tienen poco stock?',
    categoria: 'Farmacia e Inventario',
    icono: ArchiveBoxIcon,
    color: 'amber',
    ruta: '/farmacos',
    botonTexto: 'Ver Semáforo de Caducidades',
    keywords: ['caducidad', 'vencer', 'caducar', 'semaforo', 'stock', 'agotado', 'reorden', 'alerta', 'farmacia'],
    resumen: 'Entra a Fármacos y selecciona la pestaña "Semáforo de Caducidades". Verás los medicamentos divididos por criticidad: vencidos (rojo), próximos a 30 días (amarillo) y vigentes de 31 a 90 días (azul).',
    pasos: [
      'Abre "Fármacos" en el menú lateral.',
      'Presiona la pestaña "Semáforo de Caducidades".',
      'Consulta las alertas y presiona "Merma" si requieres dar de baja un lote expirado.'
    ],
    videoUrl: '/tutoriales/video_receta_farmacia.mp4',
    capturasReales: [
      { img: '/tutoriales/farmacos_1_lista.png', titulo: 'Paso 1: Módulo Vademécum y Catálogo de Fármacos' },
      { img: '/tutoriales/farmacos_2_semaforo.png', titulo: 'Paso 2: Pestaña Semáforo de Caducidades con semáforo por colores' }
    ]
  },
  {
    id: 'facturacion_sat',
    pregunta: '¿Cómo generar y timbrar una factura fiscal CFDI 4.0 al SAT?',
    categoria: 'Facturación Comercial',
    icono: CreditCardIcon,
    color: 'emerald',
    ruta: '/facturas',
    botonTexto: 'Ir a Facturación CFDI',
    keywords: ['factura', 'sat', 'cfdi', 'timbrar', 'xml', 'fiscal', 'rfc', 'cobro', 'ticket'],
    resumen: 'En Facturas haz clic en "Nueva Factura". Selecciona al paciente/cliente con su RFC, añade los conceptos o servicios médicos, y presiona "Timbrar Factura". El sistema se conecta con el SAT y emite el XML y PDF oficial con código QR.',
    pasos: [
      'Ingresa a "Facturación" en el menú lateral.',
      'Haz clic en "+ Nueva Factura".',
      'Selecciona receptor, uso de CFDI y forma de pago, y pulsa "Timbrar con el SAT".'
    ]
  },
  {
    id: 'turnos_kiosco',
    pregunta: '¿Cómo llamar pacientes en la pantalla de TV y sala de espera?',
    categoria: 'Turnos y Kiosco',
    icono: TvIcon,
    color: 'sky',
    ruta: '/turnos',
    botonTexto: 'Ir al Panel de Turnos',
    keywords: ['turno', 'llamar', 'tv', 'pantalla', 'sala', 'espera', 'ticket', 'voz', 'consultorio'],
    resumen: 'En el módulo de Turnos presiona "Llamar Siguiente". El sistema actualizará en tiempo real la pantalla de televisión de la sala de espera y reproducirá una voz automatizada indicando el consultorio correspondiente.',
    pasos: [
      'Abre "Turnos" en el menú principal.',
      'Haz clic en el botón "Llamar Siguiente Turno".',
      'La pantalla de TV notificará visual y auditivamente al paciente hacia su consultorio.'
    ]
  }
];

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

// 🎬 Videoguías, Clips Demostrativos y Grabaciones del Software
const VIDEOGUIAS_INICIALES = [
  {
    id: 'vid_recorrido_interactivo_ia',
    titulo: '⭐ Recorrido Integral del Software (Navegación, Modales y Cotizaciones)',
    modulo: 'General / Recorrido Completo',
    duracion: '3:00 min',
    nivel: 'Todos los Niveles',
    categoria: 'todos',
    descripcion: 'Sesión interactiva en tiempo real navegando por Usuarios, creación de expediente de Paciente, consulta de Cotizaciones SAT y Centro de Ayuda.',
    puntosClave: [
      'Ingreso y validación de seguridad de la cuenta.',
      'Apertura del formulario de usuario y captura de datos médicos.',
      'Navegación al módulo de pacientes y llenado de expediente clínico.',
      'Inspección de cotizaciones, descargas directas en PDF/Excel y visor interactivo.'
    ],
    ruta: '/home',
    videoUrl: '/tutoriales/demo_sistema_interactiva.webp',
    gradiente: 'from-purple-900 via-indigo-950 to-slate-950'
  },
  {
    id: 'vid_usuario_crear',
    titulo: 'Alta y Registro de Usuarios con Roles y Permisos',
    modulo: 'Usuarios y Seguridad',
    duracion: '1:30 min',
    nivel: 'Básico',
    categoria: 'usuarios',
    descripcion: 'Aprende a registrar usuarios administrativos, médicos y operativos, asignando credenciales y roles con control de acceso.',
    puntosClave: [
      'Entrar al módulo "Usuarios" en la sección de configuración.',
      'Presionar el botón "+ Nuevo Usuario" para abrir la ventana de registro.',
      'Capturar nombre, credenciales y rol para activar sus permisos de inmediato.'
    ],
    ruta: '/usuarios',
    videoUrl: '/tutoriales/video_usuario_crear.mp4',
    gradiente: 'from-indigo-700 via-indigo-900 to-slate-950'
  },
  {
    id: 'vid_pacientes_ine',
    titulo: 'Alta Rápida de Pacientes con Extracción IA de INE',
    modulo: 'Pacientes y Expedientes',
    duracion: '1:45 min',
    nivel: 'Básico',
    categoria: 'pacientes',
    descripcion: 'Aprende a registrar un paciente en segundos escaneando o subiendo la foto de su credencial de elector (INE/IFE). La Inteligencia Artificial autocompleta CURP, nombre completo y domicilio sin capturas manuales.',
    puntosClave: [
      'Entrar al módulo "Expedientes" y presionar el botón "Extraer con INE (IA)".',
      'Seleccionar o arrastrar la foto de la credencial oficial.',
      'Revisar los datos autocompletados por IA y presionar "Guardar Paciente".'
    ],
    ruta: '/pacientes',
    videoUrl: '/tutoriales/video_paciente_ine.mp4',
    gradiente: 'from-emerald-600 via-teal-700 to-cyan-800'
  },
  {
    id: 'vid_orden_cotizacion',
    titulo: 'Órdenes de Servicio Clínico y Emisión de Cotizaciones',
    modulo: 'Órdenes y Cotizaciones',
    duracion: '1:50 min',
    nivel: 'Intermedio',
    categoria: 'ordenes',
    descripcion: 'Cómo generar órdenes de servicio médico, vincular estudios de laboratorio y emitir presupuestos cotizados con desglose de IVA.',
    puntosClave: [
      'Entrar a "Órdenes" y presionar "Nueva Orden de Laboratorio".',
      'Seleccionar al paciente, médico y estudios requeridos.',
      'Navegar a "Cotizaciones" para previsualizar y descargar en PDF o Excel.'
    ],
    ruta: '/ordenes',
    videoUrl: '/tutoriales/video_orden_cotizacion.mp4',
    gradiente: 'from-blue-600 via-indigo-700 to-slate-900'
  },
  {
    id: 'vid_farmacia_surtir',
    titulo: 'Dispensación y Surtido de Recetas con Algoritmo FEFO',
    modulo: 'Farmacia e Inventario',
    duracion: '2:15 min',
    nivel: 'Intermedio',
    categoria: 'farmacia',
    descripcion: 'Cómo dispensar recetas médicas asegurando que el sistema descuente de los lotes más próximos a vencer (FEFO), manteniendo el Kardex al día.',
    puntosClave: [
      'Ir al módulo "Fármacos" y pulsar el botón verde "Surtir Receta".',
      'Seleccionar la receta pendiente del paciente y verificar los lotes asignados.',
      'Confirmar la entrega para actualizar automáticamente las existencias y el Kardex.'
    ],
    ruta: '/farmacos',
    videoUrl: '/tutoriales/video_receta_farmacia.mp4',
    gradiente: 'from-indigo-600 via-purple-700 to-slate-900'
  },
  {
    id: 'vid_laboratorio_validar',
    titulo: 'Captura, Validación Médica y Firma de Análisis LIS',
    modulo: 'Laboratorio Clínico',
    duracion: '2:30 min',
    nivel: 'Avanzado',
    categoria: 'laboratorio',
    descripcion: 'Paso a paso para ingresar valores de laboratorio, validar rangos de referencia normales y patológicos, y emitir el reporte PDF con firma y código QR verificado.',
    puntosClave: [
      'En "Laboratorio", abrir la pestaña "Reportes" y buscar la orden analítica.',
      'Capturar o recibir resultados desde analizadores clínicos LIS.',
      'Presionar "Validar y Firmar" para emitir el certificado oficial descargable.'
    ],
    ruta: '/laboratorio',
    videoUrl: '/tutoriales/video_laboratorio_validar.mp4',
    gradiente: 'from-purple-600 via-fuchsia-700 to-pink-900'
  },
  {
    id: 'vid_citas_agenda',
    titulo: 'Agendamiento Inteligente y Control de Consultorios',
    modulo: 'Agenda Médica',
    duracion: '1:30 min',
    nivel: 'Básico',
    categoria: 'citas',
    descripcion: 'Cómo agendar citas médicas con especialistas, evitando cruces de horario mediante validación en tiempo real y enviando confirmación.',
    puntosClave: [
      'Presionar "+ Nueva Cita" en el módulo de Agenda.',
      'Elegir al paciente, médico especialista, fecha y hora disponible.',
      'Confirmar la cita para que aparezca en el calendario y notifique al médico.'
    ],
    ruta: '/citas',
    videoUrl: '/tutoriales/video_citas_crear.mp4',
    gradiente: 'from-blue-600 via-sky-700 to-indigo-900'
  },
  {
    id: 'vid_clientes_convenio',
    titulo: 'Convenios Empresariales y Catálogo de Clientes',
    modulo: 'Clientes y Empresas',
    duracion: '1:40 min',
    nivel: 'Básico',
    categoria: 'clientes',
    descripcion: 'Registro de empresas y personas morales con porcentajes de descuento por convenio aplicables a facturación.',
    puntosClave: [
      'Ir a "Clientes" y presionar "+ Nuevo Cliente".',
      'Ingresar razón social, RFC fiscal y porcentaje de descuento.',
      'Guardar para asociarlo en órdenes clínicas y facturación.'
    ],
    ruta: '/clientes',
    videoUrl: '/tutoriales/video_clientes_convenio.mp4',
    gradiente: 'from-cyan-600 via-teal-700 to-emerald-900'
  },
  {
    id: 'vid_turnos_pantalla',
    titulo: 'Control de Turnos, Kiosco y Pantalla de TV en Sala',
    modulo: 'Turnos y Kiosco',
    duracion: '1:40 min',
    nivel: 'Básico',
    categoria: 'turnos',
    descripcion: 'Gestión del flujo de pacientes en sala de espera: llamado automático con audio de voz sintetizada que guía al paciente hacia su consultorio.',
    puntosClave: [
      'El paciente genera su turno en el Kiosco o Recepción.',
      'El personal presiona "Llamar Siguiente Turno" desde su estación.',
      'La pantalla de TV reproduce voz y muestra el turno y consultorio asignado.'
    ],
    ruta: '/turnos',
    videoUrl: '',
    gradiente: 'from-cyan-600 via-teal-700 to-emerald-900'
  },
  {
    id: 'vid_facturacion_sat',
    titulo: 'Timbrado de Facturas Fiscales CFDI 4.0 con el SAT',
    modulo: 'Facturación SAT',
    duracion: '2:00 min',
    nivel: 'Intermedio',
    categoria: 'facturas',
    descripcion: 'Cómo emitir y timbrar facturas oficiales ante el SAT, desglosar impuestos y enviar el XML y PDF timbrado al correo o WhatsApp del paciente.',
    puntosClave: [
      'Ingresar a "Facturación" y hacer clic en "+ Nueva Factura".',
      'Seleccionar receptor con RFC, conceptos médicos y método de pago.',
      'Pulsar "Timbrar con el SAT" para generar el comprobante fiscal verificado.'
    ],
    ruta: '/facturas',
    videoUrl: '',
    gradiente: 'from-amber-600 via-orange-700 to-red-900'
  }
];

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
