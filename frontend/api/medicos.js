import axiosInstance from "./axiosInstance";

export const listarMedicos = () => axiosInstance.get(`/medicos`);
export const crearMedico = (data) => axiosInstance.post(`/medicos`, data);
export const actualizarMedico = (id, data) => axiosInstance.put(`/medicos/${id}`, data);
export const eliminarMedico = (id) => axiosInstance.delete(`/medicos/${id}`);