const crypto = require('crypto');
const Turno = require('../models/Turno');
const DispositivoKiosco = require('../models/DispositivoKiosco');
const Configuracion = require('../models/configuracion');
const Organizacion = require('../models/Organizacion');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const logAction = require('../utils/logAction');
const { 
  crearTurnoSchema, 
  cambiarEstadoTurnoSchema, 
  activarKioscoSchema, 
  actualizarPinKioscoSchema 
} = require('../validators/turnoValidator');

// 📋 Obtener todos los turnos del día de hoy
exports.obtenerTurnosHoy = catchAsync(async (req, res, next) => {
  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);

  const finHoy = new Date();
  finHoy.setHours(23, 59, 59, 999);

  const turnos = await Turno.find({
    fecha: { $gte: inicioHoy, $lte: finHoy }
  })
  .populate('paciente', 'nombre apellidoPaterno curp')
  .populate('medico', 'nombre especialidad')
  .populate('creadoPor', 'nickname')
  .sort({ createdAt: 1 });

  res.status(200).json({
    status: 'success',
    results: turnos.length,
    data: turnos
  });
});

// ➕ Generar un nuevo turno/ticket
exports.crearTurno = catchAsync(async (req, res, next) => {
  const { error } = crearTurnoSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const { nombrePaciente, paciente, medico, servicio, prioridad, consultorio, motivo } = req.body;

  // 🛡️ Seguridad de Dispositivo Kiosco:
  // Si no hay un usuario autenticado (médico o recepcionista logueado en la clínica),
  // se exige que la petición provenga de un dispositivo Kiosco/Tableta previamente activado con PIN.
  let activeTenantId = req.tenantId;
  let dispositivo = null;

  if (!req.user) {
    const kioscoToken = req.headers['x-kiosco-token'] || req.body.kioscoToken;
    if (!kioscoToken) {
      return next(new AppError('Dispositivo no autorizado. Para emitir turnos, este Kiosco requiere activación con el PIN de la clínica.', 403));
    }

    dispositivo = await DispositivoKiosco.findOne({ token: kioscoToken, activo: true });
    if (!dispositivo) {
      return next(new AppError('Dispositivo Kiosco no registrado o revocado por la clínica.', 403));
    }

    if (!activeTenantId && dispositivo.tenantId) {
      activeTenantId = dispositivo.tenantId;
    }

    // Actualizar último uso e IP del dispositivo autorizado
    dispositivo.ultimoUso = new Date();
    dispositivo.ip = req.ip || req.connection?.remoteAddress || dispositivo.ip;
    await dispositivo.save();
  }

  if (!activeTenantId) {
    const defaultOrg = await Organizacion.findOne();
    if (defaultOrg) activeTenantId = defaultOrg._id;
  }

  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);

  const finHoy = new Date();
  finHoy.setHours(23, 59, 59, 999);

  // Consecutivo del día
  const totalHoy = await Turno.countDocuments({ fecha: { $gte: inicioHoy, $lte: finHoy } });
  const numeroConsecutivo = String(totalHoy + 1).padStart(3, '0');
  const prefijo = prioridad === 'preferencial' ? 'P' : (prioridad === 'alta' ? 'U' : 'A');
  const numeroTicket = `${prefijo}-${numeroConsecutivo}`;

  const nuevoTurno = new Turno({
    numero: numeroTicket,
    nombrePaciente,
    paciente: paciente || null,
    medico: medico || null,
    servicio: servicio || 'Consulta General',
    prioridad: prioridad || 'normal',
    consultorio: consultorio || 'Consultorio 1',
    motivo: motivo || '',
    estado: 'espera',
    creadoPor: req.user?.id || null,
    tenantId: activeTenantId
  });

  await nuevoTurno.save();
  await nuevoTurno.populate([
    { path: 'paciente', select: 'nombre apellidoPaterno curp' },
    { path: 'medico', select: 'nombre especialidad' }
  ]);

  // Registro en la bitácora
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Turno ${numeroTicket} generado para ${nombrePaciente}`,
    req,
    io: req.app.get('io')
  });

  // 🖨️ Procesar impresión térmica automática si está configurada por red
  const { procesarImpresionTurno } = require('../services/impresoraService');
  procesarImpresionTurno(nuevoTurno).catch(err => {
    console.error('Error al enviar ticket a impresora térmica:', err.message);
  });

  // Notificar por WebSockets
  const io = req.app.get('io');
  if (io) {
    io.emit('turno:actualizado', { tipo: 'creado', turno: nuevoTurno });
    io.emit('notification', {
      type: 'info',
      message: `🎟️ Turno ${numeroTicket} generado (${nombrePaciente})`,
      nickname: req.user?.nickname || 'Sistema'
    });
  }

  res.status(201).json({
    status: 'success',
    data: nuevoTurno
  });
});

// 🔄 Cambiar estado de un turno (Llamar, Atender, Completar, Cancelar)
exports.cambiarEstadoTurno = catchAsync(async (req, res, next) => {
  const { error } = cambiarEstadoTurnoSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const { id } = req.params;
  const { estado, consultorio } = req.body;

  const turno = await Turno.findById(id);
  if (!turno) {
    return next(new AppError('No se encontró el turno solicitado', 404));
  }

  turno.estado = estado;
  if (consultorio) {
    turno.consultorio = consultorio;
  }

  if (estado === 'llamando') {
    turno.llamadoAt = new Date();
  } else if (estado === 'completado' || estado === 'cancelado') {
    turno.completadoAt = new Date();
  }

  await turno.save();
  await turno.populate([
    { path: 'paciente', select: 'nombre apellidoPaterno curp' },
    { path: 'medico', select: 'nombre especialidad' }
  ]);

  // Registro en la bitácora
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Turno ${turno.numero} cambió a estado ${estado.toUpperCase()}`,
    req,
    io: req.app.get('io')
  });

  // Notificar por WebSockets
  const io = req.app.get('io');
  if (io) {
    io.emit('turno:actualizado', { tipo: 'estado', turno });
    if (estado === 'llamando') {
      io.emit('turno:llamado', {
        numero: turno.numero,
        nombrePaciente: turno.nombrePaciente,
        consultorio: turno.consultorio,
        medicoNombre: turno.medico ? `Dr. ${turno.medico.nombre}` : null
      });

      // 📱 Notificación automática al WhatsApp del paciente
      const whatsappService = require('../services/whatsappService');
      whatsappService.notificarLlamadoTurno(turno, req.tenantId || turno.tenantId).catch(err => {
        console.error('Error notificando turno por WhatsApp:', err.message);
      });
    }
  }

  res.status(200).json({
    status: 'success',
    data: turno
  });
});

