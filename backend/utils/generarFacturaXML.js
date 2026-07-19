/**
 * @file generarFacturaXML.js
 * @description Generador de archivos XML bajo el estándar CFDI 4.0 de México.
 * Este módulo transforma los datos internos de una factura en una estructura XML válida, 
 * incluyendo los esquemas del SAT (Servicio de Administración Tributaria).
 */

const xml2js = require('xml2js');

/**
 * Genera el string XML de un comprobante fiscal CFDI 4.0.
 * @param {Object} factura - Objeto con los datos de la factura (modelo de Mongoose).
 * @param {Object} config - Configuración de la clínica (datos del Emisor).
 * @returns {Promise<string>} - Representación en cadena del archivo XML.
 */
exports.generarFacturaXML = async (factura, config) => {
    // 1️⃣ Configurar el constructor de XML
    const builder = new xml2js.Builder({
        renderOpts: { 'pretty': true, 'indent': '  ', 'newline': '\n' },
        xmldec: { 'version': '1.0', 'encoding': 'UTF-8' }
    });

    /**
     * ESTRUCTURA DEL COMPROBANTE (cfdi:Comprobante)
     * Contiene las reglas base del CFDI 4.0 como namespaces y totales.
     */
    const comprobante = {
        'cfdi:Comprobante': {
            '$': {
                'xmlns:cfdi': 'http://www.sat.gob.mx/cfd/4',
                'xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance',
                'xsi:schemaLocation': 'http://www.sat.gob.mx/cfd/4 http://www.sat.gob.mx/sitio_internet/cfd/4/cfdv40.xsd',
                'Version': '4.0',
                'Serie': factura.serie || 'A',
                'Folio': factura.folio || '000',
                'Fecha': factura.fechaEmision ? new Date(factura.fechaEmision).toISOString().split('.')[0] : new Date().toISOString().split('.')[0],
                'Sello': factura.selloCFDI || '', // Se llena después del timbrado
                'NoCertificado': config.noCertificado || '',
                'Certificado': '', // Base64 del certificado (opcional en simulacro)
                'SubTotal': (factura.subtotal || 0).toFixed(2),
                'Moneda': factura.Moneda || 'MXN',
                'Total': (factura.totalFactura || 0).toFixed(2),
                'TipoDeComprobante': 'I', // I = Ingreso
                'Exportacion': factura.cveExportacion || '01', // 01 = No aplica
                'MetodoPago': factura.metodoPago || 'PUE', // PUE = Pago en una sola exhibición
                'LugarExpedicion': config.lugarExpedicion || '88000'
            },

            /**
             * DATOS DEL EMISOR (cfdi:Emisor)
             * Según CFDI 4.0, la Razón Social DEBE estar en Mayúsculas y sin régimen societario.
             */
            'cfdi:Emisor': {
                '$': {
                    'Rfc': config.rfc || '',
                    'Nombre': (config.razonSocial || config.nombreClinica || '').toUpperCase(),
                    'RegimenFiscal': config.regimenFiscalPredeterminado || '601'
                }
            },

            /**
             * DATOS DEL RECEPTOR (cfdi:Receptor)
             * Es vital que el Código Postal coincida con el registro del SAT del cliente.
             */
            'cfdi:Receptor': {
                '$': {
                    'Rfc': factura.rfc,
                    'Nombre': (factura.Nombre || 'PÚBLICO EN GENERAL').toUpperCase(),
                    'DomicilioFiscalReceptor': factura.CodigoPostal,
                    'RegimenFiscalReceptor': factura.regimenFiscal,
                    'UsoCFDI': factura.usoCFDI
                }
            },

            /**
             * LISTADO DE CONCEPTOS (cfdi:Conceptos)
             * Cada producto o servicio vendido.
             */
            'cfdi:Conceptos': {
                'cfdi:Concepto': (factura.conceptos || []).map(item => ({
                    '$': {
                        'ClaveProdServ': item.claveProdServ || '85121500', 
                        'NoIdentificacion': item.id || '',
                        'Cantidad': (item.cantidad || 1).toFixed(2),
                        'ClaveUnidad': item.claveUnidad || 'E48',
                        'Unidad': 'Unidad de servicio',
                        'Descripcion': item.servicio || '',
                        'ValorUnitario': (item.precioUnitario || 0).toFixed(2),
                        'Importe': (item.total || 0).toFixed(2),
                        'ObjetoImp': item.objetoImp || '02' // 02 = Sí objeto de impuesto
                    },
                    'cfdi:Impuestos': {
                        'cfdi:Traslados': {
                            'cfdi:Traslado': {
                                '$': {
                                    'Base': (item.total || 0).toFixed(2),
                                    'Impuesto': '002', // 002 = IVA
                                    'TipoFactor': 'Tasa',
                                    'TasaOCuota': '0.160000',
                                    'Importe': ((item.total || 0) * 0.16).toFixed(2)
                                }
                            }
                        }
                    }
                }))
            },

            /**
             * RESUMEN DE IMPUESTOS (cfdi:Impuestos)
             * Agrupado por tipo de impuesto trasladado (IVA).
             */
            'cfdi:Impuestos': {
                '$': {
                    'TotalImpuestosTrasladados': (factura.ivaTotal || 0).toFixed(2)
                },
                'cfdi:Traslados': {
                    'cfdi:Traslado': {
                        '$': {
                            'Base': (factura.subtotal || 0).toFixed(2),
                            'Impuesto': '002',
                            'TipoFactor': 'Tasa',
                            'TasaOCuota': '0.160000',
                            'Importe': (factura.ivaTotal || 0).toFixed(2)
                        }
                    }
                }
            }
        }
    };

    /**
     * COMPLEMENTO DE TIMBRADO (TFD)
     * Si la factura ya fue "timbrada" por nuestro motor simulado, 
     * agregamos la información del sello digital del SAT.
     */
    if (factura.timbrada && factura.uuid) {
        comprobante['cfdi:Comprobante']['cfdi:Complemento'] = {
            'tfd:TimbreFiscalDigital': {
                '$': {
                    'xmlns:tfd': 'http://www.sat.gob.mx/TimbreFiscalDigital',
                    'xsi:schemaLocation': 'http://www.sat.gob.mx/TimbreFiscalDigital http://www.sat.gob.mx/sitio_internet/cfd/TimbreFiscalDigital/TimbreFiscalDigitalv11.xsd',
                    'Version': '1.1',
                    'UUID': factura.uuid,
                    'FechaTimbrado': factura.fechaTimbrado ? new Date(factura.fechaTimbrado).toISOString().split('.')[0] : '',
                    'RfcProvCertif': 'SAT970701NN3', // RFC de prueba del SAT
                    'SelloCFDI': factura.selloCFDI || '',
                    'NoCertificadoSAT': config.noCertificadoSAT || '00001000000504204441',
                    'SelloSAT': factura.selloSAT || ''
                }
            }
        };
    }

    // 🏁 Generación final del string XML
    const xml = builder.buildObject(comprobante);
    return xml;
};
