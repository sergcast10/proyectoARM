import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export const listaPacientes = () => axios.get(`${API}/pacientes`);
export const crearPaciente = (data) => axios.post(`${API}/pacientes`, data);
export const actualizarPaciente = (id, data) => axios.put(`${API}/pacientes/${id}`, data);
export const eliminarPaciente = (id) => axios.delete(`${API}/pacientes/${id}`);