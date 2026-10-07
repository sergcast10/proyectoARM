import axiosInstance from './axiosInstance';

export const obtenerTurnosHoy = async () => {
  return await axiosInstance.get('/turnos/hoy');
};

export const obtenerResumenTurnos = async () => {
  return await axiosInstance.get('/turnos/resumen');
};

export const crearTurno = async (data) => {
  return await axiosInstance.post('/turnos', data);
};

export const cambiarEstadoTurno = async (id, estado, consultorio = '') => {
  return await axiosInstance.put(`/turnos/${id}/estado`, { estado, consultorio });
};

// 📱 Funciones para Kiosco / Tabletas
export const activarKiosco = async (pin, nombre) => {
  return await axiosInstance.post('/turnos/kiosco/activar', { pin, nombre });
};

export const verificarKiosco = async (token) => {
  const headers = token ? { 'X-Kiosco-Token': token } : {};
  return await axiosInstance.get('/turnos/kiosco/verificar', { headers });
};

export const listarDispositivosKiosco = async () => {
  return await axiosInstance.get('/turnos/kiosco/dispositivos');
};

export const revocarDispositivoKiosco = async (id) => {
  return await axiosInstance.delete(`/turnos/kiosco/dispositivos/${id}`);
};

export const obtenerPinKiosco = async () => {
  return await axiosInstance.get('/turnos/kiosco/pin');
};

export const actualizarPinKiosco = async (pin) => {
  return await axiosInstance.put('/turnos/kiosco/pin', { pin });
};

