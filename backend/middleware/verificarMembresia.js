const Organizacion = require('../models/Organizacion');

/**
 * Middleware Guardián de Membresía SaaS
 * Comprueba que la organización / clínica cuente con una membresía activa y al corriente de pago.
 * - Los superadministradores de la plataforma quedan exentos de bloqueo.
 * - Soporta periodo de gracia (por defecto 3 días tras el vencimiento).
 * - En caso de corte definitivo, responde con código HTTP 402 (Payment Required).
 */
const verificarMembresia = async (req, res, next) => {
  try {
    // 1. Los superadministradores nunca se bloquean
    if (req.isSuperAdmin) {
      return next();
    }

    // 2. MODO OCULTO TEMPORAL: Ocultar bloqueo SaaS a usuarios normales por ahora (solo superadmin)
    const ocultarSaaSUsuarios = true;
    if (ocultarSaaSUsuarios) {
      return next();
    }

    // 3. Si no hay tenantId o es una ruta exenta (ej. consulta de estado de suscripción)
    if (!req.tenantId) {
      return next();
    }

    // Rutas operativas de renovación y autenticación exentas de verificación de membresía
    const url = req.originalUrl || req.url || '';
    if (
      url.includes('/api/suscripcion') ||
      url.includes('/api/auth') ||
      url.includes('/api/login') ||
      url.includes('/api/health') ||
      url.includes('/api/webhooks')
    ) {
      return next();
    }

    // 3. Consultar la organización del tenant
    const org = await Organizacion.findById(req.tenantId);
    if (!org) {
      return res.status(403).json({ error: 'Organización no encontrada o inactiva' });
    }

    if (org.activo === false) {
      return res.status(403).json({ 
        error: 'ORGANIZACION_DESACTIVADA', 
        mensaje: 'La organización ha sido desactivada por el administrador de la plataforma.' 
      });
    }

    // 4. Si la organización no tiene el esquema de suscripción inicializado, crearlo
    if (!org.suscripcion || !org.suscripcion.fechaVencimiento) {
      org.suscripcion = {
        estado: 'activa',
        plan: org.plan || 'profesional',
        ciclo: 'mensual',
        precioMensual: 999,
        fechaInicio: new Date(),
        fechaVencimiento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        diasGracia: 3
      };
      await org.save();
    }

    const hoy = new Date();
    const fechaVencimiento = new Date(org.suscripcion.fechaVencimiento);
    const diasGracia = Number(org.suscripcion.diasGracia) || 3;
    const fechaCorte = new Date(fechaVencimiento.getTime() + (diasGracia * 24 * 60 * 60 * 1000));

    const msRestantes = fechaVencimiento.getTime() - hoy.getTime();
    const diasRestantes = Math.ceil(msRestantes / (1000 * 60 * 60 * 24));

    // A. Membresía completamente Vigente
    if (hoy <= fechaVencimiento) {
      if (diasRestantes <= 5) {
        res.setHeader('X-Membresia-Alerta', 'por_vencer');
        res.setHeader('X-Membresia-Dias', String(Math.max(0, diasRestantes)));
      }
      return next();
    }

    // B. Periodo de Gracia (Venció pero está dentro de los días de gracia permitidos)
    if (hoy <= fechaCorte) {
      const msGraciaRestantes = fechaCorte.getTime() - hoy.getTime();
      const diasGraciaRestantes = Math.ceil(msGraciaRestantes / (1000 * 60 * 60 * 24));

      if (org.suscripcion.estado !== 'periodo_gracia') {
        org.suscripcion.estado = 'periodo_gracia';
        await org.save();
      }

      res.setHeader('X-Membresia-Alerta', 'periodo_gracia');
      res.setHeader('X-Membresia-Dias-Gracia', String(Math.max(0, diasGraciaRestantes)));
      return next();
    }

    // C. Membresía Expirada (Pasó el periodo de gracia: Bloqueo 402)
    if (org.suscripcion.estado !== 'vencida') {
      org.suscripcion.estado = 'vencida';
      await org.save();
    }

    return res.status(402).json({
      error: 'MEMBRESIA_VENCIDA',
      codigo: 'PAYMENT_REQUIRED',
      mensaje: 'La membresía de la clínica ha expirado. Por favor renueve su suscripción para continuar operando el sistema.',
      clinicaNombre: org.nombre,
      plan: org.suscripcion.plan,
      ciclo: org.suscripcion.ciclo,
      precio: org.suscripcion.precioMensual || 999,
      fechaVencimiento: org.suscripcion.fechaVencimiento,
      diasGracia: diasGracia
    });

  } catch (error) {
    console.error('Error en verificarMembresia:', error);
    // En caso de falla interna inesperada, permitir el paso para no detener el hospital
    return next();
  }
};

module.exports = verificarMembresia;
