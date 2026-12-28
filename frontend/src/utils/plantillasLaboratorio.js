// utils/plantillasLaboratorio.js
// Catálogo Maestro de Plantillas Clínicas Estandarizadas LIS y Motor de Sinónimos

export const AREAS_LABORATORIO = [
  'Química Clínica',
  'Hematología',
  'Inmunología y Serología',
  'Urianálisis',
  'Coprología y Parasitología',
  'Coagulación',
  'Endocrinología',
  'Microbiología',
  'Toxicología',
  'Laboratorio General'
];

export const TIPOS_MUESTRA = [
  'Sangre Total (EDTA)',
  'Suero Sanguíneo (Tubo Rojo/Amarillo)',
  'Plasma (Citrato / Heparina)',
  'Orina Espontánea',
  'Orina de 24 Horas',
  'Heces Fecales',
  'Exudado Faríngeo / Hisopado',
  'Líquido Cefalorraquídeo (LCR)',
  'Muestra Biológica General'
];

// Catálogo Maestro de Plantillas Clínicas Estandarizadas LIS
export const PLANTILLAS_MAESTRAS = {
  'BH': {
    codigo: 'BH',
    nombre: 'Biometría Hemática Completa (15 Parámetros)',
    area: 'Hematología',
    tipoMuestra: 'Sangre Total (EDTA)',
    descripcion: 'Contador hematológico automatizado (Línea roja, blanca y plaquetaria)',
    parametros: [
      { nombre: 'Leucocitos Totales', unidad: '10^3/µL', valorReferenciaMin: 4.5, valorReferenciaMax: 11.0, valorReferenciaTexto: '4.5 - 11.0' },
      { nombre: 'Eritrocitos', unidad: '10^6/µL', valorReferenciaMin: 4.2, valorReferenciaMax: 5.8, valorReferenciaTexto: '4.2 - 5.8' },
      { nombre: 'Hemoglobina', unidad: 'g/dL', valorReferenciaMin: 12.0, valorReferenciaMax: 16.5, valorReferenciaTexto: '12.0 - 16.5' },
      { nombre: 'Hematocrito', unidad: '%', valorReferenciaMin: 36.0, valorReferenciaMax: 48.0, valorReferenciaTexto: '36 - 48%' },
      { nombre: 'Volumen Corpuscular Medio (VCM)', unidad: 'fL', valorReferenciaMin: 80.0, valorReferenciaMax: 98.0, valorReferenciaTexto: '80 - 98' },
      { nombre: 'Hemoglobina Corpuscular Media (HCM)', unidad: 'pg', valorReferenciaMin: 27.0, valorReferenciaMax: 33.0, valorReferenciaTexto: '27 - 33' },
      { nombre: 'Conc. Media de Hb (CHCM)', unidad: 'g/dL', valorReferenciaMin: 32.0, valorReferenciaMax: 36.0, valorReferenciaTexto: '32 - 36' },
      { nombre: 'Ancho de Distribución Eritrocitaria (RDW)', unidad: '%', valorReferenciaMin: 11.5, valorReferenciaMax: 14.5, valorReferenciaTexto: '11.5 - 14.5%' },
      { nombre: 'Plaquetas', unidad: '10^3/µL', valorReferenciaMin: 150, valorReferenciaMax: 450, valorReferenciaTexto: '150 - 450' },
      { nombre: 'Volumen Plaquetario Medio (VPM)', unidad: 'fL', valorReferenciaMin: 7.4, valorReferenciaMax: 10.4, valorReferenciaTexto: '7.4 - 10.4' },
      { nombre: 'Neutrófilos %', unidad: '%', valorReferenciaMin: 45.0, valorReferenciaMax: 70.0, valorReferenciaTexto: '45 - 70%' },
      { nombre: 'Linfocitos %', unidad: '%', valorReferenciaMin: 20.0, valorReferenciaMax: 45.0, valorReferenciaTexto: '20 - 45%' },
      { nombre: 'Monocitos %', unidad: '%', valorReferenciaMin: 2.0, valorReferenciaMax: 10.0, valorReferenciaTexto: '2 - 10%' },
      { nombre: 'Eosinófilos %', unidad: '%', valorReferenciaMin: 1.0, valorReferenciaMax: 5.0, valorReferenciaTexto: '1 - 5%' },
      { nombre: 'Basófilos %', unidad: '%', valorReferenciaMin: 0.0, valorReferenciaMax: 2.0, valorReferenciaTexto: '0 - 2%' }
    ]
  },
  'GLU': {
    codigo: 'GLU',
    nombre: 'Glucosa en Ayuno',
    area: 'Química Clínica',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Analizador de Bioquímica Clínica / Espectrofotometría',
    parametros: [
      { nombre: 'Glucosa Sérica', unidad: 'mg/dL', valorReferenciaMin: 70, valorReferenciaMax: 100, valorReferenciaTexto: '70 - 100 mg/dL' }
    ]
  },
  'QS6': {
    codigo: 'QS6',
    nombre: 'Química Sanguínea (6 Elementos)',
    area: 'Química Clínica',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Perfil bioquímico metabólico y renal básico',
    parametros: [
      { nombre: 'Glucosa', unidad: 'mg/dL', valorReferenciaMin: 70, valorReferenciaMax: 100, valorReferenciaTexto: '70 - 100' },
      { nombre: 'Urea', unidad: 'mg/dL', valorReferenciaMin: 15, valorReferenciaMax: 45, valorReferenciaTexto: '15 - 45' },
      { nombre: 'Nitrógeno Ureico (BUN)', unidad: 'mg/dL', valorReferenciaMin: 7, valorReferenciaMax: 20, valorReferenciaTexto: '7 - 20' },
      { nombre: 'Creatinina Sérica', unidad: 'mg/dL', valorReferenciaMin: 0.7, valorReferenciaMax: 1.3, valorReferenciaTexto: '0.7 - 1.3' },
      { nombre: 'Ácido Úrico', unidad: 'mg/dL', valorReferenciaMin: 3.5, valorReferenciaMax: 7.2, valorReferenciaTexto: '3.5 - 7.2' },
      { nombre: 'Colesterol Total', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 200, valorReferenciaTexto: '< 200' },
      { nombre: 'Triglicéridos', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 150, valorReferenciaTexto: '< 150' }
    ]
  },
  'COL': {
    codigo: 'COL',
    nombre: 'Perfil Lipídico / Lípidos Completo',
    area: 'Química Clínica',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Riesgo cardiovascular y fracciones lipídicas',
    parametros: [
      { nombre: 'Colesterol Total', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 200, valorReferenciaTexto: '< 200' },
      { nombre: 'Triglicéridos', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 150, valorReferenciaTexto: '< 150' },
      { nombre: 'HDL Colesterol (Bueno)', unidad: 'mg/dL', valorReferenciaMin: 40, valorReferenciaMax: 60, valorReferenciaTexto: '> 40' },
      { nombre: 'LDL Colesterol (Malo)', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 100, valorReferenciaTexto: '< 100' },
      { nombre: 'VLDL Colesterol', unidad: 'mg/dL', valorReferenciaMin: 5, valorReferenciaMax: 30, valorReferenciaTexto: '5 - 30' },
      { nombre: 'Índice Aterogénico (Col/HDL)', unidad: '', valorReferenciaMin: 0, valorReferenciaMax: 4.5, valorReferenciaTexto: '< 4.5' }
    ]
  },
  'EGO': {
    codigo: 'EGO',
    nombre: 'Examen General de Orina (EGO)',
    area: 'Urianálisis',
    tipoMuestra: 'Orina Espontánea',
    descripcion: 'Físico-químico mediante tiras reactivas y sedimento microscópico',
    parametros: [
      { nombre: 'Aspecto', unidad: '', valorReferenciaMin: null, valorReferenciaMax: null, valorReferenciaTexto: 'Transparente / Límpido' },
      { nombre: 'Color', unidad: '', valorReferenciaMin: null, valorReferenciaMax: null, valorReferenciaTexto: 'Amarillo Paja' },
      { nombre: 'Densidad', unidad: '', valorReferenciaMin: 1.005, valorReferenciaMax: 1.030, valorReferenciaTexto: '1.005 - 1.030' },
      { nombre: 'pH', unidad: '', valorReferenciaMin: 5.0, valorReferenciaMax: 8.0, valorReferenciaTexto: '5.0 - 8.0' },
      { nombre: 'Proteínas', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 0, valorReferenciaTexto: 'Negativo' },
      { nombre: 'Glucosa', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 0, valorReferenciaTexto: 'Negativo' },
      { nombre: 'Cuerpos Cetónicos', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 0, valorReferenciaTexto: 'Negativo' },
      { nombre: 'Bilirrubina', unidad: '', valorReferenciaMin: 0, valorReferenciaMax: 0, valorReferenciaTexto: 'Negativo' },
      { nombre: 'Sangre / Hemoglobina', unidad: '', valorReferenciaMin: 0, valorReferenciaMax: 0, valorReferenciaTexto: 'Negativo' },
      { nombre: 'Leucocitos por Campo', unidad: '/campo', valorReferenciaMin: 0, valorReferenciaMax: 5, valorReferenciaTexto: '0 - 5 por campo' },
      { nombre: 'Eritrocitos por Campo', unidad: '/campo', valorReferenciaMin: 0, valorReferenciaMax: 3, valorReferenciaTexto: '0 - 3 por campo' },
      { nombre: 'Bacterias', unidad: '', valorReferenciaMin: null, valorReferenciaMax: null, valorReferenciaTexto: 'Escasas' }
    ]
  },
  'PFH': {
    codigo: 'PFH',
    nombre: 'Pruebas de Función Hepática (Perfil Hepático)',
    area: 'Enzimología',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Evaluación enzimática, bilirrubinas y síntesis proteica hepática',
    parametros: [
      { nombre: 'Bilirrubina Total', unidad: 'mg/dL', valorReferenciaMin: 0.2, valorReferenciaMax: 1.2, valorReferenciaTexto: '0.2 - 1.2' },
      { nombre: 'Bilirrubina Directa', unidad: 'mg/dL', valorReferenciaMin: 0.0, valorReferenciaMax: 0.3, valorReferenciaTexto: '0.0 - 0.3' },
      { nombre: 'Bilirrubina Indirecta', unidad: 'mg/dL', valorReferenciaMin: 0.2, valorReferenciaMax: 0.9, valorReferenciaTexto: '0.2 - 0.9' },
      { nombre: 'TGO / AST', unidad: 'U/L', valorReferenciaMin: 10, valorReferenciaMax: 40, valorReferenciaTexto: '10 - 40' },
      { nombre: 'TGP / ALT', unidad: 'U/L', valorReferenciaMin: 10, valorReferenciaMax: 45, valorReferenciaTexto: '10 - 45' },
      { nombre: 'Fosfatasa Alcalina (ALP)', unidad: 'U/L', valorReferenciaMin: 40, valorReferenciaMax: 130, valorReferenciaTexto: '40 - 130' },
      { nombre: 'Gamma Glutamil Transferasa (GGT)', unidad: 'U/L', valorReferenciaMin: 8, valorReferenciaMax: 61, valorReferenciaTexto: '8 - 61' },
      { nombre: 'Proteínas Totales', unidad: 'g/dL', valorReferenciaMin: 6.4, valorReferenciaMax: 8.3, valorReferenciaTexto: '6.4 - 8.3' },
      { nombre: 'Albúmina Sérica', unidad: 'g/dL', valorReferenciaMin: 3.5, valorReferenciaMax: 5.0, valorReferenciaTexto: '3.5 - 5.0' },
      { nombre: 'Globulinas', unidad: 'g/dL', valorReferenciaMin: 2.0, valorReferenciaMax: 3.5, valorReferenciaTexto: '2.0 - 3.5' }
    ]
  },
  'TP': {
    codigo: 'TP',
    nombre: 'Tiempos de Coagulación (TP y TTPa)',
    area: 'Coagulación',
    tipoMuestra: 'Plasma (Citrato / Heparina)',
    descripcion: 'Coagulómetro automatizado (Vía extrínseca e intrínseca)',
    parametros: [
      { nombre: 'Tiempo de Protrombina (TP)', unidad: 'segundos', valorReferenciaMin: 11.0, valorReferenciaMax: 14.0, valorReferenciaTexto: '11.0 - 14.0 seg' },
      { nombre: 'Actividad de Protrombina', unidad: '%', valorReferenciaMin: 70.0, valorReferenciaMax: 100.0, valorReferenciaTexto: '70 - 100%' },
      { nombre: 'INR (Razón Internacional Normalizada)', unidad: '', valorReferenciaMin: 0.8, valorReferenciaMax: 1.2, valorReferenciaTexto: '0.8 - 1.2' },
      { nombre: 'Tiempo de Tromboplastina Parcial (TTPa)', unidad: 'segundos', valorReferenciaMin: 25.0, valorReferenciaMax: 38.0, valorReferenciaTexto: '25.0 - 38.0 seg' }
    ]
  },
  'TSH': {
    codigo: 'TSH',
    nombre: 'Perfil Tiroideo (TSH, T3, T4)',
    area: 'Endocrinología',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Inmunoensayo hormonal tiroideo',
    parametros: [
      { nombre: 'TSH (Hormona Tiroestimulante)', unidad: 'µUI/mL', valorReferenciaMin: 0.4, valorReferenciaMax: 4.5, valorReferenciaTexto: '0.4 - 4.5' },
      { nombre: 'T3 Total', unidad: 'ng/dL', valorReferenciaMin: 80, valorReferenciaMax: 200, valorReferenciaTexto: '80 - 200' },
      { nombre: 'T3 Libre', unidad: 'pg/mL', valorReferenciaMin: 2.3, valorReferenciaMax: 4.2, valorReferenciaTexto: '2.3 - 4.2' },
      { nombre: 'T4 Total', unidad: 'µg/dL', valorReferenciaMin: 4.5, valorReferenciaMax: 12.0, valorReferenciaTexto: '4.5 - 12.0' },
      { nombre: 'T4 Libre', unidad: 'ng/dL', valorReferenciaMin: 0.8, valorReferenciaMax: 1.8, valorReferenciaTexto: '0.8 - 1.8' }
    ]
  },
  'HBA1C': {
    codigo: 'HBA1C',
    nombre: 'Hemoglobina Glicosilada (HbA1c)',
    area: 'Hematología',
    tipoMuestra: 'Sangre Total (EDTA)',
    descripcion: 'Control glicémico retrospectivo',
    parametros: [
      { nombre: 'Hemoglobina A1c (HbA1c)', unidad: '%', valorReferenciaMin: 4.0, valorReferenciaMax: 5.6, valorReferenciaTexto: '4.0 - 5.6% (Normal)' },
      { nombre: 'Glucosa Promedio Estimada (eAG)', unidad: 'mg/dL', valorReferenciaMin: 70, valorReferenciaMax: 115, valorReferenciaTexto: '70 - 115' }
    ]
  },
  'ELEC': {
    codigo: 'ELEC',
    nombre: 'Electrolitos Séricos (6 Parámetros)',
    area: 'Electrolitos',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Electrodo selectivo de iones (ISE)',
    parametros: [
      { nombre: 'Sodio (Na)', unidad: 'mEq/L', valorReferenciaMin: 135, valorReferenciaMax: 145, valorReferenciaTexto: '135 - 145' },
      { nombre: 'Potasio (K)', unidad: 'mEq/L', valorReferenciaMin: 3.5, valorReferenciaMax: 5.1, valorReferenciaTexto: '3.5 - 5.1' },
      { nombre: 'Cloro (Cl)', unidad: 'mEq/L', valorReferenciaMin: 98, valorReferenciaMax: 107, valorReferenciaTexto: '98 - 107' },
      { nombre: 'Calcio Total (Ca)', unidad: 'mg/dL', valorReferenciaMin: 8.5, valorReferenciaMax: 10.5, valorReferenciaTexto: '8.5 - 10.5' },
      { nombre: 'Fósforo (P)', unidad: 'mg/dL', valorReferenciaMin: 2.5, valorReferenciaMax: 4.5, valorReferenciaTexto: '2.5 - 4.5' },
      { nombre: 'Magnesio (Mg)', unidad: 'mg/dL', valorReferenciaMin: 1.7, valorReferenciaMax: 2.6, valorReferenciaTexto: '1.7 - 2.6' }
    ]
  },
  'CREA': {
    codigo: 'CREA',
    nombre: 'Perfil Renal / Creatinina y Urea',
    area: 'Química Clínica',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Evaluación de función renal',
    parametros: [
      { nombre: 'Urea Sérica', unidad: 'mg/dL', valorReferenciaMin: 15, valorReferenciaMax: 45, valorReferenciaTexto: '15 - 45' },
      { nombre: 'Nitrógeno Ureico (BUN)', unidad: 'mg/dL', valorReferenciaMin: 7, valorReferenciaMax: 20, valorReferenciaTexto: '7 - 20' },
      { nombre: 'Creatinina Sérica', unidad: 'mg/dL', valorReferenciaMin: 0.7, valorReferenciaMax: 1.3, valorReferenciaTexto: '0.7 - 1.3' },
      { nombre: 'Tasa de Filtración Glomerular Estimada (eGFR)', unidad: 'mL/min/1.73m2', valorReferenciaMin: 90, valorReferenciaMax: 120, valorReferenciaTexto: '> 90' }
    ]
  },
  'HCG': {
    codigo: 'HCG',
    nombre: 'Prueba de Embarazo Cuantitativa (Beta hCG)',
    area: 'Inmunología y Serología',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Determinación cuantitativa de subunidad Beta de hCG',
    parametros: [
      { nombre: 'Fracción Beta hCG Cuantitativa', unidad: 'mUI/mL', valorReferenciaMin: 0, valorReferenciaMax: 5, valorReferenciaTexto: '< 5 (No Embarazo) / > 25 (Positivo)' }
    ]
  }
};

