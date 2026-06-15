import axiosInstance from './axiosInstance';

export const listaPacientes = (campo, valor) => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/pacientes${params}`);
};
export const crearPaciente = (data) => axiosInstance.post('/pacientes', data);
export const actualizarPaciente = (id, data) => axiosInstance.put(`/pacientes/${id}`, data);
export const eliminarPaciente = (id) => axiosInstance.delete(`/pacientes/${id}`);
export const obtenerExpedienteCompleto = (id) => axiosInstance.get(`/pacientes/${id}/historial-completo`);