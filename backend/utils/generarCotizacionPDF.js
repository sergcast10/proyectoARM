const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');
const Configuracion = require('../models/configuracion');
const Orden = require('../models/ordenes');

/**
 * Parsea y desglosa cadenas compuestas de servicios (ej. "laboratorio (+1 laboratorio), EGO")
 * asignando sus cantidades y precios individuales.
 */
const desglosarServiciosPaciente = (servicioStr, totalFila = 0, catalogoPrecios = {}) => {
  if (!servicioStr) {
    return [{ nombre: 'Servicio General', cantidad: 1, precioUnitario: totalFila, subtotal: totalFila }];
  }

  // Dividir respetando paréntesis
  const partes = servicioStr.split(/,\s*(?![^()]*\))/).map(p => p.trim()).filter(Boolean);
  if (partes.length === 0) {
    return [{ nombre: servicioStr, cantidad: 1, precioUnitario: totalFila, subtotal: totalFila }];
  }

  let items = [];
  let sumaConocida = 0;
  let itemsSinPrecio = [];

  partes.forEach((parte) => {
    let nombre = parte;
    let cantidad = 1;

    // Detectar "(+N nombre)" o "(Nx)" o "(+N)"
    const matchPlus = parte.match(/^(.*?)\s*\(\+(\d+)(?:\s+.*?)?\)$/i);
    const matchMult = parte.match(/^(.*?)\s*\((\d+)\s*[xX]\)$/i);

    if (matchPlus) {
      nombre = matchPlus[1].trim();
      cantidad = 1 + parseInt(matchPlus[2], 10);
    } else if (matchMult) {
      nombre = matchMult[1].trim();
      cantidad = parseInt(matchMult[2], 10);
    }

    const key = nombre.toLowerCase().trim();
    const precioCat = catalogoPrecios[key];

    if (precioCat !== undefined && Number(precioCat) > 0) {
      const pUnit = Number(precioCat);
      const sub = pUnit * cantidad;
      sumaConocida += sub;
      items.push({ nombre, cantidad, precioUnitario: pUnit, subtotal: sub });
    } else {
      itemsSinPrecio.push({ nombre, cantidad });
    }
  });

  // Repartir proporcionalmente el monto restante si hubo items no encontrados en el catálogo
  if (itemsSinPrecio.length > 0) {
    const remanente = Math.max(0, totalFila - sumaConocida);
    const totalCantSinPrecio = itemsSinPrecio.reduce((acc, it) => acc + it.cantidad, 0) || 1;
    const precioPromedio = remanente / totalCantSinPrecio;

    itemsSinPrecio.forEach((it) => {
      const sub = precioPromedio * it.cantidad;
      items.push({ nombre: it.nombre, cantidad: it.cantidad, precioUnitario: precioPromedio, subtotal: sub });
    });
  }

  // Si solo hay 1 item y no cuadró con totalFila, fijar exacto
  if (items.length === 1 && totalFila > 0) {
    items[0].subtotal = totalFila;
    items[0].precioUnitario = totalFila / (items[0].cantidad || 1);
  }

  return items;
};

/**
 * Genera un buffer de PDF para una cotización con diseño editorial premium y desglose de servicios.
 */
