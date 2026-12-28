const Factura = require('../models/factura'); 
const Cotizacion = require('../models/cotizaciones');
const Configuracion = require('../models/configuracion');
const Organizacion = require('../models/Organizacion');
const path = require('path');
const { generarFacturaPDF } = require('../utils/generarFacturaPDF');
const { generarFacturaExcel } = require('../utils/generarFacturaExcel');
const { enviarArchivoGenerado } = require('../utils/enviarArchivoGenerado');
const { generarFacturaXML } = require('../utils/generarFacturaXML');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');
const obtenerIp = require('../utils/obtenerIp');
const crypto = require('crypto');
const { saveFile, getAbsolutePath } = require('../utils/fileStorage');
const fs = require('fs').promises;
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { buildSafeFilter } = require('../utils/queryUtils');
const { facturaValidator } = require('../validators/facturaValidator');

const StampingService = require('../services/stampingService');

// El motor de timbrado se ha movido a services/stampingService.js
// Se mantiene la importación para no romper referencias, pero se usa la clase.
const stampingEngine = StampingService.stamp;

async function obtenerConfigClinica(tenantId) {
  if (tenantId) {
    const org = await Organizacion.findById(tenantId);
    if (org) {
      return {
        rfc: org.rfc,
        razonSocial: org.razonSocial || org.nombre,
        nombreClinica: org.nombre,
        direccion: org.direccion,
        telefono: org.telefono,
        email: org.email,
        regimenFiscal: org.regimenFiscalPredeterminado,
        noCertificadoSAT: org.noCertificadoSAT,
        seriePredeterminada: org.seriePredeterminada,
        folioInicial: org.folioInicial,
        lugarExpedicion: org.lugarExpedicion,
        logo: org.logo
      };
    }
  }
  return await Configuracion.findOne() || {};
}


// 📋 Listar facturas con paginación y filtros seguros
exports.listarFacturas = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const { campo, valor } = req.query;
  let query = {};

  if (campo && valor) {
    if (campo === 'folio') {
      query.numero = buildSafeFilter('numero', valor).numero;
    } else if (campo === 'clienteNumero') {
      query.Nombre = buildSafeFilter('Nombre', valor).Nombre;
    } else {
      query = { ...query, ...buildSafeFilter(campo, valor) };
    }
  }

  const [facturas, total] = await Promise.all([
    Factura.find(query)
      .select('-pdf -excel -xml')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Factura.countDocuments(query)
  ]);

  res.json({
    facturas,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) }
  });
});

