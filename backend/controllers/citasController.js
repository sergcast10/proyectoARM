const Cita = require('../models/citas');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const logAction = require('../utils/logAction');
const whatsappService = require('../services/whatsappService');
const { crearCitaSchema, cambiarEstadoCitaSchema } = require('../validators/citasValidator');

// ➕ Crear cita (El paciente o el Admin pueden crear)
exports.crearCita = catchAsync(async (req, res, next) => {
  const { error } = crearCitaSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const data = { ...req.body };
  
  // Si el usuario es paciente, forzamos que el "pacienteId" de la cita sea su propio ID de referencia
  if (req.user.rol === 'paciente') {
    data.paciente = req.user.referenciaId;
  }

  if (req.user.rol !== 'paciente' && !data.paciente) {
    if (!data.pacienteNombre || !data.pacienteNombre.trim()) {
      data.pacienteNombre = 'Público General';
    }
    data.paciente = null;
  }
  
  data.creadaPor = req.user.id; // Vincula al usuario creador
  
  const nuevaCita = new Cita(data);
  await nuevaCita.save();

  // 📝 Registro en la bitácora
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Cita médica programada para el ${nuevaCita.fechaHora.toLocaleString('es-MX')}`,
    req,
    io: req.app.get('io')
  });

  // 📱 Notificar automáticamente por WhatsApp al Paciente y al Médico (Turno de hoy / Cita)
  whatsappService.notificarCitaAgendada(nuevaCita._id, req.tenantId).catch(err => {
    console.warn('⚠️ [WhatsApp] Aviso al notificar cita creada:', err.message);
  });

  // Emitir notificación si la cita es para hoy
  const hoy = new Date();
  const fechaCita = new Date(nuevaCita.fechaHora);
  if (fechaCita.toDateString() === hoy.toDateString()) {
    const io = req.app.get('io');
    if (io) {
      io.emit('notification', {
        type: 'warning',
        message: `📅 ¡Atención! Se programó una nueva cita para HOY a las ${fechaCita.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} HRS`,
        nickname: req.user?.nickname || 'Sistema'
      });
    }
  }

  res.status(201).json({
    status: 'success',
    data: nuevaCita
  });
});

// 📅 Obtener citas del día de hoy
exports.obtenerCitasHoy = catchAsync(async (req, res, next) => {
  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);

  const finHoy = new Date();
  finHoy.setHours(23, 59, 59, 999);

  let query = {
    fechaHora: { $gte: inicioHoy, $lte: finHoy },
    estado: { $nin: ['cancelada'] }
  };

  if (req.user.rol === 'medico') {
    if (req.user.referenciaId) query.medico = req.user.referenciaId;
  } else if (req.user.rol === 'paciente') {
    if (req.user.referenciaId) query.paciente = req.user.referenciaId;
  }

  const citasHoy = await Cita.find(query)
    .populate('paciente', 'nombre apellido apellidoPaterno email telefono')
    .populate('medico', 'nombre especialidad direccionConsultorio')
    .sort({ fechaHora: 1 });

  res.status(200).json({
    status: 'success',
    results: citasHoy.length,
    data: citasHoy
  });
});

// 📋 Listar citas
exports.listarCitas = catchAsync(async (req, res, next) => {
  let query = {};

  // Segregación de información por Roles Estrictos
  if (req.user.rol === 'medico') {
    if (!req.user.referenciaId) return next(new AppError('Su cuenta de usuario no está bien vinculada a su perfil de médico.', 403));
    query.medico = req.user.referenciaId;
  } else if (req.user.rol === 'paciente') {
    if (!req.user.referenciaId) return next(new AppError('Su cuenta de usuario no está vinculada a un perfil de paciente.', 403));
    query.paciente = req.user.referenciaId;
  }
  // Si es 'admin', ve todo...

  const citas = await Cita.find(query)
    .populate('paciente', 'nombre apellido apellidoPaterno email telefono')
    .populate('medico', 'nombre especialidad direccionConsultorio')
    .sort({ fechaHora: 1 });

  res.status(200).json({
    status: 'success',
    results: citas.length,
    data: citas
  });
});

// ✏️ Actualizar estado de cita (Aprobar, Cancelar, etc.)
exports.cambiarEstadoCita = catchAsync(async (req, res, next) => {
  const { error } = cambiarEstadoCitaSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const { id } = req.params;
  const { estado, observaciones } = req.body;

  const cita = await Cita.findById(id);
  if (!cita) return next(new AppError('Cita no encontrada', 404));

  // Validaciones de seguridad de Rol
  if (req.user.rol === 'medico') {
    // Un médico solo puede editar sus propias citas
    const isOwner = cita.medico.toString() === req.user.referenciaId?.toString();
    if (!isOwner) return next(new AppError('No tienes permisos para alterar la cita de otro doctor', 403));
  } else if (req.user.rol === 'paciente') {
    // Paciente solo puede cancelar su propia cita, no puede "atenderla"
    const isOwner = cita.paciente?.toString() === req.user.referenciaId?.toString();
    if (!isOwner) return next(new AppError('Solo puedes alterar tus propias citas', 403));
    if (estado && estado !== 'cancelada') {
      return next(new AppError('Los pacientes solo pueden cancelar citas, no confirmarlas ni marcarlas como atendidas', 403));
    }
  }

  if (estado) cita.estado = estado;
  if (observaciones) cita.observaciones = observaciones;

  await cita.save();

  // 📝 Registro en la bitácora
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Estado de cita ${cita._id} actualizado a: ${cita.estado}`,
    req,
    io: req.app.get('io')
  });

  // 📱 Si la cita se confirma, notificar automáticamente a paciente y doctor
  if (estado === 'confirmada') {
    whatsappService.notificarCitaAgendada(cita._id, req.tenantId).catch(err => {
      console.warn('⚠️ [WhatsApp] Aviso al notificar cita confirmada:', err.message);
    });
  }

  res.status(200).json({
    status: 'success',
    data: cita
  });
});

