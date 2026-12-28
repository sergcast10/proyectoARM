const Receta = require('../models/receta');
const Paciente = require('../models/paciente');
const Farmaco = require('../models/Farmaco');
const Medico = require('../models/medico');
const geminiService = require('../services/geminiService');
const QRCode = require('qrcode');
const { generarRecetaPDF } = require('../utils/generarRecetaPDF');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const fhirService = require('../services/fhirService');
const logAction = require('../utils/logAction');
const recetaSchema = require('../validators/recetaValidator');

/**
 * @desc    Crear una nueva receta médica
 * @route   POST /api/recetas
 */
exports.crearReceta = catchAsync(async (req, res, next) => {
  const { error } = recetaSchema.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));
  
  const medicoId = req.body.medico || req.user?.referenciaId;

  if (medicoId) {
    const medico = await Medico.findById(medicoId);
    const esModoPruebasOAdmin = process.env.NODE_ENV === 'development' || req.user?.rol === 'admin' || req.user?.rol === 'superadmin';
    if (medico && !medico.eFirmaVinculada && !esModoPruebasOAdmin) {
      return next(new AppError('🔒 Bloqueo de Seguridad (MEDIXTAL/SAT): Es obligatorio vincular su e.firma (SAT) en su perfil antes de emitir la primera receta médica legal.', 403));
    }
  }

  const receta = new Receta(req.body);
  await receta.save();

  // 📝 Registro de auditoría
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Receta médica emitida (Folio: ${receta._id}) con ${receta.medicamentos?.length || 0} medicamentos`,
    req,
    io: req.app?.get('io')
  });

  res.status(201).json({ success: true, data: receta });
});

/**
 * @desc    Listar todas las recetas registradas
 * @route   GET /api/recetas
 */
exports.listarRecetas = catchAsync(async (req, res, next) => {
  let recetas = await Receta.find()
    .populate('paciente', 'nombre apellido apellidoPaterno apellidoMaterno curp telefono email')
    .populate('medico', 'nombre apellido apellidoPaterno apellidoMaterno especialidad cedulaProfesional')
    .sort({ fecha: -1 })
    .lean();

  const Usuario = require('../models/usuario');

  // Asegurar que si el ID del médico apunta a Usuario o no pobló, se resuelva el nombre
  for (let r of recetas) {
    if (!r.medico || typeof r.medico === 'string' || !r.medico.nombre) {
      const targetId = r.medico?._id || r.medico;
      if (targetId) {
        try {
          const med = await Medico.findById(targetId).lean();
          if (med) {
            r.medico = med;
          } else {
            const usr = await Usuario.findById(targetId).lean();
            if (usr) {
              r.medico = {
                _id: usr._id,
                nombre: usr.nombre,
                especialidad: usr.rol === 'medico' ? 'Medicina General' : 'Médico General'
              };
            }
          }
        } catch (e) {}
      }
    }

    if (!r.paciente || typeof r.paciente === 'string' || !r.paciente.nombre) {
      const targetPId = r.paciente?._id || r.paciente;
      if (targetPId) {
        try {
          const pac = await Paciente.findById(targetPId).lean();
          if (pac) r.paciente = pac;
        } catch (e) {}
      }
    }
  }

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
  const { textoTranscrito, audioBase64, mimeType, pacienteId } = req.body;

  if ((!textoTranscrito || textoTranscrito.trim().length === 0) && !audioBase64) {
    return next(new AppError('No se recibió texto ni audio para analizar.', 400));
  }

  let pacienteData = null;
  if (pacienteId) {
    pacienteData = await Paciente.findById(pacienteId).lean();
  }

  // Consultar catálogo activo de farmacia para priorizar inventario disponible
  const farmacosDisponibles = await Farmaco.find({ activo: true })
    .select('nombreComercial nombreGenerico presentacion sustanciaActiva stockActual fraccionControl')
    .lean();

  const audioData = audioBase64 ? { base64: audioBase64, mimeType: mimeType || 'audio/webm' } : null;
  const { analisis, isFallback } = await geminiService.extraerHistoriaClinicaAmbiental(
    textoTranscrito || '', 
    pacienteData, 
    audioData,
    farmacosDisponibles
  );

  // Anotar disponibilidad real de stock en las prescripciones
  if (analisis && farmacosDisponibles.length > 0) {
    const anotarStock = (listaPrescripciones) => {
      if (!Array.isArray(listaPrescripciones)) return;
      listaPrescripciones.forEach(p => {
        const medLower = (p.nombre || '').toLowerCase();
        const match = farmacosDisponibles.find(f => 
          (f.nombreComercial && medLower.includes(f.nombreComercial.toLowerCase())) ||
          (f.nombreGenerico && medLower.includes(f.nombreGenerico.toLowerCase())) ||
          (f.sustanciaActiva && medLower.includes(f.sustanciaActiva.toLowerCase()))
        );
        if (match) {
          p.farmacoId = match._id;
          p.stockActual = match.stockActual || 0;
          p.disponibleEnFarmacia = (match.stockActual || 0) > 0;
          p.fraccionControl = match.fraccionControl || 'libre_venta';
          p.presentacionOficial = match.presentacion;
        } else {
          p.disponibleEnFarmacia = false;
          p.stockActual = 0;
          p.fraccionControl = 'libre_venta';
        }
      });
    };

    if (analisis.datosExtraidos?.prescripciones) anotarStock(analisis.datosExtraidos.prescripciones);
    if (analisis.datosMejorados?.prescripciones) anotarStock(analisis.datosMejorados.prescripciones);
  }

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
               edadAños: pacienteData && pacienteData.edad ? pacienteData.edad : 0,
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

const whatsappService = require('../services/whatsappService');

/**
 * @desc    Enviar receta médica por WhatsApp al paciente
 * @route   POST /api/recetas/:id/enviar-whatsapp
 */
exports.enviarRecetaPorWhatsApp = catchAsync(async (req, res, next) => {
  const receta = await Receta.findById(req.params.id)
    .populate('paciente')
    .populate('medico');

  if (!receta) return next(new AppError('Receta no encontrada', 404));
  if (!receta.paciente) return next(new AppError('La receta no tiene un paciente asociado', 400));

  const telefono = req.body.telefono || receta.paciente.telefono;
  if (!telefono) {
    return next(new AppError('El paciente no tiene un número de teléfono registrado para WhatsApp', 400));
  }

  // Generar URL y QR de Verificación
  const verificationUrl = `${process.env.FRONTEND_PRODUCTION_ORIGIN || 'http://localhost:5173'}/verificar-receta/${receta.hashValidacion}`;
  const qrDataUrl = await QRCode.toDataURL(verificationUrl);
  const pdfBuffer = await generarRecetaPDF(receta, qrDataUrl);

  const nombrePaciente = `${receta.paciente.nombre} ${receta.paciente.apellidoPaterno || ''}`.trim();
  const nombreMedico = receta.medico ? `Dr(a). ${receta.medico.nombre} ${receta.medico.apellidoPaterno || ''}` : 'Su médico tratante';

  const mensajeTexto = `🏥 *LABSYSPRO - Receta Médica Digital*\n\nEstimado(a) *${nombrePaciente}*,\nLe compartimos su receta médica emitida por *${nombreMedico}*.\n\n📋 *Diagnóstico:* ${receta.diagnostico || 'Tratamiento Médico'}\n📅 *Fecha:* ${new Date(receta.fecha).toLocaleDateString('es-MX')}\n\n🔒 *Verificación Oficial:* ${verificationUrl}\n\n_Por favor siga las indicaciones de administración especificadas._`;

  let envioExitoso = false;

  try {
    const resEnvio = await whatsappService.enviarPDF(
      telefono,
      pdfBuffer,
      `Receta_${receta._id}.pdf`,
      mensajeTexto,
      'sistema',
      req.tenantId
    );
    if (resEnvio) envioExitoso = true;
  } catch (err) {
    console.warn("⚠️ WhatsApp Bot directo no disponible, usando fallback web:", err.message);
  }

  const encodedMsg = encodeURIComponent(mensajeTexto);
  const numeroLimpio = String(telefono).replace(/\D/g, '');
  const telFinal = numeroLimpio.length === 10 ? `521${numeroLimpio}` : numeroLimpio;
  const directWhatsappUrl = `https://api.whatsapp.com/send?phone=${telFinal}&text=${encodedMsg}`;

  res.status(200).json({
    success: true,
    mensaje: envioExitoso ? "Receta enviada por WhatsApp exitosamente" : "Enlace de WhatsApp generado con éxito",
    directWhatsappUrl,
    telefono: telFinal,
    envioDirecto: envioExitoso,
    datosEnvio: {
      paciente: nombrePaciente,
      diagnostico: receta.diagnostico,
      verificationUrl
    }
  });
});
