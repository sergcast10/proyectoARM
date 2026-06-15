const Cita = require('../models/citas');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const logAction = require('../utils/logAction');

// ➕ Crear cita (El paciente o el Admin pueden crear)
exports.crearCita = catchAsync(async (req, res, next) => {
  const data = { ...req.body };
  
  // Si el usuario es paciente, forzamos que el "pacienteId" de la cita sea su propio ID de referencia
  if (req.user.rol === 'paciente') {
    data.paciente = req.user.referenciaId;
  }

  if (req.user.rol !== 'paciente' && !data.paciente) {
    return next(new AppError('Debe especificar un paciente para la cita', 400));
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

  res.status(201).json({
    status: 'success',
    data: nuevaCita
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
    const isOwner = cita.paciente.toString() === req.user.referenciaId?.toString();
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

  res.status(200).json({
    status: 'success',
    data: cita
  });
});
