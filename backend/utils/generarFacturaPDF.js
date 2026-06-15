const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const Configuracion = require('../models/configuracion');
const satCatalogos = require('./satCatalogos');

exports.generarFacturaPDF = async (factura, servicio = null) => {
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

      // --- 🎨 PALETA DE COLORES CORPORATIVA PREMIUM ---
      const colors = {
        primary: '#1e1b4b', // Indigo 950 (Muy profesional)
        secondary: '#475569', // Slate 600
        accent: '#4f46e5', // Indigo 600
        muted: '#94a3b8', // Slate 400
        light: '#f8fafc', // Slate 50
        border: '#e2e8f0', // Slate 200
        text: '#0f172a', // Slate 900
        white: '#ffffff',
        danger: '#dc2626' // Red 600
      };

      // --- 🏥 ENCABEZADO MODERNO ---
      // Logo (Izquierda)
      if (config.logo?.data) {
        try { 
          doc.image(config.logo.data, 40, 40, { width: 85 }); 
        } catch (err) {
          console.error('Error logo PDF:', err);
        }
      }

      // Información de la Clínica (Centro)
      doc.fillColor(colors.primary)
         .fontSize(15)
         .font('Helvetica-Bold')
         .text(config.razonSocial || config.nombreClinica || 'UNIDAD DE DIAGNÓSTICO', 150, 45, { width: 250, align: 'left' });
      
      doc.fillColor(colors.secondary)
         .fontSize(8)
         .font('Helvetica')
         .text(config.direccion || 'Dirección no configurada', 150, doc.y + 3, { width: 350 });
      
      doc.fillColor(colors.accent)
         .fontSize(8)
         .font('Helvetica-Bold')
         .text(`${config.telefono || ''}  •  ${config.correo || ''}`, 150, doc.y + 2);

      doc.fontSize(7).fillColor(colors.muted).font('Helvetica');
      doc.text(`RFC: ${config.rfc || '---'}  |  Régimen: ${satCatalogos.obtenerNombreRegimen(config.regimenFiscalPredeterminado)}`, 150, doc.y + 4);

      // Metadatos Factura (Derecha - Badge)
      doc.rect(420, 35, 150, 68).fill(colors.light);
      doc.strokeColor(colors.border).lineWidth(0.5).rect(420, 35, 150, 68).stroke();
      
      doc.fillColor(colors.primary).fontSize(9).font('Helvetica-Bold').text('FACTURA ELECTRÓNICA', 420, 45, { width: 150, align: 'center' });
      doc.fillColor(colors.danger).fontSize(13).text(`${factura.serie || 'A'}-${factura.folio || '000'}`, 420, 58, { width: 150, align: 'center' });
      
      doc.fillColor(colors.muted).fontSize(6).font('Helvetica').text('FECHA Y HORA DE EMISIÓN', 420, 75, { width: 150, align: 'center' });
      doc.fillColor(colors.text).fontSize(8).font('Helvetica-Bold').text(factura.fechaEmision ? new Date(factura.fechaEmision).toLocaleString('es-MX') : 'N/A', 420, 83, { width: 150, align: 'center' });

      doc.moveDown(4);
      const lineY = 115;
      doc.strokeColor(colors.accent).lineWidth(1.5).moveTo(40, lineY).lineTo(570, lineY).stroke();

      // --- 👤 SECCIÓN RECEPTOR CON DISEÑO LIMPIO ---
      doc.moveDown(2);
      const receiverY = doc.y + 5;
      
      // Fondo sutil para el título
      doc.rect(40, receiverY, 530, 15).fill(colors.light);
      doc.fillColor(colors.primary).fontSize(8).font('Helvetica-Bold').text('INFORMACIÓN DEL RECEPTOR', 45, receiverY + 4);
      
      doc.fillColor(colors.text).fontSize(11).font('Helvetica-Bold').text(factura.Nombre || 'PÚBLICO EN GENERAL', 40, receiverY + 25, { width: 300 });
      
      doc.fontSize(8).font('Helvetica');
      const dataX = 40;
      let currY = receiverY + 42;

      const drawField = (label, value, x, y, width = 100) => {
        doc.fillColor(colors.muted).font('Helvetica').text(label, x, y);
        doc.fillColor(colors.text).font('Helvetica-Bold').text(value || '---', x + 55, y, { width: width });
      };

      drawField('RFC:', factura.rfc, dataX, currY, 150);
      drawField('CP:', factura.CodigoPostal, dataX + 160, currY, 100);
      
      currY += 12;
      drawField('RÉGIMEN:', satCatalogos.obtenerNombreRegimen(factura.regimenFiscal), dataX, currY, 280);
      
      currY += 12;
      drawField('USO CFDI:', satCatalogos.obtenerNombreUso(factura.usoCFDI || factura.CFDI), dataX, currY, 280);

      currY += 12;
      doc.fillColor(colors.muted).font('Helvetica').text('DOMICILIO:', dataX, currY);
      doc.fillColor(colors.text).font('Helvetica-Bold').text(`${factura.Calle || ''} ${factura.Colonia || ''}, ${factura.Ciudad || ''}, ${factura.Estado || ''}, ${factura.CodigoPostal || ''}`, dataX + 55, currY, { width: 240 });

      // Información de Certificación (Derecha)
      const certX = 350;
      doc.fillColor(colors.muted).font('Helvetica').text('MÉTODO PAGO:', certX, receiverY + 25);
      doc.fillColor(colors.text).font('Helvetica-Bold').text(factura.metodoPago || 'PPD', certX + 70, receiverY + 25);
      
      doc.fillColor(colors.muted).font('Helvetica').text('FORMA PAGO:', certX, receiverY + 37);
      doc.fillColor(colors.text).font('Helvetica-Bold').text(factura.formaPago || '99', certX + 70, receiverY + 37);

      doc.fillColor(colors.muted).font('Helvetica').text('CERTIFICADO:', certX, receiverY + 49);
      doc.fillColor(colors.text).font('Helvetica-Bold').fontSize(7).text(factura.noCertificado || '---', certX + 70, receiverY + 50);

      // --- 🛒 TABLA DE CONCEPTOS MODERNA ---
      doc.moveDown(6);
      const tableTop = doc.y + 10;
      
      // Cabecera de tabla con fondo sólido oscuro
      doc.rect(40, tableTop, 530, 22).fill(colors.primary);
      doc.fillColor(colors.white).fontSize(7).font('Helvetica-Bold');
      doc.text('CANT.', 40, tableTop + 7, { width: 40, align: 'center' });
      doc.text('CLAVE / DESCRIPCIÓN DEL SERVICIO', 90, tableTop + 7, { width: 260 });
      doc.text('P. UNITARIO', 350, tableTop + 7, { width: 70, align: 'right' });
      doc.text('IMPUESTOS', 430, tableTop + 7, { width: 50, align: 'right' });
      doc.text('IMPORTE', 490, tableTop + 7, { width: 70, align: 'right' });

      doc.moveDown(1.2);
      doc.fillColor(colors.text).font('Helvetica').fontSize(8);

      const items = factura.conceptos && factura.conceptos.length > 0 ? factura.conceptos : [{ servicio: 'Servicio General', cantidad: 1, precioUnitario: 0, iva: 16, total: 0 }];

      items.forEach((item, i) => {
        const y = doc.y;
        
        // Línea divisoria sutil
        doc.lineWidth(0.2).strokeColor(colors.border).moveTo(40, y + 16).lineTo(570, y + 16).stroke();

        doc.fillColor(colors.text).font('Helvetica-Bold').text(item.cantidad?.toString() || '1', 40, y, { width: 40, align: 'center' });
        
        // Descripción principal
        doc.font('Helvetica-Bold').text(item.servicio || 'S/N', 90, y, { width: 250 });
        // Detalles técnicos abajo
        doc.fontSize(6).fillColor(colors.muted).font('Helvetica')
           .text(`Clave SAT: ${item.claveProdServ || '85121500'}  •  Unidad: ${item.claveUnidad || 'E48'}`, 90, y + 10);
        
        doc.fontSize(8).fillColor(colors.text);

        doc.font('Helvetica').text(`$ ${Number(item.precioUnitario || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}`, 350, y, { width: 70, align: 'right' });
        doc.text(`${item.iva || 16}% (IVA)`, 430, y, { width: 50, align: 'right' });
        doc.font('Helvetica-Bold').text(`$ ${Number(item.total || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}`, 490, y, { width: 70, align: 'right' });
        
        doc.moveDown(1.8);
        
        if (doc.y > 640) doc.addPage();
      });

      // --- 💰 TOTALES ---
      doc.moveDown(2);
      if (doc.y > 540) doc.addPage();
      
      const totalsY = doc.y + 10;
      const totalsLeft = 380;

      // Resumen de impuestos y subtotales
      doc.fillColor(colors.muted).fontSize(8).font('Helvetica');
      doc.text('SUBTOTAL:', totalsLeft, totalsY, { width: 80, align: 'right' });
      doc.fillColor(colors.text).font('Helvetica-Bold').text(`$ ${Number(factura.subtotal || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}`, totalsLeft + 90, totalsY, { width: 90, align: 'right' });
      
      doc.fillColor(colors.muted).font('Helvetica').text('IVA 16%:', totalsLeft, totalsY + 12, { width: 80, align: 'right' });
      doc.fillColor(colors.text).font('Helvetica-Bold').text(`$ ${Number(factura.ivaTotal || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}`, totalsLeft + 90, totalsY + 12, { width: 90, align: 'right' });

      // Caja de Total Final
      doc.rect(totalsLeft, totalsY + 28, 185, 26).fill(colors.primary);
      doc.fillColor(colors.white).fontSize(9).font('Helvetica-Bold').text('TOTAL MXN:', totalsLeft + 8, totalsY + 36);
      doc.fontSize(12).text(`$ ${Number(factura.totalFactura || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}`, totalsLeft + 80, totalsY + 34, { width: 100, align: 'right' });

      // Cantidad en letra (Elegante)
      doc.fillColor(colors.muted).fontSize(7).font('Helvetica-Bold').text('IMPORTE CON LETRA', 40, totalsY + 30);
      doc.fillColor(colors.text).fontSize(8).text(`${factura.montoLetra || '--- CERO PESOS 00/100 M.N. ---'}`, 40, totalsY + 40, { width: 320 });

      // --- 📜 SECCIÓN FISCAL FIJA (QR y Sellos) ---
      const footerY = doc.page.height - 185;

      // QR SAT
      if (factura.folio && factura.rfc) {
        const qrUrl = `https://verificacfdi.facturaelectronica.sat.gob.mx/default.aspx?id=${factura.uuid || '000'}&re=${config.rfc || '---'}&rr=${factura.rfc}&tt=${factura.totalFactura}&fe=000`;
        try {
          const qrBuffer = await QRCode.toBuffer(qrUrl, { margin: 1, scale: 3 });
          doc.image(qrBuffer, 40, footerY, { width: 70 }); 
        } catch (err) { console.warn('QR error'); }
      }

      const stampsX = 120;
      const stampsY = footerY;

      const drawStamp = (title, content, y) => {
        doc.fillColor(colors.primary).fontSize(6).font('Helvetica-Bold').text(title, stampsX, y);
        doc.fillColor(colors.secondary).font('Helvetica').fontSize(5.5).text(content || '---', stampsX, y + 8, { width: 450 });
        return y + 22;
      };

      let nextY = drawStamp('CADENA ORIGINAL DEL COMPLEMENTO DE CERTIFICACIÓN DIGITAL DEL SAT', `||1.1|${factura.uuid || '---'}|${new Date().toISOString()}|SFE0807172W8|...|00001000000504204441||`, stampsY);
      nextY = drawStamp('SELLO DIGITAL DEL CFDI', factura.selloCFDI, nextY);
      nextY = drawStamp('SELLO DEL SAT', factura.selloSAT || '--- No certificado ---', nextY);

      // Footer institucional
      doc.fontSize(7).fillColor(colors.muted).text('Este documento es una representación impresa de un CFDI 4.0  |  viasalud.mx', 40, doc.page.height - 35, { align: 'center', width: 530 });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
