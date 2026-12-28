import axiosInstance from './axiosInstance';

export const listarEstudios = async (campo = '', valor = '') => {
  const url = campo && valor 
    ? `/estudios-clinicos?campo=${campo}&valor=${valor}`
    : '/estudios-clinicos';
  return await axiosInstance.get(url);
};

export const crearEstudio = async (estudio) => {
  return await axiosInstance.post('/estudios-clinicos', estudio);
};

export const actualizarEstudio = async (id, estudio) => {
  return await axiosInstance.put(`/estudios-clinicos/${id}`, estudio);
};

export const eliminarEstudio = async (id) => {
  return await axiosInstance.delete(`/estudios-clinicos/${id}`);
};

export const sembrarCatalogoEstudios = async () => {
  return await axiosInstance.post('/estudios-clinicos/sembrar');
};
