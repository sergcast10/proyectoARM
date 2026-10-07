import axiosInstance from './axiosInstance';

export const obtenerConfiguracion = () => axiosInstance.get('/configuracion');

export const actualizarConfiguracion = (datos) => {
  const formData = new FormData();
  
  Object.keys(datos).forEach(key => {
    if (key === 'logo' && datos[key] instanceof File) {
      formData.append('logo', datos[key]);
    } else if (key !== 'logo') {
      formData.append(key, datos[key]);
    }
  });

  return axiosInstance.put('/configuracion', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

export const obtenerConfiguracionTunel = () => axiosInstance.get('/configuracion/tunel');
export const actualizarConfiguracionTunel = (datos) => axiosInstance.post('/configuracion/tunel', datos);