const generarCotizacionPDF = async (cotizacion, serviciosMapeados = {}, modoCaptura = 'cantidad') => {
  const [config, ordenesList] = await Promise.all([
    Configuracion.findOne().catch(() => ({})),
    Orden.find({}).catch(() => [])
  ]);

  // Construir mapa de precios de catálogo
  const catalogoPrecios = {};
  (ordenesList || []).forEach((o) => {
    if (o.servicio) {
      const p = (o.grupoServicio || [])[0]?.precio || 0;
      catalogoPrecios[o.servicio.toLowerCase().trim()] = p;
    }
    (o.grupoServicio || []).forEach((gs) => {
      if (gs.estudio) catalogoPrecios[gs.estudio.toLowerCase().trim()] = gs.precio;
      if (gs.servicio) catalogoPrecios[gs.servicio.toLowerCase().trim()] = gs.precio;
    });
  });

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
      if (config?.logo?.data) {
        try { 
          doc.image(config.logo.data, 40, 40, { width: 85 }); 
        } catch (err) {
          console.error('Error logo PDF:', err);
        }
      }

      doc.fillColor(colors.primary)
         .fontSize(15)
         .font('Helvetica-Bold')
         .text(config?.nombreClinica || 'UNIDAD DE DIAGNÓSTICO', 150, 45, { width: 250, align: 'left' });
      
      doc.fillColor(colors.secondary)
         .fontSize(8)
         .font('Helvetica')
         .text(config?.direccion || 'Dirección no configurada', 150, doc.y + 3, { width: 280 });
      
      doc.fillColor(colors.accent)
         .fontSize(8)
         .font('Helvetica-Bold')
         .text(`${config?.telefono || ''}  •  ${config?.correo || ''}`, 150, doc.y + 2);

      // Metadatos Cotización (Derecha - Badge)
      doc.rect(420, 35, 150, 68).fill(colors.light);
      doc.strokeColor(colors.border).lineWidth(0.5).rect(420, 35, 150, 68).stroke();
      
      doc.fillColor(colors.primary).fontSize(9).font('Helvetica-Bold').text('PRESUPUESTO MÉDICO', 420, 45, { width: 150, align: 'center' });
      doc.fillColor(colors.accent).fontSize(12).text(`FOLIO #${cotizacion._id?.toString().substring(0,6).toUpperCase() || 'REF-N/A'}`, 420, 58, { width: 150, align: 'center' });
      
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
      doc.fillColor(colors.muted).text('MÉDICO:', 40, receiverY + 54).fillColor(colors.text).font('Helvetica-Bold').text(cotizacion.medico || 'Directo', 85, receiverY + 54);

      const resX = 350;
      doc.fillColor(colors.muted).text('VENCIMIENTO:', resX, receiverY + 25);
      doc.fillColor(colors.danger).font('Helvetica-Bold').text(cotizacion.fechaVencimiento ? new Date(cotizacion.fechaVencimiento).toLocaleDateString('es-MX') : '---', resX + 70, receiverY + 25);
      doc.fillColor(colors.muted).font('Helvetica').text('PACIENTE:', resX, receiverY + 37);
      doc.fillColor(colors.text).font('Helvetica-Bold').text(cotizacion.paciente || 'N/A', resX + 50, receiverY + 37, { width: 150 });

      // --- 🛒 TABLA DE CONCEPTOS ---
      doc.moveDown(6);
      const tableTop = doc.y + 10;

      doc.rect(40, tableTop, 530, 22).fill(colors.primary);
      doc.fillColor(colors.white).fontSize(7).font('Helvetica-Bold');
      
      if (modoCaptura === 'paciente') {
        doc.text('PACIENTE', 45, tableTop + 7, { width: 120 });
        doc.text('ESTUDIOS / SERVICIOS SOLICITADOS', 170, tableTop + 7, { width: 200 });
        doc.text('PRECIO IND.', 375, tableTop + 7, { width: 75, align: 'right' });
        doc.text('SUBTOTAL', 460, tableTop + 7, { width: 100, align: 'right' });
      } else {
        doc.text('DESCRIPCIÓN DEL SERVICIO', 45, tableTop + 7, { width: 310 });
        doc.text('CANT.', 360, tableTop + 7, { width: 45, align: 'center' });
        doc.text('P. UNITARIO', 410, tableTop + 7, { width: 70, align: 'right' });
        doc.text('TOTAL', 485, tableTop + 7, { width: 80, align: 'right' });
      }

      doc.moveDown(1.5);
      doc.fillColor(colors.text).font('Helvetica').fontSize(8);

      let totalCalculado = 0;
      const items = Array.isArray(cotizacion.productos) ? cotizacion.productos : [];

      items.forEach((item) => {
        const yInicio = doc.y;
        const nombreServicio = item.servicio || serviciosMapeados[item.servicio_id] || 'Servicio';
        const precio = Number(item.precioUnitario || 0);
        const cant = Number(item.cantidad || 1);
        const sub = Number(item.total || (precio * cant));
        totalCalculado += sub;

        if (modoCaptura === 'paciente') {
          // Desglosar subservicios si el paciente tiene varios
          const serviciosDesglosados = desglosarServiciosPaciente(nombreServicio, sub, catalogoPrecios);

          // Nombre del paciente en negrita a la izquierda
          doc.fillColor(colors.text).font('Helvetica-Bold').fontSize(8.5).text(item.paciente || 'S/N', 45, yInicio, { width: 120 });

          // Renderizar cada servicio en su propia línea alineada
          let subY = yInicio;
          serviciosDesglosados.forEach((s) => {
            doc.font('Helvetica').fontSize(8).fillColor(colors.text);
            const labelServicio = s.cantidad > 1 ? `• ${s.nombre} (${s.cantidad}x)` : `• ${s.nombre}`;
            doc.text(labelServicio, 170, subY, { width: 200 });

            doc.font('Helvetica-Bold').fontSize(8).fillColor(colors.secondary);
            doc.text(`$ ${Number(s.subtotal).toFixed(2)}`, 375, subY, { width: 75, align: 'right' });

            subY += 13;
          });

          // Subtotal general del paciente alineado a la derecha
          doc.font('Helvetica-Bold').fontSize(9).fillColor(colors.primary);
          doc.text(`$ ${sub.toFixed(2)}`, 460, yInicio, { width: 100, align: 'right' });

          const yFin = Math.max(subY, yInicio + 15);
          doc.lineWidth(0.3).strokeColor(colors.border).moveTo(40, yFin + 4).lineTo(570, yFin + 4).stroke();
          doc.y = yFin + 8;
        } else {
          doc.fillColor(colors.text).font('Helvetica-Bold').text(nombreServicio, 45, yInicio, { width: 310 });
          doc.font('Helvetica').text(cant.toString(), 360, yInicio, { width: 45, align: 'center' });
          doc.text(`$ ${precio.toFixed(2)}`, 410, yInicio, { width: 70, align: 'right' });
          doc.font('Helvetica-Bold').text(`$ ${sub.toFixed(2)}`, 485, yInicio, { width: 80, align: 'right' });

          doc.lineWidth(0.3).strokeColor(colors.border).moveTo(40, yInicio + 15).lineTo(570, yInicio + 15).stroke();
          doc.y = yInicio + 18;
        }

        if (doc.y > 640) doc.addPage();
      });

      // --- 💰 TOTALES ---
      doc.moveDown(1.5);
      if (doc.y > 540) doc.addPage();
      
      const totalsY = doc.y + 10;
      const subtotal = Number(cotizacion.subtotales !== undefined ? cotizacion.subtotales : totalCalculado);
      const ivaPct = cotizacion.ivaPorcentaje !== undefined ? Number(cotizacion.ivaPorcentaje) : 16;
      const ivaVal = cotizacion.iva !== undefined ? Number(cotizacion.iva) : Number((subtotal * (ivaPct / 100)).toFixed(2));
      const desc = Number(cotizacion.descuento || 0);
      const grandTotal = Number(cotizacion.total !== undefined ? cotizacion.total : (subtotal + ivaVal - desc));

      const totalsLeft = 380;
      doc.fillColor(colors.muted).fontSize(8).font('Helvetica');
      doc.text('SUBTOTAL:', totalsLeft, totalsY, { width: 80, align: 'right' });
      doc.fillColor(colors.text).font('Helvetica-Bold').text(`$ ${subtotal.toFixed(2)}`, totalsLeft + 90, totalsY, { width: 90, align: 'right' });
      
      if (desc > 0) {
        doc.fillColor(colors.muted).font('Helvetica').text('DESCUENTO:', totalsLeft, doc.y + 2);
        doc.fillColor(colors.danger).font('Helvetica-Bold').text(`- $ ${desc.toFixed(2)}`, totalsLeft + 90, doc.y - 10, { width: 90, align: 'right' });
      }

      doc.fillColor(colors.muted).font('Helvetica').text(`IVA (${ivaPct}%):`, totalsLeft, doc.y + 2, { width: 80, align: 'right' });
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
