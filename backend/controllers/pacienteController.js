const Orden = require('../models/ordenes');
const paciente = require("../models/paciente");
const Cliente = require("../models/cliente");
const Expediente = require("../models/ExpedienteClinico");
const Receta = require("../models/receta");
const Cita = require("../models/citas");
const Resultado = require("../models/resultado");
const pacienteValidator = require('../validators/pacienteValidator');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { buildSafeFilter } = require('../utils/queryUtils');

// --- CONSTANTES Y UTILIDADES GLOBALES ---
const CAMPOS_TEXTO_OPCIONALES = [
    'apellidoMaterno', 'curp', 'telefono', 'direccion', 
    'entidadFederativa', 'municipio', 'email', 'padreTutor',
    'tipoSangre', 'alergias', 'avisosMedicos'
];

/**
 * Limpia y formatea los datos del paciente asegurando que los campos
 * con regex en Mongoose no fallen si vienen como strings vacíos ("").
 */
const limpiarDatosPaciente = (body, isCreate = false) => {
    const payload = {};

    if (body.nombre) payload.nombre = body.nombre;
    if (body.apellidoPaterno) payload.apellidoPaterno = body.apellidoPaterno;
    if (body.genero) payload.genero = body.genero;
    
    if (body.fechaNacimiento) payload.fechaNacimiento = new Date(body.fechaNacimiento);
    
    if (body.comentarios !== undefined) payload.comentarios = String(body.comentarios || '').trim();
    if (body.ofertas !== undefined) payload.ofertas = Boolean(body.ofertas);
    
    if (body.activo !== undefined) {
        payload.activo = Boolean(body.activo);
    } else if (isCreate) {
        payload.activo = true;
    }

    CAMPOS_TEXTO_OPCIONALES.forEach(campo => {
        if (body[campo]) payload[campo] = body[campo];
    });

    return payload;
};

// 📋 Listar pacientes
exports.listaPacientes = catchAsync(async (req, res) => {
    const { campo, valor } = req.query;
    let filtro = {};

    if (campo === 'cliente') {
        filtro = buildSafeFilter('cliente.nombre', valor);
    } else {
        filtro = buildSafeFilter(campo, valor);
    }

    const pacientes = await paciente.find(filtro).populate('cliente').sort({ createdAt: -1 });
    res.json(pacientes);
});

// 👁️ Obtener por ID
exports.obtenerPacientePorId = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const result = await paciente.findById(id);
    if (!result) return next(new AppError('Paciente no encontrado', 404));
    res.json(result);
});

// 🔍 Buscar por nombre
exports.buscarPacientesPorNombre = catchAsync(async (req, res) => {
    const { nombre } = req.query;
    const filtro = buildSafeFilter('nombre', nombre);
    const pacientes = await paciente.find(filtro).limit(20);
    res.json(pacientes);
});

// ➕ Crear paciente (Protección Mass Assignment)
exports.crearPaciente = catchAsync(async (req, res, next) => {
    const { error } = pacienteValidator.validate(req.body);
    if (error) return next(new AppError(error.details[0].message, 400));

    let clienteInfo = undefined;
    if (req.body.clienteId) {
        if (!mongoose.Types.ObjectId.isValid(req.body.clienteId)) {
            return next(new AppError('ID de cliente inválido', 400));
        }
        const clienteData = await Cliente.findById(req.body.clienteId);
        if (!clienteData) return next(new AppError('Cliente no encontrado', 404));
        
        clienteInfo = {
            id: clienteData._id,
            nombre: clienteData.nombre
        };
    }

    const payload = limpiarDatosPaciente(req.body, true);
    if (clienteInfo) payload.cliente = clienteInfo;

    const nuevoPaciente = new paciente(payload);
    await nuevoPaciente.save();

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Paciente creado: ${payload.nombre} ${payload.apellidoPaterno}`,
        req,
        io: req.app.get('io')
    });

    res.status(201).json(nuevoPaciente);
});

// ✏️ Actualizar paciente (Protección Mass Assignment)
exports.actualizarPaciente = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    
    const updateData = limpiarDatosPaciente(req.body, false);

    const pacienteActualizado = await paciente.findByIdAndUpdate(id, updateData, { 
        new: true,
        runValidators: true 
    });

    if (!pacienteActualizado) return next(new AppError('Paciente no encontrado', 404));

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Paciente actualizado: ${pacienteActualizado.nombre} ${pacienteActualizado.apellidoPaterno}`,
        req,
        io: req.app.get('io')
    });

    res.json(pacienteActualizado);
});

// 🗑️ Eliminar paciente
exports.eliminarPaciente = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const pacienteEliminado = await paciente.findByIdAndDelete(id);
    
    if (!pacienteEliminado) return next(new AppError('Paciente no encontrado', 404));

    await logAction({
        userId: req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `Paciente eliminado: ${pacienteEliminado.nombre} ${pacienteEliminado.apellido}`,
        req,
        io: req.app.get('io')
    });

    res.json({ mensaje: 'Paciente eliminado' });
});

// 🏥 Obtener Portafolio Completo (Expediente 360°)
exports.obtenerHistorialCompleto = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError('ID de paciente inválido', 400));
    }

    // 1. Datos Básicos del Paciente
    const pacienteData = await paciente.findById(id).populate('cliente').lean();
    if (!pacienteData) return next(new AppError('Paciente no encontrado', 404));

    // 2. Expediente Clínico (Antecedentes, Notas)
    const expediente = await Expediente.findOne({ paciente: id }).populate('notasEvolucion.medico', 'nombre').lean();

    // 3. Historial de Recetas
    const recetas = await Receta.find({ paciente: id }).populate('medico', 'nombre especialidad').sort({ fecha: -1 }).lean();

    // 4. Historial de Citas
    const citas = await Cita.find({ paciente: id }).populate('medico', 'nombre').sort({ fecha: -1 }).lean();

    // 5. Historial de Resultados
    const resultados = await Resultado.find({ paciente: id }).sort({ fecha: -1 }).lean();

    res.status(200).json({
        success: true,
        data: {
            paciente: pacienteData,
            expediente: expediente || null,
            recetas,
            citas,
            resultados
        }
    });
});
