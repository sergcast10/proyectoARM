const Receta = require('../models/receta');
const Paciente = require('../models/paciente');
const Farmaco = require('../models/Farmaco');
const geminiService = require('../services/geminiService');
const QRCode = require('qrcode');
const { generarRecetaPDF } = require('../utils/generarRecetaPDF');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const fhirService = require('../services/fhirService');

/**
 * @desc    Crear una nueva receta médica
 * @route   POST /api/recetas
 */
exports.crearReceta = catchAsync(async (req, res, next) => {
  const receta = new Receta(req.body);
  await receta.save();
  res.status(201).json({ success: true, data: receta });
});

/**
 * @desc    Listar todas las recetas registradas
 * @route   GET /api/recetas
 */
exports.listarRecetas = catchAsync(async (req, res, next) => {
  const recetas = await Receta.find()
    .populate('paciente', 'nombre apellidoPaterno apellidoMaterno curp')
    .populate('medico', 'nombre apellidoPaterno apellidoMaterno especialidad')
    .sort({ fecha: -1 });
  res.status(200).json({ success: true, data: recetas });
});

/**
 * @desc    Generar y descargar PDF de la receta con validación QR
 * @route   GET /api/recetas/:id/pdf
 */
exports.descargarPdf = catchAsync(async (req, res, next) => {
  const receta = await Receta.findById(req.params.id)
    .populate('paciente')
    .populate('medico');

  if (!receta) return next(new AppError('Receta no encontrada', 404));

  const verificationUrl = `${process.env.FRONTEND_PRODUCTION_ORIGIN || 'http://localhost:5173'}/verificar-receta/${receta.hashValidacion}`;
  const qrDataUrl = await QRCode.toDataURL(verificationUrl);

  const pdfBuffer = await generarRecetaPDF(receta, qrDataUrl);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=receta-${receta._id}.pdf`);
  res.send(pdfBuffer);
});

/**
 * @desc    Verificación pública de receta mediante hash
 * @route   GET /api/recetas/verificar/:hash
 */
exports.verificarReceta = catchAsync(async (req, res, next) => {
  const { hash } = req.params;
  const receta = await Receta.findOne({ hashValidacion: hash })
    .populate('paciente', 'nombre apellido')
    .populate('medico', 'nombre');

  if (!receta) return next(new AppError('Receta inválida o no encontrada', 404));

  res.status(200).json({ 
    success: true, 
    data: {
      valida: true,
      fecha: receta.fecha,
      medico: receta.medico ? receta.medico.nombre : 'Desconocido',
      paciente: receta.paciente ? `${receta.paciente.nombre} ${receta.paciente.apellido}` : 'Desconocido'
    }
  });
});

/**
 * @desc    Obtener recomendación de farmacos mediante Gemini AI
 * @route   POST /api/recetas/recomendar-ia
 */
exports.obtenerRecomendacionIA = catchAsync(async (req, res, next) => {
  const { pacienteId, diagnostico } = req.body;

  if (!pacienteId || !diagnostico) {
    return next(new AppError('Se requiere el ID del paciente y su diagnóstico para procesar la IA', 400));
  }

  const paciente = await Paciente.findById(pacienteId);
  if (!paciente) return next(new AppError('Paciente no encontrado', 404));

  const farmacos = await Farmaco.find({ activo: true });

  const { recomendacion, isFallback } = await geminiService.recomendarTratamiento(
    {
      edad: paciente.edad,
      sexo: paciente.sexo,
      alergias: paciente.alergias || 'Ninguna registrada',
      antecedentesPatologicos: paciente.antecedentesPatologicos || 'No especificados'
    },
    diagnostico,
    farmacos
  );

  res.status(200).json({
    success: true,
    data: recomendacion,
    isFallback
  });
});

/**
 * @desc    Analizar audio/texto ambiental mediante Gemini 2.5 Flash
 * @route   POST /api/recetas/analisis-ambiental
 */
exports.analizarAudioAmbiental = catchAsync(async (req, res, next) => {
  const { textoTranscrito, pacienteId } = req.body;

  if (!textoTranscrito || textoTranscrito.trim().length === 0) {
    return next(new AppError('No se recibió texto para analizar.', 400));
  }

  let pacienteData = null;
  if (pacienteId) {
    pacienteData = await Paciente.findById(pacienteId).lean();
  }

  const { analisis, isFallback } = await geminiService.extraerHistoriaClinicaAmbiental(textoTranscrito, pacienteData);

  // --- INTEGRACIÓN DE LA CALCULADORA DE DOSIS ---
  if (!isFallback && analisis.datosMejorados && analisis.datosMejorados.prescripciones) {
    const { calcularDosis } = require('../utils/calculadoraDosis');
    
    // Función auxiliar para procesar arreglo de prescripciones
    const procesarDosis = async (prescripciones) => {
      for (let p of prescripciones) {
        if (p.requiereCalculoDosis && p.cantidadDosis) {
          // Buscamos el medicamento en la Base de Datos para obtener su presentación
          const farmacoDb = await Farmaco.findOne({ 
            $or: [
              { nombreComercial: new RegExp(p.nombre, 'i') }, 
              { nombreGenerico: new RegExp(p.nombre, 'i') }
            ],
            activo: true
          });

          if (farmacoDb && farmacoDb.presentacion) {
            // Aplicar calculadora de dosis
            const resultado = calcularDosis({
               edadAños: pacienteData && pacienteData.edad ? pacienteData.edad : 0, // En un modelo real, se calcula desde fechaNacimiento o se extrae
               pesoKg: pacienteData && pacienteData.peso ? pacienteData.peso : 0, 
               dosisAdultaMg: p.cantidadDosis,
               presentacion: farmacoDb.presentacion,
               esDosisPorKg: p.unidadDosis && p.unidadDosis.includes('kg'),
               esDosisDiaria: p.unidadDosis && (p.unidadDosis.toLowerCase().includes('dia') || p.unidadDosis.toLowerCase().includes('día')),
               frecuenciaHoras: p.frecuenciaHoras || null
            });

            if (!resultado.error) {
              p.indicaciones = `${p.indicaciones || ''}\n\n[CÁLCULO IA]: ${resultado.recomendacionAdministracion} (${resultado.reglaAplicada}). Dosis base asignada: ${resultado.dosisMg}mg.`;
            }
          } else {
             p.indicaciones = `${p.indicaciones || ''}\n\n[CÁLCULO IA]: No se pudo calcular la dosis automáticamente (Fármaco o presentación no encontrados en Inventario).`;
          }
        }
      }
    };

    if (analisis.datosExtraidos && analisis.datosExtraidos.prescripciones) {
       await procesarDosis(analisis.datosExtraidos.prescripciones);
    }
    if (analisis.datosMejorados && analisis.datosMejorados.prescripciones) {
       await procesarDosis(analisis.datosMejorados.prescripciones);
    }
  }

  res.status(200).json({
    success: true,
    data: analisis,
    isFallback
  });
});

/**
 * @desc    Exportar receta a estándar clínico HL7 FHIR R4
 * @route   GET /api/recetas/:id/fhir
 */
exports.exportarFHIR = catchAsync(async (req, res, next) => {
  const receta = await Receta.findById(req.params.id)
    .populate('paciente')
    .populate('medico');

  if (!receta) return next(new AppError('Receta no encontrada', 404));

  const fhirBundle = fhirService.createClinicalBundle(receta, receta.paciente, receta.medico);

  res.status(200).json({
    success: true,
    data: fhirBundle
  });
});
