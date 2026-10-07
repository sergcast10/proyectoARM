// Catálogo Maestro de Estudios Clínicos Estandarizados para LIS / Analizadores
const CATALOGO_MAESTRO_LIS = [
  {
    codigoEstudio: 'BH',
    nombreAnalisis: 'Biometría Hemática Completa (18 Parámetros)',
    area: 'Hematología',
    tipoMuestra: 'Sangre Total (EDTA)',
    descripcion: 'Contador hematológico automatizado (Línea roja, blanca y plaquetaria)',
    precio: 180,
    iva: 16,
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
  {
    codigoEstudio: 'GLU',
    nombreAnalisis: 'Glucosa en Ayuno',
    area: 'Química Clínica',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Analizador de Bioquímica Clínica / Espectrofotometría',
    precio: 90,
    iva: 16,
    parametros: [
      { nombre: 'Glucosa Sérica', unidad: 'mg/dL', valorReferenciaMin: 70, valorReferenciaMax: 100, valorReferenciaTexto: '70 - 100 mg/dL' }
    ]
  },
  {
    codigoEstudio: 'QS6',
    nombreAnalisis: 'Química Sanguínea (6 Elementos)',
    area: 'Química Clínica',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Perfil bioquímico metabólico y renal básico',
    precio: 350,
    iva: 16,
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
  {
    codigoEstudio: 'COL',
    nombreAnalisis: 'Perfil Lipídico / Lípidos Completo',
    area: 'Química Clínica',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Riesgo cardiovascular y fracciones lipídicas',
    precio: 260,
    iva: 16,
    parametros: [
      { nombre: 'Colesterol Total', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 200, valorReferenciaTexto: '< 200' },
      { nombre: 'Triglicéridos', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 150, valorReferenciaTexto: '< 150' },
      { nombre: 'HDL Colesterol (Bueno)', unidad: 'mg/dL', valorReferenciaMin: 40, valorReferenciaMax: 60, valorReferenciaTexto: '> 40' },
      { nombre: 'LDL Colesterol (Malo)', unidad: 'mg/dL', valorReferenciaMin: 0, valorReferenciaMax: 100, valorReferenciaTexto: '< 100' },
      { nombre: 'VLDL Colesterol', unidad: 'mg/dL', valorReferenciaMin: 5, valorReferenciaMax: 30, valorReferenciaTexto: '5 - 30' },
      { nombre: 'Índice Aterogénico (Col/HDL)', unidad: '', valorReferenciaMin: 0, valorReferenciaMax: 4.5, valorReferenciaTexto: '< 4.5' }
    ]
  },
  {
    codigoEstudio: 'EGO',
    nombreAnalisis: 'Examen General de Orina (EGO)',
    area: 'Urianálisis',
    tipoMuestra: 'Orina Espontánea',
    descripcion: 'Físico-químico mediante tiras reactivas y sedimento microscópico',
    precio: 120,
    iva: 16,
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
  {
    codigoEstudio: 'PFH',
    nombreAnalisis: 'Pruebas de Función Hepática (Perfil Hepático)',
    area: 'Enzimología',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Evaluación enzimática, bilirrubinas y síntesis proteica hepática',
    precio: 320,
    iva: 16,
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
  {
    codigoEstudio: 'TP',
    nombreAnalisis: 'Tiempos de Coagulación (TP y TTPa)',
    area: 'Coagulación',
    tipoMuestra: 'Plasma (Citrato / Heparina)',
    descripcion: 'Coagulómetro automatizado (Vía extrínseca e intrínseca)',
    precio: 220,
    iva: 16,
    parametros: [
      { nombre: 'Tiempo de Protrombina (TP)', unidad: 'segundos', valorReferenciaMin: 11.0, valorReferenciaMax: 14.0, valorReferenciaTexto: '11.0 - 14.0 seg' },
      { nombre: 'Actividad de Protrombina', unidad: '%', valorReferenciaMin: 70.0, valorReferenciaMax: 100.0, valorReferenciaTexto: '70 - 100%' },
      { nombre: 'INR (Razón Internacional Normalizada)', unidad: '', valorReferenciaMin: 0.8, valorReferenciaMax: 1.2, valorReferenciaTexto: '0.8 - 1.2' },
      { nombre: 'Tiempo de Tromboplastina Parcial (TTPa)', unidad: 'segundos', valorReferenciaMin: 25.0, valorReferenciaMax: 38.0, valorReferenciaTexto: '25.0 - 38.0 seg' }
    ]
  },
  {
    codigoEstudio: 'TSH',
    nombreAnalisis: 'Perfil Tiroideo (TSH, T3, T4 Libre y Total)',
    area: 'Endocrinología',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Inmunoensayo / Quimioluminiscencia hormonal tiroidea',
    precio: 450,
    iva: 16,
    parametros: [
      { nombre: 'TSH (Hormona Tiroestimulante)', unidad: 'µUI/mL', valorReferenciaMin: 0.4, valorReferenciaMax: 4.5, valorReferenciaTexto: '0.4 - 4.5' },
      { nombre: 'T3 Total', unidad: 'ng/dL', valorReferenciaMin: 80, valorReferenciaMax: 200, valorReferenciaTexto: '80 - 200' },
      { nombre: 'T3 Libre', unidad: 'pg/mL', valorReferenciaMin: 2.3, valorReferenciaMax: 4.2, valorReferenciaTexto: '2.3 - 4.2' },
      { nombre: 'T4 Total', unidad: 'µg/dL', valorReferenciaMin: 4.5, valorReferenciaMax: 12.0, valorReferenciaTexto: '4.5 - 12.0' },
      { nombre: 'T4 Libre', unidad: 'ng/dL', valorReferenciaMin: 0.8, valorReferenciaMax: 1.8, valorReferenciaTexto: '0.8 - 1.8' }
    ]
  },
  {
    codigoEstudio: 'HBA1C',
    nombreAnalisis: 'Hemoglobina Glicosilada (HbA1c)',
    area: 'Hematología',
    tipoMuestra: 'Sangre Total (EDTA)',
    descripcion: 'Control glicémico retrospectivo (HPLC / Inmunoturbidimetría)',
    precio: 280,
    iva: 16,
    parametros: [
      { nombre: 'Hemoglobina A1c (HbA1c)', unidad: '%', valorReferenciaMin: 4.0, valorReferenciaMax: 5.6, valorReferenciaTexto: '4.0 - 5.6% (Normal)' },
      { nombre: 'Glucosa Promedio Estimada (eAG)', unidad: 'mg/dL', valorReferenciaMin: 70, valorReferenciaMax: 115, valorReferenciaTexto: '70 - 115' }
    ]
  },
  {
    codigoEstudio: 'ELEC',
    nombreAnalisis: 'Electrolitos Séricos (6 Parámetros)',
    area: 'Electrolitos',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Electrodo selectivo de iones (ISE)',
    precio: 380,
    iva: 16,
    parametros: [
      { nombre: 'Sodio (Na)', unidad: 'mEq/L', valorReferenciaMin: 135, valorReferenciaMax: 145, valorReferenciaTexto: '135 - 145' },
      { nombre: 'Potasio (K)', unidad: 'mEq/L', valorReferenciaMin: 3.5, valorReferenciaMax: 5.1, valorReferenciaTexto: '3.5 - 5.1' },
      { nombre: 'Cloro (Cl)', unidad: 'mEq/L', valorReferenciaMin: 98, valorReferenciaMax: 107, valorReferenciaTexto: '98 - 107' },
      { nombre: 'Calcio Total (Ca)', unidad: 'mg/dL', valorReferenciaMin: 8.5, valorReferenciaMax: 10.5, valorReferenciaTexto: '8.5 - 10.5' },
      { nombre: 'Fósforo (P)', unidad: 'mg/dL', valorReferenciaMin: 2.5, valorReferenciaMax: 4.5, valorReferenciaTexto: '2.5 - 4.5' },
      { nombre: 'Magnesio (Mg)', unidad: 'mg/dL', valorReferenciaMin: 1.7, valorReferenciaMax: 2.6, valorReferenciaTexto: '1.7 - 2.6' }
    ]
  },
  {
    codigoEstudio: 'CREA',
    nombreAnalisis: 'Perfil Renal / Creatinina y Urea Sérica',
    area: 'Química Clínica',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Evaluación de filtración glomerular y función renal',
    precio: 150,
    iva: 16,
    parametros: [
      { nombre: 'Urea Sérica', unidad: 'mg/dL', valorReferenciaMin: 15, valorReferenciaMax: 45, valorReferenciaTexto: '15 - 45' },
      { nombre: 'Nitrógeno Ureico (BUN)', unidad: 'mg/dL', valorReferenciaMin: 7, valorReferenciaMax: 20, valorReferenciaTexto: '7 - 20' },
      { nombre: 'Creatinina Sérica', unidad: 'mg/dL', valorReferenciaMin: 0.7, valorReferenciaMax: 1.3, valorReferenciaTexto: '0.7 - 1.3' },
      { nombre: 'Tasa de Filtración Glomerular Estimada (eGFR)', unidad: 'mL/min/1.73m2', valorReferenciaMin: 90, valorReferenciaMax: 120, valorReferenciaTexto: '> 90' }
    ]
  },
  {
    codigoEstudio: 'HCG',
    nombreAnalisis: 'Prueba de Embarazo Cuantitativa (Fracción Beta hCG)',
    area: 'Inmunología y Serología',
    tipoMuestra: 'Suero Sanguíneo (Tubo Rojo/Amarillo)',
    descripcion: 'Determinación cuantitativa de subunidad Beta de hCG',
    precio: 200,
    iva: 16,
    parametros: [
      { nombre: 'Fracción Beta hCG Cuantitativa', unidad: 'mUI/mL', valorReferenciaMin: 0, valorReferenciaMax: 5, valorReferenciaTexto: '< 5 (No Embarazo) / > 25 (Positivo)' }
    ]
  }
];

module.exports = {
  CATALOGO_MAESTRO_LIS
};
