import axiosInstance from './axiosInstance';

export const login2FA = async (data) => {
  const res = await axiosInstance.post('/login-2fa', data);
  return res.data;
};

export const obtenerEstado2FA = async () => {
  return await axiosInstance.get('/auth/2fa/estado');
};

export const generarConfiguracion2FA = async () => {
  return await axiosInstance.post('/auth/2fa/generar');
};

export const activar2FA = async (data) => {
  return await axiosInstance.post('/auth/2fa/activar', data);
};

export const desactivar2FA = async (data) => {
  return await axiosInstance.post('/auth/2fa/desactivar', data);
};

export const solicitarCodigoCanal = async (data) => {
  const res = await axiosInstance.post('/auth/2fa/solicitar-canal', data);
  return res.data;
};

