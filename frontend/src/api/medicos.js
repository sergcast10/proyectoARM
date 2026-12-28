import axiosInstance from "./axiosInstance";

export const listarMedicos = (campo, valor) => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/medicos${params}`);
};
export const crearMedico = (data) => axiosInstance.post(`/medicos`, data);
export const actualizarMedico = (id, data) => axiosInstance.put(`/medicos/${id}`, data);
export const eliminarMedico = (id) => axiosInstance.delete(`/medicos/${id}`);
export const vincularEFirmaMedico = (id, formData) => axiosInstance.post(`/medicos/${id}/vincular-efirma`, formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const obtenerEstadoEFirmaMedico = (id) => axiosInstance.get(`/medicos/${id}/estado-efirma`);
export const crearMedicosLote = (medicos) => axiosInstance.post('/medicos/lote', { medicos });

/** 📊 Exportar médicos a Excel */
export const exportarMedicosExcel = (campo = '', valor = '') => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/medicos/export/excel${params}`, {
    responseType: 'blob'
  });
};

/** 📥 Descargar plantilla oficial Excel para médicos */
export const descargarPlantillaMedicos = () => {
  return axiosInstance.get('/medicos/template/excel', {
    responseType: 'blob'
  });
};