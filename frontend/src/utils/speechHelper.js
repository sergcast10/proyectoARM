/**
 * 🎙️ speechHelper.js
 * Utilidad centralizada para síntesis de voz natural y de alta calidad (TTS) en español.
 * Prioriza voces neuronales / naturales de Google, Microsoft Edge/Chrome y filtra marcas de formato (markdown/emojis).
 */

let vocesDisponibles = [];

function cargarVoces() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  vocesDisponibles = window.speechSynthesis.getVoices();
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  cargarVoces();
  window.speechSynthesis.onvoiceschanged = cargarVoces;
}

/**
 * Selecciona la voz en español más natural y clara disponible en el navegador.
 */
export function obtenerMejorVozEspanol() {
  if (vocesDisponibles.length === 0) {
    cargarVoces();
  }

  // Criterios de calidad ordenados de mayor a menor naturalidad
  const prioridades = [
    // 1. Voces neuronales de Edge / Windows (las más humanas y claras)
    v => (v.name.includes('Natural') || v.name.includes('Online')) && (v.lang.startsWith('es') || v.name.includes('Spanish')),
    // 2. Voces de Google Chrome en español
    v => v.name.includes('Google') && (v.lang.startsWith('es') || v.name.includes('Spanish')),
    // 3. Voces de México / Latinoamérica específicas
    v => v.lang === 'es-MX' || v.lang === 'es-US' || v.lang === 'es-419',
    // 4. Voces de España o cualquier otra variante en español
    v => v.lang.startsWith('es') || v.name.toLowerCase().includes('spanish')
  ];

  for (const criterio of prioridades) {
    const encontrada = vocesDisponibles.find(criterio);
    if (encontrada) return encontrada;
  }

  return null;
}

/**
 * Limpia el texto de emojis, asteriscos, markdown y caracteres que causan ruido o dicción robótica.
 */
export function limpiarTextoParaVoz(texto) {
  if (!texto) return '';

  return texto
    // Remover emojis
    .replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, '')
    // Remover markdown (*, _, ~, `, #)
    .replace(/[*_~`#]/g, '')
    // Reemplazar guiones de turnos como "A-001" por "A 001" para mejor pronunciación
    .replace(/([A-Z])-(\d+)/g, '$1 $2')
    // Normalizar espacios múltiples
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Reproduce un texto con la voz más clara y natural posible.
 * @param {string} texto - Texto a reproducir.
 * @param {object} opciones - Configuración de rate, pitch, volumen o callback onEnd.
 */
export function hablarTextoNatural(texto, opciones = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !texto) return;

  const textoLimpio = limpiarTextoParaVoz(texto);
  if (!textoLimpio) return;

  window.speechSynthesis.cancel(); // Cancelar locución anterior para evitar colas

  const utterance = new SpeechSynthesisUtterance(textoLimpio);
  const mejorVoz = obtenerMejorVozEspanol();

  if (mejorVoz) {
    utterance.voice = mejorVoz;
    utterance.lang = mejorVoz.lang;
  } else {
    utterance.lang = 'es-MX';
  }

  // Parámetros acústicos calibrados para máxima claridad humana
  utterance.rate = opciones.rate || 0.98; // Velocidad pausada y nítida
  utterance.pitch = opciones.pitch || 1.0; // Tono natural
  utterance.volume = opciones.volume || 1.0;

  if (opciones.onEnd) {
    utterance.onend = opciones.onEnd;
  }

  window.speechSynthesis.speak(utterance);
}

/**
 * Detiene la reproducción de voz actual.
 */
export function detenerVoz() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
