const PDFDocument = require('pdfkit');

/**
 * Genera un buffer de PDF para una receta médica premium.
 * @param {Object} receta - Documento de la receta poblado con paciente y médico.
 * @param {String} qrDataUrl - Data URL del código QR de validación.
 * @returns {Promise<Buffer>}
 */
const generarRecetaPDF = (receta, qrDataUrl) => {
  return new Promise((resolve, reject) => {
    try {
      // Crear documento sin márgenes globales para pintar headers completos
      const doc = new PDFDocument({ margin: 0, size: 'A4' });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // --- Colores Tema Premium ---
      const primaryColor = '#4B4EFC';
      const darkColor = '#1e293b';
      const lightText = '#64748b';
      
      // --- Cabecera Banner ---
      doc.rect(0, 0, doc.page.width, 100).fill(primaryColor);
      
      doc.fillColor('#ffffff')
         .fontSize(28)
         .text('RECETA MÉDICA', 50, 35, { align: 'left', characterSpacing: 2 });
         
      doc.fontSize(10)
         .text(`FOLIO: ${receta.hashValidacion.substring(0, 8).toUpperCase()}`, 50, 70);

      // --- Detalles del Médico (Derecha arriba) ---
      doc.fillColor('#ffffff')
         .fontSize(12)
         .text('DR. ' + (receta.medico?.nombre || '') + ' ' + (receta.medico?.apellidoPaterno || '') + ' ' + (receta.medico?.apellidoMaterno || '').toUpperCase(), 0, 35, { align: 'right', width: doc.page.width - 50 });
      doc.fontSize(10)
         .text(receta.medico?.especialidad || 'Medicina General', 0, 52, { align: 'right', width: doc.page.width - 50 });
      doc.text(`Cédula: ${receta.medico?.cedula || 'N/A'}`, 0, 67, { align: 'right', width: doc.page.width - 50 });

      // --- Tarjeta del Paciente ---
      let textX = 70;
      let textY = 145;

      if (receta.paciente?.foto) { textX = 145; }

      const availableWidth = doc.page.width - 50 - textX - 10;
      
      doc.fontSize(10);
      const dxHeight = receta.diagnostico ? doc.heightOfString(`Dx CIE-11: ${receta.diagnostico}`, { width: availableWidth }) : 0;
      const cardHeight = Math.max(95, 55 + dxHeight + 15);

      doc.roundedRect(50, 130, doc.page.width - 100, cardHeight, 8)
         .fillAndStroke('#f8fafc', '#e2e8f0');

      // Foto del Paciente (Opcional - Base64 clipping)
      if (receta.paciente?.foto) {
        try {
          const base64Data = receta.paciente.foto.replace(/^data:image\/\w+;base64,/, "");
          const imgBuffer = Buffer.from(base64Data, 'base64');
          
          doc.save();
          doc.circle(100, 175, 30).clip();
          doc.image(imgBuffer, 70, 145, { width: 60, height: 60 });
          doc.restore();
        } catch (err) {
          console.warn("No se pudo renderizar la foto del paciente en el PDF:", err.message);
        }
      }

      doc.fillColor(darkColor)
         .fontSize(16)
         .text(`${receta.paciente?.nombre} ${receta.paciente?.apellidoPaterno} ${receta.paciente?.apellidoMaterno || ''}`, textX, textY, { width: availableWidth });
         
      doc.fillColor(lightText)
         .fontSize(10)
         .text(`Fecha de emisión: ${receta.fecha.toLocaleDateString()}`, textX, textY + 22, { width: availableWidth })
         .text(`Género: ${receta.paciente?.genero || 'N/A'}  |  Teléfono: ${receta.paciente?.telefono || 'N/A'}`, textX, textY + 36, { width: availableWidth });
         
      if (receta.diagnostico) {
         doc.fillColor(primaryColor)
            .text(`Dx CIE-11: ${receta.diagnostico}`, textX, textY + 55, { width: availableWidth });
      }

      // --- Sección de Medicamentos ---
      doc.y = 130 + cardHeight + 30;
      doc.fillColor(primaryColor)
         .fontSize(14)
         .text('PRESCRIPCIÓN MÉDICA', 50, doc.y);
      doc.rect(50, doc.y + 5, doc.page.width - 100, 1).fill('#e2e8f0');
      doc.y += 20;

      receta.medicamentos.forEach((med, i) => {
        // Salto de página seguro
        if (doc.y > doc.page.height - 220) {
            doc.addPage();
            doc.y = 50;
        }

        let currentY = doc.y;
        doc.circle(55, currentY + 6, 3).fill(primaryColor);
        
        doc.fillColor(darkColor)
           .fontSize(12)
           .text(med.nombre, 65, currentY, { width: doc.page.width - 110 });
           
        doc.moveDown(0.2);
        
        doc.fillColor(lightText)
           .fontSize(10)
           .text(`Dosis: ${med.dosis}  |  Frecuencia: ${med.frecuencia}  |  Duración: ${med.duracion}`, { width: doc.page.width - 110 });
           
        if (med.indicaciones && med.indicaciones !== 'N/A') {
           doc.moveDown(0.2);
           doc.fillColor('#64748b')
              .fontSize(9)
              .text(`Indicaciones: ${med.indicaciones}`, { width: doc.page.width - 110 });
        }
        
        doc.moveDown(1);
      });

      // --- Pie de Página ---
      let bottomY = doc.page.height - 180;
      if (doc.y > bottomY - 20) {
         doc.addPage();
         bottomY = doc.page.height - 180;
      }
      
      doc.rect(50, bottomY + 60, 250, 1).fill('#cbd5e1');
      doc.fillColor(darkColor)
         .fontSize(10)
         .text('Firma del Médico', 50, bottomY + 70, { width: 250, align: 'center' });

      doc.image(qrDataUrl, doc.page.width - 150, bottomY + 10, { width: 80 });
      doc.fillColor(primaryColor)
         .fontSize(8)
         .text('VALIDACIÓN DIGITAL', doc.page.width - 150, bottomY + 95, { width: 80, align: 'center' });
      doc.fillColor(lightText)
         .fontSize(7)
         .text('Escanea este QR para validar la autenticidad', doc.page.width - 165, bottomY + 105, { width: 110, align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { generarRecetaPDF };
