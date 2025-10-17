import axios from 'axios';

const API = "http://localhost:3000/api";
const axiosInstance = axios.create({baseURL: API,withCredentials: true
});
export const listaFacturas = () => axiosInstance.get("/facturas");
export const crearFactura = (data) => axiosInstance.post(`/facturas`, data);
export const actualizarFactura = (id, data) => axiosInstance.put(`/facturas/${id}`, data);
export const eliminarFactura = (id) => axiosInstance.delete(`/facturas/${id}`);
export const descargarPDF = (id) => axiosInstance.get(`/facturas/${id}/pdf`, { responseType: 'blob' });

export const descargarExcel = (id) => axiosInstance.get(`/facturas/${id}/excel`, { responseType: 'blob' });
export const vistaPreviaPDF = (id, tipo = 'pdf', config = {}) =>
  axiosInstance.get(`/facturas/vistaprevia/${id}?tipo=${tipo}`, { responseType: 'blob',...config,});
