const Organizacion = require('../models/Organizacion');
const AppError = require('../utils/AppError');
const logAction = require('../utils/logAction');
const { 
  PLANES_SAAS, 
  PRECIOS_PLANES, 
  DIAS_GRACIA_DEFAULT, 
  DIAS_VIGENCIA_BASE 
} = require('../config/planesSaaS');

/**
 * Servicio de Negocio de Membresías y Suscripciones SaaS
 * Encapsula la lógica de cálculo de vigencias, estados de corte, renovaciones y eventos de pago.
 */
class SuscripcionService {

  /**
   * Obtiene la organización o lanza un error estandarizado
   */
  async obtenerOrganizacion(tenantId) {
    if (!tenantId) {
      throw new AppError('Identificador de organización requerido', 400);
    }
    const org = await Organizacion.findById(tenantId);
    if (!org) {
      throw new AppError('Organización no encontrada', 404);
    }
    return org;
  }

  /**
   * Asegura que la organización tenga su objeto de suscripción inicializado
   */
  async asegurarSuscripcionInicial(org) {
    if (!org.suscripcion || !org.suscripcion.fechaVencimiento) {
      org.suscripcion = {
        estado: 'activa',
        plan: org.plan || 'profesional',
        ciclo: 'mensual',
        precioMensual: PRECIOS_PLANES[org.plan] || 999,
        fechaInicio: new Date(),
        fechaVencimiento: new Date(Date.now() + DIAS_VIGENCIA_BASE * 24 * 60 * 60 * 1000),
        diasGracia: DIAS_GRACIA_DEFAULT
      };
      await org.save();
    }
    return org;
  }

  /**
   * Obtiene el estado detallado de membresía, días restantes y planes disponibles
   */
  async obtenerEstado(tenantId) {
    let org = await this.obtenerOrganizacion(tenantId);
    org = await this.asegurarSuscripcionInicial(org);

    const hoy = new Date();
    const fechaVencimiento = new Date(org.suscripcion.fechaVencimiento);
    const diasGracia = Number(org.suscripcion.diasGracia) || DIAS_GRACIA_DEFAULT;
    const fechaCorte = new Date(fechaVencimiento.getTime() + (diasGracia * 24 * 60 * 60 * 1000));

    const msRestantes = fechaVencimiento.getTime() - hoy.getTime();
    const diasRestantes = Math.ceil(msRestantes / (1000 * 60 * 60 * 24));

    // Determinar estado en vivo
    let estadoEnVivo = 'activa';
    if (hoy > fechaCorte) {
      estadoEnVivo = 'vencida';
    } else if (hoy > fechaVencimiento) {
      estadoEnVivo = 'periodo_gracia';
    }

    if (org.suscripcion.estado !== estadoEnVivo) {
      org.suscripcion.estado = estadoEnVivo;
      await org.save();
    }

    const diasGraciaRestantes = estadoEnVivo === 'periodo_gracia'
      ? Math.max(0, Math.ceil((fechaCorte.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24)))
      : 0;

    return {
      clinicaNombre: org.nombre,
      slug: org.slug,
      suscripcion: org.suscripcion,
      estado: estadoEnVivo,
      diasRestantes,
      diasGraciaRestantes,
      fechaVencimiento: org.suscripcion.fechaVencimiento,
      fechaCorte,
      planesDisponibles: PLANES_SAAS
    };
  }

  /**
   * Renueva la membresía por N meses y emite notificaciones
   */
  async renovarMembresia({ tenantId, usuario, meses = 1, plan = null, metodoPago = 'simulacion', io = null }) {
    const org = await this.obtenerOrganizacion(tenantId);

    const hoy = new Date();
    const actualVencimiento = org.suscripcion?.fechaVencimiento ? new Date(org.suscripcion.fechaVencimiento) : hoy;

    // Si aún está vigente, sumar a partir de la fecha futura; si ya venció, sumar desde hoy
    const baseFecha = actualVencimiento > hoy ? actualVencimiento : hoy;
    const nuevaFechaVencimiento = new Date(baseFecha.getTime() + (Number(meses) * 30 * 24 * 60 * 60 * 1000));
    const folioPago = `PAGO-SaaS-${Date.now().toString().slice(-6)}`;

    org.suscripcion.estado = 'activa';
    org.suscripcion.fechaVencimiento = nuevaFechaVencimiento;
    org.suscripcion.ultimoPagoId = folioPago;
    org.suscripcion.metodoPago = metodoPago;

    if (plan && PRECIOS_PLANES[plan]) {
      org.suscripcion.plan = plan;
      org.suscripcion.precioMensual = PRECIOS_PLANES[plan];
      org.plan = plan;
    }

    await org.save();

    // Notificación en tiempo real vía WebSockets
    if (io) {
      io.to(`tenant:${tenantId}`).emit('suscripcion:renovada', {
        folioPago,
        fechaVencimiento: nuevaFechaVencimiento,
        plan: org.suscripcion.plan,
        mensaje: '¡Tu suscripción SaaS ha sido renovada exitosamente!'
      });
    }

    // Auditoría
    await logAction({
      userId: usuario?._id || usuario?.id,
      nickname: usuario?.nickname || 'Administrador',
      action: `RENOVACION_MEMBRESIA_SAAS: Renovación por ${meses} mes(es) en plan ${org.suscripcion.plan.toUpperCase()}. Folio: ${folioPago}`,
      io
    });

    return {
      folioPago,
      fechaVencimiento: nuevaFechaVencimiento,
      estado: 'activa',
      plan: org.suscripcion.plan
    };
  }

