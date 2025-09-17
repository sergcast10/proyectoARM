import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export const listaFacturas = () => axios.get(`${API}/facturas`);
export const crearFactura = (data) => axios.post(`${API}/facturas`, data);
export const actualizarFactura = (id, data) => axios.put(`${API}/facturas/${id}`, data);
export const eliminarFactura = (id) => axios.delete(`${API}/facturas/${id}`);
export const descargarPDF = (id) => axios.get(`${API}/facturas/${id}/pdf`, { responseType: 'blob' });

export const descargarExcel = (id) => axios.get(`${API}/facturas/${id}/excel`, { responseType: 'blob' });
export const vistaPreviaPDF = (id, tipo = 'pdf', config = {}) =>
  axios.get(`${API}/facturas/vistaprevia/${id}?tipo=${tipo}`, { responseType: 'blob',...config,});
