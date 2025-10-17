import axios from 'axios';

const API = "http://localhost:3000/api";
const axiosInstance = axios.create({baseURL: API,withCredentials: true});  

export const listarCotizaciones = () => axiosInstance.get("/cotizaciones");
export const listarCotizacionPorId = (id) => axiosInstance.get(`/cotizaciones/${id}`);
// export const buscarCotizaciones = (query) => axios.get(`${API}/cotizaciones/buscar`, { params: query });
 export const listarPacientesPorCliente = (clienteId) => axiosInstance.get(`/clientes/${clienteId}/pacientes`);
export const crearCotizacion = (data) => axiosInstance.post(`/cotizaciones`, data);
export const actualizarCotizacion = (id, data) => axiosInstance.put(`/cotizaciones/${id}`, data);
export const eliminarCotizacion = (id) => axiosInstance.delete(`/cotizaciones/${id}`);
export const vistaPreviaPDF = (id) => axiosInstance.get(`/cotizaciones/vistaprevia/${id}`, 
  {
    responseType: 'blob',
    headers: {'X-Requested-By': 'CotizacionesFrontend'}
  });

export const descargarPDF = (id) => axiosInstance.get(`/cotizaciones/${id}/pdf`, { responseType: 'blob' });