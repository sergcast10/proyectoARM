const fs = require('fs');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Modelos de MongoDB
const WhatsAppConfig = require('../models/WhatsAppConfig');
const WhatsAppMensaje = require('../models/WhatsAppMensaje');
const Paciente = require('../models/paciente');
const Turno = require('../models/Turno');
const Resultado = require('../models/resultado');
const Cita = require('../models/citas');
const Medico = require('../models/medico');
const Receta = require('../models/receta');
const Organizacion = require('../models/Organizacion');
const geminiService = require('./geminiService');
const { generarResultadoPDF } = require('../utils/generarResultadoPDF');
const { generarRecetaPDF } = require('../utils/generarRecetaPDF');
const { getTenantId, runWithTenant } = require('../utils/tenantContext');

// Detectar automáticamente la ruta de Chrome o Edge instalado en el sistema
function obtenerRutaNavegador() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    console.log(`🧭 [WhatsApp] Navegador detectado en (ENV): ${process.env.PUPPETEER_EXECUTABLE_PATH}`);
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }

  const rutasPosibles = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];

  for (const ruta of rutasPosibles) {
    if (fs.existsSync(ruta)) {
      console.log(`🧭 [WhatsApp] Navegador detectado en: ${ruta}`);
      return ruta;
    }
  }
  return undefined;
}

class WhatsAppService {
  constructor() {
    // 🏢 Mapa de sesiones por Tenant: Map<tenantId, EstadoSesion>
    this.sesiones = new Map();
    this.io = null;
  }

  setIO(io) {
    this.io = io;
  }

  // 🆔 Resolver tenantId actual con contexto asíncrono y fallback seguro
  obtenerTenantId(tenantId) {
    if (tenantId) return String(tenantId);
    const ctxId = getTenantId();
    if (ctxId) return String(ctxId);
    return '6a9ab69279bcc86d3d170bce'; // Clínica predeterminada
  }

  // 📦 Obtener o inicializar la sesión en memoria para un tenant
  obtenerSesion(tenantId) {
    const tid = this.obtenerTenantId(tenantId);
    if (!this.sesiones.has(tid)) {
      this.sesiones.set(tid, {
        tenantId: tid,
        client: null,
        qrCode: null,
        estado: 'desconectado', // 'desconectado', 'esperando_qr', 'conectado', 'inicializando'
        infoConexion: null,
        configBot: null,
        memoriaConversacion: new Map(), // Map<telefono, { historial: [], lastActive: Date }>
        sesionesPausadas: new Map(), // Map<telefono, Date (expira)>
        solicitudesImprevisto: new Map() // Map<telefonoDoctor, { medicoId, medicoNombre, tipo, minutosDemora, citas, expira }>
      });
    }
    return this.sesiones.get(tid);
  }

  // 🔄 Getters de compatibilidad hacia atrás
  get client() { return this.obtenerSesion().client; }
  get qrCode() { return this.obtenerSesion().qrCode; }
  get estado() { return this.obtenerSesion().estado; }
  get infoConexion() { return this.obtenerSesion().infoConexion; }
  get configBot() { return this.obtenerSesion().configBot; }
  get memoriaConversacion() { return this.obtenerSesion().memoriaConversacion; }
  get sesionesPausadas() { return this.obtenerSesion().sesionesPausadas; }