// 📊 Métricas y Resumen de la cola de turnos
exports.obtenerResumenTurnos = catchAsync(async (req, res, next) => {
  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);

  const finHoy = new Date();
  finHoy.setHours(23, 59, 59, 999);

  const total = await Turno.countDocuments({ fecha: { $gte: inicioHoy, $lte: finHoy } });
  const enEspera = await Turno.countDocuments({ fecha: { $gte: inicioHoy, $lte: finHoy }, estado: 'espera' });
  const enAtencion = await Turno.countDocuments({ fecha: { $gte: inicioHoy, $lte: finHoy }, estado: { $in: ['llamando', 'atendiendo'] } });
  const completados = await Turno.countDocuments({ fecha: { $gte: inicioHoy, $lte: finHoy }, estado: 'completado' });

  res.status(200).json({
    status: 'success',
    data: {
      total,
      enEspera,
      enAtencion,
      completados
    }
  });
});

// 🔍 Consultar estado público de un turno por su número (para el ticket digital)
exports.consultarTurnoPublico = catchAsync(async (req, res, next) => {
  const { numero } = req.params;
  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);

  const turno = await Turno.findOne({
    numero: String(numero).toUpperCase(),
    fecha: { $gte: inicioHoy }
  }).select('numero servicio consultorio estado prioridad createdAt nombrePaciente');

  if (!turno) {
    return res.status(200).json({
      status: 'success',
      data: null
    });
  }

  res.status(200).json({
    status: 'success',
    data: turno
  });
});

