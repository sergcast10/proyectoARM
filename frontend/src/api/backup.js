import axiosInstance from './axiosInstance';

/**
 * 📊 Obtener estadísticas de la base de datos (colecciones y recuento)
 */
export const obtenerEstadisticasBD = () => axiosInstance.get('/backup/stats');

/**
 * 📜 Obtener listado de backups guardados en el servidor
 */
export const listarBackups = () => axiosInstance.get('/backup/list');

/**
 * 💾 Crear un nuevo backup en el servidor
 */
export const crearBackup = (datos = {}) => axiosInstance.post('/backup/create', datos);

/**
 * 📥 Descargar archivo de backup por nombre
 */
export const descargarBackup = async (filename) => {
  const response = await axiosInstance.get(`/backup/download/${filename}`, {
    responseType: 'blob'
  });
  
  // Crear enlace temporal de descarga en el navegador
  const blob = new Blob([response.data], { type: 'application/json' });
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
  return true;
};

/**
 * 🔄 Restaurar base de datos
 * @param {FormData|Object} payload - Puede ser FormData con 'backupFile' o { filename, modo }
 */
export const restaurarBackup = (payload, isFormData = false) => {
  if (isFormData) {
    return axiosInstance.post('/backup/restore', payload, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
  return axiosInstance.post('/backup/restore', payload);
};

/**
 * 🗑️ Eliminar backup del servidor
 */
export const eliminarBackup = (filename) => axiosInstance.delete(`/backup/${filename}`);
