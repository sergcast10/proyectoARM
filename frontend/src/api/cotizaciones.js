import axiosInstance from "./axiosInstance";
export const listarCotizaciones = (campo, valor) => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/cotizaciones${params}`);
};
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
export const descargarExcel = (id) => axiosInstance.get(`/cotizaciones/${id}/excel`, { responseType: 'blob' });
export const enviarCotizacionPorCorreo = (id, data = {}) => axiosInstance.post(`/cotizaciones/${id}/enviar-correo`, data);
export const enviarCotizacionWhatsApp = (id, data = {}) => axiosInstance.post(`/cotizaciones/${id}/enviar-whatsapp`, data);
export const cambiarValidacionCotizacion = (id, validada = true) => axiosInstance.patch(`/cotizaciones/${id}/validar`, { validada });
export const obtenerAuditoriaCotizacion = (id) => axiosInstance.get(`/cotizaciones/${id}/auditoria`);
export const cancelarCotizacion = (id, motivo) => axiosInstance.post(`/cotizaciones/${id}/cancelar`, { motivo });
export const obtenerResumenAuditoria = () => axiosInstance.get(`/cotizaciones/auditoria/resumen`);