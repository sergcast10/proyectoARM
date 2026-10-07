const whatsappService = require('../services/whatsappService');
const WhatsAppMensaje = require('../models/WhatsAppMensaje');
const Paciente = require('../models/paciente');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const logAction = require('../utils/logAction');
const mongoose = require('mongoose');
const { 
  enviarMensajeSchema, 
  configuracionBotSchema,
  toggleAtencionHumanaSchema,
  difusionMasivaSchema
} = require('../validators/whatsappValidator');

// 📊 1. Obtener estado actual de la conexión de WhatsApp y configuración persistida (Tenant-scoped)
exports.obtenerEstado = catchAsync(async (req, res, next) => {
  const tenantId = req.tenantId;
  const sesion = whatsappService.obtenerSesion(tenantId);
  const config = await whatsappService.obtenerConfiguracion(tenantId);

  const tieneSesionEnDisco = whatsappService.tieneSesionEnDisco(tenantId);
  const clienteGuardado = config?.clienteConectado?.numero ? config.clienteConectado : null;
  const infoConexionFinal = sesion.infoConexion || clienteGuardado;

  res.status(200).json({
    status: 'success',
    data: {
      tenantId: sesion.tenantId,
      estado: sesion.estado,
      qrCode: sesion.qrCode,
      infoConexion: infoConexionFinal,
      tieneSesionGuardada: !!(tieneSesionEnDisco || clienteGuardado),
      clienteRegistrado: clienteGuardado,
      configBot: config
    }
  });
});

// 🔌 2. Conectar e inicializar sesión de WhatsApp para la clínica activa (Genera QR)
exports.conectarWhatsApp = catchAsync(async (req, res, next) => {
  const io = req.app.get('io');
  whatsappService.setIO(io);
  
  const tenantId = req.tenantId;
  whatsappService.inicializar(tenantId);

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Inicialización de vinculación de Agente WhatsApp solicitada para clínica (${tenantId || 'global'})`,
    req,
    io
  });

  const sesion = whatsappService.obtenerSesion(tenantId);

  res.status(200).json({
    status: 'success',
    message: 'Servicio de WhatsApp de la clínica inicializado. Aguarde la generación del código QR.',
    data: {
      tenantId: sesion.tenantId,
      estado: sesion.estado
    }
  });
});

// 🔴 3. Desconectar sesión activa de WhatsApp de la clínica
exports.desconectarWhatsApp = catchAsync(async (req, res, next) => {
  const tenantId = req.tenantId;
  await whatsappService.desconectar(tenantId);

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Sesión de WhatsApp desconectada para clínica (${tenantId || 'global'})`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: 'Sesión de WhatsApp de la clínica cerrada correctamente.'
  });
});

// 📤 4. Enviar mensaje por WhatsApp (Prueba o Respuesta de Asesor)
exports.enviarMensajePrueba = catchAsync(async (req, res, next) => {
  const { error, value } = enviarMensajeSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }

  const { numero, mensaje, esAsesor } = value;
  const emisor = esAsesor ? 'asesor' : 'sistema';
  const tenantId = req.tenantId;
  const result = await whatsappService.enviarTexto(numero, mensaje, emisor, req.user?.id, tenantId);

  // Si es un asesor humano respondiendo, pausar el bot para este número automáticamente
  if (esAsesor) {
    const config = await whatsappService.obtenerConfiguracion(tenantId);
    whatsappService.togglePausaHumana(numero, true, config?.tiempoPausaHumanaMinutos || 30, tenantId);
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Mensaje de WhatsApp (${emisor}) enviado a ${numero}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: `Mensaje enviado exitosamente a ${numero}`,
    data: result
  });
});

// ⚙️ 5. Actualizar configuración del Bot IA en MongoDB para la clínica
exports.actualizarConfiguracionBot = catchAsync(async (req, res, next) => {
  const { error, value } = configuracionBotSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }

  const tenantId = req.tenantId;
  const configActualizada = await whatsappService.actualizarConfiguracion(value, tenantId);

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: 'Configuración de Bot de WhatsApp actualizada',
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: 'Configuración del Bot de WhatsApp guardada en base de datos.',
    data: configActualizada
  });
});

