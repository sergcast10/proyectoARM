import axiosInstance from './axiosInstance';

/**
 * Obtiene el estado actual de la membresía y suscripción de la clínica
 */
export const obtenerEstadoSuscripcion = async (tenantId = '') => {
  const query = tenantId ? `?tenantId=${tenantId}` : '';
  return await axiosInstance.get(`/suscripcion/estado${query}`);
};

/**
 * Renueva o simula el pago de la membresía por N meses
 */
export const simularPagoMembresia = async (datos) => {
  return await axiosInstance.post('/suscripcion/simular-pago', datos);
};

/**
 * Cambia el plan de suscripción (basico, profesional, enterprise)
 */
export const cambiarPlanSuscripcion = async (datos) => {
  return await axiosInstance.put('/suscripcion/cambiar-plan', datos);
};

/**
 * Simula rápidamente cualquiera de los 4 estados para pruebas en vivo (activa, por-vencer, gracia, vencida)
 */
export const simularEstadoPrueba = async (estado) => {
  return await axiosInstance.post('/suscripcion/simular-estado', { estado });
};

