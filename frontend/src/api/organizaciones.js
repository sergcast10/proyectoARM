import axiosInstance from './axiosInstance';

export const getMiOrganizacion = async () => {
  const response = await axiosInstance.get('/organizaciones/mi-clinica');
  return response.data;
};

export const updateMiOrganizacion = async (formData) => {
  const response = await axiosInstance.put('/organizaciones/mi-clinica', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

export const getOrganizaciones = async () => {
  const response = await axiosInstance.get('/organizaciones');
  return response.data;
};

export const createOrganizacion = async (data) => {
  const response = await axiosInstance.post('/organizaciones', data);
  return response.data;
};

export const toggleEstadoOrganizacion = async (id, activo) => {
  const response = await axiosInstance.patch(`/organizaciones/${id}/estado`, { activo });
  return response.data;
};
