import axiosInstance from './axiosInstance';

export const listarReportes = (pacienteId = '') => {
  const params = pacienteId ? `?pacienteId=${pacienteId}` : '';
  return axiosInstance.get(`/laboratorio${params}`);
};

export const crearReporte = (data) => {
  return axiosInstance.post('/laboratorio', data);
};

export const obtenerReportePorId = (id) => {
  return axiosInstance.get(`/laboratorio/${id}`);
};

export const actualizarReporte = (id, data) => {
  return axiosInstance.put(`/laboratorio/${id}`, data);
};

export const firmarReporte = (id, formData) => {
  // formData because it might contain files (.key, .cer)
  return axiosInstance.post(`/laboratorio/${id}/firmar`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};
