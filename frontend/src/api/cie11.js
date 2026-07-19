import axiosInstance from './axiosInstance';

export const buscarEnfermedades = async (query) => {
  return await axiosInstance.get(`/cie11/buscar?query=${query}`);
};

export const crearCIE11 = async (data) => {
  return await axiosInstance.post('/cie11', data);
};
