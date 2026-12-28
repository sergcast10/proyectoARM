import axiosInstance from "./axiosInstance";

export const listaFacturas = (page = 1, limit = 20, campo, valor) => {
  let url = `/facturas?page=${page}&limit=${limit}`;
  if (campo && valor) url += `&campo=${campo}&valor=${valor}`;
  return axiosInstance.get(url);
};
export const crearFactura = (data) => axiosInstance.post(`/facturas`, data);
export const actualizarFactura = (id, data) => axiosInstance.put(`/facturas/${id}`, data);
export const eliminarFactura = (id) => axiosInstance.delete(`/facturas/${id}`);

export const descargarPDF = (id) => axiosInstance.get(`/facturas/${id}/pdf`, { responseType: 'blob' });

export const descargarExcel = (id) => axiosInstance.get(`/facturas/${id}/excel`, { responseType: 'blob' });
export const vistaPreviaPDF = (id, tipo = 'pdf', config = {}) =>
  axiosInstance.get(`/facturas/vistaprevia/${id}?tipo=${tipo}`, { responseType: 'blob',...config,});

export const timbrarFactura = (id, data = {}) => axiosInstance.post(`/facturas/${id}/timbrar`, data);
export const diagnosticarFactura = (id) => axiosInstance.get(`/facturas/${id}/diagnostico`);
export const diagnosticarPayloadFactura = (data) => axiosInstance.post(`/facturas/diagnostico`, data);
export const cancelarFactura = (id, data = {}) => axiosInstance.post(`/facturas/${id}/cancelar`, data);
export const enviarFacturaPorCorreo = (id, data = {}) => axiosInstance.post(`/facturas/${id}/enviar-correo`, data);
export const enviarFacturaWhatsApp = (id, data = {}) => axiosInstance.post(`/facturas/${id}/enviar-whatsapp`, data);
