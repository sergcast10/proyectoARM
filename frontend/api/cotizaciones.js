import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export const listarCotizaciones = () => axios.get(`${API}/cotizaciones`);
export const listarCotizacionPorId = (id) => axios.get(`${API}/cotizaciones/${id}`);
// export const buscarCotizaciones = (query) => axios.get(`${API}/cotizaciones/buscar`, { params: query });
 export const listarPacientesPorCliente = (clienteId) => axios.get(`${API}/clientes/${clienteId}/pacientes`);
export const crearCotizacion = (data) => axios.post(`${API}/cotizaciones`, data);
export const actualizarCotizacion = (id, data) => axios.put(`${API}/cotizaciones/${id}`, data);
export const eliminarCotizacion = (id) => axios.delete(`${API}/cotizaciones/${id}`);
export const vistaPreviaPDF = (id) =>
  axios.get(`${API}/cotizaciones/vistaprevia/${id}`, {
    responseType: 'blob',
    headers: {'X-Requested-By': 'CotizacionesFrontend'}
  });

export const descargarPDF = (id) => axios.get(`${API}/cotizaciones/${id}/pdf`, { responseType: 'blob' });