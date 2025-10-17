import axios from 'axios';

const API = "http://localhost:3000/api";

const axiosInstance = axios.create({
  baseURL: API,
  withCredentials: true
});

export const listaPacientes = () => axiosInstance.get('/pacientes');
export const crearPaciente = (data) => axiosInstance.post('/pacientes', data);
export const actualizarPaciente = (id, data) => axiosInstance.put(`/pacientes/${id}`, data);
export const eliminarPaciente = (id) => axiosInstance.delete(`/pacientes/${id}`);