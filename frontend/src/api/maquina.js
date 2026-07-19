import axiosInstance from './axiosInstance';

/**
 * Extrae datos simulados/reales de una máquina de laboratorio
 * @param {string} tipo - 'hematologia' | 'quimica'
 */
export const extraerDatosMaquina = async (tipo = 'hematologia') => {
  return axiosInstance.get(`/maquina/extraer?tipoMaquina=${tipo}`);
};

/**
 * Importa los parámetros seleccionados a un reporte clínico existente
 * @param {string} idReporte - ID del reporte de laboratorio
 * @param {Array} parametros - Lista de objetos { code, value, unit }
 */
export const importarParametrosReporte = async (idReporte, parametros) => {
  return axiosInstance.post(`/maquina/importar-reporte`, { 
    idReporte, 
    parametrosSeleccionados: parametros 
  });
};
