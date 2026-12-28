// Catálogo Oficial de Entidades Federativas según RENAPO
const ENTIDADES_FEDERATIVAS = {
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

function parsearQRLocal(texto) {
    if (!texto || typeof texto !== 'string') return null;
    const str = texto.trim();

    const resultado = {
        nombre: '',
        apellidoPaterno: '',
        apellidoMaterno: '',
        curp: '',
        fechaNacimiento: '',
        genero: 'Otro',
        entidadFederativa: '',
        direccion: '',
        telefono: ''
    };

    let detectado = false;

    // 1. Detección de CURP mediante Expresión Regular Oficial Mexicana (18 caracteres)
    const matchCURP = str.match(/\b([A-Z]{4})(\d{2})(\d{2})(\d{2})([HM])([A-Z]{2})([B-DF-HJ-NP-TV-Z]{3})([A-Z0-9]\d)\b/i);
    if (matchCURP) {
        detectado = true;
        const curpCompleto = matchCURP[0].toUpperCase();
        resultado.curp = curpCompleto;

        const anio = parseInt(matchCURP[2], 10);
        const mes = matchCURP[3];
        const dia = matchCURP[4];
        const sexoChar = matchCURP[5].toUpperCase();
        const entidadClave = matchCURP[6].toUpperCase();

        const anioFull = anio > 30 ? `19${matchCURP[2]}` : `20${matchCURP[2]}`;
        resultado.fechaNacimiento = `${anioFull}-${mes}-${dia}`;
        resultado.genero = sexoChar === 'H' ? 'Masculino' : sexoChar === 'M' ? 'Femenino' : 'Otro';
        resultado.entidadFederativa = ENTIDADES_FEDERATIVAS[entidadClave] || '';
    }

    // 2. Si viene delimitado por pipes | o saltos de línea (Formatos comunes INE/Cédulas)
    const partesPipe = str.split(/[|\n\r]+/);
    if (partesPipe.length >= 3) {
        partesPipe.forEach(p => {
            const trimmed = p.trim();
            if (/^nombre[s]?\s*[:=]\s*(.+)/i.test(trimmed)) {
                resultado.nombre = trimmed.replace(/^nombre[s]?\s*[:=]\s*/i, '').trim();
                detectado = true;
            } else if (/^apellido\s*paterno\s*[:=]\s*(.+)/i.test(trimmed)) {
                resultado.apellidoPaterno = trimmed.replace(/^apellido\s*paterno\s*[:=]\s*/i, '').trim();
                detectado = true;
            } else if (/^apellido\s*materno\s*[:=]\s*(.+)/i.test(trimmed)) {
                resultado.apellidoMaterno = trimmed.replace(/^apellido\s*materno\s*[:=]\s*/i, '').trim();
                detectado = true;
            } else if (/^curp\s*[:=]\s*(.+)/i.test(trimmed)) {
                resultado.curp = trimmed.replace(/^curp\s*[:=]\s*/i, '').trim().toUpperCase();
                detectado = true;
            }
        });
    }

    // 3. Formato URL del INE / SAT con query params
    if (str.includes('http://') || str.includes('https://')) {
        try {
            const urlObj = new URL(str);
            const params = urlObj.searchParams;
            if (params.get('curp')) {
                resultado.curp = params.get('curp').toUpperCase();
                detectado = true;
            }
            if (params.get('nombre')) {
                resultado.nombre = params.get('nombre').toUpperCase();
                detectado = true;
            }
        } catch (e) {}
    }

    return detectado ? resultado : null;
}

module.exports = { parsearQRLocal, ENTIDADES_FEDERATIVAS };

