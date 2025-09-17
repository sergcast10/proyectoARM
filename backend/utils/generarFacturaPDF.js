const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

exports.generarFacturaPDF = async (factura, servicio = null, logoBuffer = null) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // Logo
      if (logoBuffer) {
        try { doc.image(logoBuffer, 50, 40, { width: 100 }); } catch {}
      }

      // Encabezado
      doc.fontSize(16).text('UNIDAD DE DIAGNOSTICO SALUD+PLUS', { align: 'center' });
      doc.fontSize(10).text('Guerrero #2750 INT. 2, Juarez, Nuevo Laredo, TAM, MEX', { align: 'center' });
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

      // Detalle del servicio (opcional)
      if (servicio) {
        const s = {
          codigo: servicio.codigo ?? 'N/A',
          descripcion: servicio.descripcion ?? factura?.descripcionServicio ?? 'Servicio',
          periodo: servicio.periodo ?? '',
          cantidad: num(servicio.cantidad, 1),
          unidad: servicio.unidad ?? 'SERV',
          precioUnitario: num(servicio.precioUnitario, 0),
          iva: num(servicio.iva, 0),
          total: num(servicio.total, null),
        };

        // Calcula total si no viene (cantidad * precio * (1 + iva%))
        if (s.total === null) {
          const subtotal = s.cantidad * s.precioUnitario;
          s.total = subtotal * (1 + s.iva / 100);
        }

        doc.fontSize(12).text('Detalle del Servicio:', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10);
        doc.text(`Código: ${s.codigo}`);
        doc.text(`Descripción: ${s.descripcion}`);
        doc.text(`Periodo: ${s.periodo}`);
        doc.text(`Cantidad: ${s.cantidad.toFixed(4)}`);
        doc.text(`Unidad de Medida: ${s.unidad}`);
        doc.text(`Precio Unitario: $${s.precioUnitario.toLocaleString()}`);
        doc.text(`IVA: ${s.iva}%`);
        doc.text(`Importe Total: $${s.total.toLocaleString()}`);
        doc.moveDown();

        doc.fontSize(14).text(`Total: $${s.total.toLocaleString()}`, { align: 'right' });
        doc.moveDown(2);

        // QR SAT (con defensivas)
        const uuid = `${factura?.folio ?? ''}`;
        const rfcEmisor = `${factura?.rfc ?? ''}`;
        const rfcReceptor = `${factura?.rfc ?? ''}`;
        const totalQR = s.total.toFixed(2);
        const sello = `${factura?.noCertificadoSAT ?? ''}`;
        const fe = sello.length >= 8 ? sello.slice(-8) : (sello || '00000000');

        if (uuid && rfcEmisor && rfcReceptor && totalQR && fe) 
        {


          const qrUrl = `https://verificacfdi.facturaelectronica.sat.gob.mx/default.aspx?id=${uuid}&re=${rfcEmisor}&rr=${rfcReceptor}&tt=${totalQR}&fe=${fe}`;
            try 
            {
              const qrBuffer = await QRCode.toBuffer(qrUrl);
              doc.image(qrBuffer, doc.page.width - 150, doc.y, { width: 100 });
            }
            catch (err) 
            {
              console.warn('Error generando QR:', err);
            }
        }

      } else {
        // Si no hay servicio, no rompas: imprime un mensaje amigable
        doc.fontSize(12).text('Detalle del Servicio:', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10).text('Sin detalle de servicio proporcionado.');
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