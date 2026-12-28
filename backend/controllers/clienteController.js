const clientes = require('../models/cliente');
const Paciente = require('../models/paciente');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { buildSafeFilter } = require('../utils/queryUtils');
const clienteSchema = require('../validators/clienteValidator');

// 📋 Listar clientes con filtros seguros
exports.listaClientes = catchAsync(async (req, res) => {
    const { campo, valor } = req.query;
    const filtro = buildSafeFilter(campo, valor);

    const clientelista = await clientes.find(filtro).sort({ createdAt: -1 });
    res.json(clientelista);
});

// ➕ Crear cliente
exports.crearCliente = catchAsync(async (req, res, next) => {
    const { error } = clienteSchema.validate(req.body);
    if (error) return next(new AppError(error.details[0].message, 400));

    const nuevoCliente = await clientes.create(req.body);

    const io = req.app.get('io');
    io?.emit('notification', {
        type: 'success',
        message: `Cliente ${nuevoCliente.nombre} registrado`,
        entity: 'cliente',
        action: 'create'
    });

    res.status(201).json(nuevoCliente);
});

// ✏️ Actualizar cliente
exports.actualizarCliente = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const cliente = await clientes.findById(id);
    if (!cliente) return next(new AppError('No se encontró el cliente', 404));

    // Actualizar campos permitidos desde el valor validado
    Object.assign(cliente, req.body);
    
    // Guardar para activar pre-save hooks (ej. clienteNumero)
    const clienteActualizado = await cliente.save();

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Cliente actualizado: ${clienteActualizado.nombre}`,
        req,
        io: req.app.get('io')
    });

    res.json(clienteActualizado);
});

// 🗑️ Eliminar cliente con trazabilidad
exports.eliminarCliente = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError(`ID inválido: ${id}`, 400));
    }

    const cliente = await clientes.findById(id);
    if (!cliente) return next(new AppError('Cliente no encontrado', 404));

    // Preservar trazabilidad en pacientes antes de borrar
    await Paciente.updateMany(
        { 'cliente.id': new mongoose.Types.ObjectId(id) },
        {
            $unset: { 'cliente.id': 1 },
            $set: { 'cliente.nombre': cliente.nombre }
        },
        { strict: false }
    );

    await clientes.findByIdAndDelete(id);

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Cliente eliminado: ${cliente.nombre}`,
        req,
        io: req.app.get('io')
    });

    res.json({ mensaje: 'Cliente eliminado correctamente y trazabilidad preservada' });
});

// 👁️ Obtener por ID
exports.obtenerClientePorId = catchAsync(async (req, res, next) => {
    const cliente = await clientes.findById(req.params.id);
    if (!cliente) return next(new AppError('Cliente no encontrado', 404));
    res.json(cliente);
});

// 🔍 Buscar clientes
exports.buscarClientes = catchAsync(async (req, res) => {
    const { nombre } = req.query;
    const filtro = buildSafeFilter('nombre', nombre);
    const clientesEncontrados = await clientes.find(filtro).limit(20);
    res.json(clientesEncontrados);
});

// 📊 Exportar clientes a Excel
exports.exportarExcel = catchAsync(async (req, res) => {
    const { campo, valor } = req.query;
    const filtro = buildSafeFilter(campo, valor);
    const lista = await clientes.find(filtro).sort({ createdAt: -1 });

    const { generarExcelClientes } = require('../utils/excelExportUtils');
    const buffer = await generarExcelClientes(lista);

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Exportación de ${lista.length} clientes a Excel`,
        req,
        io: req.app.get('io')
    });

    const filename = `clientes_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
});

// 📥 Descargar plantilla oficial para importación de clientes
exports.descargarPlantilla = catchAsync(async (req, res) => {
    const { generarPlantillaClientesExcel } = require('../utils/excelExportUtils');
    const buffer = await generarPlantillaClientesExcel();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="plantilla_clientes_oficial.xlsx"');
    res.send(buffer);
});
