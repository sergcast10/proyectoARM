import axiosInstance from './axiosInstance';

export const recibirResultados = async (data) => {
  return await axiosInstance.post('/resultados/maquina', data);
};

export const listarResultados = async (estado = '', folio = '') => {
  const query = new URLSearchParams();
  if (estado) query.append('estado', estado);
  if (folio) query.append('folio', folio);
  return await axiosInstance.get(`/resultados?${query.toString()}`);
};

export const validarResultado = async (id) => {
  return await axiosInstance.put(`/resultados/${id}/validar`);
};

export const importarHL7 = async (xml) => {
  return await axiosInstance.post('/resultados/hl7', { xml });
};

export const vistaPreviaPDF = async (id) => {
  return await axiosInstance.get(`/resultados/vistaprevia/${id}`, {
    responseType: 'blob'
  });
};
