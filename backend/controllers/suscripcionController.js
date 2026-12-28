const suscripcionService = require('../services/suscripcionService');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { simularPagoSchema, cambiarPlanSchema } = require('../validators/suscripcionValidator');
const logAction = require('../utils/logAction');

/**
 * Controlador HTTP de Membresías y Suscripciones SaaS
 * Capa delegadora delgada (Thin Controller) bajo Clean Architecture.
 */
class SuscripcionController {

  _resolveTenantId = async (req) => {
    let tenantId = req.tenantId || (req.isSuperAdmin && (req.query?.tenantId || req.body?.tenantId) ? (req.query?.tenantId || req.body?.tenantId) : null);
    if (!tenantId && req.isSuperAdmin) {
      const Organizacion = require('../models/Organizacion');
      const primera = await Organizacion.findOne({ activo: true });
      if (primera) tenantId = primera._id.toString();
    }
    return tenantId;
  };

  /**
   * GET /api/suscripcion/estado
   */
  obtenerEstado = catchAsync(async (req, res) => {
    const tenantId = await this._resolveTenantId(req);
    const estado = await suscripcionService.obtenerEstado(tenantId);
    res.json({ success: true, data: estado });
  });

  /**
   * POST /api/suscripcion/simular-pago
   */
  simularPago = catchAsync(async (req, res, next) => {
    const { error } = simularPagoSchema.validate(req.body);
    if (error) return next(new AppError(error.details[0].message, 400));

    const tenantId = await this._resolveTenantId(req);
    const io = req.app.get('io');

    const resultado = await suscripcionService.renovarMembresia({
      tenantId,
      usuario: req.usuario,
      meses: req.body.meses,
      plan: req.body.plan,
      metodoPago: req.body.metodoPago,
      io
    });

    await logAction({
      tenantId,
      action: `Membresía renovada (${req.body.meses || 1} mes(es), plan: ${req.body.plan || 'actual'})`,
      req,
      io
    });

    res.json({
      success: true,
      message: `Membresía renovada por ${req.body.meses || 1} mes(es) con éxito.`,
      data: resultado
    });
  });

  /**
   * PUT /api/suscripcion/cambiar-plan
   */
  cambiarPlan = catchAsync(async (req, res, next) => {
    const { error } = cambiarPlanSchema.validate(req.body);
    if (error) return next(new AppError(error.details[0].message, 400));

    const tenantId = await this._resolveTenantId(req);

    const resultado = await suscripcionService.cambiarPlan({
      tenantId,
      plan: req.body.plan,
      ciclo: req.body.ciclo
    });

    await logAction({
      tenantId,
      action: `Plan de suscripción actualizado a ${req.body.plan.toUpperCase()}`,
      req,
      io: req.app.get('io')
    });

    res.json({
      success: true,
      message: `Plan actualizado a ${req.body.plan.toUpperCase()} correctamente`,
      data: resultado
    });
  });

  /**
   * POST /api/suscripcion/simular-estado
   */
  simularEstado = catchAsync(async (req, res) => {
    const tenantId = await this._resolveTenantId(req);
    const io = req.app.get('io');

    const resultado = await suscripcionService.simularEstadoPrueba({
      tenantId,
      estado: req.body.estado,
      io
    });

    await logAction({
      tenantId,
      action: `Estado de suscripción simulado: ${req.body.estado}`,
      req,
      io
    });

    res.json({
      success: true,
      message: `Estado de suscripción simulado como ${req.body.estado}`,
      data: resultado
    });
  });

  /**
   * POST /api/suscripcion/webhook
   */
  webhookPasarela = catchAsync(async (req, res) => {
    const resultado = await suscripcionService.procesarWebhook(req.body);
    res.status(200).json(resultado);
  });
}

module.exports = new SuscripcionController();
