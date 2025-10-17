import axios from 'axios';

const API = "http://localhost:3000/api";
const axiosInstance = axios.create({baseURL: API,withCredentials: true});

export const listaClientes = () => axiosInstance.get("/clientes");
export const crearCliente = (data) => axiosInstance.post(`/clientes`, data);
export const actualizarCliente = (id, data) => axiosInstance.put(`/clientes/${id}`, data);
export const eliminarCliente = (id) => axiosInstance.delete(`/clientes/${id}`);

axiosInstance.interceptors.response.use(
  response => response,
  error => {
    console.error('Error en la respuesta Axios:', error.response?.status, error.message);
    // Puedes redirigir o mostrar alertas institucionales aquí
    return Promise.reject(error);
  }
);