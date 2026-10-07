const Cotizacion = require('../models/cotizaciones');
const Cliente = require('../models/cliente');
const Paciente = require('../models/paciente');
const Medico = require('../models/medico');
const Orden = require('../models/ordenes');
const AuditLog = require('../models/AuditLog');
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

// ➕ Crear cotización (Con Auditoría Clínica Inicial)
exports.crearCotizacion = catchAsync(async (req, res, next) => {
    const { error } = cotizacioValidator.cotizacionSchemaJoi.validate(req.body);
    if (error) return next(new AppError(error.details[0].message, 400));

    const { modoCaptura } = req.body;
    const nuevaCotizacion = new Cotizacion(req.body);

    const userIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    const usuarioNombre = req.user?.nickname || req.user?.nombre || 'Usuario';
    const usuarioRol = req.user?.rol || 'operador';

    nuevaCotizacion.estado = 'borrador';
    
    // 🛡️ Registrar hito inicial inmutable de creación
    nuevaCotizacion.historialAuditoria = [{
        accion: 'CREACION',
        descripcion: `Cotización emitida inicialmente por $${Number(nuevaCotizacion.total || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN para cliente: ${nuevaCotizacion.cliente}`,
        usuarioId: req.user?.id || null,
        usuarioNombre,
        usuarioRol,
        fecha: new Date(),
        ip: userIp,
        detalles: {
            total: nuevaCotizacion.total,
            subtotales: nuevaCotizacion.subtotales,
            iva: nuevaCotizacion.iva,
            ivaPorcentaje: nuevaCotizacion.ivaPorcentaje,
            modoCaptura: nuevaCotizacion.modoCaptura,
            cantidadServicios: (nuevaCotizacion.productos || []).length,
            productos: (nuevaCotizacion.productos || []).map(p => ({
                servicio: p.servicio,
                precioUnitario: p.precioUnitario,
                cantidad: p.cantidad,
                total: p.total,
                paciente: p.paciente || null,
                medico: p.medico
            }))
        }
    }];

    // Adjuntar PDF y Ticket generados
    const pdfBuffer = await generarCotizacionPDF(nuevaCotizacion, {}, modoCaptura || 'cantidad');
    nuevaCotizacion.pdf = { data: pdfBuffer, contentType: 'application/pdf' };
    nuevaCotizacion.ticket = generarTextoTicket(nuevaCotizacion);

    await nuevaCotizacion.save();

    // 📋 Registro en AuditLog del sistema
    await AuditLog.create({
        collectionName: 'cotizaciones',
        documentId: nuevaCotizacion._id,
        tenantId: req.tenantId || null,
        action: 'CREATE',
        user: req.user?.id || null,
        newData: nuevaCotizacion.toObject(),
        ip: userIp
    }).catch(err => console.warn('AuditLog (creación cotización):', err.message));

    await logAction({
        userId: req.user?.id || null,
        nickname: usuarioNombre,
        action: `Cotización creada #${nuevaCotizacion._id.toString().slice(-6).toUpperCase()}: ${nuevaCotizacion.cliente}`,
        req,
        io: req.app.get('io')
    });

    res.status(201).json({ 
        message: 'Cotización creada exitosamente', 
        id: nuevaCotizacion._id,
        cotizacion: nuevaCotizacion 
    });
});