// 📱 Activar y emparejar un dispositivo Kiosco/Tableta mediante PIN
exports.activarKiosco = catchAsync(async (req, res, next) => {
  const { error } = activarKioscoSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const { pin, nombre } = req.body;

  let pinValido = '1234';
  if (req.tenantId) {
    const org = await Organizacion.findById(req.tenantId);
    if (org?.kioscoPin) pinValido = org.kioscoPin;
  } else {
    const config = await Configuracion.findOne();
    if (config?.kioscoPin) pinValido = config.kioscoPin;
  }

  if (String(pin).trim() !== String(pinValido).trim()) {
    return next(new AppError('PIN de activación incorrecto. Solicítalo al administrador de la clínica.', 401));
  }

  const token = 'kiosco_' + crypto.randomBytes(24).toString('hex');
  const ip = req.ip || req.connection?.remoteAddress || '';
  const userAgent = req.headers['user-agent'] || '';

  let activeTenantId = req.tenantId;
  if (!activeTenantId) {
    const defaultOrg = await Organizacion.findOne();
    if (defaultOrg) activeTenantId = defaultOrg._id;
  }

  const nuevoDispositivo = await DispositivoKiosco.create({
    token,
    nombre: nombre || 'Tableta Kiosco',
    ip,
    userAgent,
    activo: true,
    ultimoUso: new Date(),
    tenantId: activeTenantId || null
  });

  await logAction({
    userId: null,
    nickname: 'Terminal Kiosco',
    action: `Dispositivo Kiosco autorizado: "${nuevoDispositivo.nombre}" (IP: ${ip})`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: 'Dispositivo Kiosco activado y vinculado correctamente',
    data: {
      token,
      nombre: nuevoDispositivo.nombre,
      id: nuevoDispositivo._id
    }
  });
});

// 🔍 Verificar si el dispositivo Kiosco actual está autorizado
exports.verificarKiosco = catchAsync(async (req, res, next) => {
  const token = req.headers['x-kiosco-token'] || req.query.token;
  if (!token) {
    return res.status(200).json({
      status: 'fail',
      autorizado: false,
      message: 'No se proporcionó token de dispositivo'
    });
  }

  const dispositivo = await DispositivoKiosco.findOne({ token, activo: true });
  if (!dispositivo) {
    return res.status(200).json({
      status: 'fail',
      autorizado: false,
      message: 'Dispositivo no registrado o revocado'
    });
  }

  dispositivo.ultimoUso = new Date();
  dispositivo.ip = req.ip || req.connection?.remoteAddress || dispositivo.ip;
  await dispositivo.save();

  res.status(200).json({
    status: 'success',
    autorizado: true,
    data: {
      id: dispositivo._id,
      nombre: dispositivo.nombre,
      ultimoUso: dispositivo.ultimoUso
    }
  });
});

// 📋 Listar dispositivos Kiosco registrados (Solo personal autenticado)
exports.listarDispositivosKiosco = catchAsync(async (req, res, next) => {
  const query = { activo: true };
  if (req.tenantId) query.tenantId = req.tenantId;

  const dispositivos = await DispositivoKiosco.find(query).sort({ ultimoUso: -1 });

  res.status(200).json({
    status: 'success',
    results: dispositivos.length,
    data: dispositivos
  });
});

// 🚫 Revocar acceso a un dispositivo Kiosco registrado
exports.revocarDispositivoKiosco = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const dispositivo = await DispositivoKiosco.findByIdAndUpdate(
    id,
    { activo: false },
    { new: true }
  );

  if (!dispositivo) {
    return next(new AppError('Dispositivo no encontrado', 404));
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Administrador',
    action: `Acceso revocado a dispositivo Kiosco: "${dispositivo.nombre}"`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: 'Acceso del dispositivo revocado exitosamente'
  });
});

// 🔑 Obtener PIN de Kiosco actual (Solo autenticados)
exports.obtenerPinKiosco = catchAsync(async (req, res, next) => {
  let pin = '1234';
  if (req.tenantId) {
    const org = await Organizacion.findById(req.tenantId);
    if (org?.kioscoPin) pin = org.kioscoPin;
  } else {
    const config = await Configuracion.findOne();
    if (config?.kioscoPin) pin = config.kioscoPin;
  }

  res.status(200).json({
    status: 'success',
    pin
  });
});

// ✏️ Actualizar PIN de Kiosco (Solo autenticados)
exports.actualizarPinKiosco = catchAsync(async (req, res, next) => {
  const { error } = actualizarPinKioscoSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const { pin } = req.body;

  if (req.tenantId) {
    await Organizacion.findByIdAndUpdate(req.tenantId, { kioscoPin: pin });
  }

  let config = await Configuracion.findOne();
  if (!config) {
    config = new Configuracion({ kioscoPin: pin });
  } else {
    config.kioscoPin = pin;
  }
  await config.save();

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Administrador',
    action: 'Actualizó el PIN maestro de activación para Kioscos/Tabletas',
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: 'PIN de Kiosco actualizado correctamente',
    pin
  });
});

