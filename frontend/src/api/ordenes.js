import axiosInstance from "./axiosInstance";

/** 🧾 Listar todas las órdenes */
export const listaOrdenes = (campo, valor) => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/ordenes${params}`);
};

/** 🆕 Crear nueva orden */
export const crearOrden = (data) => axiosInstance.post('/ordenes', data);

/** ✏️ Actualizar orden por ID */
export const actualizarOrden = (id, data) => axiosInstance.put(`/ordenes/${id}`, data);

/** 🗑️ Eliminar orden por ID */
export const eliminarOrden = (id) => axiosInstance.delete(`/ordenes/${id}`);

/** 🔍 Filtrar servicios disponibles según cliente, médico e IVA */
export const filtrarServiciosOrdenados = ({ cliente, medico, iva }) => {
  if (!cliente || !medico) {
    console.warn('⛔ Parámetros incompletos para filtrar servicios:', { cliente, medico });
    return Promise.resolve({ data: [] }); // evita llamada vacía
  }

  return axiosInstance.get('/ordenes/filtrar-servicios', {
    params: { cliente, medico, iva }
  });
};