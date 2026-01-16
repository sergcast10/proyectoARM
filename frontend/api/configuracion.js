import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true
});

export const obtenerConfiguracion = () => api.get('/configuracion');

export const actualizarConfiguracion = (datos) => {
  const formData = new FormData();
  
  Object.keys(datos).forEach(key => {
    if (key === 'logo' && datos[key] instanceof File) {
      formData.append('logo', datos[key]);
    } else if (key !== 'logo') {
      formData.append(key, datos[key]);
    }
  });

  return api.put('/configuracion', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};
