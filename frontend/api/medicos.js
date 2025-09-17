import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export const listarMedicos = () => axios.get(`${API}/medicos`);
export const crearMedico = (data) => axios.post(`${API}/medicos`, data);
export const actualizarMedico = (id, data) => axios.put(`${API}/medicos/${id}`, data);
export const eliminarMedico = (id) => axios.delete(`${API}/medicos/${id}`);