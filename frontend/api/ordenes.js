import axiosInstance from "./axiosInstance";

export const listaOrdenes = () => axiosInstance.get('/ordenes');
export const crearOrden = (data) => axiosInstance.post('/ordenes', data);
export const actualizarOrden = (id, data) => axiosInstance.put(`/ordenes/${id}`, data);
export const eliminarOrden = (id) => axiosInstance.delete(`/ordenes/${id}`);
export const filtrarServiciosOrdenados = ({ cliente, medico, iva }) =>
  axiosInstance.get('/ordenes/filtrar-servicios', {
    params: { cliente, medico, iva }
  });