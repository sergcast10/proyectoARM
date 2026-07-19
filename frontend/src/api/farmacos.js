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

export const syncFarmacosGlobalesIA = async () => {
  return await axiosInstance.post('/farmacos/sync-ia');
};