// 🧠 Motor de Búsqueda Inteligente y Sinónimos Clínicos
export function buscarPlantillaInteligente(nombreInput = '', codigoInput = '') {
  const norm = (str) => String(str || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const n = norm(nombreInput);
  const c = norm(codigoInput).toUpperCase();

  // 1. Coincidencia directa por código
  if (c && PLANTILLAS_MAESTRAS[c]) return PLANTILLAS_MAESTRAS[c];

  // 1.1 Si el nombre contiene algún código clave directo (ej: "(BH)", "[EGO]", "- QS6")
  for (const code of Object.keys(PLANTILLAS_MAESTRAS)) {
    const rx = new RegExp(`(^|[^a-zA-Z0-9])${code}([^a-zA-Z0-9]|$)`, 'i');
    if (rx.test(n)) return PLANTILLAS_MAESTRAS[code];
  }

  // 2. Coincidencias inteligentes por palabras clave y sinónimos clínicos
  if (/\b(bh|cbc)\b|hemat|biometr|hemogram|sangre\s*total|edta|linea\s*roja|eritrocit|leucocit|plaquet|\bhb\b|\bhgb\b/i.test(n)) {
    return PLANTILLAS_MAESTRAS['BH'];
  }
  if (/glicosilad|hba1c|a1c|glicad/i.test(n)) {
    return PLANTILLAS_MAESTRAS['HBA1C'];
  }
  if (/glucos|azucar|glicem|ayuno/i.test(n)) {
    return PLANTILLAS_MAESTRAS['GLU'];
  }
  if (/renal|creatinin|filtracion|riñon|urea|bun/i.test(n)) {
    return PLANTILLAS_MAESTRAS['CREA'];
  }
  if (/quimic|qs|metabolic|bioquim/i.test(n)) {
    return PLANTILLAS_MAESTRAS['QS6'];
  }
  if (/lipid|colesterol|trigli|aterogen|perfil\s*lipid/i.test(n)) {
    return PLANTILLAS_MAESTRAS['COL'];
  }
  if (/orin|ego|urianal|sedimento|general\s*de\s*orina/i.test(n)) {
    return PLANTILLAS_MAESTRAS['EGO'];
  }
  if (/hepatic|higad|pfh|bilirrub|tgo|tgp|transaminas|fosfatas|ggt/i.test(n)) {
    return PLANTILLAS_MAESTRAS['PFH'];
  }
  if (/coagul|tiempos|tp|ttpa|protrombin|tromboplast|inr/i.test(n)) {
    return PLANTILLAS_MAESTRAS['TP'];
  }
  if (/tiroid|tsh|t3|t4|hormon/i.test(n)) {
    return PLANTILLAS_MAESTRAS['TSH'];
  }
  if (/electrolit|sodio|potasio|cloro|calcio|magnesio|elec/i.test(n)) {
    return PLANTILLAS_MAESTRAS['ELEC'];
  }
  if (/embaraz|hcg|beta|gravid/i.test(n)) {
    return PLANTILLAS_MAESTRAS['HCG'];
  }

  // 3. Búsqueda flexible por inclusión de nombre
  for (const plant of Object.values(PLANTILLAS_MAESTRAS)) {
    const plantNombreNorm = norm(plant.nombre);
    if (n.includes(plantNombreNorm.slice(0, 6)) || plantNombreNorm.includes(n.slice(0, 6))) {
      return plant;
    }
  }

  return null;
}
