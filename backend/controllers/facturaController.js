const Factura = require('../models/factura'); 
const Cotizacion = require('../models/cotizaciones');
const Configuracion = require('../models/configuracion');
const path = require('path');
const { generarFacturaPDF } = require('../utils/generarFacturaPDF');
const { generarFacturaExcel } = require('../utils/generarFacturaExcel');
const { enviarArchivoGenerado } = require('../utils/enviarArchivoGenerado');
const { generarFacturaXML } = require('../utils/generarFacturaXML');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');
const crypto = require('crypto');
const { saveFile, getAbsolutePath } = require('../utils/fileStorage');
const fs = require('fs').promises;
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { buildSafeFilter } = require('../utils/queryUtils');

const StampingService = require('../services/stampingService');

// El motor de timbrado se ha movido a services/stampingService.js
// Se mantiene la importación para no romper referencias, pero se usa la clase.
const stampingEngine = StampingService.stamp;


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
  const numeroGenerado = `${req.body.serie}-${req.body.folio}`;
  const existeFactura = await Factura.findOne({ numero: numeroGenerado });
  if (existeFactura) return next(new AppError('Ya existe una factura con ese número', 400));

  const data = { ...req.body };
  const config = await Configuracion.findOne();
  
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
    await Cotizacion.findByIdAndUpdate(data.cotizacionId, {
      facturada: true, facturaId: nuevaFactura._id
    });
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
  const config = await Configuracion.findOne();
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
    const config = await Configuracion.findOne();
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