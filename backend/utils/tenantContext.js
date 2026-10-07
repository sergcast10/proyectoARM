const { AsyncLocalStorage } = require('async_hooks');

const tenantStorage = new AsyncLocalStorage();

/**
 * Ejecuta una función sincrónica o asíncrona dentro del contexto del tenant especificado
 * @param {string|mongoose.Types.ObjectId} tenantId 
 * @param {Function} callback 
 */
function runWithTenant(tenantId, callback) {
  return tenantStorage.run({ tenantId }, callback);
}

/**
 * Obtiene el ID del inquilino (tenantId) activo en la ejecución actual
 * @returns {string|null}
 */
function getTenantId() {
  const store = tenantStorage.getStore();
  return store && store.tenantId ? store.tenantId : null;
}

module.exports = {
  tenantStorage,
  runWithTenant,
  getTenantId
};