  /**
   * Cambia el plan de suscripción de la clínica
   */
  async cambiarPlan({ tenantId, plan, ciclo = 'mensual' }) {
    const org = await this.obtenerOrganizacion(tenantId);

    if (!PRECIOS_PLANES[plan]) {
      throw new AppError('El plan seleccionado no es válido', 400);
    }

    org.suscripcion.plan = plan;
    org.suscripcion.ciclo = ciclo;
    org.suscripcion.precioMensual = PRECIOS_PLANES[plan];
    org.plan = plan;

    await org.save();
    return org.suscripcion;
  }

  /**
   * Simula rápidamente cualquiera de los 4 estados para pruebas en vivo (activa, por-vencer, gracia, vencida)
   */
  async simularEstadoPrueba({ tenantId, estado, io = null }) {
    const org = await this.obtenerOrganizacion(tenantId);
    const hoy = new Date();
    let nuevaFecha;
    let nuevoEstado = 'activa';

    if (estado === 'por-vencer') {
      nuevaFecha = new Date(hoy.getTime() + (2 * 24 * 60 * 60 * 1000));
      nuevoEstado = 'activa';
    } else if (estado === 'gracia') {
      nuevaFecha = new Date(hoy.getTime() - (1 * 24 * 60 * 60 * 1000));
      nuevoEstado = 'periodo_gracia';
    } else if (estado === 'vencida') {
      nuevaFecha = new Date(hoy.getTime() - (10 * 24 * 60 * 60 * 1000));
      nuevoEstado = 'vencida';
    } else {
      nuevaFecha = new Date(hoy.getTime() + (30 * 24 * 60 * 60 * 1000));
      nuevoEstado = 'activa';
    }

    org.suscripcion.estado = nuevoEstado;
    org.suscripcion.fechaVencimiento = nuevaFecha;
    await org.save();

    if (io) {
      io.to(`tenant:${tenantId}`).emit('suscripcion:estado_cambiado', {
        estado: nuevoEstado,
        fechaVencimiento: nuevaFecha
      });
    }

    return { estado: nuevoEstado, fechaVencimiento: nuevaFecha };
  }

  /**
   * Procesa eventos de webhooks de pasarelas de pago
   */
  async procesarWebhook(evento) {
    const tipoEvento = evento.type || evento.action || '';
    console.log(`💳 [SuscripcionService] Webhook recibido: ${tipoEvento}`);

    if (tipoEvento === 'invoice.payment_succeeded') {
      const customerId = evento.data?.object?.customer;
      const subscriptionId = evento.data?.object?.subscription;
      const periodEnd = evento.data?.object?.lines?.data?.[0]?.period?.end;

      if (subscriptionId || customerId) {
        const nuevaFecha = periodEnd ? new Date(periodEnd * 1000) : new Date(Date.now() + 30 * 86400000);
        await Organizacion.findOneAndUpdate(
          { 
            $or: [
              { 'suscripcion.stripeSubscriptionId': subscriptionId },
              { 'suscripcion.stripeCustomerId': customerId }
            ] 
          },
          {
            'suscripcion.estado': 'activa',
            'suscripcion.fechaVencimiento': nuevaFecha,
            'suscripcion.ultimoPagoId': evento.data?.object?.id || `STRIPE-${Date.now()}`
          }
        );
      }
    }

    if (tipoEvento === 'invoice.payment_failed') {
      const subscriptionId = evento.data?.object?.subscription;
      if (subscriptionId) {
        await Organizacion.findOneAndUpdate(
          { 'suscripcion.stripeSubscriptionId': subscriptionId },
          { 'suscripcion.estado': 'periodo_gracia' }
        );
      }
    }

    return { received: true };
  }
}

module.exports = new SuscripcionService();
