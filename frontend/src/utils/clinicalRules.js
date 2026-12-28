/**
 * clinicalRules.js
 * Reglas clínicas, detección de interacciones farmacológicas y contraindicaciones por alergias.
 */

/**
 * Calcula la edad exacta formateada en años o meses según la fecha de nacimiento.
 * @param {string|Date} fechaNacimiento 
 * @returns {string|null}
 */
export const calcularEdad = (fechaNacimiento) => {
  if (!fechaNacimiento) return null;
  const nacimiento = new Date(fechaNacimiento);
  if (isNaN(nacimiento.getTime())) return null;
  const hoy = new Date();
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const m = hoy.getMonth() - nacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad--;
  }
  return edad > 0 ? `${edad} años` : 'Menor de 1 año';
};

/**
 * Detecta si el medicamento prescrito coincide con el historial de alergias del paciente.
 * @param {string} medNombre - Nombre del fármaco
 * @param {string} alergiasStr - Cadena de alergias del paciente
 * @returns {boolean}
 */
export const verificarAlertaAlergia = (medNombre, alergiasStr) => {
  if (!medNombre || !alergiasStr) return false;
  const m = medNombre.toLowerCase();
  const a = alergiasStr.toLowerCase();
  
  const penicilinas = ['penicilina', 'amoxicilina', 'ampicilina', 'cefalexina', 'ceftriaxona', 'clavulánico', 'clavulanico'];
  const aines = ['ibuprofeno', 'aspirina', 'naproxeno', 'ketorolaco', 'diclofenaco', 'meloxicam', 'aines', 'acido acetilsalicilico'];
  const sulfas = ['sulfametoxazol', 'trimetoprim', 'sulfa', 'sulfas'];

  if (a.includes('penicil') && penicilinas.some(p => m.includes(p))) return true;
  if ((a.includes('aine') || a.includes('aspirina') || a.includes('ibuprofeno')) && aines.some(p => m.includes(p))) return true;
  if (a.includes('sulfa') && sulfas.some(p => m.includes(p))) return true;

  const palabrasAlergia = a.split(/[,;\s]+/).filter(w => w.length > 3);
  return palabrasAlergia.some(p => m.includes(p));
};

/**
 * Analiza una lista de medicamentos recetados y detecta interacciones potencialmente peligrosas.
 * @param {Array<{nombre: string}>} listaMeds - Medicamentos incluidos en la receta
 * @returns {Array<{farmacoA: string, farmacoB: string, gravedad: string, mensaje: string}>}
 */
export const detectarInteraccionesReceta = (listaMeds) => {
  if (!Array.isArray(listaMeds) || listaMeds.length < 2) return [];
  const alertas = [];

  const aines = ['ibuprofeno', 'ketorolaco', 'diclofenaco', 'naproxeno', 'meloxicam', 'aspirina', 'ácido acetilsalicílico', 'indometacina', 'celecoxib', 'piroxicam'];
  const anticoagulantes = ['warfarina', 'acenocumarol', 'rivaroxaban', 'apixaban', 'dabigatran', 'enoxaparina', 'heparina', 'clopidogrel'];
  const ieca_ara2 = ['enalapril', 'captopril', 'losartan', 'losartán', 'valsartan', 'valsartán', 'lisinopril', 'telmisartan'];
  const ahorradores_k = ['espironolactona', 'amilorida', 'eplerenona'];
  const serotoninergicos = ['fluoxetina', 'sertralina', 'escitalopram', 'paroxetina', 'duloxetina', 'venlafaxina'];
  const opioides = ['tramadol', 'codeina', 'codeína', 'morfina', 'buprenorfina'];

  const ainesDetectados = listaMeds.filter(m => aines.some(a => (m.nombre || '').toLowerCase().includes(a)));
  if (ainesDetectados.length >= 2) {
    alertas.push({
      farmacoA: ainesDetectados[0].nombre,
      farmacoB: ainesDetectados[1].nombre,
      gravedad: 'alta',
      mensaje: `Duplicidad de AINEs (${ainesDetectados[0].nombre} + ${ainesDetectados[1].nombre}). No incrementa la analgesia y multiplica el riesgo de hemorragia digestiva y daño renal agudo.`
    });
  }

  const antiCoag = listaMeds.find(m => anticoagulantes.some(a => (m.nombre || '').toLowerCase().includes(a)));
  const aine = listaMeds.find(m => aines.some(a => (m.nombre || '').toLowerCase().includes(a)));
  if (antiCoag && aine) {
    alertas.push({
      farmacoA: antiCoag.nombre,
      farmacoB: aine.nombre,
      gravedad: 'critica',
      mensaje: `Interacción Crítica: Combinación de anticoagulante (${antiCoag.nombre}) con AINE (${aine.nombre}). Elevado riesgo de sangrado severo.`
    });
  }

  const isrs = listaMeds.find(m => serotoninergicos.some(a => (m.nombre || '').toLowerCase().includes(a)));
  const opio = listaMeds.find(m => opioides.some(a => (m.nombre || '').toLowerCase().includes(a)));
  if (isrs && opio) {
    alertas.push({
      farmacoA: isrs.nombre,
      farmacoB: opio.nombre,
      gravedad: 'alta',
      mensaje: `Riesgo de Síndrome Serotoninérgico por coadministración de ${isrs.nombre} con ${opio.nombre}.`
    });
  }

  const ieca = listaMeds.find(m => ieca_ara2.some(a => (m.nombre || '').toLowerCase().includes(a)));
  const espiro = listaMeds.find(m => ahorradores_k.some(a => (m.nombre || '').toLowerCase().includes(a)));
  if (ieca && espiro) {
    alertas.push({
      farmacoA: ieca.nombre,
      farmacoB: espiro.nombre,
      gravedad: 'moderada',
      mensaje: `Riesgo de hiperpotasemia severa entre ${ieca.nombre} y ${espiro.nombre}. Monitorear niveles de potasio y función renal.`
    });
  }

  return alertas;
};

