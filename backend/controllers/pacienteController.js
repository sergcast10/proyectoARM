const Orden = require('../models/ordenes');
const paciente = require("../models/paciente");
const Cliente = require("../models/cliente");
const Expediente = require("../models/ExpedienteClinico");
const Receta = require("../models/receta");
const Cita = require("../models/citas");
const Resultado = require("../models/resultado");
const geminiService = require('../services/geminiService');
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

// 📋 Listar pacientes con soporte para búsqueda avanzada y filtros
exports.listaPacientes = catchAsync(async (req, res) => {
    const { campo, valor, conCurp, fechaInicio, fechaFin, tipoFecha = 'fechaNacimiento' } = req.query;
    let filtro = {};

    // 🔍 Búsqueda por texto o campo específico
    if (valor && String(valor).trim()) {
        const valTrim = String(valor).trim();
        const regex = new RegExp(valTrim.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

        if (!campo || campo === 'todos' || campo === 'general') {
            filtro.$or = [
                { nombre: regex },
                { apellidoPaterno: regex },
                { apellidoMaterno: regex },
                { curp: regex },
                { telefono: regex },
                { email: regex }
            ];
        } else if (campo === 'cliente') {
            filtro = buildSafeFilter('cliente.nombre', valTrim);
        } else {
            filtro = buildSafeFilter(campo, valTrim);
        }
    }

    // 🪪 Filtro por presencia de CURP
    if (conCurp === 'true') {
        filtro.curp = { $exists: true, $nin: ['', null] };
    } else if (conCurp === 'false') {
        filtro.$and = filtro.$and || [];
        filtro.$and.push({
            $or: [
                { curp: { $exists: false } },
                { curp: '' },
                { curp: null }
            ]
        });
    }

    // 📅 Filtro por rango de fechas (fechaNacimiento o createdAt)
    if (fechaInicio || fechaFin) {
        const fechaQuery = {};
        if (fechaInicio) {
            const dInicio = new Date(fechaInicio);
            dInicio.setHours(0, 0, 0, 0);
            fechaQuery.$gte = dInicio;
        }
        if (fechaFin) {
            const dFin = new Date(fechaFin);
            dFin.setHours(23, 59, 59, 999);
            fechaQuery.$lte = dFin;
        }
        filtro[tipoFecha] = fechaQuery;
    }

    // 🛡️ Si el usuario autenticado es un 'cliente' (empresa corporativa), solo ve a sus pacientes vinculados
    if (req.user?.rol === 'cliente' && req.user?.referenciaId) {
        filtro.cliente = req.user.referenciaId;
    }
    // 🛡️ Si el usuario autenticado es un 'paciente', solo tiene acceso a su propio registro
    if (req.user?.rol === 'paciente' && req.user?.referenciaId) {
        filtro._id = req.user.referenciaId;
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
    const citas = await Cita.find({ paciente: id }).populate('medico', 'nombre').sort({ fechaHora: -1, createdAt: -1 }).lean();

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

// 📸 Extraer Datos de Identificación / INE con Gemini Vision
exports.extraerDatosINE = catchAsync(async (req, res, next) => {
    const { imageBase64, mimeType } = req.body;

    if (!imageBase64) {
        return next(new AppError('Debes proporcionar la imagen de la identificación en base64.', 400));
    }

    const datosExtraidos = await geminiService.extraerDatosINE(imageBase64, mimeType || 'image/jpeg');

    res.status(200).json({
        success: true,
        mensaje: "Datos de identificación extraídos con éxito",
        data: datosExtraidos
    });
});

const curpService = require('../services/curpService');
const { parsearQRLocal } = require('../utils/qrParser');

// 🛡️ Helper para prevenir Server-Side Request Forgery (SSRF)
const esUrlSegura = (urlStr) => {
    try {
        const parsed = new URL(urlStr);
        if (!['http:', 'https:'].includes(parsed.protocol)) return false;

        const hostname = parsed.hostname.toLowerCase();
        // Bloquear localhost, loopback y nombres internos
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '0.0.0.0') {
            return false;
        }
        // Bloquear metadatos de nube (AWS, Azure, GCP, DigitalOcean)
        if (hostname === '169.254.169.254' || hostname.startsWith('169.254.')) {
            return false;
        }
        // Bloquear rangos de red privada RFC 1918
        if (/^10\.\d+\.\d+\.\d+$/.test(hostname)) return false;
        if (/^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(hostname)) return false;
        if (/^192\.168\.\d+\.\d+$/.test(hostname)) return false;
        if (/^127\.\d+\.\d+\.\d+$/.test(hostname)) return false;

        return true;
    } catch {
        return false;
    }
};

// 📷 Procesar e interpretar código QR de Paciente / INE / Carnet
exports.procesarQR = catchAsync(async (req, res, next) => {
    const { contenidoQR } = req.body;

    if (!contenidoQR) {
        return next(new AppError('Debes proporcionar el contenido del código QR decodificado.', 400));
    }

    // ⚡ 1. Intento Ultra-rápido en memoria (0 ms)
    let datosFinales = parsearQRLocal(contenidoQR);

    // 🌐 1.1 Si es una URL de página web, intentar consultar la página para extraer datos protegiendo contra SSRF
    if (typeof contenidoQR === 'string' && (contenidoQR.startsWith('http://') || contenidoQR.startsWith('https://'))) {
        if (esUrlSegura(contenidoQR)) {
            try {
                const axios = require('axios');
                const respWeb = await axios.get(contenidoQR, {
                    timeout: 3000,
                    maxContentLength: 1024 * 1024, // Limitar a 1MB máximo para evitar DoS
                    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LabSysPro-Scanner/1.0' }
                });
                if (typeof respWeb.data === 'string') {
                    const matchCurpWeb = respWeb.data.match(/\b([A-Z]{4})(\d{2})(\d{2})(\d{2})([HM])([A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d)\b/i);
                    if (matchCurpWeb) {
                        const datosCurpWeb = parsearQRLocal(matchCurpWeb[0]);
                        datosFinales = { ...(datosFinales || {}), ...datosCurpWeb };
                    }
                }
            } catch (errWeb) {
                console.warn('Aviso: No se pudo consultar la URL del QR de forma segura:', errWeb.message);
            }
        } else {
            console.warn('🛑 Seguridad SSRF: Intento de consulta a URL interna o prohibida bloqueado:', contenidoQR);
        }
    }

    // 🤖 2. Si no se detectó en memoria o faltan datos clave, usar IA de Gemini
    if (!datosFinales || (!datosFinales.curp && !datosFinales.nombre)) {
        datosFinales = await geminiService.interpretarTextoQR(contenidoQR);
    }

    // 🏛️ 3. Si se detectó el CURP y no vienen los nombres completos, enriquecer automáticamente con RENAPO
    if (datosFinales && datosFinales.curp) {
        const curpLimpio = String(datosFinales.curp).trim().toUpperCase();
        if (curpLimpio.length === 18 && (!datosFinales.nombre || !datosFinales.apellidoPaterno)) {
            try {
                const datosRenapo = await curpService.consultarCurp(curpLimpio);
                if (datosRenapo) {
                    datosFinales = {
                        ...datosFinales,
                        ...datosRenapo,
                        nombre: datosRenapo.nombre || datosFinales.nombre || '',
                        apellidoPaterno: datosRenapo.apellidoPaterno || datosFinales.apellidoPaterno || '',
                        apellidoMaterno: datosRenapo.apellidoMaterno || datosFinales.apellidoMaterno || ''
                    };
                }
            } catch (e) {
                console.warn('Aviso: Consulta RENAPO de respaldo no completada:', e.message);
            }
        }
    }

    res.status(200).json({
        success: true,
        mensaje: "Código QR procesado con éxito",
        data: datosFinales
    });
});


// 🏛️ Consultar CURP ante RENAPO / Registro Civil
exports.consultarCurp = catchAsync(async (req, res, next) => {
    const { curp } = req.params;

    if (!curp) {
        return next(new AppError('Debes proporcionar el CURP a consultar.', 400));
    }

    const datosRenapo = await curpService.consultarCurp(curp);

    res.status(200).json({
        success: true,
        mensaje: "CURP validado ante RENAPO",
        data: datosRenapo
    });
});

// 📑 Registrar Múltiples Pacientes / Empleados en Lote (Creación Masiva)
exports.crearPacientesLote = catchAsync(async (req, res, next) => {
    const { pacientes, clienteId } = req.body;

    if (!Array.isArray(pacientes) || pacientes.length === 0) {
        return next(new AppError('Debes proporcionar una lista de pacientes a registrar.', 400));
    }

    const resultados = [];
    const errores = [];

    for (let i = 0; i < pacientes.length; i++) {
        const item = pacientes[i];
        try {
            if (!item.nombre || !item.apellidoPaterno) {
                errores.push({ index: i, error: `Fila ${i + 1}: Nombre y Apellido Paterno son obligatorios.` });
                continue;
            }

            const pacienteData = {
                nombre: item.nombre.trim(),
                apellidoPaterno: item.apellidoPaterno.trim(),
                apellidoMaterno: item.apellidoMaterno ? item.apellidoMaterno.trim() : '',
                genero: item.genero || 'Otro',
                fechaNacimiento: item.fechaNacimiento || undefined,
                curp: item.curp ? item.curp.trim().toUpperCase() : undefined,
                direccion: item.direccion || '',
                entidadFederativa: item.entidadFederativa || '',
                municipio: item.municipio || '',
                telefono: item.telefono || '',
                email: item.email || '',
                tipoSangre: item.tipoSangre || 'N/A',
                alergias: item.alergias || '',
                avisosMedicos: item.avisosMedicos || '',
                clienteId: clienteId || item.clienteId || undefined
            };

            // Si ya existe por CURP, actualizarlo o recuperarlo
            let pacienteExistente = null;
            if (pacienteData.curp) {
                pacienteExistente = await paciente.findOne({ curp: pacienteData.curp, activo: true });
            }

            if (pacienteExistente) {
                Object.assign(pacienteExistente, pacienteData);
                await pacienteExistente.save();
                resultados.push({ ...pacienteExistente.toObject(), _accion: 'actualizado' });
            } else {
                const nuevo = await paciente.create(pacienteData);
                resultados.push({ ...nuevo.toObject(), _accion: 'creado' });
            }
        } catch (err) {
            errores.push({ index: i, error: `Fila ${i + 1} (${item.nombre || 'Sin nombre'}): ${err.message}` });
        }
    }

    await logAction({
        userId: req.user?._id || req.user?.id || null,
        nickname: req.user?.nickname || 'Sistema',
        action: `IMPORTACION_MASIVA_PACIENTES: Se procesaron ${resultados.length} pacientes en lote (${errores.length} incidencias).`,
        req,
        io: req.app ? req.app.get('io') : null
    });

    res.status(201).json({
        success: true,
        mensaje: `Se procesaron con éxito ${resultados.length} registros de ${pacientes.length}.`,
        data: {
            guardados: resultados,
            totalGuardados: resultados.length,
            errores
        }
    });
});