// ➕ Crear factura
exports.crearFactura = catchAsync(async (req, res, next) => {
  const { error } = facturaValidator.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const numeroGenerado = `${req.body.serie}-${req.body.folio}`;
  const existeFactura = await Factura.findOne({ numero: numeroGenerado });
  if (existeFactura) return next(new AppError('Ya existe una factura con ese número', 400));

  const data = { ...req.body };
  const config = await obtenerConfigClinica(req.tenantId);
  
  const [pdfBuffer, excelBuffer, xmlContent] = await Promise.all([
    generarFacturaPDF(data).catch(() => null),
    generarFacturaExcel(data).catch(() => null),
    generarFacturaXML(data, config).catch(() => null)
  ]);

  const fileName = `factura-${req.body.serie}-${req.body.folio}-${Date.now()}`;
  const [pdfPath, excelPath, xmlPath] = await Promise.all([
    saveFile(pdfBuffer, 'pdf', `${fileName}.pdf`),
    saveFile(excelBuffer, 'excel', `${fileName}.xlsx`),
    saveFile(xmlContent, 'xml', `${fileName}.xml`)
  ]);

  const nuevaFactura = new Factura({ 
    ...data, numero: numeroGenerado, pdfPath, excelPath, xmlPath
  });
  await nuevaFactura.save();

  if (data.cotizacionId && mongoose.Types.ObjectId.isValid(data.cotizacionId)) {
    const coti = await Cotizacion.findById(data.cotizacionId);
    if (coti) {
      coti.facturada = true;
      coti.validada = true;
      coti.estado = 'facturada';
      coti.fechaValidacion = new Date();
      coti.facturaId = nuevaFactura._id;

      const userIp = obtenerIp(req);
      const usuarioNombre = req.user?.nickname || req.user?.nombre || 'Sistema';
      const usuarioRol = req.user?.rol || 'operador';

      if (!Array.isArray(coti.historialAuditoria)) {
        coti.historialAuditoria = [];
      }
      coti.historialAuditoria.push({
        accion: 'FACTURACION',
        descripcion: `Cotización convertida en Factura SAT #${nuevaFactura.serie || 'A'}-${nuevaFactura.folio || nuevaFactura.numero || ''} por $${Number(nuevaFactura.totalFactura || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`,
        usuarioId: req.user?.id || null,
        usuarioNombre,
        usuarioRol,
        fecha: new Date(),
        ip: userIp,
        detalles: {
          facturaId: nuevaFactura._id,
          folioFactura: nuevaFactura.folio || nuevaFactura.numero,
          totalFacturado: nuevaFactura.totalFactura
        }
      });

      await coti.save();
    }
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Factura ${numeroGenerado} registrada`,
    req, io: req.app.get('io')
  });

  res.status(201).json({ message: 'Factura creada exitosamente', factura: nuevaFactura });
});

// 🚀 Timbrar factura
exports.timbrarFactura = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const factura = await Factura.findById(id);

  if (!factura) return next(new AppError('Factura no encontrada', 404));
  if (factura.timbrada) return next(new AppError('Esta factura ya ha sido timbrada', 400));

  const { modo = 'simulacion' } = req.body;
  const resultado = await stampingEngine(factura, modo);
  
  if (!resultado.success) return next(new AppError('Rechazo de timbrado: ' + resultado.error, 500));

  Object.assign(factura, {
    timbrada: true,
    uuid: resultado.uuid,
    selloCFDI: resultado.selloCFDI,
    selloSAT: resultado.selloSAT,
    fechaTimbrado: resultado.fechaTimbrado,
    noCertificadoSAT: resultado.noCertificadoSAT,
    modoPrueba: resultado.modoPrueba
  });
  
  // Actualizar XML
  const config = await obtenerConfigClinica(req.tenantId);
  const xmlActualizado = await generarFacturaXML(factura, config);
  factura.xmlPath = await saveFile(xmlActualizado, 'xml', `factura-${factura.serie}-${factura.folio}-timbrada-${Date.now()}.xml`);

  await factura.save();

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Factura ${factura.numero} TIMBRADA`,
    req, io: req.app.get('io')
  });

  res.json({ message: 'Factura timbrada exitosamente', factura, uuid: resultado.uuid });
});

// 🚫 Cancelar factura
exports.cancelarFactura = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { motivo = '02' } = req.body;

  const factura = await Factura.findById(id);
  if (!factura) return next(new AppError('Factura no encontrada', 404));
  if (!factura.timbrada) return next(new AppError('No se puede cancelar si no está timbrada', 400));
  if (factura.cancelada) return next(new AppError('Ya se encuentra cancelada', 400));

  factura.cancelada = true;
  factura.motivoCancelacion = motivo;
  factura.fechaCancelacion = new Date();
  await factura.save();

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Factura ${factura.numero} CANCELADA`,
    req, io: req.app.get('io')
  });

  res.json({ message: 'Factura cancelada correctamente' });
});

// 👁️ Vista previa
exports.vistaPreviaArchivo = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { tipo = 'pdf' } = req.query;

  const factura = (id === 'latest') 
    ? await Factura.findOne().sort({ createdAt: -1 })
    : await Factura.findById(id);
  
  if (!factura) return next(new AppError('Factura no encontrada', 404));

  if (tipo === 'pdf') {
    const fullPath = getAbsolutePath(factura.pdfPath);
    if (fullPath) {
        try { await fs.access(fullPath); return res.sendFile(fullPath); } catch (e) {}
    }
    const pdfBuffer = await generarFacturaPDF(factura);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline' });
    return res.send(pdfBuffer);
  } 

  if (tipo === 'xml') {
    const fullPath = getAbsolutePath(factura.xmlPath);
    if (fullPath) {
        try { await fs.access(fullPath); return res.sendFile(fullPath); } catch (e) {}
    }
    const config = await obtenerConfigClinica(req.tenantId);
    const xmlContent = await generarFacturaXML(factura, config);
    res.set({ 'Content-Type': 'application/xml', 'Content-Disposition': 'attachment' });
    return res.send(xmlContent);
  }

  next(new AppError('Tipo de archivo no soportado', 400));
});

// 📥 Descargas
exports.descargarPDF = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const factura = await Factura.findById(id);
    if (!factura) return next(new AppError('Factura no encontrada', 404));

    const pdfBuffer = await generarFacturaPDF(factura);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename=factura.pdf' });
    res.send(pdfBuffer);
});

exports.descargarExcel = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const factura = await Factura.findById(id);
    if (!factura) return next(new AppError('Factura no encontrada', 404));

    const excelBuffer = await generarFacturaExcel(factura);
    res.set({ 
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename=factura.xlsx' 
    });
    res.send(excelBuffer);
});

// ✏️ Actualizar factura (Protección Mass Assignment)
exports.actualizarFactura = catchAsync(async (req, res, next) => {
    // 🛡️ Solo permitir campos de negocio específicos
    const { serie, folio, Nombre, rfc, subtotal, ivaTotal, totalFactura } = req.body;
    const updateData = {};
    if (serie) updateData.serie = serie;
    if (folio) updateData.folio = folio;
    if (Nombre) updateData.Nombre = Nombre;
    if (rfc) updateData.rfc = rfc;
    if (subtotal !== undefined) updateData.subtotal = Number(subtotal);
    if (ivaTotal !== undefined) updateData.ivaTotal = Number(ivaTotal);
    if (totalFactura !== undefined) updateData.totalFactura = Number(totalFactura);

    const updated = await Factura.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!updated) return next(new AppError('Factura no encontrada', 404));

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Factura ${updated.numero} actualizada`,
        req, io: req.app.get('io')
    });

    res.json(updated);
});

