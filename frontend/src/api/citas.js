import axiosInstance from './axiosInstance';

export const listarCitas = async () => {
  return await axiosInstance.get('/citas');
};

export const crearCita = async (data) => {
  return await axiosInstance.post('/citas', data);
};

export const cambiarEstadoCita = async (id, estado, observaciones = '') => {
  return await axiosInstance.put(`/citas/${id}/estado`, { estado, observaciones });
};
