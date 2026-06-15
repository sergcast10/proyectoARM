const CIE11 = require('../models/CIE11');
const whoService = require('../services/whoService');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

exports.buscarEnfermedades = catchAsync(async (req, res, next) => {
  const { query } = req.query;
  
  if (!query || query.length < 2) {
    return res.status(200).json({ status: 'success', data: [] });
  }

  // 🌍 1. Intentar búsqueda en la API Oficial de la OMS (ICD-API)
  const resultadosOMS = await whoService.buscarDiagnosticos(query);

  // 📂 2. Búsqueda en base de datos local (Fallback o Complemento)
  const enfermedadesLocales = await CIE11.find({
    $or: [
      { idEnfermedad: { $regex: query, $options: 'i' } },
      { nombre: { $regex: query, $options: 'i' } }
    ]
  }).limit(20);

  // 🤝 3. Mezclar resultados priorizando la OMS
  // Convertimos a un formato estándar
  const localesFormateadas = enfermedadesLocales.map(en => ({
    idEnfermedad: en.idEnfermedad,
    nombre: en.nombre,
    descripcion: en.descripcion || 'Registro local',
    source: 'local'
  }));

  const omsFormateadas = resultadosOMS.map(en => ({
    ...en,
    source: 'OMS'
  }));

  // Eliminar duplicados por ID de enfermedad
  const merged = [...omsFormateadas];
  localesFormateadas.forEach(loc => {
    if (!merged.find(m => m.idEnfermedad === loc.idEnfermedad)) {
      merged.push(loc);
    }
  });

  res.status(200).json({ status: 'success', data: merged.slice(0, 30) });
});

exports.crearCIE11 = catchAsync(async (req, res, next) => {
  const nuevaEnfermedad = await CIE11.create(req.body);
  res.status(201).json({ status: 'success', data: nuevaEnfermedad });
});
