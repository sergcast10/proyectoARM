const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');
const Configuracion = require('../models/configuracion');

/**
 * Genera un PDF profesional con los resultados de laboratorio.
 * @param {Object} resultado - Documento de Resultado de la BD.
 */
exports.generarResultadoPDF = async (resultado) => {
  return new Promise(async (resolve, reject) => {
    try {
      const config = await Configuracion.findOne() || {};
      const doc = new PDFDocument({ 
        margin: 40,
        size: 'LETTER',
        bufferPages: true
      });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // --- 🎨 PALETA DE COLORES (Consistente con Facturas) ---
      const colors = {
        primary: '#1e1b4b', // Indigo 950
        secondary: '#475569', // Slate 600
        accent: '#4f46e5', // Indigo 600
        muted: '#94a3b8', // Slate 400
        light: '#f8fafc', // Slate 50
        border: '#e2e8f0', // Slate 200
        text: '#0f172a', // Slate 900
        white: '#ffffff',
        success: '#059669' // Emerald 600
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
         .fontSize(16)
         .font('Helvetica-Bold')
         .text(config.razonSocial || config.nombreClinica || 'UNIDAD DE DIAGNÓSTICO', 150, 45);
      
      doc.fillColor(colors.secondary)
         .fontSize(9)
         .font('Helvetica')
         .text(config.direccion || 'Dirección no configurada', 150, doc.y + 2, { width: 350 });
      
      doc.fillColor(colors.accent)
         .fontSize(9)
         .font('Helvetica-Bold')
         .text(`${config.telefono || ''} | ${config.correo || ''}`, 150, doc.y + 2);

      // Título del Documento
      doc.rect(420, 35, 150, 60).fill(colors.light);
      doc.strokeColor(colors.border).lineWidth(0.5).rect(420, 35, 150, 60).stroke();
      
      doc.fillColor(colors.primary).fontSize(10).font('Helvetica-Bold').text('REPORTE DE LABORATORIO', 420, 45, { width: 150, align: 'center' });
      doc.fillColor(colors.accent).fontSize(12).text(`#${resultado.folioOrden}`, 420, 58, { width: 150, align: 'center' });
      doc.fillColor(colors.muted).fontSize(7).font('Helvetica').text('FECHA DE REGISTRO', 420, 75, { width: 150, align: 'center' });
      doc.fillColor(colors.text).fontSize(8).font('Helvetica-Bold').text(new Date(resultado.createdAt).toLocaleString('es-MX'), 420, 83, { width: 150, align: 'center' });

      doc.moveDown(4);
      const lineY = 115;
      doc.strokeColor(colors.accent).lineWidth(1.5).moveTo(40, lineY).lineTo(570, lineY).stroke();

      // --- 👤 INFORMACIÓN DEL PACIENTE ---
      doc.moveDown(2);
      const patientY = doc.y + 5;
      
      doc.rect(40, patientY, 530, 20).fill(colors.light);
      doc.fillColor(colors.primary).fontSize(9).font('Helvetica-Bold').text('DATOS DEL PACIENTE', 45, patientY + 6);
      
      doc.fillColor(colors.text).fontSize(12).font('Helvetica-Bold').text(resultado.paciente || 'PACIENTE NO REGISTRADO', 40, patientY + 30);
      
      doc.fontSize(8).font('Helvetica');
      doc.fillColor(colors.muted).text('MÁQUINA / ORIGEN:', 40, patientY + 45);
      doc.fillColor(colors.text).font('Helvetica-Bold').text(resultado.idMaquina || 'S/N', 120, patientY + 45);

      doc.fillColor(colors.muted).font('Helvetica').text('ESTADO:', 250, patientY + 45);
      doc.fillColor(resultado.estado === 'VALIDADO' ? colors.success : colors.accent)
         .font('Helvetica-Bold')
         .text(resultado.estado || 'PENDIENTE', 290, patientY + 45);

      // --- 🧪 TABLA DE RESULTADOS ---
      doc.moveDown(5);
      const tableTop = doc.y + 10;
      
      doc.rect(40, tableTop, 530, 25).fill(colors.primary);
      doc.fillColor(colors.white).fontSize(8).font('Helvetica-Bold');
      doc.text('CÓDIGO', 45, tableTop + 8, { width: 60 });
      doc.text('PARÁMETRO / ANÁLISIS', 110, tableTop + 8, { width: 220 });
      doc.text('RESULTADO', 340, tableTop + 8, { width: 80, align: 'center' });
      doc.text('UNIDADES', 430, tableTop + 8, { width: 60, align: 'center' });
      doc.text('REF. NORMAL', 500, tableTop + 8, { width: 60, align: 'center' });

      doc.moveDown(1.5);
      doc.fillColor(colors.text).font('Helvetica').fontSize(9);

      if (resultado.resultados && resultado.resultados.length > 0) {
        resultado.resultados.forEach((res, i) => {
          const y = doc.y;
          
          // Fondo cebra
          if (i % 2 === 0) {
            doc.rect(40, y - 2, 530, 18).fill('#f1f5f9').stroke();
            doc.fillColor(colors.text);
          }

          doc.lineWidth(0.1).strokeColor(colors.border).moveTo(40, y + 16).lineTo(570, y + 16).stroke();

          doc.font('Helvetica-Bold').text(res.codigoPrueba || '---', 45, y);
          doc.font('Helvetica').text(res.nombrePrueba || '---', 110, y, { width: 220 });
          doc.font('Helvetica-Bold').text(res.valor || '---', 340, y, { width: 80, align: 'center' });
          doc.font('Helvetica').fontSize(8).text(res.unidades || '---', 430, y, { width: 60, align: 'center' });
          doc.fontSize(8).text(res.rangosReferencia || '---', 500, y, { width: 60, align: 'center' });
          
          doc.moveDown(1.5);
          doc.fontSize(9);
          
          if (doc.y > 680) {
            doc.addPage();
            // Re-dibujar cabecera si hay nueva página
            doc.rect(40, 40, 530, 25).fill(colors.primary);
            doc.fillColor(colors.white).fontSize(8).font('Helvetica-Bold');
            doc.text('CÓDIGO', 45, 48);
            doc.text('PARÁMETRO / ANÁLISIS', 110, 48);
            doc.text('RESULTADO', 340, 48, { width: 80, align: 'center' });
            doc.text('UNIDADES', 430, 48, { width: 60, align: 'center' });
            doc.text('REF. NORMAL', 500, 48, { width: 60, align: 'center' });
            doc.moveDown(2);
            doc.fillColor(colors.text);
          }
        });
      } else {
        doc.text('No hay resultados detallados disponibles.', 40, tableTop + 40, { align: 'center', width: 530 });
      }

      // --- 🏁 FIRMA Y PIE DE PÁGINA ---
      const footerY = doc.page.height - 100;
      doc.strokeColor(colors.border).lineWidth(0.5).moveTo(200, footerY).lineTo(400, footerY).stroke();
      doc.fillColor(colors.secondary).fontSize(8).font('Helvetica').text('FIRMA RESPONSABLE / SELLO', 40, footerY + 5, { align: 'center', width: 530 });

      doc.fontSize(7).fillColor(colors.muted).text('Este documento es un reporte de resultados extraídos por el sistema LABSYS PRO.', 40, doc.page.height - 35, { align: 'center', width: 530 });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
