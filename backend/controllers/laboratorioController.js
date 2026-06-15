const ReporteLaboratorio = require('../models/ReporteLaboratorio');
const Paciente = require('../models/paciente'); // Asumiendo que existe
const firmaSat = require('../utils/firmaSat');
const QRCode = require('qrcode');
const mongoose = require('mongoose');

// --- Crear un nuevo reporte ---
exports.crearReporte = async (req, res) => {
  try {
    const { pacienteId, medicoSolicitante, expedienteClinico, muestras, area } = req.body; // area puede ser 'biometria', etc. para inicializar
    
    const nuevoReporte = new ReporteLaboratorio({
      paciente: pacienteId,
      medicoSolicitante,
      expedienteClinico,
      muestras: muestras || [],
      estado: 'pendiente'
    });

    await nuevoReporte.save();

    res.status(201).json({
      status: 'success',
      data: nuevoReporte
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// --- Obtener todos los reportes (con filtros opcionales) ---
exports.obtenerReportes = async (req, res) => {
  try {
    const { pacienteId } = req.query;
    let query = {};
    if (pacienteId) query.paciente = pacienteId;

    const reportes = await ReporteLaboratorio.find(query)
      .populate('paciente', 'nombre apellidoPaterno') // Ajusta campos según tu modelo Paciente
      .populate('medicoSolicitante', 'nombre especialidad cedulaProfesional')
      .populate('expedienteClinico')
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      results: reportes.length,
      data: reportes
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// --- Obtener reporte por ID ---
exports.obtenerReportePorId = async (req, res) => {
  try {
    const reporte = await ReporteLaboratorio.findById(req.params.id)
      .populate('paciente')
      .populate('medicoSolicitante', 'nombre especialidad cedulaProfesional')
      .populate('expedienteClinico');
    if (!reporte) {
      return res.status(404).json({ status: 'fail', message: 'Reporte no encontrado' });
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