  // 📥 Cargar o inicializar configuración de WhatsApp específica de la clínica (Tenant)
  async obtenerConfiguracion(tenantId) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.configBot) return sesion.configBot;

    try {
      let config = await WhatsAppConfig.findOne({ tenantId: tid });
      if (!config) {
        // Consultar nombre de la organización para personalizar el bot
        const org = await Organizacion.findById(tid).catch(() => null);
        config = await WhatsAppConfig.create({
          tenantId: tid,
          nombreClinica: org?.nombre || 'Clínica & Laboratorio LABSYS'
        });
      }
      sesion.configBot = config;
      return sesion.configBot;
    } catch (err) {
      console.error(`❌ Error al cargar configuración de WhatsApp para tenant ${tid}:`, err.message);
      return null;
    }
  }

  async actualizarConfiguracion(nuevaConfig, tenantId) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    let config = await WhatsAppConfig.findOne({ tenantId: tid });
    if (!config) {
      config = new WhatsAppConfig({ ...nuevaConfig, tenantId: tid });
    } else {
      Object.assign(config, nuevaConfig);
    }
    await config.save();
    sesion.configBot = config;
    return sesion.configBot;
  }

  // 🔌 Inicializar sesión de WhatsApp específica para un Tenant
  async inicializar(tenantId) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.client && sesion.estado !== 'desconectado') {
      return;
    }

    await this.obtenerConfiguracion(tid);
    sesion.estado = 'inicializando';
    this.notificarEstado(tid);

    try {
      const rutaNavegador = obtenerRutaNavegador();

      sesion.client = new Client({
        authStrategy: new LocalAuth({
          clientId: `tenant_${tid}`,
          dataPath: './.wwebjs_auth'
        }),
        puppeteer: {
          headless: 'new',
          executablePath: rutaNavegador,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--disable-gpu'
          ]
        }
      });

      // Evento: Generación de QR para este Tenant
      sesion.client.on('qr', async (qr) => {
        try {
          sesion.qrCode = await QRCode.toDataURL(qr);
          sesion.estado = 'esperando_qr';
          this.notificarEstado(tid);
        } catch (err) {
          console.error(`❌ Error generando QR Base64 para tenant ${tid}:`, err);
        }
      });

      // Evento: Conectado
      sesion.client.on('ready', async () => {
        console.log(`✅ [WhatsApp - Tenant ${tid}] Cliente conectado exitosamente.`);
        sesion.estado = 'conectado';
        sesion.qrCode = null;
        const info = sesion.client.info;
        sesion.infoConexion = {
          nombre: info?.pushname || sesion.configBot?.nombreClinica || 'WhatsApp Clínica',
          numero: info?.wid?.user || '',
          platform: info?.platform || 'Web',
          conectadoEn: new Date(),
          ultimaConexion: new Date()
        };

        // 💾 Guardar persistencia del cliente en MongoDB
        try {
          await WhatsAppConfig.findOneAndUpdate(
            { tenantId: tid },
            {
              sesionActiva: true,
              autoConectarAlIniciar: true,
              'clienteConectado.nombre': sesion.infoConexion.nombre,
              'clienteConectado.numero': sesion.infoConexion.numero,
              'clienteConectado.platform': sesion.infoConexion.platform,
              'clienteConectado.conectadoEn': new Date(),
              'clienteConectado.ultimaConexion': new Date()
            },
            { upsert: true, new: true }
          );
          console.log(`💾 [WhatsApp - Tenant ${tid}] Datos del cliente (${sesion.infoConexion.numero}) guardados permanentemente en MongoDB.`);
        } catch (dbErr) {
          console.error(`⚠️ No se pudo persistir infoConexion en MongoDB para tenant ${tid}:`, dbErr.message);
        }

        this.notificarEstado(tid);
      });

      // Evento: Desconexión
      sesion.client.on('disconnected', async (reason) => {
        console.log(`🔌 [WhatsApp - Tenant ${tid}] Cliente desconectado. Razón:`, reason);
        sesion.estado = 'desconectado';
        sesion.qrCode = null;
        sesion.client = null;

        // 💾 Actualizar estado en MongoDB manteniendo los datos del cliente
        try {
          await WhatsAppConfig.findOneAndUpdate(
            { tenantId: tid },
            { 
              sesionActiva: false,
              'clienteConectado.ultimaConexion': new Date()
            }
          );
        } catch (dbErr) {
          // Silencioso
        }

        this.notificarEstado(tid);
      });

      // Evento: Mensaje entrante (aislado al contexto del Tenant)
      sesion.client.on('message', async (msg) => {
        if (!msg.from.endsWith('@c.us') || msg.fromMe) return;
        runWithTenant(tid, async () => {
          await this.procesarMensajeEntrante(msg, tid);
        });
      });

      await sesion.client.initialize();
    } catch (error) {
      console.error(`❌ Error inicializando WhatsApp para tenant ${tid}:`, error.message);
      sesion.estado = 'desconectado';
      sesion.client = null;
      this.notificarEstado(tid);
    }
  }

  notificarEstado(tenantId) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (this.io) {
      const payload = {
        tenantId: tid,
        estado: sesion.estado,
        qrCode: sesion.qrCode,
        infoConexion: sesion.infoConexion || (sesion.configBot?.clienteConectado?.numero ? sesion.configBot.clienteConectado : null),
        tieneSesionGuardada: this.tieneSesionEnDisco(tid) || !!(sesion.configBot?.clienteConectado?.numero),
        configBot: sesion.configBot
      };
      // Notificar globalmente y a la sala del tenant
      this.io.emit('whatsapp:status', payload);
      this.io.to(`tenant:${tid}`).emit('whatsapp:status', payload);
    }
  }

  async desconectar(tenantId) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.client) {
      try {
        await sesion.client.logout();
        await sesion.client.destroy();
      } catch (err) {
        console.error(`Error al cerrar sesión de WhatsApp para tenant ${tid}:`, err.message);
      } finally {
        sesion.client = null;
        sesion.estado = 'desconectado';
        sesion.qrCode = null;
        sesion.infoConexion = null;

        // 💾 Actualizar MongoDB al desvincular explícitamente
        try {
          await WhatsAppConfig.findOneAndUpdate(
            { tenantId: tid },
            { 
              sesionActiva: false,
              'clienteConectado.numero': '',
              'clienteConectado.nombre': '',
              'clienteConectado.platform': '',
              'clienteConectado.ultimaConexion': new Date()
            }
          );
        } catch (e) {}

        this.notificarEstado(tid);
      }
    }
  }

  // 💾 Comprobar si existe una sesión guardada de LocalAuth en disco
  tieneSesionEnDisco(tenantId) {
    const tid = this.obtenerTenantId(tenantId);
    const sessionDir = `./.wwebjs_auth/session-tenant_${tid}`;
    return fs.existsSync(sessionDir);
  }

  // 🔄 Auto-conectar sesiones guardadas al arrancar el servidor
  async autoConectarSesionesGuardadas(io) {
    if (io) this.setIO(io);

    const basePath = './.wwebjs_auth';
    try {
      const tenantsAConectar = new Set();

      // 1. Buscar configuraciones en MongoDB que tenían sesión activa o cliente registrado
      const configs = await WhatsAppConfig.find({
        $or: [
          { autoConectarAlIniciar: true, 'clienteConectado.numero': { $exists: true, $ne: '' } },
          { sesionActiva: true }
        ]
      }).catch(() => []);

      configs.forEach(c => {
        if (c.tenantId) tenantsAConectar.add(String(c.tenantId));
      });

      // 2. Verificar también en el sistema de archivos si existen sesiones guardadas de LocalAuth
      if (fs.existsSync(basePath)) {
        const carpetas = fs.readdirSync(basePath);
        carpetas.forEach(c => {
          if (c.startsWith('session-tenant_')) {
            const tid = c.replace('session-tenant_', '');
            tenantsAConectar.add(tid);
          }
        });
      }

      if (tenantsAConectar.size > 0) {
        console.log(`\n🤖 [WhatsApp] Se detectaron ${tenantsAConectar.size} sesión(es) previas con QR ya registrado.`);
        console.log(`🤖 [WhatsApp] Auto-conectando clientes en segundo plano sin pedir nuevo QR...`);
        for (const tid of tenantsAConectar) {
          this.inicializar(tid).catch(err => {
            console.error(`⚠️ No se pudo auto-reconectar WhatsApp para clínica (${tid}):`, err.message);
          });
        }
      }
    } catch (err) {
      console.error('⚠️ Error al auto-conectar sesiones de WhatsApp:', err.message);
    }
  }

  // 🛑 Cerrar todas las sesiones limpiamente al apagar el servidor
  async cerrarTodasLasSesiones() {
    for (const [tid, sesion] of this.sesiones) {
      if (sesion.client) {
        try {
          await sesion.client.destroy();
          console.log(`✅ [WhatsApp - Tenant ${tid}] Cliente Chromium cerrado limpiamente.`);
        } catch (e) {
          // Silencioso
        }
      }
    }
  }

  formatearNumero(numero) {
    let limpio = String(numero).replace(/\D/g, '');
    if (limpio.length === 10) {
      limpio = '521' + limpio;
    }
    if (!limpio.endsWith('@c.us')) {
      limpio += '@c.us';
    }
    return limpio;
  }

  extraerTelefono10Digitos(jidONumero) {
    const limpio = String(jidONumero).replace(/\D/g, '');
    if (limpio.startsWith('521') && limpio.length === 13) {
      return limpio.substring(3);
    }
    if (limpio.startsWith('52') && limpio.length === 12) {
      return limpio.substring(2);
    }
    return limpio.slice(-10);
  }

  // 📤 Enviar mensaje de texto usando la sesión de WhatsApp del tenant
  async enviarTexto(numero, mensaje, emisor = 'sistema', usuarioId = null, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.estado !== 'conectado' || !sesion.client) {
      throw new Error(`El Agente de WhatsApp de la clínica no está conectado actualmente. Por favor escanee el código QR.`);
    }

    let jid = this.formatearNumero(numero);
    const tel10 = this.extraerTelefono10Digitos(numero);

    if (sesion.client && typeof sesion.client.getNumberId === 'function') {
      try {
        const idInfo = await sesion.client.getNumberId(jid.replace('@c.us', ''));
        if (idInfo && idInfo._serialized) {
          jid = idInfo._serialized;
        }
      } catch (idErr) {
        // Continuar con jid calculado por defecto
      }
    }

    const res = await sesion.client.sendMessage(jid, mensaje);

    // Guardar en la base de datos con tenantId
    try {
      const nuevoMsg = await WhatsAppMensaje.create({
        tenantId: tid,
        telefono: tel10,
        nombreContacto: '',
        direccion: 'saliente',
        emisor: emisor,
        usuarioAsesor: usuarioId,
        mensaje: mensaje,
        tipoMensaje: 'texto',
        leido: true
      });

      if (this.io) {
        this.io.emit('whatsapp:mensaje_nuevo', nuevoMsg);
        this.io.to(`tenant:${tid}`).emit('whatsapp:mensaje_nuevo', nuevoMsg);
      }
    } catch (dbErr) {
      console.error(`Error guardando mensaje saliente en BD para tenant ${tid}:`, dbErr.message);
    }

    console.log(`📤 [WhatsApp - Tenant ${tid}] Mensaje enviado a ${numero}: ${res?.id?._serialized || 'OK'}`);
    return res;
  }

  // 📎 Enviar PDF usando la sesión de WhatsApp del tenant
  async enviarPDF(numero, pdfBuffer, nombreArchivo, caption = '', emisor = 'sistema', tenantId = null) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.estado !== 'conectado' || !sesion.client) {
      throw new Error(`El Agente de WhatsApp de la clínica no está conectado actualmente.`);
    }

    const jid = this.formatearNumero(numero);
    const tel10 = this.extraerTelefono10Digitos(numero);
    const media = new MessageMedia('application/pdf', pdfBuffer.toString('base64'), nombreArchivo);
    const res = await sesion.client.sendMessage(jid, media, { caption });

    try {
      const nuevoMsg = await WhatsAppMensaje.create({
        tenantId: tid,
        telefono: tel10,
        direccion: 'saliente',
        emisor: emisor,
        mensaje: caption || `📎 Documento enviado: ${nombreArchivo}`,
        tipoMensaje: 'documento',
        archivoUrl: nombreArchivo,
        leido: true
      });

      if (this.io) {
        this.io.emit('whatsapp:mensaje_nuevo', nuevoMsg);
        this.io.to(`tenant:${tid}`).emit('whatsapp:mensaje_nuevo', nuevoMsg);
      }
    } catch (dbErr) {
      console.error(`Error guardando documento saliente en BD para tenant ${tid}:`, dbErr.message);
    }

    console.log(`📎 [WhatsApp - Tenant ${tid}] PDF ${nombreArchivo} enviado a ${numero}`);
    return res;
  }

  // 🔔 NOTIFICACIÓN AUTOMÁTICA: Turno Llamado (scoped por tenant)
  async notificarLlamadoTurno(turno, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId || turno.tenantId);
    const sesion = this.obtenerSesion(tid);

    try {
      const config = await this.obtenerConfiguracion(tid);
      if (!config?.notificarLlamadoTurno || sesion.estado !== 'conectado') return;

      let telefonoDestino = null;
      let nombreDestino = turno.nombrePaciente || 'Paciente';

      if (turno.paciente) {
        const p = await Paciente.findById(turno.paciente);
        if (p?.telefono) {
          telefonoDestino = p.telefono;
          nombreDestino = `${p.nombre} ${p.apellidoPaterno || ''}`.trim();
        }
      }

      if (!telefonoDestino) return;

      const mensaje = `🔔 *¡ES TU TURNO EN SALA!*\n\n` +
        `Hola *${nombreDestino}*, tu turno *${turno.numero}* ha sido llamado.\n\n` +
        `📍 *Lugar:* ${turno.consultorio || 'Consultorio Principal'}\n` +
        `👨‍⚕️ *Servicio:* ${turno.servicio || 'Atención Médica'}\n\n` +
        `Por favor acércate a la puerta indicada para ser atendido.`;

      await this.enviarTexto(telefonoDestino, mensaje, 'sistema', null, tid);
      console.log(`🔔 [WhatsApp - Tenant ${tid}] Notificación de turno enviado a ${telefonoDestino}`);
    } catch (err) {
      console.error(`Error enviando notificación automática de turno para tenant ${tid}:`, err.message);
    }
  }

  // 🔔 NOTIFICACIÓN AUTOMÁTICA: Resultado Validado de Laboratorio (scoped por tenant)
  async notificarResultadoValidado(resultado, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId || resultado.tenantId);
    const sesion = this.obtenerSesion(tid);

    try {
      const config = await this.obtenerConfiguracion(tid);
      if (!config?.notificarResultadoValidado || sesion.estado !== 'conectado') return;

      let telefonoDestino = null;
      if (resultado.paciente) {
        const pacienteDoc = await Paciente.findOne({
          $or: [
            { nombre: new RegExp(`^${resultado.paciente.trim()}$`, 'i') },
            { curp: resultado.paciente.trim() }
          ]
        });
        if (pacienteDoc?.telefono) {
          telefonoDestino = pacienteDoc.telefono;
        }
      }

      if (!telefonoDestino) return;

      const caption = `🧪 *RESULTADOS DE LABORATORIO LISTOS*\n\n` +
        `Estimado(a) *${resultado.paciente}*, sus análisis clínicos con folio *#${resultado.folioOrden}* han sido *VALIDADOS* por nuestro personal médico.\n\n` +
        `Adjuntamos su reporte en formato PDF. Si tiene dudas, puede consultarnos directamente por este medio.`;

      const pdfBuffer = await generarResultadoPDF(resultado);
      await this.enviarPDF(telefonoDestino, pdfBuffer, `Resultados_${resultado.folioOrden}.pdf`, caption, 'sistema', tid);
      console.log(`🧪 [WhatsApp - Tenant ${tid}] Notificación de resultados enviada a ${telefonoDestino}`);
    } catch (err) {
      console.error(`Error enviando notificación de resultados validados para tenant ${tid}:`, err.message);
    }
  }

  // 📅 NOTIFICACIÓN AUTOMÁTICA: Cita Agendada o Confirmada (Notifica al Paciente y al Médico del día)
  async notificarCitaAgendada(citaIdOObjeto, tenantId = null) {
    try {
      let cita = citaIdOObjeto;
      if (typeof cita === 'string' || cita instanceof require('mongoose').Types.ObjectId) {
        cita = await Cita.findById(cita).populate('paciente').populate('medico');
      } else if (cita && (!cita.paciente?.nombre || !cita.medico?.nombre)) {
        cita = await Cita.findById(cita._id).populate('paciente').populate('medico');
      }

      if (!cita) return;

      const tid = this.obtenerTenantId(tenantId || cita.tenantId);
      const sesion = this.obtenerSesion(tid);
      const config = await this.obtenerConfiguracion(tid);

      if (sesion.estado !== 'conectado') {
        console.log(`⚠️ [WhatsApp - Tenant ${tid}] Agente desconectado, no se pudo enviar notificación de cita ${cita._id}`);
        return;
      }

      const fechaCita = new Date(cita.fechaHora);
      const hoy = new Date();
      const esHoy = fechaCita.toDateString() === hoy.toDateString();

      const opcionesFecha = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      const fechaLegible = fechaCita.toLocaleDateString('es-MX', opcionesFecha);
      const horaLegible = fechaCita.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });

      const paciente = cita.paciente;
      const medico = cita.medico;
      const nombrePaciente = paciente 
        ? `${paciente.nombre} ${paciente.apellidoPaterno || paciente.apellido || ''}`.trim() 
        : (cita.pacienteNombre || 'Paciente');
      const telefonoPaciente = paciente?.telefono || cita.pacienteTelefono;
      const nombreDoctor = medico ? `${medico.nombre} ${medico.apellidoPaterno || ''}`.trim() : 'Médico Especialista';
      const especialidad = medico?.especialidad || 'Consulta General';
      const consultorio = medico?.direccionConsultorio || config?.ubicacion || 'Consultorio Principal';

      // 1. Notificar al PACIENTE
      if (config?.notificarCitaPaciente !== false && telefonoPaciente) {
        const mensajePaciente = `📅 *CONFIRMACIÓN DE CITA MÉDICA*\n\n` +
          `Hola *${nombrePaciente}*, tu consulta ha sido programada con éxito en *${config?.nombreClinica || 'la clínica'}*:\n\n` +
          `👨‍⚕️ *Especialista:* Dr(a). ${nombreDoctor} (${especialidad})\n` +
          `🗓️ *Fecha:* ${fechaLegible}\n` +
          `⏰ *Hora:* ${horaLegible}\n` +
          `📍 *Consultorio:* ${consultorio}\n` +
          `📋 *Motivo:* ${cita.motivoVisita || 'Consulta médica'}\n` +
          (esHoy ? `\n🚨 *RECORDATORIO:* ¡Tu cita está programada para el día de *HOY*! Te recomendamos presentarte 10 minutos antes.\n` : '') +
          `\nSi necesitas reprogramar o tienes alguna duda, puedes responder directamente a este mensaje. 🏥`;

        await this.enviarTexto(telefonoPaciente, mensajePaciente, 'sistema', null, tid);
        console.log(`📅 [WhatsApp - Tenant ${tid}] Confirmación de cita enviada al paciente ${telefonoPaciente}`);
      }

      // 2. Notificar al MÉDICO (Para que se administre, especialmente con citas de hoy)
      if (config?.notificarCitaDoctor !== false && medico?.telefono) {
        const mensajeDoctor = `👨‍⚕️ *AVISO DE CITA MÉDICA* ${esHoy ? '🚨 *[PARA HOY]*' : ''}\n\n` +
          `Estimado(a) *Dr(a). ${nombreDoctor}*, se ha programado un paciente en su agenda:\n\n` +
          `👤 *Paciente:* ${nombrePaciente}\n` +
          `🗓️ *Fecha:* ${fechaLegible}\n` +
          `⏰ *Hora:* ${horaLegible}\n` +
          `📋 *Motivo de Consulta:* ${cita.motivoVisita || 'Consulta médica'}\n` +
          (cita.observaciones ? `📝 *Observaciones:* ${cita.observaciones}\n` : '') +
          `📞 *Teléfono Paciente:* ${telefonoPaciente || 'No registrado'}\n\n` +
          (esHoy 
            ? `🔔 *IMPORTANTE:* Esta consulta corresponde a su turno del *DÍA DE HOY* para su debida administración y preparación de expediente. 🩺` 
            : `El expediente del paciente se encuentra disponible en su portal médico.`);

        await this.enviarTexto(medico.telefono, mensajeDoctor, 'sistema', null, tid);
        console.log(`👨‍⚕️ [WhatsApp - Tenant ${tid}] Notificación de cita enviada al doctor ${medico.telefono}`);
      }
    } catch (err) {
      console.error(`Error enviando notificación de cita por WhatsApp:`, err.message);
    }
  }

  // 📋 ENVIAR RESUMEN DE AGENDA DEL DÍA POR WHATSAPP AL DOCTOR
  async enviarAgendaDoctorHoy(medicoId, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.estado !== 'conectado') {
      throw new Error('El Agente de WhatsApp no está conectado actualmente. Por favor vincule el QR.');
    }

    const medico = await Medico.findById(medicoId);
    if (!medico) {
      throw new Error('Médico no encontrado en la base de datos.');
    }

    if (!medico.telefono) {
      throw new Error(`El Dr(a). ${medico.nombre} ${medico.apellidoPaterno || ''} no tiene número de teléfono registrado en su catálogo.`);
    }

    const hoyInicio = new Date();
    hoyInicio.setHours(0, 0, 0, 0);
    const hoyFin = new Date();
    hoyFin.setHours(23, 59, 59, 999);

    const citas = await Cita.find({
      tenantId: tid,
      medico: medicoId,
      fechaHora: { $gte: hoyInicio, $lte: hoyFin },
      estado: { $ne: 'cancelada' }
    }).populate('paciente', 'nombre apellido apellidoPaterno telefono').sort({ fechaHora: 1 });

    const fechaHoyLegible = new Date().toLocaleDateString('es-MX', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    let mensajeAgenda = `📋 *AGENDA MÉDICA DE HOY*\n` +
      `🗓️ *${fechaHoyLegible}*\n\n` +
      `Estimado(a) *Dr(a). ${medico.nombre} ${medico.apellidoPaterno || ''}*,\n` +
      `Aquí tiene su itinerario de pacientes para el día de hoy:\n\n`;

    if (citas.length === 0) {
      mensajeAgenda += `✨ *No tiene pacientes programados para el día de hoy.* ¡Que tenga un excelente día!`;
    } else {
      citas.forEach((c, idx) => {
        const hora = new Date(c.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
        const pac = c.paciente ? `${c.paciente.nombre} ${c.paciente.apellidoPaterno || c.paciente.apellido || ''}`.trim() : 'Paciente';
        const tel = c.paciente?.telefono ? ` (📞 ${c.paciente.telefono})` : '';
        const estadoEmoji = c.estado === 'confirmada' ? '✅' : (c.estado === 'atendida' ? '🩺' : '⏳');
        mensajeAgenda += `${idx + 1}️⃣ *${hora}* - *${pac}* ${tel}\n` +
          `   • _Motivo:_ ${c.motivoVisita || 'Consulta médica'}\n` +
          `   • _Estado:_ ${estadoEmoji} ${c.estado.toUpperCase()}\n\n`;
      });

      mensajeAgenda += `📊 *Total de consultas hoy:* ${citas.length}\n` +
        `¡Le deseamos una exitosa jornada laboral! 🩺✨`;
    }

    await this.enviarTexto(medico.telefono, mensajeAgenda, 'sistema', null, tid);
    console.log(`📋 [WhatsApp - Tenant ${tid}] Agenda diaria enviada con éxito al Dr. ${medico.nombre} (${medico.telefono})`);

    return {
      success: true,
      medico: `${medico.nombre} ${medico.apellidoPaterno || ''}`,
      telefono: medico.telefono,
      totalCitas: citas.length
    };
  }

  // 💊 ENVIAR RECETA MÉDICA DIGITAL EN PDF POR WHATSAPP AL PACIENTE
  async notificarRecetaMedica(recetaId, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.estado !== 'conectado') {
      throw new Error('El Agente de WhatsApp no está conectado actualmente.');
    }

    const receta = await Receta.findById(recetaId).populate('paciente').populate('medico');
    if (!receta) throw new Error('Receta médica no encontrada.');

    if (!receta.paciente?.telefono) {
      throw new Error('El paciente no tiene número de teléfono registrado.');
    }

    const verificationUrl = `${process.env.FRONTEND_PRODUCTION_ORIGIN || 'http://localhost:5200'}/verificar-receta/${receta.hashValidacion}`;
    const qrDataUrl = await QRCode.toDataURL(verificationUrl);
    const pdfBuffer = await generarRecetaPDF(receta, qrDataUrl);

    const doctorNombre = receta.medico ? `Dr(a). ${receta.medico.nombre} ${receta.medico.apellidoPaterno || ''}` : 'Médico Tratante';
    const caption = `💊 *RECETA MÉDICA DIGITAL OFICIAL*\n\n` +
      `Estimado(a) *${receta.paciente.nombre}*, le enviamos su receta médica prescrita por el *${doctorNombre}*.\n\n` +
      `Cuenta con código QR de verificación de autenticidad. Puede presentar este archivo en su farmacia. 🏥`;

    await this.enviarPDF(receta.paciente.telefono, pdfBuffer, `Receta_${receta._id}.pdf`, caption, 'sistema', tid);
    console.log(`💊 [WhatsApp - Tenant ${tid}] Receta médica enviada a ${receta.paciente.telefono}`);

    return { success: true, paciente: receta.paciente.nombre, telefono: receta.paciente.telefono };
  }

  // 🚨 NOTIFICACIÓN MASIVA: Imprevisto o Demora del Médico a sus Pacientes de Hoy
  async notificarImprevistoPacientes({ medicoId, tipo = 'demora', minutosDemora = 30, motivoPersonalizado = '', tenantId = null }) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.estado !== 'conectado') {
      throw new Error('El Agente de WhatsApp no está conectado actualmente. Por favor verifique la conexión.');
    }

    const medico = await Medico.findById(medicoId);
    if (!medico) {
      throw new Error('Médico no encontrado.');
    }

    const nombreDoctor = `Dr(a). ${medico.nombre} ${medico.apellidoPaterno || ''}`.trim();

    const hoyInicio = new Date();
    hoyInicio.setHours(0, 0, 0, 0);
    const hoyFin = new Date();
    hoyFin.setHours(23, 59, 59, 999);

    const citasHoy = await Cita.find({
      tenantId: tid,
      medico: medicoId,
      fechaHora: { $gte: hoyInicio, $lte: hoyFin },
      estado: { $in: ['pendiente', 'confirmada'] }
    }).populate('paciente', 'nombre apellido apellidoPaterno telefono').sort({ fechaHora: 1 });

    if (citasHoy.length === 0) {
      return {
        success: true,
        notificadosCount: 0,
        totalCitas: 0,
        message: 'No hay pacientes con citas activas para el día de hoy.'
      };
    }

    let notificadosCount = 0;

    for (const cita of citasHoy) {
      const pac = cita.paciente;
      if (!pac?.telefono) continue;

      const nombrePac = `${pac.nombre} ${pac.apellidoPaterno || pac.apellido || ''}`.trim();
      const horaOriginal = new Date(cita.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });

      let mensajePaciente = '';

      if (tipo === 'cancelacion') {
        mensajePaciente = `👨‍⚕️ *AVISO IMPORTANTE DE SU CONSULTA MÉDICA*\n\n` +
          `Estimado(a) *${nombrePac}*,\n` +
          `Le informamos que por un imprevisto médico de fuerza mayor, el *${nombreDoctor}* no podrá atender consultas el día de hoy.\n\n` +
          (motivoPersonalizado ? `📋 *Detalle:* ${motivoPersonalizado}\n` : '') +
          `Su cita ha sido registrada para *reprogramación prioritaria* sin ningún costo adicional.\n\n` +
          `Para reagendar su cita con el especialista, puede responder directamente a este mensaje o acudir a recepción. Le ofrecemos una sincera disculpa por los inconvenientes. 🏥`;

        cita.observaciones = `${cita.observaciones || ''} [CANCELADA POR IMPREVISTO MÉDICO: ${new Date().toLocaleTimeString('es-MX')}]`.trim();
        cita.estado = 'cancelada';
        await cita.save();
      } else {
        // Demora / Retraso
        const fechaEstimada = new Date(cita.fechaHora.getTime() + minutosDemora * 60000);
        const horaEstimada = fechaEstimada.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });

        mensajePaciente = `👨‍⚕️ *AVISO DE SU CITA MÉDICA DE HOY*\n\n` +
          `Estimado(a) *${nombrePac}*,\n` +
          `Le informamos que el *${nombreDoctor}* se encuentra atendiendo una urgencia y presenta un retraso aproximado de *~${minutosDemora} minutos*.\n\n` +
          `⏰ *Hora original de cita:* ${horaOriginal}\n` +
          `⏳ *Nueva hora aproximada de atención:* ${horaEstimada}\n` +
          (motivoPersonalizado ? `📋 *Nota:* ${motivoPersonalizado}\n` : '') +
          `\nLe pedimos su valiosa comprensión y paciencia para brindarle la mejor atención médica posible. Agradecemos su espera. 🏥`;

        cita.observaciones = `${cita.observaciones || ''} [AVISO DE DEMORA ${minutosDemora}M ENVIADO: ${new Date().toLocaleTimeString('es-MX')}]`.trim();
        await cita.save();
      }

      try {
        await this.enviarTexto(pac.telefono, mensajePaciente, 'sistema', null, tid);
        notificadosCount++;
      } catch (envErr) {
        console.warn(`⚠️ Error enviando aviso de imprevisto a ${pac.telefono}:`, envErr.message);
      }
    }

    console.log(`🚨 [WhatsApp - Tenant ${tid}] Aviso de ${tipo} enviado a ${notificadosCount}/${citasHoy.length} pacientes del ${nombreDoctor}`);

    return {
      success: true,
      medico: nombreDoctor,
      tipo,
      minutosDemora,
      notificadosCount,
      totalCitas: citasHoy.length
    };
  }

  // 🧠 Procesamiento Integral del Mensaje Entrante para el Tenant
  async procesarMensajeEntrante(msg, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);
    const config = await this.obtenerConfiguracion(tid);
    if (!config || !config.botActivo) return;

    const remitenteJid = msg.from;
    const tel10 = this.extraerTelefono10Digitos(remitenteJid);
    const nombreContacto = msg._data?.notifyName || '';

    // 1. Identificar si es un paciente registrado en esta clínica (tenant)
    let pacienteRegistrado = null;
    try {
      pacienteRegistrado = await Paciente.findOne({ telefono: tel10, tenantId: tid });
    } catch (e) {}

    let nombreSaludo = pacienteRegistrado ? pacienteRegistrado.nombre : (nombreContacto || 'estimado(a) paciente');

    let cuerpoTexto = (msg.body || '').trim();
    let tipoMensajeDetectado = 'texto';
    let mediaDescargada = null;

    // 📥 Descarga de Multimedia si el mensaje contiene adjuntos
    if (msg.hasMedia) {
      try {
        mediaDescargada = await msg.downloadMedia();
      } catch (errMedia) {
        console.error(`⚠️ [WhatsApp - Tenant ${tid}] Error al descargar archivo multimedia:`, errMedia.message);
      }
    }

    // 🎙️ A. DETECCIÓN Y PROCESAMIENTO DE AUDIO / NOTA DE VOZ CON GEMINI
    if (mediaDescargada && (msg.type === 'ptt' || msg.type === 'audio' || (mediaDescargada.mimetype && mediaDescargada.mimetype.startsWith('audio/')))) {
      tipoMensajeDetectado = 'audio';
      try {
        const resAudio = await geminiService.transcribirAudioWhatsApp(mediaDescargada.data, mediaDescargada.mimetype);
        if (resAudio && resAudio.transcripcion) {
          cuerpoTexto = resAudio.transcripcion;
          console.log(`🎙️ [WhatsApp Audio - Tenant ${tid}] Transcripción lograda para ${tel10}: "${cuerpoTexto}"`);
        } else {
          cuerpoTexto = '[Audio recibido sin transcripción]';
        }
      } catch (audioErr) {
        console.error('Error al transcribir audio WhatsApp:', audioErr.message);
        cuerpoTexto = '[Nota de voz recibida]';
      }
    }

    // 🖼️ B. DETECCIÓN Y PROCESAMIENTO DE IMÁGENES CON GEMINI VISION
    let infoImagenProcesada = null;
    if (mediaDescargada && (msg.type === 'image' || (mediaDescargada.mimetype && mediaDescargada.mimetype.startsWith('image/')))) {
      tipoMensajeDetectado = 'imagen';
      try {
        infoImagenProcesada = await geminiService.analizarImagenWhatsApp(mediaDescargada.data, mediaDescargada.mimetype);
        console.log(`🖼️ [WhatsApp Imagen - Tenant ${tid}] Analizada para ${tel10}:`, infoImagenProcesada?.tipoDocumento, infoImagenProcesada?.resumenVisual);
        cuerpoTexto = msg.body ? `${msg.body} [Foto: ${infoImagenProcesada?.resumenVisual || 'Documento adjunto'}]` : `[Foto: ${infoImagenProcesada?.resumenVisual || 'Documento adjunto'}]`;
      } catch (imgErr) {
        console.error('Error al analizar imagen WhatsApp:', imgErr.message);
        cuerpoTexto = msg.body || '[Imagen recibida]';
      }
    }

    // 2. Guardar mensaje entrante en la BD asociado a este Tenant
    try {
      const nuevoMsg = await WhatsAppMensaje.create({
        tenantId: tid,
        telefono: tel10,
        nombreContacto: nombreContacto || (pacienteRegistrado ? `${pacienteRegistrado.nombre} ${pacienteRegistrado.apellidoPaterno || ''}` : ''),
        direccion: 'entrante',
        emisor: 'paciente',
        mensaje: cuerpoTexto || (tipoMensajeDetectado === 'audio' ? '🎤 [Nota de voz]' : '🖼️ [Imagen adjunta]'),
        tipoMensaje: tipoMensajeDetectado,
        leido: false
      });

      if (this.io) {
        this.io.emit('whatsapp:mensaje_nuevo', nuevoMsg);
        this.io.to(`tenant:${tid}`).emit('whatsapp:mensaje_nuevo', nuevoMsg);
      }
    } catch (dbErr) {
      console.error(`Error guardando mensaje entrante en BD para tenant ${tid}:`, dbErr.message);
    }

    // 3. Verificar si el bot está en pausa por Atención Humana para este número en este tenant
    const pausaExpira = sesion.sesionesPausadas.get(tel10);
    if (pausaExpira && new Date() < pausaExpira) {
      console.log(`⏸️ [WhatsApp - Tenant ${tid}] Bot pausado para ${tel10} hasta ${pausaExpira.toLocaleTimeString()}`);
      return;
    } else if (pausaExpira) {
      sesion.sesionesPausadas.delete(tel10);
    }

    // ⏰ CONFIRMACIÓN O CANCELACIÓN DE CITA POR EL PACIENTE (1 = Confirmar, 2 = Cancelar)
    const textoSimple = cuerpoTexto.toLowerCase().trim();
    if (['1', 'confirmar', 'confirmo', 'si confirmo', 'sí confirmo'].includes(textoSimple)) {
      const ahora = new Date();
      const inicioHoy = new Date(ahora);
      inicioHoy.setHours(0, 0, 0, 0);
      const enTresDias = new Date(ahora);
      enTresDias.setDate(ahora.getDate() + 3);

      const citaPendiente = await Cita.findOne({
        tenantId: tid,
        $or: [
          { paciente: pacienteRegistrado?._id },
          { pacienteTelefono: tel10 }
        ],
        fechaHora: { $gte: inicioHoy, $lte: enTresDias },
        estado: { $in: ['pendiente', 'agendada'] }
      }).populate('medico').sort({ fechaHora: 1 });

      if (citaPendiente) {
        citaPendiente.estado = 'confirmada';
        await citaPendiente.save();

        if (this.io) {
          this.io.emit('citas:actualizada', citaPendiente);
          this.io.to(`tenant:${tid}`).emit('citas:actualizada', citaPendiente);
        }

        const hora = new Date(citaPendiente.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
        const docNombre = citaPendiente.medico ? `Dr(a). ${citaPendiente.medico.nombre} ${citaPendiente.medico.apellidoPaterno || ''}`.trim() : 'su especialista';
        const respConf = `✅ *¡CITA CONFIRMADA CON ÉXITO!*\n\n` +
          `Estimado(a) *${nombreSaludo}*, su asistencia a la cita con el *${docNombre}* a las *${hora}* ha quedado registrada como *CONFIRMADA* en el sistema de la clínica.\n\n` +
          `Le sugerimos presentarse 10 minutos antes. ¡Agradecemos su puntualidad! 🩺`;

        await msg.reply(respConf);
        this.guardarMensajeBot(tel10, respConf, tid);
        return;
      }
    }

    if (['2', 'cancelar', 'cancelo', 'cancelar cita', 'no podre', 'no podré'].includes(textoSimple)) {
      const ahora = new Date();
      const inicioHoy = new Date(ahora);
      inicioHoy.setHours(0, 0, 0, 0);
      const enTresDias = new Date(ahora);
      enTresDias.setDate(ahora.getDate() + 3);

      const citaPendiente = await Cita.findOne({
        tenantId: tid,
        $or: [
          { paciente: pacienteRegistrado?._id },
          { pacienteTelefono: tel10 }
        ],
        fechaHora: { $gte: inicioHoy, $lte: enTresDias },
        estado: { $in: ['pendiente', 'agendada', 'confirmada'] }
      }).populate('medico').sort({ fechaHora: 1 });

      if (citaPendiente) {
        citaPendiente.estado = 'cancelada';
        citaPendiente.observaciones = `${citaPendiente.observaciones || ''} [CANCELADA POR PACIENTE VÍA WHATSAPP: ${new Date().toLocaleString('es-MX')}]`.trim();
        await citaPendiente.save();

        if (this.io) {
          this.io.emit('citas:actualizada', citaPendiente);
          this.io.to(`tenant:${tid}`).emit('citas:actualizada', citaPendiente);
        }

        const respCanc = `❌ *CITA CANCELADA*\n\n` +
          `Estimado(a) *${nombreSaludo}*, su cita médica ha sido cancelada conforme a su solicitud y el horario ha sido liberado en la agenda.\n\n` +
          `Si desea agendar para otra fecha, puede escribirnos por este medio o acudir a recepción. ¡Agradecemos su aviso! 🏥`;

        await msg.reply(respCanc);
        this.guardarMensajeBot(tel10, respCanc, tid);
        return;
      }
    }

    // 👨‍⚕️ INTERACCIÓN EXCLUSIVA CON MÉDICOS: Gestión de Imprevistos, Retrasos y Agenda
    let medicoEmisor = null;
    try {
      medicoEmisor = await Medico.findOne({
        tenantId: tid,
        activo: true,
        $or: [
          { telefono: tel10 },
          { telefono: { $regex: tel10 } }
        ]
      });
    } catch (e) {}

    if (medicoEmisor) {
      const textoLimpio = cuerpoTexto.toLowerCase().trim();
      const solicitudPendiente = sesion.solicitudesImprevisto?.get(tel10);

      // A. El médico responde con "SI" para confirmar el aviso a sus pacientes
      if (solicitudPendiente && solicitudPendiente.expira > new Date()) {
        const esSi = ['si', 'sí', 'ok', '1', 'adelante', 'dale', 'confirmar', 'confirmo', 'avisa', 'avisar', 'avisales', 'por favor'].includes(textoLimpio);
        const esNo = ['no', 'cancelar', 'cancela', '0', 'descartar', 'olvidalo'].includes(textoLimpio);

        if (esSi) {
          sesion.solicitudesImprevisto.delete(tel10);
          try {
            const resNotif = await this.notificarImprevistoPacientes({
              medicoId: solicitudPendiente.medicoId,
              tipo: solicitudPendiente.tipo,
              minutosDemora: solicitudPendiente.minutosDemora,
              tenantId: tid
            });

            const respDoc = `✅ *¡AVISO ENVIADO CON ÉXITO!*\n\n` +
              `Estimado(a) *Dr(a). ${medicoEmisor.nombre}*, se notificó por WhatsApp a sus *${resNotif.notificadosCount} paciente(s)* citados para el día de hoy.\n\n` +
              `Cualquier cambio se reflejará en su agenda. ¡Le deseamos lo mejor en su jornada! 🩺`;

            await msg.reply(respDoc);
            this.guardarMensajeBot(tel10, respDoc, tid);
            return;
          } catch (errNotif) {
            console.error('Error al notificar imprevisto de médico:', errNotif.message);
            const errResp = `⚠️ Ocurrió un error al notificar a los pacientes: ${errNotif.message}`;
            await msg.reply(errResp);
            this.guardarMensajeBot(tel10, errResp, tid);
            return;
          }
        } else if (esNo) {
          sesion.solicitudesImprevisto.delete(tel10);
          const respCancel = `❌ *SOLICITUD DESCARTADA*\n\nEntendido *Dr(a). ${medicoEmisor.nombre}*. No se envió ningún mensaje a sus pacientes de hoy.`;
          await msg.reply(respCancel);
          this.guardarMensajeBot(tel10, respCancel, tid);
          return;
        }
      }

      // B. El médico reporta un nuevo imprevisto, retraso o cancelación por WhatsApp
      const esImprevisto = textoLimpio.includes('imprevisto') || 
        textoLimpio.includes('retraso') || 
        textoLimpio.includes('demora') || 
        textoLimpio.includes('tarde') || 
        textoLimpio.includes('urgencia') || 
        textoLimpio.includes('no podre') || 
        textoLimpio.includes('no voy a poder') || 
        textoLimpio.includes('cancelar') ||
        textoLimpio.includes('no llego');

      if (esImprevisto) {
        const esCancelacion = textoLimpio.includes('no podre') || 
          textoLimpio.includes('no voy a poder') || 
          textoLimpio.includes('cancela') || 
          textoLimpio.includes('no asisto') ||
          textoLimpio.includes('no llego hoy');

        const tipo = esCancelacion ? 'cancelacion' : 'demora';

        let minutosDemora = 30; // Por defecto
        const matchMin = textoLimpio.match(/(\d+)\s*(?:min|minuto|minutos)/);
        const matchHora = textoLimpio.match(/(?:1|una)\s*hora/);
        const matchDosHoras = textoLimpio.match(/(?:2|dos)\s*horas/);

        if (matchMin) {
          minutosDemora = parseInt(matchMin[1], 10);
        } else if (matchDosHoras) {
          minutosDemora = 120;
        } else if (matchHora) {
          minutosDemora = 60;
        }

        const hoyInicio = new Date();
        hoyInicio.setHours(0, 0, 0, 0);
        const hoyFin = new Date();
        hoyFin.setHours(23, 59, 59, 999);

        const citasHoy = await Cita.find({
          tenantId: tid,
          medico: medicoEmisor._id,
          fechaHora: { $gte: hoyInicio, $lte: hoyFin },
          estado: { $in: ['pendiente', 'confirmada'] }
        }).populate('paciente', 'nombre apellido apellidoPaterno telefono').sort({ fechaHora: 1 });

        if (citasHoy.length === 0) {
          const respSinCitas = `👨‍⚕️ *Dr(a). ${medicoEmisor.nombre}*, detectamos su aviso pero *no tiene citas activas programadas para el día de hoy*, por lo que no es necesario notificar a pacientes. ¡Que tenga un excelente día! ✨`;
          await msg.reply(respSinCitas);
          this.guardarMensajeBot(tel10, respSinCitas, tid);
          return;
        }

        // Guardar solicitud pendiente (expira en 10 minutos)
        if (!sesion.solicitudesImprevisto) sesion.solicitudesImprevisto = new Map();
        sesion.solicitudesImprevisto.set(tel10, {
          medicoId: medicoEmisor._id,
          medicoNombre: `${medicoEmisor.nombre} ${medicoEmisor.apellidoPaterno || ''}`.trim(),
          tipo,
          minutosDemora,
          citas: citasHoy,
          expira: new Date(Date.now() + 10 * 60 * 1000)
        });

        const listaPacientes = citasHoy.map((c, i) => {
          const hora = new Date(c.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
          const pac = c.paciente ? `${c.paciente.nombre} ${c.paciente.apellidoPaterno || ''}`.trim() : 'Paciente';
          return `${i + 1}️⃣ *${hora}* - ${pac}`;
        }).join('\n');

        const detalleTipo = tipo === 'cancelacion' 
          ? '❌ *CANCELACIÓN DE CONSULTAS DE HOY*' 
          : `⏱️ *RETRASO ESTIMADO DE ~${minutosDemora} MINUTOS*`;

        const promptConfirmacion = `👨‍⚕️ *AVISO DE IMPREVISTO DETECTADO*\n\n` +
          `Estimado(a) *Dr(a). ${medicoEmisor.nombre}*:\n` +
          `• *Situación:* ${detalleTipo}\n` +
          `• *Pacientes citados para hoy (${citasHoy.length}):*\n${listaPacientes}\n\n` +
          `¿Desea que les enviemos un aviso por WhatsApp a sus pacientes informándoles?\n\n` +
          `👉 *Responda "SI" para autorizar el envío inmediato.*\n` +
          `👉 *O responda "NO" para descartar.*`;

        await msg.reply(promptConfirmacion);
        this.guardarMensajeBot(tel10, promptConfirmacion, tid);
        return;
      }
    }

    // 📸 ACCIÓN ESPECIAL 1: Auto-registrar paciente si es una IDENTIFICACIÓN OFICIAL (INE)
    if (infoImagenProcesada && infoImagenProcesada.tipoDocumento === 'ine' && infoImagenProcesada.datosExtraidos) {
      const d = infoImagenProcesada.datosExtraidos;
      const nombreExt = d.nombre || 'Paciente';
      const apPat = d.apellidoPaterno || 'WhatsApp';
      const curpExt = (d.curp || '').toUpperCase().trim();

      if (!pacienteRegistrado && curpExt) {
        try {
          const nuevoP = await Paciente.create({
            tenantId: tid,
            nombre: nombreExt,
            apellidoPaterno: apPat,
            apellidoMaterno: d.apellidoMaterno || '',
            curp: curpExt,
            telefono: tel10,
            genero: d.genero || 'Otro',
            direccion: d.direccion || '',
            fechaNacimiento: d.fechaNacimiento ? new Date(d.fechaNacimiento) : new Date(1995, 0, 1),
            activo: true
          });
          pacienteRegistrado = nuevoP;
          nombreSaludo = `${nuevoP.nombre} ${nuevoP.apellidoPaterno}`;
          console.log(`✨ [WhatsApp Auto-Registro INE - Tenant ${tid}] Paciente ${nuevoP.nombre} ${nuevoP.apellidoPaterno} registrado con CURP ${curpExt}`);
        } catch (e) {
          console.warn('Aviso en registro INE:', e.message);
        }
      }

      const respuestaINE = `📋 *¡IDENTIFICACIÓN DETECTADA Y REGISTRADA!*\n\n` +
        `Estimado(a) *${nombreSaludo}*, hemos registrado tu identificación oficial en la clínica:\n` +
        `• *Nombre:* ${nombreExt} ${apPat} ${d.apellidoMaterno || ''}\n` +
        (curpExt ? `• *CURP:* ${curpExt}\n` : '') +
        `• *Teléfono:* ${tel10}\n\n` +
        `Tu expediente ha quedado vinculado exitosamente. ¿En qué podemos apoyarte hoy? (Citas, Análisis de Laboratorio, Horarios o Turnos) 🩺`;

      await msg.reply(respuestaINE);
      this.guardarMensajeBot(tel10, respuestaINE, tid);
      return;
    }

    // 📄 ACCIÓN ESPECIAL 2: Si es una RECETA MÉDICA
    if (infoImagenProcesada && infoImagenProcesada.tipoDocumento === 'receta') {
      const d = infoImagenProcesada.datosExtraidos || {};
      const listaMeds = (d.medicamentos || []).join(', ');
      const listaEstudios = (d.estudiosSolicitados || []).join(', ');

      let respReceta = `📄 *RECETA / ORDEN MÉDICA IDENTIFICADA*\n\n` +
        `Hemos procesado la imagen de tu prescripción médica:\n` +
        (d.medico ? `• *Médico Emisor:* ${d.medico}\n` : '') +
        (listaMeds ? `• *Medicamentos:* ${listaMeds}\n` : '') +
        (listaEstudios ? `• *Estudios Solicitados:* ${listaEstudios}\n` : '') +
        `\n${infoImagenProcesada.mensajeRespuestaSugerido || '¿Deseas cotizar estos análisis en nuestro laboratorio o consultar existencias en farmacia?'}`;

      await msg.reply(respReceta);
      this.guardarMensajeBot(tel10, respReceta, tid);
      return;
    }

    // 🩺 ACCIÓN ESPECIAL 3: Si es una FOTO CLÍNICA O CONSULTA VISUAL
    if (infoImagenProcesada && infoImagenProcesada.tipoDocumento === 'foto_clinica') {
      const respFoto = `🩺 *CONSULTA VISUAL RECIBIDA*\n\n` +
        `${infoImagenProcesada.mensajeRespuestaSugerido || 'Hemos recibido tu imagen médica. Recuerda que para un diagnóstico certero es fundamental la valoración presencial con nuestros especialistas.'}\n\n` +
        `¿Te gustaría agendar una cita médica de valoración presencial? 📅`;

      await msg.reply(respFoto);
      this.guardarMensajeBot(tel10, respFoto, tid);
      return;
    }

    // Normalizar texto para el resto de intenciones
    const texto = cuerpoTexto.toLowerCase().trim();

    // 4. TRANSACCIÓN 1: Consulta de Resultados de Laboratorio de esta clínica
    if (texto.includes('resultado') || texto.includes('analisis') || texto.includes('estudio') || texto.startsWith('folio') || texto.startsWith('orden')) {
      const regexFolio = /(?:folio|orden|#)?\s*([a-zA-Z0-9\-_]{3,20})/i;
      const match = texto.match(regexFolio);
      const posibleFolio = match ? match[1].replace(/^(folio|orden|#)/i, '').trim() : '';

      let resultadoEncontrado = null;
      if (posibleFolio && posibleFolio.length >= 2) {
        resultadoEncontrado = await Resultado.findOne({
          tenantId: tid,
          $or: [
            { folioOrden: new RegExp(`^${posibleFolio}$`, 'i') },
            { paciente: new RegExp(posibleFolio, 'i') }
          ]
        }).sort({ createdAt: -1 });
      }

      if (!resultadoEncontrado && pacienteRegistrado) {
        resultadoEncontrado = await Resultado.findOne({
          tenantId: tid,
          paciente: new RegExp(pacienteRegistrado.nombre, 'i')
        }).sort({ createdAt: -1 });
      }

      if (resultadoEncontrado) {
        if (resultadoEncontrado.estado === 'VALIDADO') {
          await msg.reply(`📄 Localizamos tu estudio con folio *#${resultadoEncontrado.folioOrden}* (Paciente: ${resultadoEncontrado.paciente}). Generando tu PDF oficial...`);
          try {
            const pdfBuffer = await generarResultadoPDF(resultadoEncontrado);
            await this.enviarPDF(remitenteJid, pdfBuffer, `Resultado_${resultadoEncontrado.folioOrden}.pdf`, `✅ Aquí tienes tu reporte oficial de laboratorio.`, 'bot', tid);
            return;
          } catch (pdfErr) {
            console.error('Error generando PDF de resultado:', pdfErr);
            await msg.reply(`⚠️ Ocurrió un inconveniente al generar el PDF. Por favor acércate a recepción o solicita apoyo.`);
            return;
          }
        } else {
          await msg.reply(`🧪 Tu estudio con folio *#${resultadoEncontrado.folioOrden}* se encuentra en estado *${resultadoEncontrado.estado}*. Te notificaremos tan pronto sea validado por el químico.`);
          return;
        }
      }
    }

    // 5. TRANSACCIÓN 2: Consulta de Turno en Sala de Espera
    if (texto.includes('turno') || texto.includes('ticket') || /^[apu]-\d{3}$/i.test(texto)) {
      const matchTurno = texto.match(/([apu]-\d{3})/i);
      const numeroBuscado = matchTurno ? matchTurno[1].toUpperCase() : '';

      let turnoEncontrado = null;
      const hoyInicio = new Date();
      hoyInicio.setHours(0, 0, 0, 0);

      if (numeroBuscado) {
        turnoEncontrado = await Turno.findOne({
          tenantId: tid,
          numero: numeroBuscado,
          fecha: { $gte: hoyInicio }
        });
      } else if (pacienteRegistrado) {
        turnoEncontrado = await Turno.findOne({
          tenantId: tid,
          paciente: pacienteRegistrado._id,
          fecha: { $gte: hoyInicio },
          estado: { $in: ['espera', 'llamando', 'atendiendo'] }
        }).sort({ createdAt: -1 });
      }

      if (turnoEncontrado) {
        if (turnoEncontrado.estado === 'espera') {
          const turnosDelante = await Turno.countDocuments({
            tenantId: tid,
            fecha: { $gte: hoyInicio },
            estado: 'espera',
            createdAt: { $lt: turnoEncontrado.createdAt }
          });

          const tiempoEstimado = (turnosDelante + 1) * 10;

          await msg.reply(
            `🎟️ *Estado de tu Turno: ${turnoEncontrado.numero}*\n\n` +
            `• Paciente: *${turnoEncontrado.nombrePaciente}*\n` +
            `• Servicio: *${turnoEncontrado.servicio}*\n` +
            `• Consultorio asignado: *${turnoEncontrado.consultorio}*\n` +
            `• Personas antes que tú: *${turnosDelante}*\n` +
            `• Tiempo estimado de espera: ~*${tiempoEstimado} minutos*.\n\n` +
            `Te avisaremos por aquí cuando el médico te llame. 🔔`
          );
          return;
        } else if (turnoEncontrado.estado === 'llamando') {
          await msg.reply(`🚨 *¡TU TURNO ESTÁ SIENDO LLAMADO!* Por favor preséntate de inmediato en *${turnoEncontrado.consultorio}*.`);
          return;
        } else if (turnoEncontrado.estado === 'atendiendo') {
          await msg.reply(`👨‍⚕️ El turno *${turnoEncontrado.numero}* se encuentra actualmente en atención en *${turnoEncontrado.consultorio}*.`);
          return;
        } else {
          await msg.reply(`✅ El turno *${turnoEncontrado.numero}* ya fue completado el día de hoy.`);
          return;
        }
      }
    }

    // 6. MENÚ DE OPCIONES INTERACTIVAS
    const opcionesActivas = (config.opcionesMenu || []).filter(op => op.activo);
    const numerosEmoji = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

    // 6.1 Saludo o solicitud del menú
    const esSaludo = texto.includes('hola') || texto.includes('buenos dias') || texto.includes('buenas tardes') || texto.includes('buenas noches') || texto === 'menu' || texto === 'opciones' || texto === 'ayuda' || texto === 'inicio' || texto === 'servicios';

    if (esSaludo) {
      let mensajeMenu = `👋 ¡Hola, *${nombreSaludo}*!\nBienvenido al asistente de *${config.nombreClinica}*.\n\n` +
        `${config.mensajeBienvenida || 'Por favor responde con el número de la opción que necesitas:'}\n\n`;

      opcionesActivas.forEach((op, index) => {
        const emoji = numerosEmoji[index] || `*${index + 1}.*`;
        mensajeMenu += `${emoji} *${op.titulo}*\n`;
        if (op.descripcion) {
          mensajeMenu += `   _${op.descripcion}_\n`;
        }
      });

      mensajeMenu += `\n💬 _Escribe el número de la opción, tu duda o escribe 'mis resultados' / 'turno A-001'._`;

      await msg.reply(mensajeMenu);
      this.guardarMensajeBot(tel10, mensajeMenu, tid);
      return;
    }

    // 6.2 Coincidencia con una opción por número o título
    for (let i = 0; i < opcionesActivas.length; i++) {
      const op = opcionesActivas[i];
      const numeroIndex = String(i + 1);
      const clave = (op.clave || '').toLowerCase().trim();
      const titulo = (op.titulo || '').toLowerCase().trim();

      if (texto === numeroIndex || (clave && texto === clave) || (clave && texto.includes(clave)) || (titulo && texto.includes(titulo))) {
        if (op.titulo.toLowerCase().includes('recep') || op.titulo.toLowerCase().includes('asesor') || op.respuesta.toLowerCase().includes('recep')) {
          const minutosPausa = config.tiempoPausaHumanaMinutos || 30;
          const hasta = new Date(Date.now() + minutosPausa * 60000);
          sesion.sesionesPausadas.set(tel10, hasta);
          
          if (this.io) {
            const solicitud = {
              tenantId: tid,
              telefono: tel10,
              nombre: nombreSaludo,
              fecha: new Date()
            };
            this.io.emit('whatsapp:solicitud_humana', solicitud);
            this.io.to(`tenant:${tid}`).emit('whatsapp:solicitud_humana', solicitud);
          }
        }

        await msg.reply(op.respuesta);
        this.guardarMensajeBot(tel10, op.respuesta, tid);
        return;
      }
    }

    // 6.3 Horarios y Ubicación
    if (texto.includes('horario') || texto.includes('hora')) {
      const resp = `🕐 *Horarios de Atención:*\n\n${config.horarios}`;
      await msg.reply(resp);
      this.guardarMensajeBot(tel10, resp, tid);
      return;
    }

    if (texto.includes('ubicacion') || texto.includes('direccion') || texto.includes('donde estan') || texto.includes('mapa')) {
      const resp = `📍 *Ubicación de la Clínica:*\n\n${config.ubicacion}`;
      await msg.reply(resp);
      this.guardarMensajeBot(tel10, resp, tid);
      return;
    }

    // 7. ASISTENCIA INTELIGENTE CON GEMINI IA RESILIENTE & AGENDAMIENTO
    if (config.iaActiva !== false && texto.length > 2) {
      try {
        let conversacion = sesion.memoriaConversacion.get(tel10);
        if (!conversacion || (Date.now() - conversacion.lastActive) > 20 * 60 * 1000) {
          conversacion = { historial: [], lastActive: Date.now() };
        }

        conversacion.historial.push({ role: 'user', text: msg.body });
        if (conversacion.historial.length > 6) {
          conversacion.historial = conversacion.historial.slice(-6);
        }

        const historialContexto = conversacion.historial.map(h => `${h.role === 'user' ? 'Paciente' : 'Asistente'}: ${h.text}`).join('\n');

        // Auto-registro de paciente si indica su nombre
        if (!pacienteRegistrado && (texto.includes('soy ') || texto.includes('me llamo') || texto.includes('mi nombre es') || texto.includes('habla '))) {
          const matchNombre = msg.body.match(/(?:soy|me llamo|mi nombre es|habla)\s+([A-ZÁÉÍÓÚÑa-záéíóúñ\s]{3,40})/i);
          if (matchNombre && matchNombre[1]) {
            const nombreExtraido = matchNombre[1].replace(/(y\s+quiero|para|con|por|gracias|hola).*/i, '').trim();
            if (nombreExtraido.length >= 3 && !nombreExtraido.includes('\n')) {
              try {
                const partes = nombreExtraido.split(/\s+/);
                const p = await Paciente.create({
                  tenantId: tid,
                  nombre: partes[0] || 'Paciente',
                  apellidoPaterno: partes.length > 1 ? partes[1] : 'WhatsApp',
                  apellidoMaterno: partes.length > 2 ? partes.slice(2).join(' ') : '',
                  telefono: tel10,
                  genero: 'Otro',
                  fechaNacimiento: new Date(1995, 0, 1),
                  activo: true
                });
                console.log(`✨ [WhatsApp Auto-Registro - Tenant ${tid}] Paciente ${p.nombre} ${p.apellidoPaterno} registrado con teléfono ${tel10}`);
                pacienteRegistrado = p;
                nombreSaludo = `${p.nombre} ${p.apellidoPaterno}`;
              } catch (e) {
                console.warn('Auto-registro WhatsApp aviso:', e.message);
              }
            }
          }
        }

        // Obtener médicos disponibles de esta clínica
        let catalogoMedicos = [];
        try {
          catalogoMedicos = await Medico.find({ tenantId: tid, activo: true }).select('_id nombre apellidoPaterno especialidad');
        } catch (e) {}

        const medicosTexto = catalogoMedicos.map(m => `- Dr(a). ${m.nombre} ${m.apellidoPaterno || ''} (Especialidad: ${m.especialidad}, ID: ${m._id})`).join('\n');

        const esIntencionCita = (texto.includes('cita') || texto.includes('agendar') || texto.includes('consulta') || texto.includes('apartar')) && config.agendarCitasConIA !== false;

        const prompt = `
          Eres el asistente médico virtual inteligente, amable, empático y profesional de "${config.nombreClinica}".
          Nombre del paciente: ${nombreSaludo}.
          Teléfono: ${tel10}.
          ${pacienteRegistrado ? 'El paciente ya está registrado en la base de datos de la clínica.' : 'Si el paciente no ha dicho su nombre, pídeselo cordialmente para registrarlo.'}
          
          Contexto de la clínica:
          - Horarios: ${config.horarios}
          - Ubicación: ${config.ubicacion}
          - Ayunos e instrucciones de laboratorio: ${config.instruccionesAyuno}
          - Médicos disponibles:\n${medicosTexto || 'Consulta General'}
          ${config.promptPersonalizadoIA ? `\nInstrucciones adicionales del administrador:\n${config.promptPersonalizadoIA}` : ''}
          
          Historial de conversación reciente:
          ${historialContexto}

          Mensaje recibido del paciente: "${msg.body}"

          ${esIntencionCita ? `
          IMPORTANTE - AGENDAMIENTO DE CITAS:
          Si el paciente quiere agendar una cita y ya especificó médico/especialidad y fecha aproximada, responde en formato JSON:
          {
            "accion": "agendar_cita",
            "medicoId": "ID_DEL_MEDICO_O_VACIO",
            "fechaSugeridaTexto": "mañana a las 4pm",
            "motivo": "Consulta de valoración",
            "respuestaTexto": "Texto amable confirmando la cita al paciente."
          }
          Si aún faltan datos (fecha o especialidad), responde en texto normal pidiendo los datos faltantes.
          ` : `Responde en texto normal en español con emojis amables (máximo 2 párrafos concisos).`}
        `;

        let respuestaIA = '';
        geminiService._init();

        const resIA = await geminiService._executeGenerativeCall(
          prompt,
          { respuestaTexto: `¡Hola ${nombreSaludo}! Gracias por comunicarte con ${config.nombreClinica}. ¿En qué podemos ayudarte hoy?` },
          null
        );

        if (resIA && resIA.data) {
          if (typeof resIA.data === 'object' && resIA.data.accion === 'agendar_cita' && resIA.data.medicoId && pacienteRegistrado) {
            try {
              const fechaCita = new Date();
              fechaCita.setDate(fechaCita.getDate() + 1);
              fechaCita.setHours(10, 0, 0, 0);

              const nuevaCita = await Cita.create({
                tenantId: tid,
                paciente: pacienteRegistrado._id,
                medico: resIA.data.medicoId,
                fechaHora: fechaCita,
                motivoVisita: resIA.data.motivo || 'Consulta agendada por WhatsApp IA',
                estado: 'pendiente',
                creadaPor: pacienteRegistrado._id
              });

              const medicoAsignado = catalogoMedicos.find(m => String(m._id) === String(resIA.data.medicoId));
              const nombreMed = medicoAsignado ? `Dr(a). ${medicoAsignado.nombre}` : 'Médico Especialista';

              respuestaIA = `📅 *¡CITA PRE-AGENDADA CON ÉXITO!*\n\n` +
                `Hola *${nombreSaludo}*, hemos registrado tu solicitud de consulta:\n` +
                `👨‍⚕️ *Especialista:* ${nombreMed}\n` +
                `📋 *Motivo:* ${nuevaCita.motivoVisita}\n` +
                `⏳ *Estado:* Pendiente de confirmación por recepción.\n\n` +
                `Te avisaremos por aquí tan pronto sea confirmada. ¡Que tengas un excelente día! 🌟`;

              console.log(`📅 [WhatsApp IA - Tenant ${tid}] Cita creada automáticamente para ${pacienteRegistrado.nombre}: ID ${nuevaCita._id}`);
            } catch (citaErr) {
              console.warn('Error al auto-agendar cita con IA:', citaErr.message);
              respuestaIA = resIA.data.respuestaTexto || `¡Hola ${nombreSaludo}! Hemos recibido tu interés en agendar una cita. Un asesor de recepción te confirmará los horarios disponibles a la brevedad. 🩺`;
            }
          } else if (typeof resIA.data === 'object' && resIA.data.respuestaTexto) {
            respuestaIA = resIA.data.respuestaTexto;
          } else if (typeof resIA.data === 'string') {
            respuestaIA = resIA.data;
          } else {
            respuestaIA = `¡Hola ${nombreSaludo}! Gracias por escribir a ${config.nombreClinica}. Estamos a tu servicio para citas, estudios de laboratorio y turnos. 🏥`;
          }
        } else {
          respuestaIA = `¡Hola ${nombreSaludo}! Gracias por comunicarte con ${config.nombreClinica}. ¿En qué podemos orientarte hoy? 🩺`;
        }

        conversacion.historial.push({ role: 'assistant', text: respuestaIA });
        conversacion.lastActive = Date.now();
        sesion.memoriaConversacion.set(tel10, conversacion);

        await msg.reply(`🤖 ${respuestaIA}`);
        this.guardarMensajeBot(tel10, `🤖 ${respuestaIA}`, tid);
      } catch (err) {
        console.error(`Error procesando IA WhatsApp para tenant ${tid}:`, err.message);
      }
    }
  }

  async guardarMensajeBot(telefono, mensaje, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId);
    try {
      const nuevoMsg = await WhatsAppMensaje.create({
        tenantId: tid,
        telefono: telefono,
        direccion: 'saliente',
        emisor: 'bot',
        mensaje: mensaje,
        tipoMensaje: 'texto',
        leido: true
      });

      if (this.io) {
        this.io.emit('whatsapp:mensaje_nuevo', nuevoMsg);
        this.io.to(`tenant:${tid}`).emit('whatsapp:mensaje_nuevo', nuevoMsg);
      }
    } catch (e) {
      console.error(`Error al registrar mensaje del bot en BD para tenant ${tid}:`, e.message);
    }
  }

  // Activar o desactivar pausa de atención humana
  togglePausaHumana(telefono, activar = true, minutos = 30, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);
    const tel10 = this.extraerTelefono10Digitos(telefono);

    if (activar) {
      const expira = new Date(Date.now() + minutos * 60000);
      sesion.sesionesPausadas.set(tel10, expira);
      return { pausado: true, expira };
    } else {
      sesion.sesionesPausadas.delete(tel10);
      return { pausado: false, expira: null };
    }
  }

  estaPausado(telefono, tenantId = null) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);
    const tel10 = this.extraerTelefono10Digitos(telefono);
    const expira = sesion.sesionesPausadas.get(tel10);
    if (expira && new Date() < expira) {
      return { pausado: true, expira };
    }
    return { pausado: false, expira: null };
  }

  // ⏰ Programador Automático de Recordatorios de Citas (24h previas)
  iniciarCronRecordatorios() {
    if (this._cronRecordatoriosIniciado) return;
    this._cronRecordatoriosIniciado = true;

    // Ejecutar verificación inicial a los 10 segundos
    setTimeout(() => {
      this.ejecutarRecordatoriosCitasManana().catch(err => {
        console.warn('⚠️ [WhatsApp] Error en ciclo inicial de recordatorios:', err.message);
      });
    }, 10000);

    // Revisar periódicamente cada 30 minutos
    this._intervalRecordatorios = setInterval(() => {
      this.ejecutarRecordatoriosCitasManana().catch(err => {
        console.warn('⚠️ [WhatsApp] Error en ciclo periódico de recordatorios:', err.message);
      });
    }, 30 * 60 * 1000);

    console.log('⏰ [WhatsApp] Cron de Recordatorios Automáticos de Citas (24h) iniciado.');
  }

  // 🔍 Buscar citas del día siguiente y enviar recordatorio con confirmación interactiva
  async ejecutarRecordatoriosCitasManana() {
    const ahora = new Date();
    const mananaInicio = new Date(ahora);
    mananaInicio.setDate(ahora.getDate() + 1);
    mananaInicio.setHours(0, 0, 0, 0);

    const mananaFin = new Date(ahora);
    mananaFin.setDate(ahora.getDate() + 1);
    mananaFin.setHours(23, 59, 59, 999);

    const configs = await WhatsAppConfig.find({ botActivo: true }).catch(() => []);
    const tenantIds = new Set(configs.map(c => String(c.tenantId)));
    tenantIds.add('6a9ab69279bcc86d3d170bce');

    for (const tid of tenantIds) {
      const sesion = this.obtenerSesion(tid);
      if (sesion.estado !== 'conectado' || !sesion.client) continue;

      try {
        const citasManana = await Cita.find({
          tenantId: tid,
          fechaHora: { $gte: mananaInicio, $lte: mananaFin },
          estado: { $in: ['pendiente', 'agendada'] },
          recordatorio24hEnviado: { $ne: true }
        }).populate('paciente').populate('medico');

        for (const cita of citasManana) {
          const telefono = cita.paciente?.telefono || cita.pacienteTelefono;
          if (!telefono) continue;

          const nombrePac = cita.paciente 
            ? `${cita.paciente.nombre} ${cita.paciente.apellidoPaterno || cita.paciente.apellido || ''}`.trim() 
            : (cita.pacienteNombre || 'Paciente');

          const nombreMed = cita.medico 
            ? `Dr(a). ${cita.medico.nombre} ${cita.medico.apellidoPaterno || ''}`.trim() 
            : 'su médico especialista';

          const horaTexto = new Date(cita.fechaHora).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
          const fechaTexto = new Date(cita.fechaHora).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
          const clinicaNombre = sesion.configBot?.nombreClinica || 'Clínica & Laboratorio';

          const mensaje = `⏰ *RECORDATORIO DE CITA MÉDICA*\n\n` +
            `Estimado(a) *${nombrePac}*,\n` +
            `Le recordamos que tiene una cita médica programada para el día de *mañana*:\n\n` +
            `• 👨‍⚕️ *Especialista:* ${nombreMed}\n` +
            `• 📋 *Motivo / Consulta:* ${cita.motivoVisita || 'Consulta Médica'}\n` +
            `• 📅 *Fecha:* ${fechaTexto}\n` +
            `• ⏰ *Hora:* ${horaTexto}\n` +
            `• 🏥 *Clínica:* ${clinicaNombre}\n\n` +
            `Por favor, responda a este mensaje con un número para confirmar o cancelar:\n\n` +
            `👉 *1* - Para *CONFIRMAR* su asistencia.\n` +
            `👉 *2* - Para *CANCELAR* su cita.\n\n` +
            `¡Agradecemos su puntualidad! Le recomendamos llegar 10 minutos antes. 🩺`;

          try {
            await this.enviarTexto(telefono, mensaje, 'sistema', null, tid);
            cita.recordatorio24hEnviado = true;
            await cita.save();
            console.log(`⏰ [WhatsApp - Tenant ${tid}] Recordatorio 24h enviado exitosamente a ${nombrePac} (${telefono})`);
          } catch (envErr) {
            console.warn(`⚠️ Error enviando recordatorio a ${telefono}:`, envErr.message);
          }
        }
      } catch (errLoop) {
        console.error(`Error buscando citas para recordatorio en tenant ${tid}:`, errLoop.message);
      }
    }
  }

  // 📢 Enviar Difusión Masiva con pausas anti-spam automáticas
  async enviarDifusionMasiva({ audiencia, mensaje, tenantId, emisorId }) {
    const tid = this.obtenerTenantId(tenantId);
    const sesion = this.obtenerSesion(tid);

    if (sesion.estado !== 'conectado' || !sesion.client) {
      throw new Error('El Agente de WhatsApp de la clínica no está conectado. Por favor vincula tu WhatsApp.');
    }

    let contactos = [];
    if (audiencia === 'pacientes' || audiencia === 'todos') {
      const pacientes = await Paciente.find({
        tenantId: tid,
        activo: true,
        telefono: { $exists: true, $ne: '' }
      }).lean();
      contactos = contactos.concat(pacientes.map(p => ({
        tipo: 'paciente',
        nombre: `${p.nombre} ${p.apellidoPaterno || ''}`.trim(),
        telefono: p.telefono
      })));
    }

    if (audiencia === 'medicos' || audiencia === 'todos') {
      const medicos = await Medico.find({
        tenantId: tid,
        activo: true,
        telefono: { $exists: true, $ne: '' }
      }).lean();
      contactos = contactos.concat(medicos.map(m => ({
        tipo: 'medico',
        nombre: `Dr(a). ${m.nombre} ${m.apellidoPaterno || ''}`.trim(),
        telefono: m.telefono
      })));
    }

    // Filtrar números únicos válidos
    const mapaNumeros = new Map();
    for (const c of contactos) {
      const tel10 = this.extraerTelefono10Digitos(c.telefono);
      if (tel10 && tel10.length === 10 && !mapaNumeros.has(tel10)) {
        mapaNumeros.set(tel10, c);
      }
    }

    const listaFinal = Array.from(mapaNumeros.values());
    if (listaFinal.length === 0) {
      return { success: true, enviados: 0, total: 0, message: 'No se encontraron contactos con teléfono válido en la audiencia seleccionada.' };
    }

    // Enviar en segundo plano para no congelar la API
    (async () => {
      let enviados = 0;
      let fallidos = 0;
      const total = listaFinal.length;

      for (let i = 0; i < total; i++) {
        const contacto = listaFinal[i];
        const textoPersonalizado = mensaje.replace(/{nombre}/gi, contacto.nombre || 'Estimado(a) paciente');

        try {
          await this.enviarTexto(contacto.telefono, textoPersonalizado, 'difusion', emisorId, tid);
          enviados++;
        } catch (err) {
          fallidos++;
          console.warn(`⚠️ Error al enviar difusión a ${contacto.telefono}:`, err.message);
        }

        if (this.io) {
          const progreso = {
            audiencia,
            enviados,
            fallidos,
            total,
            porcentaje: Math.round(((i + 1) / total) * 100),
            completado: i === total - 1
          };
          this.io.emit('whatsapp:difusion_progreso', progreso);
          this.io.to(`tenant:${tid}`).emit('whatsapp:difusion_progreso', progreso);
        }

        // Pausa anti-spam de 2.5 segundos
        if (i < total - 1) {
          await new Promise(r => setTimeout(r, 2500));
        }
      }

      console.log(`📢 [WhatsApp - Tenant ${tid}] Difusión completada: ${enviados}/${total} enviados, ${fallidos} fallidos.`);
    })().catch(err => {
      console.error('Error en difusión masiva:', err);
    });

    return {
      success: true,
      total: listaFinal.length,
      message: `Difusión iniciada en segundo plano para ${listaFinal.length} contacto(s).`
    };
  }
}

module.exports = new WhatsAppService();
