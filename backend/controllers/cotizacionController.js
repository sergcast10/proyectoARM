const Cotizacion = require('../models/cotizaciones'); // ruta correcta
const Paciente = require('../models/paciente');
const Medico = require('../models/medico');
const ordenes = require('../models/ordenes');
const PDFDocument = require('pdfkit');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const formatDate = (date) => {
  return new Date(date).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

const generarCotizacionPDF = async (cotizacion, serviciosMapeados = {}) => {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ margin: 40 });
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));

    // ✅ Logo institucional
    const logoPath = path.join(__dirname, '..', 'images', 'viasalud.jpg');
    if (fs.existsSync(logoPath)) {
      doc.image(logoPath, 40, 40, { width: 120, height: 120 });
      doc.moveDown(5);
    }

    // Encabezado
    doc.fontSize(14).text('VÍA SALUD CENTRO MÉDICO Y LABORATORIO', { align: 'center' });
    doc.fontSize(12).text('LABORATORIO DE ANÁLISIS CLÍNICOS Y ESPECIALIZADOS', { align: 'center' });
    doc.moveDown();
    doc.fontSize(13).text('Estudio Médico', { align: 'center' });
    doc.moveDown();

    // Datos generales
    doc.fontSize(11);
    doc.text(`Fecha de Cotización: ${formatDate(cotizacion.fechaCotizacion)}`);
    doc.text(`Cliente: ${cotizacion.cliente || cotizacion.clientes?.[0] || 'N/A'}`);
    doc.text(`Paciente: ${cotizacion.paciente || cotizacion.pacientes?.[0] || 'N/A'}`);
    doc.text(`Médico: ${cotizacion.medico || cotizacion.medicos?.[0] || 'N/A'}`);
    if (cotizacion.medio) doc.text(`Medio: ${cotizacion.medio}`);
    if (cotizacion.usuario) doc.text(`Usuario: ${cotizacion.usuario}`);
    doc.moveDown();

    // Tabla de servicios
    doc.fontSize(11).text('Servicios:', { underline: true });
    doc.moveDown();
    doc.font('Helvetica-Bold');
    doc.text('Servicio', 50, doc.y, { continued: true });
    doc.text('Precio Unitario', 250, doc.y, { continued: true });
    doc.text('Total', 400);
    doc.font('Helvetica');

    if (Array.isArray(cotizacion.productos)) {
      cotizacion.productos.forEach((p) => {
        const nombreServicio = p.servicio || serviciosMapeados[p.servicio_id] || 'Servicio desconocido';
        const precioUnitario = Number(p.precioUnitario || 0);
        const total = Number(p.total || 0);

        doc.text(nombreServicio, 50, doc.y, { continued: true });
        doc.text(`$${precioUnitario.toFixed(2)}`, 250, doc.y, { continued: true });
        doc.text(`$${total.toFixed(2)}`, 400);
      });
    }

    doc.moveDown();

    // Totales
    const subtotales = Number(cotizacion.subtotales || 0);
    const descuento = Number(cotizacion.descuento || 0);
    const iva = Number(cotizacion.iva || 0);
    const total = Number(cotizacion.total || 0);

    doc.text(`Subtotal: $${subtotales.toFixed(2)}`, { align: 'right' });
    if (descuento > 0) {
      doc.text(`Descuento: $${descuento.toFixed(2)}`, { align: 'right' });
    }
    doc.text(`IVA: $${iva.toFixed(2)}`, { align: 'right' });
    doc.text(`Total: $${total.toFixed(2)}`, { align: 'right' });
    doc.moveDown();

    // Firma institucional
    doc.fontSize(14).font('Helvetica-Bold').text('_______________________________', { align: 'center' });
    doc.fontSize(14).font('Helvetica-Bold').text(`${cotizacion.cliente}`, { align: 'center' });
    doc.text('SOCIO COMERCIAL', { align: 'center' });
    doc.moveDown(2);

    const firmaPath = path.join(__dirname, '..', 'images', 'firma.png');
    if (fs.existsSync(firmaPath)) {
      const imageWidth = 250;
      const pageWidth = doc.page.width;
      const x = (pageWidth - imageWidth) / 2;
      doc.image(firmaPath, x, doc.y, { width: imageWidth });
      doc.moveDown();
    }

    doc.end();
  });
};

