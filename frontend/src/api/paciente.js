import axiosInstance from './axiosInstance';

export const listaPacientes = (campo, valor, extraParams = {}) => {
  const query = new URLSearchParams();
  if (campo && valor) {
    query.append('campo', campo);
    query.append('valor', valor);
  } else if (valor) {
    query.append('campo', 'todos');
    query.append('valor', valor);
  }
  Object.entries(extraParams).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      query.append(k, v);
    }
  });
  const qs = query.toString() ? `?${query.toString()}` : "";
  return axiosInstance.get(`/pacientes${qs}`);
};
export const crearPaciente = (data) => axiosInstance.post('/pacientes', data);
export const actualizarPaciente = (id, data) => axiosInstance.put(`/pacientes/${id}`, data);
export const eliminarPaciente = (id) => axiosInstance.delete(`/pacientes/${id}`);
export const obtenerExpedienteCompleto = (id) => axiosInstance.get(`/pacientes/${id}/historial-completo`);
export const extraerDatosINE = (imageBase64, mimeType) => axiosInstance.post('/pacientes/extraer-ine', { imageBase64, mimeType });
export const procesarQR = (contenidoQR) => axiosInstance.post('/pacientes/procesar-qr', { contenidoQR });
export const consultarCurpOficial = (curp) => axiosInstance.get(`/pacientes/consultar-curp/${curp}`);
export const crearPacientesLote = (pacientes, clienteId) => axiosInstance.post('/pacientes/lote', { pacientes, clienteId });