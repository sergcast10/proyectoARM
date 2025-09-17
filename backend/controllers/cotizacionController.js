const Cotizacion = require('../models/cotizaciones'); // ruta correcta
const Paciente = require('../models/paciente');
const PDFDocument = require('pdfkit');
const mongoose = require('mongoose');
const path = require('path');
const formatDate = (date) => {
  return new Date(date).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

// 🧾 Generar PDF del ticket
const generarCotizacionPDF = async (cotizacion) => {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ margin: 40 });
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));

    // ✅ Logo
    const fs = require('fs');
    const logoPath = path.join(__dirname, '..', 'images', 'viasalud.jpg');

    if (fs.existsSync(logoPath)) {
      // Posición fija en la esquina superior izquierda
      doc.image(logoPath, 40, 40, {
        width: 120, // ajusta según el tamaño real del logo
        height: 120  // opcional si quieres forzar proporción
      });
    
      // Mueve el cursor hacia abajo para evitar que el texto se mezcle
      doc.moveDown();
      doc.moveDown();
      doc.moveDown();
      doc.moveDown();
      doc.moveDown(); // puedes repetir esto si el logo es más alto
    }
    


    // Encabezado institucional
    doc.fontSize(14).text('VÍA SALUD CENTRO MÉDICO Y LABORATORIO', { align: 'center' });
    doc.fontSize(12).text('LABORATORIO DE ANÁLISIS CLÍNICOS Y ESPECIALIZADOS', { align: 'center' });
    doc.moveDown();
    doc.fontSize(13).text('Cotización de Servicios Médicos', { align: 'center' });
    doc.moveDown();

    // Datos generales
    doc.fontSize(11);
    doc.text(`Fecha de Cotización: ${formatDate(cotizacion.fechaCotizacion)}`);
    doc.text(`Fecha de Vencimiento: ${formatDate(cotizacion.fechaVencimiento)}`);
    doc.text(`Fecha del Paciente: ${formatDate(cotizacion.fechaPaciente)}`);
    doc.text(`Cliente: ${cotizacion.cliente}`);
    doc.text(`Paciente: ${cotizacion.paciente}`);
    doc.text(`Médico: ${cotizacion.medico}`);
    doc.moveDown();

    // Tabla de servicios
    doc.fontSize(11).text('Servicios:', { underline: true });
    doc.moveDown();

    doc.font('Helvetica-Bold');
    doc.text('Servicio', 50, doc.y, { continued: true });
    doc.text('Precio Unitario', 250, doc.y, { continued: true });
    doc.text('Total', 400);
    doc.font('Helvetica');

    cotizacion.productos.forEach((p) => {
      doc.text(p.servicio, 50, doc.y, { continued: true });
      doc.text(`$${p.precioUnitario.toFixed(2)}`, 250, doc.y, { continued: true });
      doc.text(`$${p.total.toFixed(2)}`, 400);
    });

    doc.moveDown();

    // Totales
    doc.text(`Subtotal: $${cotizacion.subtotales.toFixed(2)}`, { align: 'right' });
    doc.text(`IVA: $${cotizacion.iva.toFixed(2)}`, { align: 'right' });
    doc.text(`Total: $${cotizacion.total.toFixed(2)}`, { align: 'right' });
    doc.moveDown();


        // Texto institucional debajo de la firma
    doc.fontSize(14).font('Helvetica-Bold').text('_______________________________', { align: 'center' });
    doc.fontSize(14).font('Helvetica-Bold').text(`${cotizacion.cliente}`, { align: 'center' });
    doc.text('SOCIO COMERCIAL', { align: 'center' });
    doc.moveDown();
    doc.moveDown();

    const firmaPath = path.join(__dirname, '..', 'images', 'firma.png');

    if (fs.existsSync(firmaPath)) 
    {
      const imageWidth = 250; // Ajusta según el tamaño real de tu firma
      const pageWidth = doc.page.width;
      const x = (pageWidth - imageWidth) / 2;
    
      doc.image(firmaPath, x, doc.y, {
        width: imageWidth
      });
      doc.moveDown();
    }



    doc.end();
    



  });
};

const generarTextoTicket = (cotizacion) => {
  let texto = '';
  texto += `🧾 Cotización de Servicios Médicos\n\n`;
  texto += `Fecha de Cotización: ${formatDate(cotizacion.fechaCotizacion)}\n`;
  texto += `Fecha de Vencimiento: ${formatDate(cotizacion.fechaVencimiento)}\n`;
  texto += `Fecha del Paciente: ${formatDate(cotizacion.fechaPaciente)}\n\n`;
  texto += `Cliente: ${cotizacion.cliente}\n`;
  texto += `Paciente: ${cotizacion.paciente}\n`;
  texto += `Médico: ${cotizacion.medico}\n\n`;
  texto += `Servicios:\n`;

  cotizacion.productos.forEach((p, i) => {
    texto += `  ${i + 1}. ${p.servicio} - $${p.precioUnitario.toFixed(2)} → $${p.total.toFixed(2)}\n`;
  });

  texto += `\nSubtotal: $${cotizacion.subtotales.toFixed(2)}\n`;
  texto += `IVA: $${cotizacion.iva.toFixed(2)}\n`;
  texto += `Total: $${cotizacion.total.toFixed(2)}\n`;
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
  try {
    const cotizacionActualizada = await Cotizacion.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(cotizacionActualizada);
  } catch (error) {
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
// 👁️ Vista previa del ticket
// Función para generar el texto del ticket


// 📄 Crear cotización con PDF y ticket
exports.crearCotizacion = async (req, res) => {
  try {
    const nuevaCotizacion = new Cotizacion(req.body);

    // Generar PDF
    const pdfBuffer = await generarCotizacionPDF(nuevaCotizacion);
    nuevaCotizacion.pdf = {
      data: pdfBuffer,
      contentType: 'application/pdf'
    };

    // Generar ticket en texto plano
    nuevaCotizacion.ticket = generarTextoTicket(nuevaCotizacion);

    await nuevaCotizacion.save();
    res.status(201).json({ message: 'Cotización creada exitosamente' });
  } catch (error) {
    console.error('Error al guardar cotización:', error);
    res.status(500).json({ error: 'Error al generar cotización' });
  }
};

 