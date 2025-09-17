import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export const listaClientes = () => axios.get(`${API}/clientes`);
export const crearCliente = (data) => axios.post(`${API}/clientes`, data);
export const actualizarCliente = (id, data) => axios.put(`${API}/clientes/${id}`, data);
export const eliminarCliente = (id) => axios.delete(`${API}/clientes/${id}`);