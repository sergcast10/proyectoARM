import axiosInstance from "./axiosInstance";

export const listaClientes = (campo, valor) => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/clientes${params}`);
};
export const crearCliente = (data) => axiosInstance.post(`/clientes`, data);
export const actualizarCliente = (id, data) => axiosInstance.put(`/clientes/${id}`, data);
export const eliminarCliente = (id) => axiosInstance.delete(`/clientes/${id}`);

/** 📊 Exportar clientes a Excel */
export const exportarClientesExcel = (campo = '', valor = '') => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/clientes/export/excel${params}`, {
    responseType: 'blob'
  });
};

/** 📥 Descargar plantilla oficial Excel */
export const descargarPlantillaClientes = () => {
  return axiosInstance.get('/clientes/template/excel', {
    responseType: 'blob'
  });
};

axiosInstance.interceptors.response.use(
  response => response,
  error => {
    console.error('Error en la respuesta Axios:', error.response?.status, error.message);
    // Puedes redirigir o mostrar alertas institucionales aquí
    return Promise.reject(error);
  }
);