// 🗑️ Eliminar factura
exports.eliminarFactura = catchAsync(async (req, res, next) => {
    const factura = await Factura.findByIdAndDelete(req.params.id);
    if (!factura) return next(new AppError('Factura no encontrada', 404));
    
    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Factura ${factura.numero} eliminada`,
        req, io: req.app.get('io')
    });

    res.status(204).send();
});

// 🧪 Probar Facturapi directamente (Prueba Rápida)
exports.testFacturapi = catchAsync(async (req, res, next) => {
    const Facturapi = require('facturapi').default || require('facturapi');
    if (!process.env.FACTURAPI_KEY) {
        return next(new AppError('La variable FACTURAPI_KEY no está configurada en el .env', 400));
    }
    
    try {
        const facturapi = new Facturapi(process.env.FACTURAPI_KEY);
        const invoiceData = {
            customer: {
                legal_name: 'PÚBLICO EN GENERAL',
                tax_id: 'XAXX010101000',
                tax_system: '616',
                zip: '00000'
            },
            items: [{
                quantity: 1,
                product: {
                    description: 'Prueba de Integración API',
                    product_key: '01010101',
                    price: 1.00,
                    taxes: [{ type: 'IVA', rate: 0.16 }]
                }
            }],
            payment_form: '01',
            payment_method: 'PUE',
            use: 'S01'
        };

        const invoice = await facturapi.invoices.create(invoiceData);
        res.json({ success: true, message: 'Factura de prueba creada exitosamente', invoice });
    } catch (error) {
        console.error('Error al probar Facturapi:', error);
        return next(new AppError('Fallo al comunicarse con Facturapi: ' + (error.message || 'Error desconocido'), 500));
    }
});

// 🔍 Diagnóstico Pre-Vuelo de Factura Guardada (Auditoría CFDI 4.0 & Facturapi sin timbrar)
exports.diagnosticarFactura = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para factura', 400));
  }

  const factura = await Factura.findById(id);
  if (!factura) {
    return next(new AppError('Factura no encontrada', 404));
  }

  const config = await obtenerConfigClinica(req.tenantId);
  const diagnostico = await StampingService.diagnosticar(factura, config);

  res.status(200).json({
    status: 'success',
    facturaId: factura._id,
    serieFolio: `${factura.serie || 'F'}-${factura.numero || factura.folio || '0'}`,
    diagnostico
  });
});

// 🔍 Diagnóstico Pre-Vuelo de Payload (Auditoría en memoria antes de guardar)
exports.diagnosticarPayloadFactura = catchAsync(async (req, res, next) => {
  const data = req.body;
  const config = await obtenerConfigClinica(req.tenantId);
  const diagnostico = await StampingService.diagnosticar(data, config);

  res.status(200).json({
    status: 'success',
    diagnostico
  });
});

// 📧 Enviar factura por correo electrónico al cliente (PDF y XML)
exports.enviarFacturaPorCorreo = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { emailDestino, enviarPDF = true, enviarXML = true, mensajeAdicional = "" } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para factura', 400));
  }

  const factura = await Factura.findById(id);
  if (!factura) {
    return next(new AppError('Factura no encontrada', 404));
  }

  const correoFinal = emailDestino || factura.emailCliente || factura.cliente?.email;
  if (!correoFinal) {
    return next(new AppError('No se especificó un correo electrónico válido para él destinatario', 400));
  }

  const configuracion = await obtenerConfigClinica(req.tenantId);
  const emailService = require('../utils/emailService');
  const adjuntos = [];

  // 1. Generar PDF si está marcado
  if (enviarPDF) {
    const pdfBuffer = await generarFacturaPDF(factura, configuracion);
    adjuntos.push({
      filename: `Factura-${factura.serie || 'F'}-${factura.numero || factura.folio || '0'}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf'
    });
  }

  // 2. Generar XML si está marcado
  if (enviarXML) {
    const xmlBuffer = await generarFacturaXML(factura);
    adjuntos.push({
      filename: `Factura-${factura.serie || 'F'}-${factura.numero || factura.folio || '0'}.xml`,
      content: xmlBuffer,
      contentType: 'application/xml'
    });
  }

  // 3. Enviar correo
  const cuerpoHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 20px; border: 1px solid #e2e8f0; rounded: 12px;">
      <h2 style="color: #4f46e5; margin-bottom: 8px;">Factura Digital Emitida</h2>
      <p style="color: #475569; font-size: 14px;">Estimado cliente <strong>${factura.Nombre || 'General'}</strong>,</p>
      <p style="color: #475569; font-size: 14px;">Adjunto a este correo electrónico encontrará su comprobante fiscal correspondiente a la factura <strong>#${factura.serie || 'F'}-${factura.numero || factura.folio || '0'}</strong> por un monto total de <strong>$${(factura.totalFactura || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</strong>.</p>
      ${mensajeAdicional ? `<blockquote style="background: #f8fafc; border-left: 4px solid #6366f1; padding: 10px; margin: 15px 0; color: #334155; font-size: 13px;">${mensajeAdicional}</blockquote>` : ''}
      <p style="color: #94a3b8; font-size: 12px; margin-top: 20px;">Este correo ha sido enviado automáticamente por el sistema MediXtal. Por favor no responda directamente a este mensaje.</p>
    </div>
  `;

  await emailService.enviarCorreoDocumento({
    destinatario: correoFinal,
    asunto: `🧾 Factura Emitida #${factura.serie || 'F'}-${factura.numero || factura.folio || '0'} - MediXtal`,
    cuerpoHtml,
    adjuntos
  });

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `📧 Factura #${factura.numero} enviada por correo a: ${correoFinal}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    success: true,
    message: `Factura enviada exitosamente a ${correoFinal}`,
    destinatario: correoFinal
  });
});

// 💬 Enviar factura por WhatsApp al cliente (PDF)
exports.enviarFacturaWhatsApp = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { telefonoDestino } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para factura', 400));
  }

  const factura = await Factura.findById(id);
  if (!factura) {
    return next(new AppError('Factura no encontrada', 404));
  }

  const telFinal = telefonoDestino || factura.telefono || factura.cliente?.telefono;
  if (!telFinal) {
    return next(new AppError('No se especificó un número de teléfono para enviar la factura', 400));
  }

  const configuracion = await obtenerConfigClinica(req.tenantId);
  const pdfBuffer = await generarFacturaPDF(factura, configuracion);
  const nombreArchivo = `Factura_${factura.serie || 'F'}-${factura.numero || factura.folio || '0'}.pdf`;

  const caption = `📄 *COMPROBANTE FISCAL DIGITAL*\n\n` +
    `Estimado(a) *${factura.Nombre || 'Cliente'}*,\n` +
    `Le compartimos su comprobante correspondiente a la factura *#${factura.serie || 'F'}-${factura.numero || factura.folio || '0'}*.\n\n` +
    `• 💵 *Total:* $${(factura.totalFactura || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN\n` +
    `• 📅 *Fecha:* ${new Date(factura.Fecha || factura.createdAt).toLocaleDateString('es-MX')}\n\n` +
    `Adjunto encontrará el archivo PDF oficial. ¡Agradecemos su preferencia! 🏥`;

  const whatsappService = require('../services/whatsappService');
  await whatsappService.enviarPDF(telFinal, pdfBuffer, nombreArchivo, caption, 'sistema', req.tenantId);

  await logAction({
    userId: req.user?.id,
    nickname: req.user?.nickname || 'Usuario',
    action: `Factura ${factura.serie || 'F'}-${factura.numero || '0'} enviada por WhatsApp a ${telFinal}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: `Factura enviada exitosamente por WhatsApp a ${telFinal}`
  });
});