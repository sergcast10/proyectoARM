import axiosInstance from './axiosInstance';

export const listarCitas = async () => {
  return await axiosInstance.get('/citas');
};

export const obtenerCitasHoy = async () => {
  return await axiosInstance.get('/citas/hoy');
};

export const crearCita = async (data) => {
  return await axiosInstance.post('/citas', data);
};

export const cambiarEstadoCita = async (id, estado, observaciones = '') => {
  return await axiosInstance.put(`/citas/${id}/estado`, { estado, observaciones });
};

export const reprogramarCita = async (id, fechaHora, observaciones = '') => {
  return await axiosInstance.put(`/citas/${id}/reprogramar`, { fechaHora, observaciones });
};

export const obtenerHistorialMedico = async (medicoId = '') => {
  const url = medicoId ? `/citas/medico/${medicoId}/historial` : '/citas/medico/historial';
  return await axiosInstance.get(url);
};

export const enviarAgendaDoctorWhatsApp = async (medicoId = '') => {
  const url = medicoId ? `/citas/medico/${medicoId}/agenda-whatsapp` : '/citas/agenda-whatsapp';
  return await axiosInstance.post(url);
};

export const reenviarWhatsAppCita = async (citaId) => {
  return await axiosInstance.post(`/citas/${citaId}/notificar-whatsapp`);
};

export const notificarImprevistoWhatsApp = async (medicoId, data) => {
  const url = medicoId ? `/citas/medico/${medicoId}/imprevisto-whatsapp` : '/citas/imprevisto-whatsapp';
  return await axiosInstance.post(url, data);
};


