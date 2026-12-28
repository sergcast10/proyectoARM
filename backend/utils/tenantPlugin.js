const mongoose = require('mongoose');
const { getTenantId } = require('./tenantContext');

/**
 * Plugin de Mongoose para aislamiento estricto Multi-Tenant por inquilino.
 * Añade el campo `tenantId` con índice y asegura que todas las consultas y guardados
 * queden automáticamente acotados a la organización actual.
 */
module.exports = function tenantPlugin(schema, options = {}) {
  // 1. Agregar campo tenantId al schema si aún no lo tiene
  if (!schema.path('tenantId')) {
    schema.add({
      tenantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organizacion',
        required: [true, 'El tenantId (organización/clínica) es obligatorio'],
        index: true
      }
    });
  }

  // 2. Pre-validate / Pre-save para inyectar automáticamente el tenantId en nuevos documentos
  schema.pre('validate', function (next) {
    if (!this.tenantId) {
      const currentTenant = getTenantId();
      if (currentTenant) {
        this.tenantId = currentTenant;
      }
    }
    next();
  });

  // 3. Pre-insertMany para inserciones en lote
  schema.pre('insertMany', function (next, docs) {
    const currentTenant = getTenantId();
    if (currentTenant && Array.isArray(docs)) {
      docs.forEach(doc => {
        if (!doc.tenantId) {
          doc.tenantId = currentTenant;
        }
      });
    }
    next();
  });

  // 4. Hook para consultas (find, findOne, count, update, delete, etc.)
  const queryHooks = [
    'count',
    'countDocuments',
    'find',
    'findOne',
    'findOneAndDelete',
    'findOneAndRemove',
    'findOneAndUpdate',
    'update',
    'updateOne',
    'updateMany',
    'deleteOne',
    'deleteMany'
  ];

  queryHooks.forEach(hook => {
    schema.pre(hook, function (next) {
      const queryOptions = this.getOptions() || {};

      // Si explícitamente se pide ignorar el tenant (ej. superadmin o tareas de sistema global)
      if (queryOptions.ignoreTenant) {
        return next();
      }

      const activeTenant = queryOptions.tenantId || getTenantId();
      const currentConditions = this.getQuery() || {};

      // Si hay un tenant en contexto y no se especificó ya en la consulta, agregarlo
      if (activeTenant && !currentConditions.tenantId) {
        this.where({ tenantId: activeTenant });
      }

      next();
    });
  });

  // 5. Hook para agregaciones
  schema.pre('aggregate', function (next) {
    const activeTenant = getTenantId();
    const pipeline = this.pipeline();

    // Si hay una opción de ignorar en el pipeline o no hay tenant activo, continuar
    if (!activeTenant) {
      return next();
    }

    // Verificar si el primer stage ya filtra por tenantId
    const firstStage = pipeline[0];
    const hasTenantMatch = firstStage && firstStage.$match && firstStage.$match.tenantId;

    if (!hasTenantMatch) {
      pipeline.unshift({
        $match: {
          tenantId: new mongoose.Types.ObjectId(activeTenant)
        }
      });
    }

    next();
  });
};
