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

/** 🔍 Filtrar servicios disponibles según cliente (opcional), médico e IVA */
export const filtrarServiciosOrdenados = ({ cliente = '', medico, iva }, config = {}) => {
  if (!medico || String(medico).trim() === '') {
    console.warn('⛔ Parámetro médico requerido para filtrar servicios:', { cliente, medico });
    return Promise.resolve({ data: [] });
  }

  return axiosInstance.get('/ordenes/filtrar-servicios', {
    params: { 
      cliente: cliente || '', 
      medico, 
      iva 
    },
    ...config
  });
};

/** 🔬 Obtener resultados clínicos/HL7 de la orden */
export const obtenerResultadosOrden = (id) => axiosInstance.get(`/ordenes/${id}/resultados`);

/** ✍️ Guardar o validar resultados clínicos desde la orden */
export const guardarResultadosOrden = (id, data) => axiosInstance.post(`/ordenes/${id}/resultados`, data);

/** 🔄 Actualizar estado de la orden */
export const actualizarEstadoOrden = (id, estado) => axiosInstance.patch(`/ordenes/${id}/estado`, { estado });

/** 📊 Exportar órdenes a Excel */
export const exportarOrdenesExcel = (campo = '', valor = '', tipo = '') => {
  const query = new URLSearchParams();
  if (campo && valor) {
    query.append('campo', campo);
    query.append('valor', valor);
  }
  if (tipo && tipo !== 'todos') {
    query.append('tipo', tipo);
  }
  const qs = query.toString() ? `?${query.toString()}` : '';
  return axiosInstance.get(`/ordenes/export/excel${qs}`, {
    responseType: 'blob'
  });
};

/** 📥 Descargar plantilla oficial Excel para órdenes */
export const descargarPlantillaOrdenes = () => {
  return axiosInstance.get('/ordenes/template/excel', {
    responseType: 'blob'
  });
};