// 🔄 Reprogramar fecha y hora de una cita médica (Soporte Drag & Drop)
exports.reprogramarCita = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { fechaHora, observaciones } = req.body;

  const cita = await Cita.findById(id);
  if (!cita) return next(new AppError('Cita no encontrada', 404));

  // Validaciones de seguridad por rol
  if (req.user.rol === 'medico') {
    const isOwner = cita.medico.toString() === req.user.referenciaId?.toString();
    if (!isOwner) return next(new AppError('No tienes permisos para reprogramar la cita de otro doctor', 403));
  } else if (req.user.rol === 'paciente') {
    const isOwner = cita.paciente?.toString() === req.user.referenciaId?.toString();
    if (!isOwner) return next(new AppError('Solo puedes reprogramar tus propias citas', 403));
  }

  const fechaAnterior = cita.fechaHora;
  cita.fechaHora = new Date(fechaHora);
  if (observaciones) {
    cita.observaciones = observaciones;
  }

  await cita.save();
  await cita.populate([
    { path: 'paciente', select: 'nombre apellido apellidoPaterno email telefono' },
    { path: 'medico', select: 'nombre especialidad direccionConsultorio' }
  ]);

  // Registro en la bitácora
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Cita reprogramada al ${cita.fechaHora.toLocaleString('es-MX')}`,
    req,
    io: req.app.get('io')
  });

  // Notificar por WebSockets
  const io = req.app.get('io');
  if (io) {
    io.emit('cita:actualizada', { tipo: 'reprogramada', cita });
    io.emit('notification', {
      type: 'info',
      message: `📅 Cita reprogramada para el ${cita.fechaHora.toLocaleDateString('es-MX')} a las ${cita.fechaHora.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} HRS`,
      nickname: req.user?.nickname || 'Sistema'
    });
  }

  // Notificar por WhatsApp
  whatsappService.notificarCitaAgendada(cita._id, req.tenantId).catch(err => {
    console.warn('⚠️ [WhatsApp] Aviso al notificar cita reprogramada:', err.message);
  });

  res.status(200).json({
    status: 'success',
    message: 'Cita reprogramada correctamente',
    data: cita
  });
});

const Receta = require('../models/receta');

// 📋 Obtener historial clínico de pacientes atendidos por un médico
exports.obtenerHistorialPorMedico = catchAsync(async (req, res, next) => {
  const medicoId = req.params.medicoId || req.user?.referenciaId;

  if (!medicoId) {
    return next(new AppError('Debes especificar el ID del médico o tener perfil médico asignado', 400));
  }

  // 1. Obtener todas las citas del médico (enfocadas en atendidas o confirmadas)
  const citas = await Cita.find({ medico: medicoId })
    .populate('paciente', 'nombre apellidoPaterno apellidoMaterno curp telefono email fechaNacimiento genero alergias avisosMedicos')
    .populate('medico', 'nombre apellidoPaterno especialidad cedulaProfesional')
    .sort({ fechaHora: -1 });

  // 2. Obtener recetas emitidas por este médico
  const recetas = await Receta.find({ medico: medicoId })
    .populate('paciente', 'nombre apellidoPaterno apellidoMaterno curp')
    .sort({ fecha: -1 });

  // 3. Métricas
  const hoy = new Date().toDateString();
  const citasHoy = citas.filter(c => new Date(c.fechaHora).toDateString() === hoy);
  const atendidas = citas.filter(c => c.estado === 'atendida');
  const enEspera = citas.filter(c => c.estado === 'confirmada' || c.estado === 'pendiente');

  res.status(200).json({
    status: 'success',
    data: {
      citas,
      recetas,
      metricas: {
        totalCitas: citas.length,
        atendidasCount: atendidas.length,
        hoyCount: citasHoy.length,
        enEsperaCount: enEspera.length,
        recetasEmitidasCount: recetas.length
      }
    }
  });
});

// 📱 Enviar agenda de citas de hoy por WhatsApp al doctor
exports.enviarAgendaDoctor = catchAsync(async (req, res, next) => {
  const medicoId = req.params.medicoId || (req.user.rol === 'medico' ? req.user.referenciaId : null);
  if (!medicoId) {
    return next(new AppError('Debe especificar el ID del médico o tener rol de médico', 400));
  }

  const resultado = await whatsappService.enviarAgendaDoctorHoy(medicoId, req.tenantId);

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Agenda del día enviada por WhatsApp al Dr. (${medicoId})`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: `Agenda del día enviada exitosamente por WhatsApp a ${resultado.medico} (${resultado.telefono})`,
    data: resultado
  });
});

