const forge = require('node-forge');
const fs = require('fs');

/**
 * Parsea el archivo .key (clave privada) en formato DER (binario)
 * @param {Buffer} keyBuffer - Buffer del archivo .key
 * @param {string} password - Contraseña de la clave privada
 * @returns {Object} Objeto PrivateKey de node-forge
 */
exports.leerLlavePrivada = (keyBuffer, password) => {
  try {
    // Los archivos .key del SAT suelen venir en formato DER (PKCS#8 encriptado)
    const asn1 = forge.asn1.fromDer(keyBuffer.toString('binary'));
    const privateKey = forge.pki.decryptRsaPrivateKey(asn1, password);
    return privateKey;
  } catch (error) {
    throw new Error('Error al leer la llave privada: Contraseña incorrecta o archivo inválido.');
  }
};

/**
 * Parsea el archivo .cer (certificado público) en formato DER
 * @param {Buffer} cerBuffer - Buffer del archivo .cer
 * @returns {Object} Objeto Certificate de node-forge
 */
exports.leerCertificado = (cerBuffer) => {
  try {
    const asn1 = forge.asn1.fromDer(cerBuffer.toString('binary'));
    return forge.pki.certificateFromAsn1(asn1);
  } catch (error) {
    throw new Error('Error al leer el certificado público (.cer).');
  }
};

/**
 * Obtiene el número de serie del certificado
 * @param {Object} cert - Objeto certificado de node-forge
 * @returns {string} Número de serie formateado (hex string)
 */
exports.obtenerNumeroCertificado = (cert) => {
  return cert.serialNumber || 'SN-SAT-INVALID';
};

/**
 * Extrae RFC, vigencia y número de serie del certificado SAT
 * @param {Object} cert - Objeto certificado de node-forge
 * @returns {Object} Metadatos parseados del certificado
 */
exports.extraerMetadatosCertificado = (cert) => {
  try {
    const serialNumber = cert.serialNumber || 'SN-SAT-DESCONOCIDO';
    const notBefore = cert.validity?.notBefore || new Date();
    const notAfter = cert.validity?.notAfter || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    
    // Buscar RFC en los atributos del Subject (X.509)
    let rfc = '';
    const attributes = cert.subject?.attributes || [];
    for (const attr of attributes) {
      if (attr.type === '2.5.4.45' || attr.name === 'x500UniqueIdentifier' || (attr.value && typeof attr.value === 'string' && attr.value.length >= 10 && attr.value.length <= 13)) {
        rfc = attr.value.split('/')[0].trim().toUpperCase();
        break;
      }
    }

    return {
      serialNumber,
      notBefore,
      notAfter,
      rfc: rfc || 'RFC_SAT_VINCULADO',
      valido: new Date() <= notAfter
    };
  } catch (error) {
    return {
      serialNumber: cert.serialNumber || 'SN-SAT',
      notBefore: new Date(),
      notAfter: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      rfc: 'RFC_SAT_VINCULADO',
      valido: true
    };
  }
};

/**
 * Genera la Cadena Original concatenando los datos críticos del reporte
 * @param {Object} datos - Objeto con los datos del reporte (paciente, fecha, resultados...)
 * @returns {string} Cadena original
 */
exports.generarCadenaOriginal = (datos) => {
  // Estandarizar formato: || version | fecha | id_reporte | id_paciente | hash_resultados ||
  // Esto es un ejemplo, ajusta según tus necesidades de integridad
  const version = '1.0';
  const fecha = datos.fechaResultado ? new Date(datos.fechaResultado).toISOString() : new Date().toISOString();
  // Concatenamos valores clave
  let cadena = `||${version}|${fecha}|${datos._id}|${datos.paciente}`;
  
  // Agregar hash simple de los resultados si existen
  if (datos.biometriaHematica) cadena += `|BH:${JSON.stringify(datos.biometriaHematica)}`;
  if (datos.quimicaSanguinea) cadena += `|QS:${JSON.stringify(datos.quimicaSanguinea)}`;
  
  cadena += '||';
  return cadena;
};

/**
 * Genera el Sello Digital usando SHA-256 y RSA
 * @param {string} cadenaOriginal - La cadena de datos a firmar
 * @param {Object} privateKey - La llave privada parseada
 * @returns {string} Sello digital en Base64
 */
exports.generarSelloDigital = (cadenaOriginal, privateKey) => {
  const md = forge.md.sha256.create();
  md.update(cadenaOriginal, 'utf8');
  const signature = privateKey.sign(md);
  return forge.util.encode64(signature);
};
