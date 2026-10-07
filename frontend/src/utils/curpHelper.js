/**
 * 🇲🇽 Helper de CURP y RENAPO (100% Local y Determinista - SIN IA)
 * Extrae y calcula matemáticamente los datos oficiales a partir de los 18 caracteres del CURP.
 */

export const ENTIDADES_FEDERATIVAS = {
  'AS': 'Aguascalientes', 'BC': 'Baja California', 'BS': 'Baja California Sur',
  'CC': 'Campeche', 'CL': 'Coahuila', 'CM': 'Colima', 'CS': 'Chiapas',
  'CH': 'Chihuahua', 'DF': 'Ciudad de México', 'DG': 'Durango', 'GT': 'Guanajuato',
  'GR': 'Guerrero', 'HG': 'Hidalgo', 'JC': 'Jalisco', 'MC': 'Estado de México',
  'MN': 'Michoacán', 'MS': 'Morelos', 'NT': 'Nayarit', 'NL': 'Nuevo León',
  'OC': 'Oaxaca', 'PL': 'Puebla', 'QT': 'Querétaro', 'QR': 'Quintana Roo',
  'SP': 'San Luis Potosí', 'SL': 'Sinaloa', 'SR': 'Sonora', 'TC': 'Tabasco',
  'TS': 'Tamaulipas', 'TL': 'Tlaxcala', 'VZ': 'Veracruz', 'YN': 'Yucatán',
  'ZS': 'Zacatecas', 'NE': 'Nacido en el Extranjero'
};

/**
 * Desglosa y calcula los datos oficiales de un CURP de 18 caracteres.
 */
export function desglosarCURP(curpRaw) {
  if (!curpRaw || typeof curpRaw !== 'string') return null;
  const curp = curpRaw.trim().toUpperCase();

  const regexCURP = /^([A-Z]{4})(\d{2})(\d{2})(\d{2})([HM])([A-Z]{2})([B-DF-HJ-NP-TV-Z]{3})([A-Z0-9]\d)$/;
  const match = curp.match(regexCURP);

  if (!match) return null;

  const anioDig = match[2];
  const mesDig = match[3];
  const diaDig = match[4];
  const sexoChar = match[5];
  const entidadClave = match[6];
  const homoclave = match[7];
  const digitoVerificador = match[8];

  // Cálculo del siglo de nacimiento: Si la posición 17 es letra, nació del 2000 en adelante
  const anioNum = parseInt(anioDig, 10);
  const siglo = isNaN(parseInt(digitoVerificador.charAt(0), 10)) ? '20' : (anioNum > 30 ? '19' : '20');
  const fechaNacimiento = `${siglo}${anioDig}-${mesDig}-${diaDig}`;
  const genero = sexoChar === 'H' ? 'Masculino' : 'Femenino';
  const entidadFederativa = ENTIDADES_FEDERATIVAS[entidadClave] || '';

  return {
    curp,
    fechaNacimiento,
    genero,
    entidadFederativa,
    claveEntidad: entidadClave
  };
}

/**
 * Parsea cualquier texto de Código QR (de INE, SAT, IMSS, Recetas) en 0 ms.
 */
export function parsearTextoQRLocal(texto) {
  if (!texto || typeof texto !== 'string') return null;
  const str = texto.trim();

  // 1. Si es JSON
  if (str.startsWith('{') && str.endsWith('}')) {
    try {
      const parsed = JSON.parse(str);
      if (parsed.curp) {
        const extra = desglosarCURP(parsed.curp) || {};
        return { ...parsed, ...extra };
      }
      return parsed;
    } catch (e) {}
  }

  // 2. Buscar patrón de CURP de 18 caracteres dentro de la cadena
  const matchCURP = str.match(/\b([A-Z]{4})(\d{2})(\d{2})(\d{2})([HM])([A-Z]{2})([B-DF-HJ-NP-TV-Z]{3})([A-Z0-9]\d)\b/i);
  if (matchCURP) {
    const curpEncontrado = matchCURP[0].toUpperCase();
    const datosCURP = desglosarCURP(curpEncontrado);

    let nombre = '';
    let apellidoPaterno = '';
    let apellidoMaterno = '';

    // Si viene delimitado por pipes | o saltos de línea (Formato credenciales / constancias)
    const partes = str.split(/[|\n\r]+/);
    partes.forEach(p => {
      const trimmed = p.trim();
      if (/^nombre[s]?\s*[:=]\s*(.+)/i.test(trimmed)) {
        nombre = trimmed.replace(/^nombre[s]?\s*[:=]\s*/i, '').trim();
      } else if (/^apellido\s*paterno\s*[:=]\s*(.+)/i.test(trimmed)) {
        apellidoPaterno = trimmed.replace(/^apellido\s*paterno\s*[:=]\s*/i, '').trim();
      } else if (/^apellido\s*materno\s*[:=]\s*(.+)/i.test(trimmed)) {
        apellidoMaterno = trimmed.replace(/^apellido\s*materno\s*[:=]\s*/i, '').trim();
      }
    });

    return {
      curp: curpEncontrado,
      nombre,
      apellidoPaterno,
      apellidoMaterno,
      ...datosCURP
    };
  }

  // 3. Formato URL del INE / SAT con parámetros de búsqueda
  if (str.includes('http://') || str.includes('https://')) {
    try {
      const urlObj = new URL(str);
      const params = urlObj.searchParams;
      const curpParam = params.get('curp') || params.get('c') || '';
      if (curpParam) {
        const datosCURP = desglosarCURP(curpParam);
        return {
          curp: curpParam.toUpperCase(),
          nombre: params.get('nombre') || params.get('n') || '',
          ...datosCURP
        };
      }
    } catch (e) {}
  }

  return null;
}
