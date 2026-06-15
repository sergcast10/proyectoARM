/**
 * Utilidad clínica para la calculadora de dosis automatizada.
 * Utiliza reglas pediátricas estándar (Regla de Young, Regla de Fried, Regla de Clark)
 * y extrae la proporción líquido/sólido según la presentación del fármaco.
 */

/**
 * Función auxiliar para parsear la concentración (ej. "250mg/5ml", "500mg")
 * Retorna { mg: 250, ml: 5 } (Líquido) o { mg: 500, unidad: 1 } (Sólido)
 */
const parsearPresentacion = (presentacion) => {
  if (!presentacion) return null;
  const str = presentacion.toLowerCase().replace(/\s/g, '');
  
  // Buscar patrón líquido: ej "250mg/5ml" o "125mg/1ml"
  const liquidoMatch = str.match(/([0-9.]+)(mg|g|mcg)\/([0-9.]+)(ml|l)/);
  if (liquidoMatch) {
    let mg = parseFloat(liquidoMatch[1]);
    if (liquidoMatch[2] === 'g') mg *= 1000;
    if (liquidoMatch[2] === 'mcg') mg /= 1000;
    
    let ml = parseFloat(liquidoMatch[3]);
    if (liquidoMatch[4] === 'l') ml *= 1000;
    
    return { mg, ml, tipo: 'liquido' };
  }

  // Buscar patrón sólido: ej "500mg" o "1g"
  const solidoMatch = str.match(/([0-9.]+)(mg|g|mcg)/);
  if (solidoMatch) {
    let mg = parseFloat(solidoMatch[1]);
    if (solidoMatch[2] === 'g') mg *= 1000;
    if (solidoMatch[2] === 'mcg') mg /= 1000;
    return { mg, unidad: 1, tipo: 'solido' };
  }

  return null;
};

/**
 * Calcula la dosis según la edad, peso y presentación usando fórmulas universales.
 * 
 * @param {Object} params
 * @param {number} params.edadAños - Edad del paciente en años (0 si es en meses).
 * @param {number} params.edadMeses - Edad del paciente en meses (0 si es en años).
 * @param {number} params.pesoKg - Peso del paciente en Kg (Opcional, pero muy recomendado en pediatría).
 * @param {number} params.dosisAdultaMg - Dosis habitual de un paciente adulto en mg.
 * @param {string} params.presentacion - Texto descriptivo ej "250 mg / 5 ml", "500mg"
 * @returns {Object} { dosisMg: number, dosisAdministrar: string, advertencia: string }
 */
const calcularDosis = ({ edadAños = 0, edadMeses = 0, pesoKg = 0, dosisAdultaMg, presentacion, esDosisPorKg = false, esDosisDiaria = false, frecuenciaHoras = null }) => {
  if (!dosisAdultaMg) return { error: "Falta la dosis de adulto como base de cálculo." };

  let dosisCalculadaMg = 0;
  let reglaUsada = "";

  // 1. Determinar dosis base en Mg
  const edadTotalMeses = (edadAños * 12) + edadMeses;

  // Si el doctor indicó explícitamente una dosis por Kg (ej. "10 mg por kg" y el paciente pesa 50kg)
  if (esDosisPorKg && pesoKg > 0) {
    dosisCalculadaMg = dosisAdultaMg * pesoKg;
    reglaUsada = `Cálculo Directo por Peso (${dosisAdultaMg} mg/kg x ${pesoKg} kg)`;
  }
  // Si tenemos peso (Regla de Clark que es más exacta pero asume dosis general)
  else if (pesoKg > 0 && edadAños < 18) {
    // Regla de Clark: (Peso (lbs) / 150) * Dosis Adulto. 1 kg = 2.2 lbs -> 70 kg = adulto prom
    dosisCalculadaMg = (pesoKg / 70) * dosisAdultaMg;
    reglaUsada = "Regla de Clark (por peso)";
  } 
  // Si no hay peso pero el niño tiene menos de 1 o 2 años (Regla de Fried)
  else if (edadAños < 1 || edadTotalMeses < 24) {
    // Regla de Fried: (Edad meses / 150) * Dosis Adulto
    dosisCalculadaMg = (edadTotalMeses / 150) * dosisAdultaMg;
    reglaUsada = "Regla de Fried (por meses de edad)";
  }
  // Si es un niño entre 2 y 12 años (Regla de Young)
  else if (edadAños >= 1 && edadAños <= 12) {
    // Regla de Young: (Edad años / (Edad años + 12)) * Dosis Adulta
    dosisCalculadaMg = (edadAños / (edadAños + 12)) * dosisAdultaMg;
    reglaUsada = "Regla de Young (por años de edad)";
  }
  // Si es mayor a 12 años (Dosis adulto)
  else {
    dosisCalculadaMg = dosisAdultaMg;
    reglaUsada = "Dosis Estándar (Adulto >12 años)";
  }

  // 1.5 Si es una dosis diaria total y se va a administrar fraccionada, dividimos según la frecuencia.
  if (esDosisDiaria && frecuenciaHoras && frecuenciaHoras > 0) {
    const tomasAlDia = 24 / frecuenciaHoras;
    dosisCalculadaMg = dosisCalculadaMg / tomasAlDia;
    reglaUsada += ` [Dosis dividida entre ${tomasAlDia} tomas (cada ${frecuenciaHoras} h)]`;
  }

  // 2. Extraer cuánto ml o cuántas tabletas significa esa dosis.
  const infoPresentacion = parsearPresentacion(presentacion);
  let recomendacionAdmin = "";

  if (infoPresentacion) {
    if (infoPresentacion.tipo === 'liquido') {
      // Regla de 3: Si 'infoPresentacion.mg' están en 'infoPresentacion.ml', ¿cuántos ml son 'dosisCalculadaMg'?
      const mlRecomendados = (dosisCalculadaMg * infoPresentacion.ml) / infoPresentacion.mg;
      const gotasRecomendadas = mlRecomendados * 20; // 1 mL = 20 gotas
      recomendacionAdmin = `Administrar ${mlRecomendados.toFixed(1)} ml (Aprox. ${gotasRecomendadas.toFixed(0)} gotas)`;
    } else if (infoPresentacion.tipo === 'solido') {
      const pastillasRecomendadas = dosisCalculadaMg / infoPresentacion.mg;
      // Redondeamos fracciones comunes como 0.5 o 0.25 (un cuarto de pastilla)
      recomendacionAdmin = `Administrar ${pastillasRecomendadas.toFixed(2).replace(/\.00$/, '')} unidades/tabletas`;
    }
  } else {
    recomendacionAdmin = `Requerir información manual. La presentación no fue reconocida automáticamente.`;
  }

  return {
    dosisMg: parseFloat(dosisCalculadaMg.toFixed(2)),
    recomendacionAdministracion: recomendacionAdmin,
    reglaAplicada: reglaUsada,
    advertencia: "Esta es una herramienta auxiliar. El criterio médico profesional prevalece sobre el cálculo."
  };
};

module.exports = {
  parsearPresentacion,
  calcularDosis
};
