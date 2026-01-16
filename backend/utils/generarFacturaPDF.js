const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const Configuracion = require('../models/configuracion');

exports.generarFacturaPDF = async (factura, servicio = null) => {
  return new Promise(async (resolve, reject) => {
    try {
      // 1. Obtener configuración dinámica
      const config = await Configuracion.findOne() || {};

      const doc = new PDFDocument({ margin: 50 });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // 2. Logo dinámico
      if (config.logo?.data) {
        try { 
          doc.image(config.logo.data, 50, 40, { width: 80 }); 
        } catch (err) {
          console.error('Error al insertar logo en PDF:', err);
        }
      }

      // 3. Encabezado dinámico
      doc.fontSize(16).font('Helvetica-Bold').text(config.nombreClinica || 'UNIDAD DE DIAGNOSTICO', { align: 'center' });
      doc.fontSize(10).font('Helvetica').text(config.direccion || '', { align: 'center' });
      if (config.telefono || config.correo) {
        doc.text(`${config.telefono || ''} ${config.correo ? '| ' + config.correo : ''}`, { align: 'center' });
      }
      doc.moveDown();

      // Datos fiscales
      doc.fontSize(12);
      doc.text(`Cliente No: ${factura?.clienteNumero ?? 'N/A'}`);
      doc.text(`RFC: ${factura?.rfc ?? 'N/A'}`);
      doc.text(`Descripción del Servicio: ${factura?.descripcionServicio ?? 'N/A'}`);
      doc.text(`Régimen Fiscal: ${factura?.regimenFiscal ?? 'N/A'}`);
      doc.text(`Dirección Fiscal: ${factura?.direccionFiscal ?? 'N/A'}`);
      doc.moveDown();

      doc.text(`Serie: ${factura?.serie ?? 'N/A'}`);
      doc.text(`Folio: ${factura?.folio ?? 'N/A'}`);
      doc.text(`Lugar de Expedición: ${factura?.lugarExpedicion ?? 'N/A'}`);
      doc.text(`Fecha de Emisión: ${factura?.fechaEmision ? new Date(factura.fechaEmision).toLocaleString() : 'N/A'}`);
      doc.text(`Fecha de Certificación: ${factura?.fechaCertificacion ? new Date(factura.fechaCertificacion).toLocaleString() : 'N/A'}`);
      doc.text(`No. Certificado: ${factura?.noCertificado ?? 'N/A'}`);
      doc.text(`No. Certificado SAT: ${factura?.noCertificadoSAT ?? 'N/A'}`);
      doc.moveDown();

      // Helper numérico seguro
      const num = (v, d = 0) => {
        const n = Number(v);
        return Number.isFinite(n) ? n : d;
      };

      // Tabla de Conceptos
      doc.fontSize(12).text('Detalle de la Factura:', { underline: true });
      doc.moveDown(0.5);

      // Cabecera de la tabla
      const tableTop = doc.y;
      doc.fontSize(10);
      doc.text('Descripción', 50, tableTop);
      doc.text('Cant.', 300, tableTop, { width: 40, align: 'right' });
      doc.text('Precio U.', 350, tableTop, { width: 70, align: 'right' });
      doc.text('IVA', 430, tableTop, { width: 30, align: 'right' });
      doc.text('Importe', 470, tableTop, { width: 70, align: 'right' });
      
      doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();
      doc.moveDown(1.5);

      const items = factura.conceptos && factura.conceptos.length > 0 
        ? factura.conceptos 
        : (servicio ? [servicio] : [{ servicio: factura.descripcionServicio || 'Servicio General', cantidad: 1, precioUnitario: 0, iva: 16, total: 0 }]);

      items.forEach((item, i) => {
        const y = doc.y;
        doc.text(item.servicio || item.descripcion || 'Servicio', 50, y, { width: 240 });
        doc.text((item.cantidad || 0).toString(), 300, y, { width: 40, align: 'right' });
        doc.text(`$${(item.precioUnitario || 0).toFixed(2)}`, 350, y, { width: 70, align: 'right' });
        doc.text(`${(item.iva || 0)}%`, 430, y, { width: 30, align: 'right' });
        doc.text(`$${(item.total || 0).toFixed(2)}`, 470, y, { width: 70, align: 'right' });
        doc.moveDown();
      });

      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown();

      // Totales
      const finalY = doc.y;
      doc.fontSize(10);
      doc.text('Subtotal:', 350, finalY, { width: 100, align: 'right' });
      doc.text(`$${(factura.subtotal || 0).toFixed(2)}`, 450, finalY, { width: 100, align: 'right' });
      
      doc.text('IVA Total:', 350, finalY + 15, { width: 100, align: 'right' });
      doc.text(`$${(factura.ivaTotal || 0).toFixed(2)}`, 450, finalY + 15, { width: 100, align: 'right' });
      
      doc.fontSize(12).font('Helvetica-Bold');
      doc.text('TOTAL:', 350, finalY + 35, { width: 100, align: 'right' });
      doc.text(`$${(factura.totalFactura || 0).toFixed(2)}`, 450, finalY + 35, { width: 100, align: 'right' });
      doc.font('Helvetica');
      doc.moveDown(4);

      // QR SAT (opcional si hay datos)
      if (factura.folio && factura.rfc) {
        const qrUrl = `https://verificacfdi.facturaelectronica.sat.gob.mx/default.aspx?id=${factura.folio}&re=${factura.rfc}&rr=${factura.rfc}&tt=${(factura.totalFactura || 0).toFixed(2)}&fe=00000000`;
        try {
          const qrBuffer = await QRCode.toBuffer(qrUrl);
          doc.image(qrBuffer, 50, doc.y - 50, { width: 80 });
        } catch (err) {
          console.warn('Error generando QR:', err);
        }
      }

      doc.moveDown();
      doc.fontSize(10).text('Firma: ______________________', { align: 'left' });
      doc.text('Gracias por su preferencia', { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};