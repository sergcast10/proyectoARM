const medicoSchema = require('../models/medico');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

// 📋 Listar médicos con filtro opcional
exports.listarMedicos = catchAsync(async (req, res, next) => {
  const { campo, valor } = req.query;
  let filtro = {};

  if (campo && valor) {
    filtro[campo] = new RegExp(valor, 'i');
  }

  const medicos = await medicoSchema.find(filtro);
  res.json(medicos);
});

// ➕ Crear médico
exports.crearMedico = catchAsync(async (req, res, next) => {
  const crearMedico = new medicoSchema(req.body);
  await crearMedico.save();

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Médico registrado: ${crearMedico.nombre} ${crearMedico.apellidoPaterno}`,
    req,
    io: req.app.get('io')
  });

  res.status(201).json(crearMedico);
});

// 🔍 Buscar médico por ID
exports.BuscarMedicoPorId = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para MongoDB', 400));
  }

  const medico = await medicoSchema.findById(id);
  if (!medico) {
    return next(new AppError('Médico no encontrado', 404));
  }

  res.json(medico);
});

// ✏️ Actualizar médico
exports.actualizarMedico = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  console.log('ID recibido para actualización:', id);
  console.log('Payload recibido:', req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para MongoDB', 400));
  }

  const actualizado = await medicoSchema.findByIdAndUpdate(id, req.body, { new: true });
  if (!actualizado) {
    return next(new AppError('Médico no encontrado', 404));
  }
  
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Médico actualizado: ${actualizado.nombre} ${actualizado.apellidoPaterno}`,
    req,
    io: req.app.get('io')
  });

  res.json(actualizado);
});

// 🗑️ Eliminar médico
exports.eliminarMedico = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para MongoDB', 400));
  }

  const medicoEliminado = await medicoSchema.findByIdAndDelete(id);
  if (!medicoEliminado) {
    return next(new AppError('Médico no encontrado', 404));
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Médico eliminado: ${medicoEliminado.nombre} ${medicoEliminado.apellidoPaterno}`,
    req,
    io: req.app.get('io')
  });

  console.log('✅ Médico eliminado:', medicoEliminado);
  res.status(200).json({ mensaje: 'Médico eliminado correctamente' });
});



