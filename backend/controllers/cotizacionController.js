const Cotizacion = require('../models/cotizaciones');
const Cliente = require('../models/cliente');
const Paciente = require('../models/paciente');
const Medico = require('../models/medico');
const Orden = require('../models/ordenes');
const mongoose = require('mongoose');
const cotizacioValidator = require('../validators/cotizacionValidator');
const logAction = require('../utils/logAction');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { buildSafeFilter } = require('../utils/queryUtils');
const { generarCotizacionPDF } = require('../utils/generarCotizacionPDF');
const { generarCotizacionExcel } = require('../utils/generarCotizacionExcel');
const { generarTextoTicket } = require('../utils/formatUtils');

// 📋 Listar cotizaciones con filtros seguros
exports.listarCotizaciones = catchAsync(async (req, res) => {
    const { campo, valor } = req.query;
    const filtro = buildSafeFilter(campo, valor);

    const cotizaciones = await Cotizacion.find(filtro)
        .select('-pdf -ticket -observaciones')
        .sort({ createdAt: -1 });
    res.json(cotizaciones);
});

// 👁️ Vista previa PDF (Generación dinámica)
exports.vistaPreviaPDF = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    let cotizacion = (id === 'latest') 
        ? await Cotizacion.findOne().sort({ createdAt: -1 })
        : await Cotizacion.findById(id);

    if (!cotizacion) return next(new AppError('Cotización no encontrada', 404));

    const pdfBuffer = await generarCotizacionPDF(cotizacion, {}, cotizacion.modoCaptura || 'cantidad');

    res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename=cotizacion.pdf'
    });
    res.send(pdfBuffer);
});

// 📥 Descargar PDF
exports.descargarPDF = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const cotizacion = await Cotizacion.findById(id);
    if (!cotizacion) return next(new AppError('Cotización no encontrada', 404));

    const pdfBuffer = await generarCotizacionPDF(cotizacion, {}, cotizacion.modoCaptura || 'cantidad');

    res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename=cotizacion.pdf'
    });
    res.send(pdfBuffer);
});

// 📊 Descargar Excel
exports.descargarExcel = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const cotizacion = await Cotizacion.findById(id);
    if (!cotizacion) return next(new AppError('Cotización no encontrada', 404));

    const buffer = await generarCotizacionExcel(cotizacion, cotizacion.modoCaptura || 'cantidad');

    res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename=cotizacion-${cotizacion._id}.xlsx`
    });
    res.send(buffer);
});

// ➕ Crear cotización (Hardened)
exports.crearCotizacion = catchAsync(async (req, res, next) => {
    const { error } = cotizacioValidator.cotizacionSchemaJoi.validate(req.body);
    if (error) return next(new AppError(error.details[0].message, 400));

    const { modoCaptura } = req.body;
    const nuevaCotizacion = new Cotizacion(req.body);

    // Adjuntar PDF y Ticket generados
    const pdfBuffer = await generarCotizacionPDF(nuevaCotizacion, {}, modoCaptura || 'cantidad');
    nuevaCotizacion.pdf = { data: pdfBuffer, contentType: 'application/pdf' };
    nuevaCotizacion.ticket = generarTextoTicket(nuevaCotizacion);

    await nuevaCotizacion.save();

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Cotización creada: ${nuevaCotizacion.cliente}`,
        req,
        io: req.app.get('io')
    });

    res.status(201).json({ message: 'Cotización creada exitosamente', id: nuevaCotizacion._id });
});

// ✏️ Actualizar cotización (Hardened)
exports.actualizarCotizacion = catchAsync(async (req, res, next) => {
    const { error } = cotizacioValidator.cotizacionSchemaJoi.validate(req.body);
    if (error) return next(new AppError(error.details[0].message, 400));

    const cotizacionExistente = await Cotizacion.findById(req.params.id);
    if (!cotizacionExistente) return next(new AppError('Cotización no encontrada', 404));

    let { modoCaptura } = req.body;
    if (!modoCaptura) {
        const tienePacientes = req.body.productos?.some(p => p.paciente && p.paciente.trim() !== '');
        modoCaptura = tienePacientes ? 'paciente' : 'cantidad';
    }

    const datosActualizados = {
        ...cotizacionExistente.toObject(),
        ...req.body,
        modoCaptura
    };

    const pdfBuffer = await generarCotizacionPDF(datosActualizados, {}, modoCaptura);
    const ticketTexto = generarTextoTicket(datosActualizados);

    const cotizacionActualizada = await Cotizacion.findByIdAndUpdate(
        req.params.id,
        {
            ...req.body,
            pdf: { data: pdfBuffer, contentType: 'application/pdf' },
            ticket: ticketTexto,
            fechaActualizacion: new Date(),
            modoCaptura
        },
        { new: true, runValidators: true }
    );

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Cotización actualizada: ${cotizacionActualizada.cliente}`,
        req,
        io: req.app.get('io')
    });

    res.json({ message: 'Cotización actualizada exitosamente', cotizacion: cotizacionActualizada });
});

// 🗑️ Eliminar cotización
exports.eliminarCotizacion = catchAsync(async (req, res, next) => {
    const cotizacion = await Cotizacion.findByIdAndDelete(req.params.id);
    if (!cotizacion) return next(new AppError('Cotización no encontrada', 404));

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Cotización eliminada: ${cotizacion.cliente}`,
        req,
        io: req.app.get('io')
    });

    res.status(204).send();
});

// 🔍 Listar pacientes vinculados a un cliente
exports.listarPacientesPorCliente = catchAsync(async (req, res, next) => {
    const { clienteId } = req.params;
    let filtro = mongoose.Types.ObjectId.isValid(clienteId) 
        ? { 'cliente.id': clienteId }
        : { 'cliente.nombre': buildSafeFilter('nombre', clienteId)['nombre'] };

    const pacientes = await Paciente.find(filtro);
    res.json(pacientes);
});

// 🔍 Listar servicios disponibles para un cliente/médico
exports.listarServiciosPorClienteMedico = catchAsync(async (req, res, next) => {
    const { clienteId, medicoId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(clienteId)) {
        return next(new AppError('ID de cliente inválido', 400));
    }

    const filtro = { 'cliente.id': clienteId };
    if (mongoose.Types.ObjectId.isValid(medicoId)) {
        filtro['medico.id'] = medicoId;
    }

    const ordenes = await Orden.find(filtro).populate('servicios');

    const serviciosConIVA = ordenes.flatMap(orden =>
        orden.servicios.map(servicio => ({
            id: servicio._id,
            nombre: servicio.nombre,
            precioBase: servicio.precio,
            iva: orden.iva || 0,
            precioConIVA: servicio.precio + (servicio.precio * (orden.iva || 0))
        }))
    );

    res.json(serviciosConIVA);
});