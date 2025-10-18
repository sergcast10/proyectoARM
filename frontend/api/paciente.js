import axiosInstance from './axiosInstance';

export const listaPacientes = () => axiosInstance.get('/pacientes');
export const crearPaciente = (data) => axiosInstance.post('/pacientes', data);
export const actualizarPaciente = (id, data) => axiosInstance.put(`/pacientes/${id}`, data);
export const eliminarPaciente = (id) => axiosInstance.delete(`/pacientes/${id}`);