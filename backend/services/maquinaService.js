const crypto = require('crypto');

/**
 * Servicio de Simulación e Integración de Maquinaria de Laboratorio
 * Este servicio emula la recepción de datos de analizadores clínicos (Hematología, Bioquímica, etc.)
 */
class MaquinaService {
  /**
   * Simula la extracción de resultados de una máquina específica
   * @param {string} tipoMaquina - 'hematologia' | 'quimica' | 'coagulacion'
   * @returns {Object} Datos crudos extraídos de la máquina
   */
  static simularExtraccion(tipoMaquina) {
    const timestamp = new Date().toISOString();
    const idMaquina = `MACH-${tipoMaquina.substring(0,3).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const catalogos = {
      hematologia: [
        { code: 'WBC', name: 'Leucocitos', value: (Math.random() * 5 + 4).toFixed(2), unit: '10^3/μL', ref: '4.50 - 11.00' },
        { code: 'RBC', name: 'Eritrocitos', value: (Math.random() * 2 + 4).toFixed(2), unit: '10^6/μL', ref: '4.50 - 5.90' },
        { code: 'HGB', name: 'Hemoglobina', value: (Math.random() * 6 + 10).toFixed(1), unit: 'g/dL', ref: '13.0 - 17.5' },
        { code: 'HCT', name: 'Hematocrito', value: (Math.random() * 15 + 30).toFixed(1), unit: '%', ref: '40.0 - 50.0' },
        { code: 'PLT', name: 'Plaquetas', value: Math.floor(Math.random() * 400 + 50), unit: '10^3/μL', ref: '150 - 450' }
      ],
      quimica: [
        { code: 'GLU', name: 'Glucosa', value: Math.floor(Math.random() * 150 + 60), unit: 'mg/dL', ref: '70 - 110' },
        { code: 'UREA', name: 'Urea', value: Math.floor(Math.random() * 30 + 10), unit: 'mg/dL', ref: '10 - 50' },
        { code: 'CREA', name: 'Creatinina', value: (Math.random() * 1.5 + 0.5).toFixed(2), unit: 'mg/dL', ref: '0.70 - 1.30' }
      ]
    };

    const rawData = (catalogos[tipoMaquina] || []).map(p => {
      // Lógica de detección de anormalidades para el simulador
      const [low, high] = p.ref.split(' - ').map(Number);
      const val = parseFloat(p.value);
      const esAnormal = val < low || val > high;
      return { ...p, esAnormal };
    });
    
    return {
      metadata: {
        idMaquina,
        timestamp,
        protocolo: 'HL7-MOCK-v2.5',
        status: 'SUCCESS'
      },
      parametrosExtraidos: rawData
    };
  }

  /**
   * Mapea un parámetro de máquina a la estructura del ReporteLaboratorio
   * @param {string} code - Código de la máquina (ej: HGB)
   * @returns {Object|null} Objeto con path en el modelo y metadata
   */
  static obtenerMapeo(code) {
    const mapa = {
      'HGB': { path: 'biometriaHematica.hemoglobina', label: 'Hemoglobina' },
      'WBC': { path: 'biometriaHematica.leucocitos', label: 'Leucocitos' },
      'RBC': { path: 'biometriaHematica.eritrocitos', label: 'Eritrocitos' },
      'HCT': { path: 'biometriaHematica.hematocrito', label: 'Hematocrito' },
      'PLT': { path: 'biometriaHematica.plaquetas', label: 'Plaquetas' },
      'GLU': { path: 'quimicaSanguinea.glucosa', label: 'Glucosa' },
      'UREA': { path: 'quimicaSanguinea.urea', label: 'Urea' },
      'CREA': { path: 'quimicaSanguinea.creatinina', label: 'Creatinina' }
    };
    return mapa[code] || null;
  }
}

module.exports = MaquinaService;
