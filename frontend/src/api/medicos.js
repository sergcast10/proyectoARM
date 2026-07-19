import axiosInstance from "./axiosInstance";

export const listarMedicos = (campo, valor) => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/medicos${params}`);
};
export const crearMedico = (data) => axiosInstance.post(`/medicos`, data);
export const actualizarMedico = (id, data) => axiosInstance.put(`/medicos/${id}`, data);
export const eliminarMedico = (id) => axiosInstance.delete(`/medicos/${id}`);