const generarTextoTicket = (cotizacion) => {
  let texto = '';
  texto += `🧾 Cotización de Servicios Médicos\n\n`;

  const fechaCotizacion = formatDate(cotizacion.fechaCotizacion);
  const fechaVencimiento = formatDate(cotizacion.fechaVencimiento);
  const fechaPaciente = formatDate(cotizacion.fechaPaciente);

  texto += `Fecha de Cotización: ${fechaCotizacion}\n`;
  texto += `Fecha de Vencimiento: ${fechaVencimiento}\n`;
  texto += `Fecha del Paciente: ${fechaPaciente}\n\n`;

  texto += `Cliente: ${cotizacion.cliente || 'N/A'}\n`;
  texto += `Paciente: ${cotizacion.paciente || 'N/A'}\n`;
  texto += `Médico: ${cotizacion.medico || 'N/A'}\n\n`;

  texto += `Servicios:\n`;

  if (Array.isArray(cotizacion.productos)) {
    cotizacion.productos.forEach((p, i) => {
      const servicio = p.servicio || 'Servicio desconocido';
      const precioUnitario = Number(p.precioUnitario || 0);
      const total = Number(p.total || 0);
      texto += `  ${i + 1}. ${servicio} - $${precioUnitario.toFixed(2)} → $${total.toFixed(2)}\n`;
    });
  }

  const subtotales = Number(cotizacion.subtotales || 0);
  const iva = Number(cotizacion.iva || 0);
  const total = Number(cotizacion.total || 0);

  texto += `\nSubtotal: $${subtotales.toFixed(2)}\n`;
  texto += `IVA: $${iva.toFixed(2)}\n`;
  texto += `Total: $${total.toFixed(2)}\n`;
  texto += `\nGracias por confiar en Vía Salud.`;

  return texto;
};

exports.listarPacientesPorCliente = async (req, res) => {
  const { clienteId, clienteNombre } = req.params;

  let filtro = null;

  if (clienteId && mongoose.Types.ObjectId.isValid(clienteId)) {
    filtro = { 'cliente.id': clienteId };
  } else if (clienteNombre && typeof clienteNombre === 'string') {
    filtro = { 'cliente.nombre': clienteNombre };
  } else {
    return res.status(400).json({ error: 'Debe proporcionar un cliente válido (ID o nombre)' });
  }

  try {
    const pacientes = await Paciente.find(filtro);
    res.json(pacientes);
  } catch (error) {
    console.error('Error al listar pacientes por cliente:', error);
    res.status(500).json({ error: 'Error al obtener pacientes' });
  }
};

exports.listarClientes_y_Medicos_Ordenes = async (req, res) => {
  try {
    const clientes = await Cliente.find();
    const medicos = await Medico.find();
    res.json({ clientes, medicos });
  } catch (error) {
    console.error('Error al listar clientes y medicos:', error);
    res.status(500).json({ error: 'Error al obtener clientes y medicos' });
  }
}; 

// 📋 Listar cotizaciones
exports.listarCotizaciones = async (req, res) => {
  try {
    const cotizaciones = await Cotizacion.find();
    res.json(cotizaciones);
  } catch (error) {
    res.status(500).json({ error: 'Error al listar cotizaciones' });
  }
};

// 👁️ Vista previa del PDF
exports.vistaPreviaPDF = async (req, res) => {
  try {
    const cotizacion = await Cotizacion.findById(req.params.id);
    if (!cotizacion || !cotizacion.pdf?.data) {
      return res.status(404).json({ error: 'PDF no disponible' });
    }

    res.set({
      'Content-Type': cotizacion.pdf.contentType,
      'Content-Disposition': 'inline; filename=cotizacion.pdf'
    });

    res.send(cotizacion.pdf.data);
  } catch (error) {
    console.error('Error en vista previa:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// 📥 Descargar PDF
exports.descargarPDF = async (req, res) => {
  try {
    const cotizacion = await Cotizacion.findById(req.params.id);
    if (!cotizacion || !cotizacion.pdf?.data) {
      return res.status(404).json({ error: 'PDF no disponible' });
    }

    res.set({
      'Content-Type': cotizacion.pdf.contentType,
      'Content-Disposition': 'attachment; filename=cotizacion.pdf'
    });

    res.send(cotizacion.pdf.data);
  } catch (error) {
    console.error('Error al descargar PDF:', error);
    res.status(500).json({ error: 'Error al descargar PDF' });
  }
};

// ✏️ Actualizar cotización
exports.actualizarCotizacion = async (req, res) => {
  try 
  {
    const cotizacionActualizada = await Cotizacion.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(cotizacionActualizada);
  }
  catch (error)
  {
    res.status(400).json({ error: 'Error al actualizar cotización' });
  }
};

// 🗑️ Eliminar cotización
exports.eliminarCotizacion = async (req, res) => {
  try {
    const cotizacion = await Cotizacion.findByIdAndDelete(req.params.id);
    if (!cotizacion) {
      return res.status(404).json({ error: 'Cotización no encontrada' });
    }
    res.status(204).send();
  } catch (error) {
    res.status(400).json({ error: 'Error al eliminar cotización' });
  }
};

// 📄 Crear cotización con PDF y ticket
exports.crearCotizacion = async (req, res) => {
  try 
  {
    const nuevaCotizacion = new Cotizacion(req.body);

    // Generar PDF
    const pdfBuffer = await generarCotizacionPDF(nuevaCotizacion);
    nuevaCotizacion.pdf = {data: pdfBuffer,contentType: 'application/pdf'};

    // Generar ticket en texto plano
    nuevaCotizacion.ticket = generarTextoTicket(nuevaCotizacion);

    await nuevaCotizacion.save();
    res.status(201).json({ message: 'Cotización creada exitosamente' });
  } 
  catch (error) 
  {
    console.error('Error al guardar cotización:', error);
    res.status(500).json({ error: 'Error al generar cotización' });
  }
};

 