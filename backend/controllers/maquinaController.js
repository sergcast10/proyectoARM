const MaquinaService = require('../services/maquinaService');
const ReporteLaboratorio = require('../models/ReporteLaboratorio');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const logAction = require('../utils/logAction');

/**
 * Controlador de Maquinaria de Laboratorio (LIS)
 */
exports.extrarDatosMaquina = catchAsync(async (req, res, next) => {
  const { tipoMaquina = 'hematologia' } = req.query;
  
  // Simular la extracción de datos reales de la máquina
  const rawData = MaquinaService.simularExtraccion(tipoMaquina);
  
  res.json({
    status: 'success',
    data: rawData
  });
});

/**
 * Procesa la importación de parámetros seleccionados al reporte clínico
 */
exports.importarParametrosReporte = catchAsync(async (req, res, next) => {
  const { idReporte, parametrosSeleccionados } = req.body;
  
  if (!idReporte || !parametrosSeleccionados || !Array.isArray(parametrosSeleccionados)) {
    return next(new AppError('Datos insuficientes para la importación', 400));
  }

  const reporte = await ReporteLaboratorio.findById(idReporte);
  if (!reporte) return next(new AppError('Reporte no encontrado', 404));

  // Actualizar el reporte con los nuevos valores de la máquina
  parametrosSeleccionados.forEach(param => {
    const mapeo = MaquinaService.obtenerMapeo(param.code);
    if (!mapeo) return;

    // Navegar por el objeto reporte (ej: biometriaHematica.hemoglobina)
    const [seccion, campo] = mapeo.path.split('.');
    
    // Inicializar sección si no existe (Mongoose safe)
    if (!reporte[seccion]) {
      reporte[seccion] = {};
    }

    reporte[seccion][campo] = {
      valor: param.value,
      unidad: param.unit,
      rangoReferencia: param.ref || '',
      esAnormal: !!param.esAnormal,
      fuente: 'Maquina',
      fechaProcesamiento: new Date()
    };
    
    // Notificar a Mongoose del cambio en el objeto anidado
    reporte.markModified(`${seccion}.${campo}`);
  });

  // Actualizar estado si es necesario
  if (reporte.estado === 'pendiente') {
    reporte.estado = 'en_proceso';
  }

  await reporte.save();

  await logAction({
    action: `Importó ${parametrosSeleccionados.length} parámetro(s) de máquina al reporte ${reporte._id}`,
    req,
    io: req.app.get('io')
  });

  res.json({
    status: 'success',
    message: 'Parámetros importados correctamente',
    data: reporte
  });
});