// 📱 Reenviar confirmación de cita médica por WhatsApp
exports.reenviarNotificacionWhatsApp = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  await whatsappService.notificarCitaAgendada(id, req.tenantId);

  res.status(200).json({
    status: 'success',
    message: 'Notificación de cita enviada por WhatsApp al paciente y médico'
  });
});

// 🚨 Notificar imprevisto o demora del médico a los pacientes de hoy
exports.notificarImprevisto = catchAsync(async (req, res, next) => {
  const medicoId = req.params.medicoId || (req.user.rol === 'medico' ? req.user.referenciaId : null);
  if (!medicoId) {
    return next(new AppError('Debe especificar el ID del médico o tener perfil médico asignado', 400));
  }

  const { tipo = 'demora', minutosDemora = 30, motivoPersonalizado = '' } = req.body;

  const resultado = await whatsappService.notificarImprevistoPacientes({
    medicoId,
    tipo,
    minutosDemora: Number(minutosDemora) || 30,
    motivoPersonalizado,
    tenantId: req.tenantId
  });

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Aviso de imprevisto (${tipo}) enviado por WhatsApp a ${resultado.notificadosCount} pacientes del ${resultado.medico}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: `Se notificó por WhatsApp a ${resultado.notificadosCount} de ${resultado.totalCitas} paciente(s) citados para hoy`,
    data: resultado
  });
});


