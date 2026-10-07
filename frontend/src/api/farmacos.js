import axiosInstance from './axiosInstance';

export const listarFarmacos = async (soloActivos = false) => {
  return await axiosInstance.get(`/farmacos?soloActivos=${soloActivos}`);
};

export const crearFarmaco = async (data) => {
  return await axiosInstance.post('/farmacos', data);
};

export const actualizarFarmaco = async (id, data) => {
  return await axiosInstance.put(`/farmacos/${id}`, data);
};

export const eliminarFarmaco = async (id) => {
  return await axiosInstance.delete(`/farmacos/${id}`);
};

export const obtenerResumenInventario = async () => {
  return await axiosInstance.get('/farmacos/resumen-inventario');
};

export const registrarLoteFarmaco = async (id, data) => {
  return await axiosInstance.post(`/farmacos/${id}/lotes`, data);
};

export const ajustarStockFarmaco = async (id, data) => {
  return await axiosInstance.post(`/farmacos/${id}/ajuste-stock`, data);
};

export const syncFarmacosGlobalesIA = async (accion = 'nuevos') => {
  return await axiosInstance.post('/farmacos/sync-ia', { accion });
};

export const dispensarReceta = async (data) => {
  return await axiosInstance.post('/farmacos/dispensar-receta', data);
};

export const obtenerKardex = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return await axiosInstance.get(`/farmacos/kardex?${query}`);
};

export const obtenerKardexFarmaco = async (farmacoId) => {
  return await axiosInstance.get(`/farmacos/${farmacoId}/kardex`);
};

export const busquedaInteligenteFarmacos = async (termino = '') => {
  return await axiosInstance.get(`/farmacos/busqueda-inteligente?q=${encodeURIComponent(termino)}`);
};

export const localizarFarmacoExterno = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return await axiosInstance.get(`/farmacos/localizar-externo?${query}`);
};


