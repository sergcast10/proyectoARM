import axiosInstance from './axiosInstance';

export const listarRecetas = async () => {
  return await axiosInstance.get('/recetas');
};

export const crearReceta = async (data) => {
  return await axiosInstance.post('/recetas', data);
};

export const descargarRecetaPDF = async (id) => {
  return await axiosInstance.get(`/recetas/${id}/pdf`, { responseType: 'blob' });
};

export const exportarRecetaFHIR = async (id) => {
  return await axiosInstance.get(`/recetas/${id}/fhir`);
};

export const obtenerRecomendacionIA = async (pacienteId, diagnostico) => {
  return await axiosInstance.post('/recetas/recomendar-ia', { pacienteId, diagnostico });
};

export const procesarAudioAmbientalIA = async (textoTranscrito, pacienteId = null) => {
  return await axiosInstance.post('/recetas/analisis-ambiental', { textoTranscrito, pacienteId });
};
