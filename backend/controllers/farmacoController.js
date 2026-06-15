const Farmaco = require('../models/Farmaco');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

exports.listarFarmacos = catchAsync(async (req, res, next) => {
  const farmacos = await Farmaco.find(req.query.soloActivos === 'true' ? { activo: true } : {});
  res.status(200).json({ status: 'success', results: farmacos.length, data: farmacos });
});

exports.crearFarmaco = catchAsync(async (req, res, next) => {
  const nuevoFarmaco = await Farmaco.create(req.body);
  res.status(201).json({ status: 'success', data: nuevoFarmaco });
});

exports.actualizarFarmaco = catchAsync(async (req, res, next) => {
  const farmaco = await Farmaco.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!farmaco) return next(new AppError('Fármaco no encontrado', 404));
  res.status(200).json({ status: 'success', data: farmaco });
});

exports.eliminarFarmaco = catchAsync(async (req, res, next) => {
  const farmaco = await Farmaco.findByIdAndDelete(req.params.id);
  if (!farmaco) return next(new AppError('Fármaco no encontrado', 404));
  res.status(204).json({ status: 'success', data: null });
});

exports.syncFarmacosIA = catchAsync(async (req, res, next) => {
  const geminiService = require('../services/geminiService');
  
  // 1. Obtener medicamentos (con respaldo automático interno)
  const { farmacos, isFallback } = await geminiService.sincronizarFarmacosGlobales();
  
  try {
    // 2. Insertar en la BD
    // Nota: Mongoose insertMany validará contra el Enum de 'categoria'
    const creados = await Farmaco.insertMany(farmacos);

    res.status(201).json({ 
      status: 'success', 
      results: creados.length,
      message: 'Sincronización completada. Se han integrado nuevos fármacos globales.',
      data: creados,
      isFallback
    });
  } catch (dbError) {
    console.error("❌ Error de validación al insertar fármacos de la IA:", dbError.message);
    return next(new AppError('Los datos devueltos por la IA no pasaron la validación médica del sistema.', 400));
  }
});
