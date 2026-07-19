const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');
const Configuracion = require('../models/configuracion');

/**
 * Genera un buffer de PDF para una cotización.
 */
const generarCotizacionPDF = async (cotizacion, serviciosMapeados = {}, modoCaptura = 'cantidad') => {
  const config = await Configuracion.findOne() || {};
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ 
        margin: 40,
        size: 'LETTER',
        bufferPages: true 
      });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // --- 🎨 PALETA DE COLORES CORPORATIVA PREMIUM ---
      const colors = {
        primary: '#1e1b4b', // Indigo 950
        secondary: '#475569', // Slate 600
        accent: '#4f46e5', // Indigo 600
        muted: '#94a3b8', // Slate 400
        light: '#f8fafc', // Slate 50
        border: '#e2e8f0', // Slate 200
        text: '#0f172a', // Slate 900
        white: '#ffffff',
        success: '#059669', // Emerald 600
        danger: '#ef4444'
      };

      // --- 🏥 ENCABEZADO ---
      if (config.logo?.data) {
        try { 
          doc.image(config.logo.data, 40, 40, { width: 85 }); 
        } catch (err) {
          console.error('Error logo PDF:', err);
        }
      }

      doc.fillColor(colors.primary)
         .fontSize(15)
         .font('Helvetica-Bold')
         .text(config.nombreClinica || 'UNIDAD DE DIAGNÓSTICO', 150, 45, { width: 250, align: 'left' });
      
      doc.fillColor(colors.secondary)
         .fontSize(8)
         .font('Helvetica')
         .text(config.direccion || 'Dirección no configurada', 150, doc.y + 3, { width: 280 });
      
      doc.fillColor(colors.accent)
         .fontSize(8)
         .font('Helvetica-Bold')
         .text(`${config.telefono || ''}  •  ${config.correo || ''}`, 150, doc.y + 2);

      // Metadatos Cotización (Derecha - Badge)
      doc.rect(420, 35, 150, 68).fill(colors.light);
      doc.strokeColor(colors.border).lineWidth(0.5).rect(420, 35, 150, 68).stroke();
      
      doc.fillColor(colors.primary).fontSize(9).font('Helvetica-Bold').text('PRESUPUESTO MÉDICO', 420, 45, { width: 150, align: 'center' });
      doc.fillColor(colors.accent).fontSize(12).text(`FOLIO ${cotizacion._id?.toString().substring(0,6).toUpperCase() || 'REF-N/A'}`, 420, 58, { width: 150, align: 'center' });
      
      doc.fillColor(colors.muted).fontSize(6).font('Helvetica').text('FECHA DE EMISIÓN', 420, 75, { width: 150, align: 'center' });
      doc.fillColor(colors.text).fontSize(8).font('Helvetica-Bold').text(cotizacion.fechaCotizacion ? new Date(cotizacion.fechaCotizacion).toLocaleDateString('es-MX') : 'N/A', 420, 83, { width: 150, align: 'center' });

      doc.moveDown(4);
      const headerLineY = 115;
      doc.strokeColor(colors.accent).lineWidth(1.5).moveTo(40, headerLineY).lineTo(570, headerLineY).stroke();

      // --- 👤 SECCIÓN CLIENTE / RECEPTOR ---
      doc.moveDown(2);
      const receiverY = doc.y + 5;
      doc.rect(40, receiverY, 530, 15).fill(colors.light);
      doc.fillColor(colors.primary).fontSize(8).font('Helvetica-Bold').text('INFORMACIÓN DEL PRESUPUESTO', 45, receiverY + 4);

      doc.fillColor(colors.text).fontSize(11).font('Helvetica-Bold').text(cotizacion.cliente || 'PÚBLICO EN GENERAL', 40, receiverY + 25, { width: 300 });
      doc.fontSize(8).font('Helvetica');
      doc.fillColor(colors.muted).text('SOLICITADO POR:', 40, receiverY + 42).fillColor(colors.text).font('Helvetica-Bold').text(cotizacion.usuario || 'Sistema', 115, receiverY + 42);
      doc.fillColor(colors.muted).text('MEDIO:', 40, receiverY + 54).fillColor(colors.text).font('Helvetica-Bold').text(cotizacion.medio || 'Directo', 75, receiverY + 54);

      const resX = 350;
      doc.fillColor(colors.muted).text('VENCIMIENTO:', resX, receiverY + 25);
      doc.fillColor(colors.danger).font('Helvetica-Bold').text(cotizacion.fechaVencimiento ? new Date(cotizacion.fechaVencimiento).toLocaleDateString('es-MX') : '---', resX + 70, receiverY + 25);
      doc.fillColor(colors.muted).font('Helvetica').text('PACIENTE:', resX, receiverY + 37);
      doc.fillColor(colors.text).font('Helvetica-Bold').text(cotizacion.paciente || 'N/A', resX + 50, receiverY + 37, { width: 150 });

      // --- 🛒 TABLA DE CONCEPTOS ---
      doc.moveDown(6);
      const tableTop = doc.y + 10;
      const colWidths = modoCaptura === 'paciente' 
        ? { paciente: 140, servicio: 280, importe: 100 }
        : { servicio: 320, cantidad: 50, uni: 70, importe: 80 };

      doc.rect(40, tableTop, 530, 22).fill(colors.primary);
      doc.fillColor(colors.white).fontSize(7).font('Helvetica-Bold');
      
      if (modoCaptura === 'paciente') {
        doc.text('PACIENTE', 45, tableTop + 7, { width: colWidths.paciente });
        doc.text('ESTUDIOS / SERVICIOS SOLICITADOS', 185, tableTop + 7, { width: colWidths.servicio });
        doc.text('SUBTOTAL', 470, tableTop + 7, { width: colWidths.importe, align: 'right' });
      } else {
        doc.text('DESCRIPCIÓN DEL SERVICIO', 45, tableTop + 7, { width: colWidths.servicio });
        doc.text('CANT.', 365, tableTop + 7, { width: colWidths.cantidad, align: 'center' });
        doc.text('P. UNITARIO', 415, tableTop + 7, { width: colWidths.uni, align: 'right' });
        doc.text('TOTAL', 485, tableTop + 7, { width: colWidths.importe, align: 'right' });
      }

      doc.moveDown(1.2);
      doc.fillColor(colors.text).font('Helvetica').fontSize(8);

      let totalCalculado = 0;
      const items = Array.isArray(cotizacion.productos) ? cotizacion.productos : [];

      items.forEach((item) => {
        const y = doc.y;
        doc.lineWidth(0.2).strokeColor(colors.border).moveTo(40, y + 15).lineTo(570, y + 15).stroke();

        const nombreServicio = item.servicio || serviciosMapeados[item.servicio_id] || 'Servicio';
        const precio = Number(item.precioUnitario || 0);
        const cant = Number(item.cantidad || 1);
        const sub = Number(item.total || (precio * cant));
        totalCalculado += sub;

        if (modoCaptura === 'paciente') {
          doc.fillColor(colors.text).font('Helvetica-Bold').text(item.paciente || 'S/N', 45, y, { width: colWidths.paciente });
          doc.font('Helvetica').text(nombreServicio, 185, y, { width: colWidths.servicio });
          doc.font('Helvetica-Bold').text(`$ ${sub.toFixed(2)}`, 470, y, { width: colWidths.importe, align: 'right' });
        } else {
          doc.fillColor(colors.text).font('Helvetica-Bold').text(nombreServicio, 45, y, { width: colWidths.servicio });
          doc.font('Helvetica').text(cant.toString(), 365, y, { width: colWidths.cantidad, align: 'center' });
          doc.text(`$ ${precio.toFixed(2)}`, 415, y, { width: colWidths.uni, align: 'right' });
          doc.font('Helvetica-Bold').text(`$ ${sub.toFixed(2)}`, 485, y, { width: colWidths.importe, align: 'right' });
        }
        
        doc.moveDown(1.6);
        if (doc.y > 640) doc.addPage();
      });

      // --- 💰 TOTALES ---
      doc.moveDown(2);
      if (doc.y > 540) doc.addPage();
      
      const totalsY = doc.y + 10;
      const subtotal = Number(cotizacion.subtotales || totalCalculado);
      const ivaVal = Number(cotizacion.iva || 0);
      const desc = Number(cotizacion.descuento || 0);
      const grandTotal = Number(cotizacion.total || (subtotal + ivaVal - desc));

      const totalsLeft = 380;
      doc.fillColor(colors.muted).fontSize(8).font('Helvetica');
      doc.text('SUBTOTAL:', totalsLeft, totalsY, { width: 80, align: 'right' });
      doc.fillColor(colors.text).font('Helvetica-Bold').text(`$ ${subtotal.toFixed(2)}`, totalsLeft + 90, totalsY, { width: 90, align: 'right' });
      
      if (desc > 0) {
        doc.fillColor(colors.muted).font('Helvetica').text('DESCUENTO:', totalsLeft, doc.y + 2);
        doc.fillColor('#ef4444').font('Helvetica-Bold').text(`- $ ${desc.toFixed(2)}`, totalsLeft + 90, doc.y - 10, { width: 90, align: 'right' });
      }

      doc.fillColor(colors.muted).font('Helvetica').text('IVA (16%):', totalsLeft, doc.y + 2, { width: 80, align: 'right' });
      doc.fillColor(colors.text).font('Helvetica-Bold').text(`$ ${ivaVal.toFixed(2)}`, totalsLeft + 90, doc.y - 10, { width: 90, align: 'right' });

      doc.rect(totalsLeft, doc.y + 6, 185, 26).fill(colors.primary);
      doc.fillColor(colors.white).fontSize(9).font('Helvetica-Bold').text('TOTAL MXN:', totalsLeft + 8, doc.y + 14);
      doc.fontSize(12).text(`$ ${grandTotal.toFixed(2)}`, totalsLeft + 80, doc.y - 4, { width: 100, align: 'right' });

      doc.fontSize(7).fillColor(colors.muted).text('VIGENCIA: 15 días a partir de la fecha de emisión.', 40, totalsY + 45);

      // --- 🖋️ BLOQUE DE FIRMAS ---
      const signaturesY = doc.page.height - 180;
      const centerX = doc.page.width / 2 - 100;

      doc.lineWidth(0.5).strokeColor(colors.border).moveTo(centerX, signaturesY).lineTo(centerX + 200, signaturesY).stroke();
      doc.fillColor(colors.text).fontSize(8).font('Helvetica-Bold').text('ACEPTO PRESUPUESTO (FIRMA CLIENTE)', 40, signaturesY + 6, { align: 'center', width: 530 });
      doc.fillColor(colors.muted).fontSize(7).font('Helvetica').text(cotizacion.cliente?.toUpperCase() || 'PÚBLICO EN GENERAL', 40, signaturesY + 16, { align: 'center', width: 530 });

      const companySigY = signaturesY + 85;
      const firmaPathPie = path.join(__dirname, '..', 'images', 'firma.png');
      if (fs.existsSync(firmaPathPie)) {
        doc.image(firmaPathPie, centerX + 30, companySigY - 65, { width: 140 });
      }
      doc.lineWidth(0.5).strokeColor(colors.border).moveTo(centerX, companySigY).lineTo(centerX + 200, companySigY).stroke();
      doc.fillColor(colors.primary).fontSize(9).font('Helvetica-Bold');
      doc.text('DRA. ERIKA GARZA MARTINEZ', 40, companySigY + 6, { align: 'center', width: 530 });
      doc.fontSize(7).fillColor(colors.muted).font('Helvetica');
      doc.text('DIRECTORA Y GERENTE GENERAL  |  viasalud.mx', 40, companySigY + 16, { align: 'center', width: 530 });

      doc.end();
    } catch (err) {
      console.error('Error gen PDF cot:', err);
      reject(err);
    }
  });
};

module.exports = { generarCotizacionPDF };