// ✏️ Actualizar cotización (Con Rastreo Quirúrgico de Diffs y Auditoría)
exports.actualizarCotizacion = catchAsync(async (req, res, next) => {
    const { error } = cotizacioValidator.cotizacionSchemaJoi.validate(req.body);
    if (error) return next(new AppError(error.details[0].message, 400));

    const cotizacionExistente = await Cotizacion.findById(req.params.id);
    if (!cotizacionExistente) return next(new AppError('Cotización no encontrada', 404));

    if (cotizacionExistente.estado === 'cancelada' || cotizacionExistente.activo === false) {
        return next(new AppError('Esta cotización se encuentra cancelada y no puede ser modificada.', 400));
    }

    if (cotizacionExistente.validada || cotizacionExistente.facturada) {
        return next(new AppError('Esta cotización se encuentra validada o facturada y ya no puede ser modificada.', 400));
    }

    let { modoCaptura } = req.body;
    if (!modoCaptura) {
        const tienePacientes = req.body.productos?.some(p => p.paciente && p.paciente.trim() !== '');
        modoCaptura = tienePacientes ? 'paciente' : 'cantidad';
    }

    // 🔬 Calcular diferencias detalladas (Diff Tracking para Auditoría)
    const cambiosDetectados = [];
    if (Number(cotizacionExistente.total) !== Number(req.body.total)) {
        cambiosDetectados.push({
            campo: 'Total',
            anterior: `$${Number(cotizacionExistente.total || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`,
            nuevo: `$${Number(req.body.total || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
        });
    }
    if (Number(cotizacionExistente.subtotales) !== Number(req.body.subtotales)) {
        cambiosDetectados.push({
            campo: 'Subtotal',
            anterior: `$${Number(cotizacionExistente.subtotales || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`,
            nuevo: `$${Number(req.body.subtotales || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
        });
    }
    if (cotizacionExistente.cliente !== req.body.cliente) {
        cambiosDetectados.push({
            campo: 'Cliente',
            anterior: cotizacionExistente.cliente,
            nuevo: req.body.cliente
        });
    }

    const productosAntes = cotizacionExistente.productos || [];
    const productosDespues = req.body.productos || [];
    const detallesProductos = [];

    productosDespues.forEach((pDesp, idx) => {
        const pAnt = productosAntes[idx];
        if (!pAnt) {
            detallesProductos.push(`+ Añadido servicio: ${pDesp.servicio} ($${pDesp.precioUnitario} x${pDesp.cantidad})`);
        } else if (pAnt.servicio !== pDesp.servicio || pAnt.precioUnitario !== pDesp.precioUnitario || pAnt.cantidad !== pDesp.cantidad) {
            detallesProductos.push(`~ Servicio modificado: ${pAnt.servicio} ($${pAnt.precioUnitario} x${pAnt.cantidad}) ➔ ${pDesp.servicio} ($${pDesp.precioUnitario} x${pDesp.cantidad})`);
        }
    });

    if (productosAntes.length > productosDespues.length) {
        for (let i = productosDespues.length; i < productosAntes.length; i++) {
            detallesProductos.push(`- Removido servicio: ${productosAntes[i].servicio}`);
        }
    }

    const userIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    const usuarioNombre = req.user?.nickname || req.user?.nombre || 'Usuario';
    const usuarioRol = req.user?.rol || 'operador';
    const motivo = req.body.motivoModificacion || 'Actualización de cotización';

    const hitoAuditoria = {
        accion: 'MODIFICACION',
        descripcion: cambiosDetectados.length > 0 
            ? `Cotización modificada: ${cambiosDetectados.map(c => `${c.campo} de ${c.anterior} a ${c.nuevo}`).join(', ')}`
            : `Ajuste en estudios y servicios de la cotización (${detallesProductos.length} cambios)`,
        usuarioId: req.user?.id || null,
        usuarioNombre,
        usuarioRol,
        fecha: new Date(),
        motivo,
        ip: userIp,
        detalles: {
            cambiosPrincipales: cambiosDetectados,
            cambiosServicios: detallesProductos,
            totalAnterior: cotizacionExistente.total,
            totalNuevo: req.body.total
        }
    };

    const datosActualizados = {
        ...cotizacionExistente.toObject(),
        ...req.body,
        modoCaptura
    };

    const pdfBuffer = await generarCotizacionPDF(datosActualizados, {}, modoCaptura);
    const ticketTexto = generarTextoTicket(datosActualizados);

    const historialPrevio = Array.isArray(cotizacionExistente.historialAuditoria) ? cotizacionExistente.historialAuditoria : [];

    const cotizacionActualizada = await Cotizacion.findByIdAndUpdate(
        req.params.id,
        {
            ...req.body,
            pdf: { data: pdfBuffer, contentType: 'application/pdf' },
            ticket: ticketTexto,
            fechaActualizacion: new Date(),
            modoCaptura,
            modificadoPor: req.user?.id || null,
            motivoModificacion: motivo,
            $push: { historialAuditoria: hitoAuditoria }
        },
        { new: true, runValidators: true }
    );

    // 📋 Registro en AuditLog
    await AuditLog.create({
        collectionName: 'cotizaciones',
        documentId: cotizacionActualizada._id,
        tenantId: req.tenantId || null,
        action: 'UPDATE',
        user: req.user?.id || null,
        oldData: cotizacionExistente.toObject(),
        newData: cotizacionActualizada.toObject(),
        ip: userIp
    }).catch(err => console.warn('AuditLog (actualizar cotización):', err.message));

    await logAction({
        userId: req.user?.id || null,
        nickname: usuarioNombre,
        action: `Cotización actualizada #${cotizacionActualizada._id.toString().slice(-6).toUpperCase()}: ${cotizacionActualizada.cliente}`,
        req,
        io: req.app.get('io')
    });

    res.json({ message: 'Cotización actualizada exitosamente con registro de auditoría', cotizacion: cotizacionActualizada });
});

// 🗑️ Eliminar o Cancelar cotización (Con Protección de Auditoría)
exports.eliminarCotizacion = catchAsync(async (req, res, next) => {
    const { permanente } = req.query;
    const cotizacion = await Cotizacion.findById(req.params.id);
    if (!cotizacion) return next(new AppError('Cotización no encontrada', 404));

    if (cotizacion.facturada) {
        return next(new AppError('No se puede eliminar una cotización que ya se encuentra facturada.', 400));
    }

    const userIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    const usuarioNombre = req.user?.nickname || req.user?.nombre || 'Usuario';
    const usuarioRol = req.user?.rol || 'operador';

    // Si se solicita explícitamente borrado físico definitivo (por ejemplo por admin en pruebas)
    if (permanente === 'true' && req.user?.rol === 'admin') {
        await Cotizacion.findByIdAndDelete(req.params.id);
        await AuditLog.create({
            collectionName: 'cotizaciones',
            documentId: cotizacion._id,
            tenantId: req.tenantId || null,
            action: 'DELETE',
            user: req.user?.id || null,
            oldData: cotizacion.toObject(),
            ip: userIp
        }).catch(err => console.warn('AuditLog (delete permanente):', err.message));

        await logAction({
            userId: req.user?.id || null,
            nickname: usuarioNombre,
            action: `Cotización eliminada definitivamente #${cotizacion._id.toString().slice(-6).toUpperCase()}`,
            req,
            io: req.app.get('io')
        });

        return res.status(204).send();
    }

    // Por defecto en entorno clínico: Cancelación Lógica protegida para no perder rastro
    cotizacion.activo = false;
    cotizacion.estado = 'cancelada';
    cotizacion.motivoCancelacion = req.body?.motivo || 'Cancelación solicitada por usuario';
    cotizacion.canceladaPor = req.user?.id || null;
    cotizacion.fechaCancelacion = new Date();

    if (!Array.isArray(cotizacion.historialAuditoria)) {
        cotizacion.historialAuditoria = [];
    }

    cotizacion.historialAuditoria.push({
        accion: 'CANCELACION',
        descripcion: `Cotización cancelada: ${cotizacion.motivoCancelacion}`,
        usuarioId: req.user?.id || null,
        usuarioNombre,
        usuarioRol,
        fecha: new Date(),
        motivo: cotizacion.motivoCancelacion,
        ip: userIp,
        detalles: {
            totalCancelado: cotizacion.total,
            cliente: cotizacion.cliente
        }
    });

    await cotizacion.save();

    await AuditLog.create({
        collectionName: 'cotizaciones',
        documentId: cotizacion._id,
        tenantId: req.tenantId || null,
        action: 'DELETE',
        user: req.user?.id || null,
        oldData: cotizacion.toObject(),
        ip: userIp
    }).catch(err => console.warn('AuditLog (cancelación lógica):', err.message));

    await logAction({
        userId: req.user?.id || null,
        nickname: usuarioNombre,
        action: `Cotización cancelada #${cotizacion._id.toString().slice(-6).toUpperCase()}: ${cotizacion.motivoCancelacion}`,
        req,
        io: req.app.get('io')
    });

    res.status(200).json({ 
        message: 'Cotización cancelada y asentada en auditoría exitosamente', 
        id: cotizacion._id 
    });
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

// 📧 Enviar cotización por correo electrónico al cliente (PDF / Excel)
exports.enviarCotizacionPorCorreo = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { emailDestino, enviarPDF = true, enviarExcel = false, mensajeAdicional = "" } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para cotización', 400));
  }

  const cotizacion = await Cotizacion.findById(id);
  if (!cotizacion) {
    return next(new AppError('Cotización no encontrada', 404));
  }

  let correoFinal = emailDestino || cotizacion.emailCliente;
  if (!correoFinal && cotizacion.cliente) {
    const Cliente = require('../models/cliente');
    const Paciente = require('../models/paciente');
    const clienteDoc = await Cliente.findOne({ nombre: cotizacion.cliente }).catch(() => null);
    if (clienteDoc?.email) {
      correoFinal = clienteDoc.email;
    } else {
      const pacienteDoc = await Paciente.findOne({
        $or: [
          { nombre: cotizacion.cliente },
          { nombreCompleto: cotizacion.cliente }
        ]
      }).catch(() => null);
      if (pacienteDoc?.email) {
        correoFinal = pacienteDoc.email;
      }
    }
  }

  if (!correoFinal) {
    return next(new AppError('No se especificó un correo electrónico de destino para la cotización', 400));
  }

  const emailService = require('../utils/emailService');
  const { generarCotizacionPDF } = require('../utils/generarCotizacionPDF');
  const { generarCotizacionExcel } = require('../utils/generarCotizacionExcel');

  const adjuntos = [];

  // 1. Generar PDF si está solicitado
  if (enviarPDF) {
    const pdfBuffer = await generarCotizacionPDF(cotizacion, {}, cotizacion.modoCaptura || 'cantidad');
    adjuntos.push({
      filename: `Cotizacion-${cotizacion._id.toString().substring(0, 8).toUpperCase()}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf'
    });
  }

  // 2. Generar Excel si está solicitado
  if (enviarExcel) {
    const excelBuffer = await generarCotizacionExcel(cotizacion, cotizacion.modoCaptura || 'cantidad');
    adjuntos.push({
      filename: `Cotizacion-${cotizacion._id.toString().substring(0, 8).toUpperCase()}.xlsx`,
      content: excelBuffer,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  const cuerpoHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="color: #4f46e5; margin-bottom: 8px;">Cotización de Servicios Médicos</h2>
      <p style="color: #475569; font-size: 14px;">Estimado cliente <strong>${cotizacion.cliente?.nombre || cotizacion.paciente?.nombre || 'General'}</strong>,</p>
      <p style="color: #475569; font-size: 14px;">Le compartimos la cotización de los servicios solicitados por un total de <strong>$${(cotizacion.total || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN</strong>.</p>
      ${mensajeAdicional ? `<blockquote style="background: #f8fafc; border-left: 4px solid #6366f1; padding: 10px; margin: 15px 0; color: #334155; font-size: 13px;">${mensajeAdicional}</blockquote>` : ''}
      <p style="color: #94a3b8; font-size: 12px; margin-top: 20px;">Este correo ha sido enviado automáticamente por MediXtal. Si requiere cambios en su propuesta, por favor comuníquese con nosotros.</p>
    </div>
  `;

  await emailService.enviarCorreoDocumento({
    destinatario: correoFinal,
    asunto: `📊 Propuesta de Cotización #${cotizacion._id.toString().substring(0, 8).toUpperCase()} - MediXtal`,
    cuerpoHtml,
    adjuntos
  });

  cotizacion.historialAuditoria = cotizacion.historialAuditoria || [];
  cotizacion.historialAuditoria.push({
    accion: 'ENVIO_CORREO',
    descripcion: `Cotización enviada por correo electrónico a: ${correoFinal}`,
    usuarioId: req.user?.id || null,
    usuarioNombre: req.user?.nickname || req.user?.nombre || 'Usuario',
    usuarioRol: req.user?.rol || 'operador',
    fecha: new Date(),
    ip: req.ip || '127.0.0.1',
    detalles: { correo: correoFinal, enviarPDF, enviarExcel }
  });
  await cotizacion.save();

  const logAction = require('../utils/logAction');
  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `📧 Cotización enviada por correo a: ${correoFinal}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    success: true,
    message: `Cotización enviada exitosamente a ${correoFinal}`,
    destinatario: correoFinal
  });
});

// 🔒 Validar o desvalidar cotización (Bloqueo de modificaciones con Auditoría)
exports.cambiarValidacionCotizacion = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { validada = true } = req.body;

  const cotizacion = await Cotizacion.findById(id);
  if (!cotizacion) return next(new AppError('Cotización no encontrada', 404));

  if (cotizacion.facturada && validada === false) {
    return next(new AppError('No se puede desvalidar una cotización que ya se encuentra facturada', 400));
  }

  cotizacion.validada = Boolean(validada);
  cotizacion.fechaValidacion = cotizacion.validada ? new Date() : null;
  cotizacion.validadaPor = cotizacion.validada ? (req.user?.id || null) : null;
  cotizacion.estado = cotizacion.validada ? 'validada' : (cotizacion.facturada ? 'facturada' : 'borrador');

  cotizacion.historialAuditoria = cotizacion.historialAuditoria || [];
  cotizacion.historialAuditoria.push({
    accion: cotizacion.validada ? 'VALIDACION' : 'DESVALIDACION',
    descripcion: cotizacion.validada 
      ? 'Cotización validada oficialmente y bloqueada contra modificaciones' 
      : 'Cotización desbloqueada a estado borrador para ajustes autorizados',
    usuarioId: req.user?.id || null,
    usuarioNombre: req.user?.nickname || req.user?.nombre || 'Usuario',
    usuarioRol: req.user?.rol || 'operador',
    fecha: new Date(),
    ip: req.ip || '127.0.0.1',
    detalles: { total: cotizacion.total, cliente: cotizacion.cliente }
  });

  await cotizacion.save();

  const io = req.app.get('io');
  if (io) {
    io.emit('notification', {
      type: cotizacion.validada ? 'success' : 'info',
      message: `Cotización de ${cotizacion.cliente} marcada como ${cotizacion.validada ? 'VALIDADA' : 'BORRADOR'}`
    });
  }

  await logAction({
    userId: req.user?.id || null,
    nickname: req.user?.nickname || 'Sistema',
    action: `Cotización ${cotizacion._id} marcada como: ${cotizacion.validada ? 'VALIDADA (Bloqueada)' : 'NO VALIDADA'}`,
    req,
    io
  });

  res.status(200).json({
    status: 'success',
    message: cotizacion.validada 
      ? 'Cotización validada con éxito. Ya no podrá ser modificada.' 
      : 'Cotización desbloqueada a estado borrador.',
    data: cotizacion
  });
});

// 💬 Enviar cotización por WhatsApp al cliente (PDF con Auditoría)
exports.enviarCotizacionWhatsApp = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { telefonoDestino } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('ID inválido para cotización', 400));
  }

  const cotizacion = await Cotizacion.findById(id);
  if (!cotizacion) {
    return next(new AppError('Cotización no encontrada', 404));
  }

  let telFinal = telefonoDestino || cotizacion.telefonoCliente;
  if (!telFinal && cotizacion.cliente) {
    const Cliente = require('../models/cliente');
    const Paciente = require('../models/paciente');
    const clienteDoc = await Cliente.findOne({ nombre: cotizacion.cliente }).catch(() => null);
    if (clienteDoc?.telefono) {
      telFinal = clienteDoc.telefono;
    } else {
      const pacienteDoc = await Paciente.findOne({
        $or: [
          { nombre: cotizacion.cliente },
          { nombreCompleto: cotizacion.cliente }
        ]
      }).catch(() => null);
      if (pacienteDoc?.telefono) {
        telFinal = pacienteDoc.telefono;
      }
    }
  }

  if (!telFinal) {
    return next(new AppError('No se especificó un número de teléfono para enviar la cotización', 400));
  }

  const { generarCotizacionPDF } = require('../utils/generarCotizacionPDF');
  const pdfBuffer = await generarCotizacionPDF(cotizacion, {}, cotizacion.modoCaptura || 'cantidad');
  const folio = cotizacion.folio || cotizacion._id.toString().substring(0, 8).toUpperCase();
  const nombreArchivo = `Cotizacion_${folio}.pdf`;

  const caption = `📋 *COTIZACIÓN DE SERVICIOS MÉDICOS*\n\n` +
    `Estimado(a) *${cotizacion.cliente || 'Cliente'}*,\n` +
    `Le compartimos la cotización oficial solicitada con folio *#${folio}*.\n\n` +
    `• 💵 *Total estimado:* $${(cotizacion.total || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN\n` +
    `• 📅 *Fecha:* ${new Date(cotizacion.createdAt || Date.now()).toLocaleDateString('es-MX')}\n\n` +
    `Adjunto encontrará el desglose detallado en formato PDF. Si desea programar sus estudios o consulta, quedamos a su entera disposición. 🏥`;

  const whatsappService = require('../services/whatsappService');
  await whatsappService.enviarPDF(telFinal, pdfBuffer, nombreArchivo, caption, 'sistema', req.tenantId);

  cotizacion.historialAuditoria = cotizacion.historialAuditoria || [];
  cotizacion.historialAuditoria.push({
    accion: 'ENVIO_WHATSAPP',
    descripcion: `Cotización enviada vía WhatsApp oficial al número: ${telFinal}`,
    usuarioId: req.user?.id || null,
    usuarioNombre: req.user?.nickname || req.user?.nombre || 'Usuario',
    usuarioRol: req.user?.rol || 'operador',
    fecha: new Date(),
    ip: req.ip || '127.0.0.1',
    detalles: { telefono: telFinal, folio }
  });
  await cotizacion.save();

  await logAction({
    userId: req.user?.id,
    nickname: req.user?.nickname || 'Usuario',
    action: `Cotización ${folio} enviada por WhatsApp a ${telFinal}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: `Cotización enviada exitosamente por WhatsApp a ${telFinal}`
  });
});

// 🚫 Cancelar Cotización con Motivo Obligatorio (Auditoría Clínica)
exports.cancelarCotizacion = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const { error, value } = cotizacioValidator.cancelarCotizacionSchemaJoi.validate(req.body);
  if (error) return next(new AppError(error.details[0].message, 400));

  const cotizacion = await Cotizacion.findById(id);
  if (!cotizacion) return next(new AppError('Cotización no encontrada', 404));

  if (cotizacion.facturada) {
    return next(new AppError('No se puede cancelar una cotización que ya fue facturada ante el SAT.', 400));
  }

  const userIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';
  const usuarioNombre = req.user?.nickname || req.user?.nombre || 'Usuario';
  const usuarioRol = req.user?.rol || 'operador';

  cotizacion.activo = false;
  cotizacion.estado = 'cancelada';
  cotizacion.motivoCancelacion = value.motivo;
  cotizacion.canceladaPor = req.user?.id || null;
  cotizacion.fechaCancelacion = new Date();

  cotizacion.historialAuditoria = cotizacion.historialAuditoria || [];
  cotizacion.historialAuditoria.push({
    accion: 'CANCELACION',
    descripcion: `Cotización cancelada en auditoría clínica: ${value.motivo}`,
    usuarioId: req.user?.id || null,
    usuarioNombre,
    usuarioRol,
    fecha: new Date(),
    motivo: value.motivo,
    ip: userIp,
    detalles: {
      totalCancelado: cotizacion.total,
      subtotal: cotizacion.subtotales,
      cliente: cotizacion.cliente
    }
  });

  await cotizacion.save();

  await AuditLog.create({
    collectionName: 'cotizaciones',
    documentId: cotizacion._id,
    tenantId: req.tenantId || null,
    action: 'DELETE',
    user: req.user?.id || null,
    oldData: cotizacion.toObject(),
    ip: userIp
  }).catch(e => console.warn('Error AuditLog cancel cotizacion:', e.message));

  await logAction({
    userId: req.user?.id || null,
    nickname: usuarioNombre,
    action: `Cotización cancelada #${cotizacion._id.toString().slice(-6).toUpperCase()}: ${value.motivo}`,
    req,
    io: req.app.get('io')
  });

  res.status(200).json({
    status: 'success',
    message: 'Cotización cancelada correctamente y asentada en la bitácora de auditoría.',
    data: cotizacion
  });
});

// 🛡️ Obtener Historial de Auditoría de una Cotización (Línea de Tiempo Completa)
exports.obtenerAuditoriaCotizacion = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const cotizacion = await Cotizacion.findById(id)
    .populate('validadaPor', 'nombre nickname email rol')
    .populate('canceladaPor', 'nombre nickname email rol')
    .populate('modificadoPor', 'nombre nickname email rol')
    .populate('historialAuditoria.usuarioId', 'nombre nickname email rol')
    .select('-pdf -ticket');

  if (!cotizacion) return next(new AppError('Cotización no encontrada', 404));

  // Logs cruzados de AuditLog
  const logsExternos = await AuditLog.find({
    collectionName: 'cotizaciones',
    documentId: cotizacion._id
  }).sort({ timestamp: -1 }).limit(20).lean().catch(() => []);

  res.status(200).json({
    status: 'success',
    data: {
      cotizacionId: cotizacion._id,
      folio: `#${cotizacion._id.toString().slice(-6).toUpperCase()}`,
      cliente: cotizacion.cliente,
      medico: cotizacion.medico || 'No especificado',
      modoCaptura: cotizacion.modoCaptura,
      estado: cotizacion.estado || (cotizacion.facturada ? 'facturada' : (cotizacion.validada ? 'validada' : (cotizacion.activo === false ? 'cancelada' : 'borrador'))),
      total: cotizacion.total,
      subtotales: cotizacion.subtotales,
      iva: cotizacion.iva,
      ivaPorcentaje: cotizacion.ivaPorcentaje,
      fechaCotizacion: cotizacion.fechaCotizacion,
      createdAt: cotizacion.createdAt,
      updatedAt: cotizacion.updatedAt,
      motivoCancelacion: cotizacion.motivoCancelacion,
      fechaCancelacion: cotizacion.fechaCancelacion,
      canceladaPor: cotizacion.canceladaPor,
      validada: cotizacion.validada,
      validadaPor: cotizacion.validadaPor,
      fechaValidacion: cotizacion.fechaValidacion,
      productos: cotizacion.productos || [],
      historial: cotizacion.historialAuditoria || [],
      logsExternos
    }
  });
});

// 📊 Resumen Ejecutivo de Auditoría de Cotizaciones
exports.obtenerResumenAuditoria = catchAsync(async (req, res, next) => {
  const totalCotizaciones = await Cotizacion.countDocuments();
  const canceladas = await Cotizacion.countDocuments({ $or: [{ estado: 'cancelada' }, { activo: false }] });
  const validadas = await Cotizacion.countDocuments({ validada: true });
  const facturadas = await Cotizacion.countDocuments({ facturada: true });
  const borradores = await Cotizacion.countDocuments({ validada: false, facturada: false, activo: true });

  const cotizacionesModificadas = await Cotizacion.countDocuments({
    'historialAuditoria.1': { $exists: true }
  });

  res.status(200).json({
    status: 'success',
    data: {
      totalCotizaciones,
      canceladas,
      validadas,
      facturadas,
      borradores,
      modificadas: cotizacionesModificadas
    }
  });
});