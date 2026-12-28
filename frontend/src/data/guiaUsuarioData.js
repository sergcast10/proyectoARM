import {
  ShieldCheckIcon,
  DocumentPlusIcon,
  BeakerIcon,
  UserGroupIcon,
  DocumentCheckIcon,
  BuildingOfficeIcon,
  DevicePhoneMobileIcon,
  CalendarDaysIcon,
  ArchiveBoxIcon,
  CreditCardIcon,
  TvIcon
} from '@heroicons/react/24/outline';

// 📚 Base de Conocimiento de Respuestas Directas con Simulaciones de Pantalla
export const GUIA_TAREAS = [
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

// 🎬 Videoguías, Clips Demostrativos y Grabaciones del Software
export const VIDEOGUIAS_INICIALES = [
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