// 💬 6. Obtener lista de chats / conversaciones activas (Aislado por Tenant)
exports.obtenerChats = catchAsync(async (req, res, next) => {
  const tenantId = req.tenantId;
  const matchStage = {};

  if (tenantId) {
    matchStage.tenantId = mongoose.Types.ObjectId.isValid(tenantId)
      ? new mongoose.Types.ObjectId(tenantId)
      : tenantId;
  }

  const pipeline = [
    ...(Object.keys(matchStage).length ? [{ $match: matchStage }] : []),
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: '$telefono',
        ultimoMensaje: { $first: '$mensaje' },
        ultimaFecha: { $first: '$createdAt' },
        direccionUltimo: { $first: '$direccion' },
        emisorUltimo: { $first: '$emisor' },
        nombreContacto: { $first: '$nombreContacto' },
        noLeidos: {
          $sum: {
            $cond: [{ $and: [{ $eq: ['$leido', false] }, { $eq: ['$direccion', 'entrante'] }] }, 1, 0]
          }
        }
      }
    },
    { $sort: { ultimaFecha: -1 } }
  ];

  const chats = await WhatsAppMensaje.aggregate(pipeline);

  // Completar nombres de pacientes de esta clínica si existen en BD
  const telefonos = chats.map(c => c._id);
  const pacienteQuery = { telefono: { $in: telefonos } };
  if (tenantId) {
    pacienteQuery.tenantId = tenantId;
  }
  const pacientes = await Paciente.find(pacienteQuery).select('nombre apellidoPaterno telefono');
  const mapaPacientes = new Map(pacientes.map(p => [p.telefono, `${p.nombre} ${p.apellidoPaterno || ''}`.trim()]));

  const chatsFormateados = chats.map(c => {
    const estadoPausa = whatsappService.estaPausado(c._id, tenantId);
    return {
      telefono: c._id,
      nombre: mapaPacientes.get(c._id) || c.nombreContacto || 'Desconocido',
      ultimoMensaje: c.ultimoMensaje,
      ultimaFecha: c.ultimaFecha,
      direccionUltimo: c.direccionUltimo,
      emisorUltimo: c.emisorUltimo,
      noLeidos: c.noLeidos,
      atencionHumanaPausada: estadoPausa.pausado,
      pausaExpira: estadoPausa.expira
    };
  });

  res.status(200).json({
    status: 'success',
    results: chatsFormateados.length,
    data: chatsFormateados
  });
});

// 📜 7. Obtener mensajes de un chat específico (Aislado por Tenant)
exports.obtenerMensajesChat = catchAsync(async (req, res, next) => {
  const { telefono } = req.params;
  const tenantId = req.tenantId;
  const tel10 = whatsappService.extraerTelefono10Digitos(telefono);

  const query = { telefono: tel10 };
  if (tenantId) {
    query.tenantId = tenantId;
  }

  const mensajes = await WhatsAppMensaje.find(query)
    .sort({ createdAt: 1 })
    .populate('usuarioAsesor', 'nickname');

  // Marcar como leídos
  await WhatsAppMensaje.updateMany(
    { ...query, direccion: 'entrante', leido: false },
    { $set: { leido: true } }
  );

  const estadoPausa = whatsappService.estaPausado(tel10, tenantId);

  res.status(200).json({
    status: 'success',
    results: mensajes.length,
    data: {
      mensajes,
      atencionHumana: estadoPausa
    }
  });
});

// ⏸️ 8. Alternar pausa de Bot / Atención Humana
exports.toggleAtencionHumana = catchAsync(async (req, res, next) => {
  const { error, value } = toggleAtencionHumanaSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }

  const { telefono, activar, minutosPausa } = value;
  const tenantId = req.tenantId;
  const resultado = whatsappService.togglePausaHumana(telefono, activar, minutosPausa, tenantId);

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `${activar ? 'Pausa' : 'Reanudación'} de bot para WhatsApp ${telefono}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: activar ? `Bot pausado para ${telefono} por ${minutosPausa} minutos.` : `Bot reanudado para ${telefono}.`,
    data: resultado
  });
});

// 📢 9. Enviar Difusión Masiva (Broadcast)
exports.enviarDifusionMasiva = catchAsync(async (req, res, next) => {
  const { error, value } = difusionMasivaSchema.validate(req.body);
  if (error) {
    return next(new AppError(error.details[0].message, 400));
  }

  const tenantId = req.tenantId;
  const { audiencia, mensaje } = value;

  const resultado = await whatsappService.enviarDifusionMasiva({
    audiencia,
    mensaje,
    tenantId,
    emisorId: req.user?.id
  });

  await logAction({
    userId: req.user?.id,
    nickname: req.user?.nickname || 'Usuario',
    action: `Inició difusión masiva por WhatsApp para ${resultado.total} contactos (${audiencia})`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    data: resultado
  });
});
