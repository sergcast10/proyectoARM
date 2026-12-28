const ReporteLaboratorio = require('../models/ReporteLaboratorio');
const Paciente = require('../models/paciente');
const Orden = require('../models/ordenes');
const Resultado = require('../models/resultado');
const firmaSat = require('../utils/firmaSat');
const QRCode = require('qrcode');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');

// --- Crear un nuevo reporte ---
exports.crearReporte = async (req, res) => {
  try {
    const { pacienteId, medicoSolicitante, expedienteClinico, muestras, area } = req.body;
    
    const nuevoReporte = new ReporteLaboratorio({
      paciente: pacienteId,
      medicoSolicitante,
      expedienteClinico,
      muestras: muestras || [],
      estado: 'pendiente'
    });

    await nuevoReporte.save();

    await logAction({
      action: `Creó reporte de laboratorio ${nuevoReporte._id}`,
      req,
      io: req.app.get('io')
    });

    res.status(201).json({
      status: 'success',
      data: nuevoReporte
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// --- Obtener todos los reportes (Unifica Reportes manuales y Órdenes de Laboratorio LIS) ---
exports.obtenerReportes = async (req, res) => {
  try {
    const { pacienteId } = req.query;
    let queryReportes = {};
    if (pacienteId) queryReportes.paciente = pacienteId;

    // 1. Obtener reportes manuales existentes
    const reportesManuales = await ReporteLaboratorio.find(queryReportes)
      .populate('paciente', 'nombre apellidoPaterno')
      .populate('medicoSolicitante', 'nombre especialidad cedulaProfesional')
      .populate('expedienteClinico')
      .sort({ createdAt: -1 })
      .lean();

    // 2. Obtener órdenes de laboratorio registradas en el sistema
    let filtroOrdenes = {
      $or: [
        { tipo: 'laboratorio' },
        { servicio: /lab|sangre|perfil|biometr|quimic|orina|cultivo|analisis|estudio/i },
        { 'grupoServicio.servicio': /lab|sangre|perfil|biometr|quimic|orina|cultivo|analisis|estudio/i }
      ]
    };
    if (pacienteId) {
      filtroOrdenes['paciente._id'] = pacienteId;
    }

    const ordenesLab = await Orden.find(filtroOrdenes)
      .sort({ createdAt: -1 })
      .limit(60)
      .lean();

    // 3. Vincular resultados LIS para cada orden
    const folios = ordenesLab.map(o => o.folio).filter(Boolean);
    const resultadosLIS = await Resultado.find({ folioOrden: { $in: folios } }).lean();
    const mapResultados = new Map();
    resultadosLIS.forEach(r => {
      if (r.folioOrden) mapResultados.set(r.folioOrden, r);
    });

    const ordenesMapeadas = ordenesLab.map(ord => {
      const resLis = mapResultados.get(ord.folio) || null;
      const pacienteNombre = typeof ord.paciente === 'string'
        ? ord.paciente
        : (ord.paciente?.nombre || ord.pacienteNombre || 'Paciente General');

      let estadoFinal = ord.estado || 'pendiente';
      if (resLis) {
        estadoFinal = (resLis.estado === 'VALIDADO' || ord.estado === 'validada') ? 'completado' : 'resultados_listos';
      }

      return {
        _id: ord._id,
        folioOrden: ord.folio || `LAB-${String(ord._id).slice(-4)}`,
        fechaOrden: ord.createdAt || ord.fechaCreacion || new Date(),
        paciente: {
          _id: ord.paciente?._id || null,
          nombre: pacienteNombre,
          telefono: ord.paciente?.telefono || '',
          curp: ord.paciente?.curp || ''
        },
        medicoSolicitante: {
          nombre: ord.medico || ord.grupoServicio?.[0]?.medico || 'Dr. Solicitante',
          especialidad: 'Médico Tratante'
        },
        estudio: ord.servicio,
        estado: estadoFinal,
        resultadoId: resLis?._id || ord.resultadoId || null,
        resultadoLIS: resLis,
        esOrdenDirecta: true,
        firmadoPor: resLis?.quimicoValidador ? { nombre: resLis.quimicoValidador } : null,
        muestras: [{ tipoMuestra: 'Sangre Total', tubo: 'Vacutainer EDTA', recolectada: true }]
      };
    });

    // Combinar reportes manuales y órdenes LIS sin duplicar
    const listaCompleta = [...ordenesMapeadas, ...reportesManuales];
    listaCompleta.sort((a, b) => new Date(b.fechaOrden || b.createdAt) - new Date(a.fechaOrden || a.createdAt));

    res.status(200).json({
      status: 'success',
      results: listaCompleta.length,
      data: listaCompleta
    });
  } catch (error) {
    console.error('Error al obtener reportes unificados:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// --- Obtener reporte por ID (Soporta ReporteLaboratorio y Orden LIS) ---
exports.obtenerReportePorId = async (req, res) => {
  try {
    let reporte = await ReporteLaboratorio.findById(req.params.id)
      .populate('paciente')
      .populate('medicoSolicitante', 'nombre especialidad cedulaProfesional')
      .populate('expedienteClinico');

    if (!reporte) {
      // Buscar en Orden si no es reporte directo
      const orden = await Orden.findById(req.params.id).lean();
      if (orden) {
        const resultado = await Resultado.findOne({ folioOrden: orden.folio }).lean();
        const pacienteNombre = typeof orden.paciente === 'string'
          ? orden.paciente
          : (orden.paciente?.nombre || 'Paciente General');

        return res.status(200).json({
          status: 'success',
          data: {
            _id: orden._id,
            folioOrden: orden.folio,
            fechaOrden: orden.createdAt || orden.fechaCreacion,
            paciente: {
              nombre: pacienteNombre,
              curp: orden.paciente?.curp || ''
            },
            medicoSolicitante: {
              nombre: orden.medico || orden.grupoServicio?.[0]?.medico || 'Dr. Solicitante',
              especialidad: 'Médico Tratante'
            },
            estudio: orden.servicio,
            estado: resultado ? (resultado.estado === 'VALIDADO' ? 'completado' : 'en_proceso') : (orden.estado || 'pendiente'),
            resultadoLIS: resultado,
            esOrdenDirecta: true
          }
        });
      }

      return res.status(404).json({ status: 'fail', message: 'Reporte u orden no encontrada' });
    }

    res.status(200).json({ status: 'success', data: reporte });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// --- Actualizar Reporte (Ingresar resultados) ---
exports.actualizarReporte = async (req, res) => {
  try {
    // req.body debe contener los objetos completos de las áreas modificadas, ej: { biometriaHematica: { ... } }
    const reporteActualizado = await ReporteLaboratorio.findByIdAndUpdate(
      req.params.id,
      { ...req.body, estado: 'en_proceso' }, // Cambia estado automáticamente si se edita
      { new: true, runValidators: true }
    );

    if (!reporteActualizado) {
      return res.status(404).json({ status: 'fail', message: 'Reporte no encontrado' });
    }

    await logAction({
      action: `Actualizó reporte de laboratorio ${reporteActualizado._id}`,
      req,
      io: req.app.get('io')
    });

    res.status(200).json({ status: 'success', data: reporteActualizado });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// --- FIRMAR REPORTE (e.firma) ---
// Requiere middleware de subida de archivos (multer) para .key y .cer
exports.firmarReporte = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;
    
    // Asumiendo que usas multer y los archivos vienen en req.files
    // req.files['key'] y req.files['cer']
    if (!req.files || !req.files.key || !req.files.cer) {
      return res.status(400).json({ status: 'fail', message: 'Faltan archivos .key o .cer' });
    }

    const keyBuffer = req.files.key[0].buffer;
    const cerBuffer = req.files.cer[0].buffer;

    const reporte = await ReporteLaboratorio.findById(id);
    if (!reporte) return res.status(404).json({ message: 'Reporte no encontrado' });

    // 1. Leer archivos
    const privateKey = firmaSat.leerLlavePrivada(keyBuffer, password);
    const certificado = firmaSat.leerCertificado(cerBuffer);
    const noCertificado = firmaSat.obtenerNumeroCertificado(certificado);

    // 2. Generar Cadena Original
    const cadenaOriginal = firmaSat.generarCadenaOriginal(reporte);

    // 3. Generar Sello
    const selloDigital = firmaSat.generarSelloDigital(cadenaOriginal, privateKey);

    // 4. Generar QR (URL de validación ficticia o datos directos)
    // En producción, esto llevaría a una URL pública donde se valida el documento
    const qrData = JSON.stringify({
      id: reporte._id,
      sello: selloDigital.substring(0, 20) + '...', // Truncado para el ejemplo
      cert: noCertificado
    });
    const qrCodeImage = await QRCode.toDataURL(qrData);

    // 5. Guardar firma en el reporte
    reporte.firmaElectronica = {
      cadenaOriginal,
      selloDigital,
      noCertificado,
      fechaFirma: new Date(),
      hashQr: qrCodeImage // Guardamos la imagen base64 del QR directamente para mostrarla
    };
    reporte.estado = 'completado'; // Firmado = Completado final

    await reporte.save();

    await logAction({
      action: `Firmó electrónicamente reporte de laboratorio ${reporte._id} (certificado ${noCertificado})`,
      req,
      io: req.app.get('io')
    });

    res.status(200).json({
      status: 'success',
      message: 'Reporte firmado exitosamente',
      data: reporte
    });

  } catch (error) {
    console.error(error);
    res.status(400).json({ status: 'error', message: error.message });
  }
};
