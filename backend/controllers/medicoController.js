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

// 🧹 Función para sanitizar campos opcionales y evitar indexación de strings vacíos en índices sparse
const limpiarDatosMedico = (body) => {
  const payload = { ...body };
  const camposOpcionales = [
    'curp', 'rfc', 'email', 'cedulaProfesional', 'cedulaEspecialidad',
    'telefono', 'codigoPostal', 'claveEntidadFederativa', 'direccionConsultorio',
    'calle', 'numeroExterior', 'numeroInterior', 'colonia', 'apellidoMaterno'
  ];

  camposOpcionales.forEach(campo => {
    if (payload[campo] !== undefined) {
      if (payload[campo] === null || (typeof payload[campo] === 'string' && payload[campo].trim() === '')) {
        delete payload[campo];
      } else if (typeof payload[campo] === 'string') {
        payload[campo] = payload[campo].trim();
      }
    }
  });

  return payload;
};

// ➕ Crear médico
exports.crearMedico = catchAsync(async (req, res, next) => {
  const data = limpiarDatosMedico(req.body);
  const crearMedico = new medicoSchema(data);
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

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para MongoDB', 400));
  }

  const updateData = { ...req.body };
  const unsetFields = {};
  const camposOpcionales = [
    'curp', 'rfc', 'email', 'cedulaProfesional', 'cedulaEspecialidad',
    'telefono', 'codigoPostal', 'claveEntidadFederativa', 'direccionConsultorio',
    'calle', 'numeroExterior', 'numeroInterior', 'colonia', 'apellidoMaterno'
  ];

  camposOpcionales.forEach(campo => {
    if (updateData[campo] !== undefined) {
      if (updateData[campo] === null || (typeof updateData[campo] === 'string' && updateData[campo].trim() === '')) {
        delete updateData[campo];
        unsetFields[campo] = 1;
      } else if (typeof updateData[campo] === 'string') {
        updateData[campo] = updateData[campo].trim();
      }
    }
  });

  const updateOp = Object.keys(unsetFields).length > 0
    ? { $set: updateData, $unset: unsetFields }
    : updateData;

  const actualizado = await medicoSchema.findByIdAndUpdate(id, updateOp, { new: true, runValidators: true });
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

// 🔒 Vincular e.firma del SAT (.cer + .key + clave)
exports.vincularEFirma = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { password } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para Médico', 400));
  }

  const medico = await medicoSchema.findById(id);
  if (!medico) {
    return next(new AppError('Médico no encontrado', 404));
  }

  if (!req.files || !req.files.key || !req.files.cer) {
    return next(new AppError('Requeridos archivos .cer y .key de la e.firma', 400));
  }

  if (!password) {
    return next(new AppError('Ingrese la contraseña de la clave privada de la e.firma', 400));
  }

  const firmaSat = require('../utils/firmaSat');

  const cerBuffer = req.files.cer[0].buffer;
  const keyBuffer = req.files.key[0].buffer;

  // 1. Validar certificado público y clave privada
  const certificado = firmaSat.leerCertificado(cerBuffer);
  const privateKey = firmaSat.leerLlavePrivada(keyBuffer, password);

  if (!certificado || !privateKey) {
    return next(new AppError('No se pudo autenticar la e.firma con los archivos y contraseña provistos', 400));
  }

  const metadatos = firmaSat.extraerMetadatosCertificado(certificado);

  if (!metadatos.valido) {
    return next(new AppError('El certificado de la e.firma ha expirado', 400));
  }

  // 2. Actualizar estado e.firma en el modelo Médico
  medico.eFirmaVinculada = true;
  medico.eFirmaRFC = metadatos.rfc || medico.rfc || 'RFC_SAT_VINCULADO';
  medico.eFirmaNumeroCertificado = metadatos.serialNumber;
  medico.eFirmaFechaVinculacion = new Date();
  medico.eFirmaValidoHasta = metadatos.notAfter;
  medico.fechaActualizacion = new Date();

  await medico.save();

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `🔒 e.firma (SAT) vinculada exitosamente para médico: ${medico.nombre} ${medico.apellidoPaterno}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    mensaje: 'e.firma del SAT vinculada y validada correctamente',
    data: {
      id: medico._id,
      nombre: medico.nombre,
      eFirmaVinculada: medico.eFirmaVinculada,
      eFirmaRFC: medico.eFirmaRFC,
      eFirmaNumeroCertificado: medico.eFirmaNumeroCertificado,
      eFirmaValidoHasta: medico.eFirmaValidoHasta
    }
  });
});

// 📋 Obtener estado de e.firma de un médico
exports.obtenerEstadoEFirma = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para Médico', 400));
  }

  const medico = await medicoSchema.findById(id).select('nombre apellidoPaterno rfc eFirmaVinculada eFirmaRFC eFirmaNumeroCertificado eFirmaFechaVinculacion eFirmaValidoHasta');
  if (!medico) {
    return next(new AppError('Médico no encontrado', 404));
  }

  res.status(200).json({
    status: 'success',
    data: medico
  });
});

// 📑 Registrar Múltiples Médicos en Lote (Creación Masiva)
exports.crearMedicosLote = catchAsync(async (req, res, next) => {
  const { medicos } = req.body;

  if (!Array.isArray(medicos) || medicos.length === 0) {
    return next(new AppError('Debes proporcionar una lista de médicos a registrar.', 400));
  }

  const resultados = [];
  const errores = [];

  for (let i = 0; i < medicos.length; i++) {
    const item = medicos[i];
    try {
      if (!item.nombre || !item.apellidoPaterno || !item.especialidad) {
        errores.push({ index: i, error: `Fila ${i + 1}: Nombre, Apellido Paterno y Especialidad son obligatorios.` });
        continue;
      }

      const medicoData = {
        nombre: item.nombre.trim(),
        apellidoPaterno: item.apellidoPaterno.trim(),
        apellidoMaterno: item.apellidoMaterno ? item.apellidoMaterno.trim() : '',
        curp: item.curp ? item.curp.trim().toUpperCase() : undefined,
        rfc: item.rfc ? item.rfc.trim().toUpperCase() : (item.curp ? item.curp.trim().substring(0, 10).toUpperCase() : undefined),
        especialidad: item.especialidad.trim(),
        cedulaProfesional: item.cedulaProfesional ? item.cedulaProfesional.trim() : '',
        cedulaEspecialidad: item.cedulaEspecialidad ? item.cedulaEspecialidad.trim() : '',
        telefono: item.telefono || '',
        email: item.email || '',
        direccionConsultorio: item.direccionConsultorio || item.entidadFederativa || '',
        porcentajeComision: Number(item.porcentajeComision) || 0
      };

      // Verificar si ya existe por CURP o Cédula
      let medicoExistente = null;
      if (medicoData.curp) {
        medicoExistente = await medicoSchema.findOne({ curp: medicoData.curp });
      } else if (medicoData.cedulaProfesional) {
        medicoExistente = await medicoSchema.findOne({ cedulaProfesional: medicoData.cedulaProfesional });
      }

      if (medicoExistente) {
        Object.assign(medicoExistente, medicoData);
        await medicoExistente.save();
        resultados.push({ ...medicoExistente.toObject(), _accion: 'actualizado' });
      } else {
        const nuevo = await medicoSchema.create(medicoData);
        resultados.push({ ...nuevo.toObject(), _accion: 'creado' });
      }
    } catch (err) {
      errores.push({ index: i, error: `Fila ${i + 1} (${item.nombre || 'Sin nombre'}): ${err.message}` });
    }
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Se registraron ${resultados.length} médicos en lote (${errores.length} incidencias).`,
    req,
    io: req.app.get('io')
  });

  res.status(201).json({
    success: true,
    mensaje: `Se procesaron con éxito ${resultados.length} médicos de ${medicos.length}.`,
    data: {
      guardados: resultados,
      totalGuardados: resultados.length,
      errores
    }
  });
});

// 📊 Exportar médicos a Excel
exports.exportarExcel = catchAsync(async (req, res, next) => {
  const { campo, valor } = req.query;
  let filtro = {};

  if (campo && valor) {
    filtro[campo] = new RegExp(valor, 'i');
  }

  const medicos = await medicoSchema.find(filtro).sort({ nombre: 1 });
  const { generarExcelMedicos } = require('../utils/excelExportUtils');
  const buffer = await generarExcelMedicos(medicos);

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Exportación de ${medicos.length} médicos a Excel`,
    req,
    io: req.app.get('io')
  });

  const filename = `medicos_${new Date().toISOString().slice(0, 10)}.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
});

// 📥 Descargar plantilla oficial para importación de médicos
exports.descargarPlantilla = catchAsync(async (req, res, next) => {
  const { generarPlantillaMedicosExcel } = require('../utils/excelExportUtils');
  const buffer = await generarPlantillaMedicosExcel();

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="plantilla_medicos_oficial.xlsx"');
  res.send(buffer);
});
