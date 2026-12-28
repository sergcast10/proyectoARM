const Insumo = require('../models/insumo');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const logAction = require('../utils/logAction');

exports.listarInsumos = catchAsync(async (req, res, next) => {
  const query = req.query.soloActivos === 'true' ? { activo: true } : {};
  
  // Soporte para búsqueda por texto
  if (req.query.buscar) {
    query.$text = { $search: req.query.buscar };
  }
  
  const insumos = await Insumo.find(query);
  
  res.status(200).json({ 
    status: 'success', 
    results: insumos.length, 
    data: insumos 
  });
});

exports.obtenerInsumo = catchAsync(async (req, res, next) => {
  const insumo = await Insumo.findById(req.params.id);
  
  if (!insumo) {
    return next(new AppError('No se encontró ningún insumo con ese ID', 404));
  }
  
  res.status(200).json({ 
    status: 'success', 
    data: insumo 
  });
});

exports.crearInsumo = catchAsync(async (req, res, next) => {
  const nuevoInsumo = await Insumo.create(req.body);

  await logAction({
    action: `Insumo creado: ${nuevoInsumo.nombre || nuevoInsumo._id}`,
    req,
    io: req.app.get('io')
  });
  
  res.status(201).json({ 
    status: 'success', 
    data: nuevoInsumo 
  });
});

exports.actualizarInsumo = catchAsync(async (req, res, next) => {
  const insumo = await Insumo.findByIdAndUpdate(req.params.id, req.body, { 
    new: true, 
    runValidators: true 
  });
  
  if (!insumo) {
    return next(new AppError('No se encontró ningún insumo con ese ID', 404));
  }

  await logAction({
    action: `Insumo actualizado: ${insumo.nombre || insumo._id}`,
    req,
    io: req.app.get('io')
  });
  
  res.status(200).json({ 
    status: 'success', 
    data: insumo 
  });
});

exports.eliminarInsumo = catchAsync(async (req, res, next) => {
  const insumo = await Insumo.findByIdAndDelete(req.params.id);
  
  if (!insumo) {
    return next(new AppError('No se encontró ningún insumo con ese ID', 404));
  }

  await logAction({
    action: `Insumo eliminado: ${insumo.nombre || insumo._id}`,
    req,
    io: req.app.get('io')
  });
  
  res.status(204).json({ 
    status: 'success', 
    data: null 
  });
});
