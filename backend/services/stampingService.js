const crypto = require('crypto');
const Configuracion = require('../models/configuracion');

/**
 * Servicio de Timbrado de Facturas
 * Maneja la lógica de simulación y (en el futuro) conexión con PAC real.
 */
class StampingService {
  /**
   * Timbra una factura (Simulación)
   * @param {Object} facturaData - Datos de la factura
   * @param {string} modo - 'simulacion' o 'produccion'
   * @returns {Promise<Object>} Resultado del timbrado
   */
  static async stamp(facturaData, modo = 'simulacion') {
    const config = await Configuracion.findOne();
    
    if (!config || !config.rfc || !config.razonSocial) {
      return { success: false, error: 'Configuración del emisor incompleta.' };
    }

    const nombreLimpio = config.razonSocial.trim().toUpperCase();
    if (config.razonSocial !== nombreLimpio) {
      return { success: false, error: `La Razón Social del emisor debe estar en MAYÚSCULAS.` };
    }

    const receptorNombre = facturaData.Nombre ? facturaData.Nombre.trim() : '';
    if (receptorNombre && receptorNombre !== receptorNombre.toUpperCase()) {
      return { success: false, error: `La Razón Social del receptor debe estar en MAYÚSCULAS.` };
    }

    const isProductionEnv = process.env.NODE_ENV === 'production';

    // Si piden producción pero no estamos en el contenedor (NODE_ENV=production),
    // caemos a simulación para no interrumpir el flujo en local.
    if (modo === 'produccion' && !isProductionEnv) {
      console.warn(`[TIMBRADO] Se solicitó modo producción, pero el contenedor/ambiente no es de producción. Regresando a simulación.`);
    }

    // Ejecución de producción SOLAMENTE en Docker de producción
    if (modo === 'produccion' && isProductionEnv) {
      try {
        console.log(`[PRODUCCION DOCKER] Iniciando timbrado real para factura ${facturaData.serie}-${facturaData.folio}`);
        
        if (!process.env.FACTURAPI_KEY) {
          throw new Error('La variable de entorno FACTURAPI_KEY no está configurada.');
        }
        
        const Facturapi = require('facturapi').default || require('facturapi');
        const facturapi = new Facturapi(process.env.FACTURAPI_KEY);

        const invoiceData = {
          customer: {
            legal_name: facturaData.Nombre,
            tax_id: facturaData.rfc,
            tax_system: facturaData.regimenFiscal || '601',
            zip: facturaData.CodigoPostal || '00000'
          },
          items: facturaData.conceptos.map(c => ({
            quantity: c.cantidad || 1,
            product: {
              description: c.servicio,
              product_key: c.claveProdServ || '85121500',
              price: c.precioUnitario,
              tax_included: false,
              taxes: [{ type: 'IVA', rate: (c.iva || 16) / 100 }]
            }
          })),
          payment_form: facturaData.formaPago || '01',
          payment_method: facturaData.metodoPago || 'PUE',
          use: facturaData.usoCFDI || 'G03'
        };

        const invoice = await facturapi.invoices.create(invoiceData);

        return {
          success: true,
          uuid: invoice.uuid,
          fechaTimbrado: invoice.created_at,
          selloCFDI: invoice.stamp ? invoice.stamp.stamp : 'N/A',
          selloSAT: invoice.stamp ? invoice.stamp.sat_stamp : 'N/A',
          noCertificadoSAT: invoice.stamp ? invoice.stamp.sat_cert_number : config.noCertificadoSAT || 'N/A',
          emisorNombre: config.razonSocial,
          emisorRfc: config.rfc,
          modoPrueba: false
        };

      } catch (error) {
        console.error('Error al timbrar en producción con Facturapi:', error);
        return { success: false, error: 'Fallo al comunicarse con Facturapi en Producción: ' + (error.message || JSON.stringify(error)) };
      }
    }

    // MODO SIMULACIÓN (Por defecto)
    return {
      success: true,
      uuid: crypto.randomUUID().toUpperCase(),
      fechaTimbrado: new Date(),
      selloCFDI: 'SIMULADO_SELLODIGITAL_' + crypto.randomBytes(32).toString('base64'),
      selloSAT: 'SIMULADO_SELLOSAT_' + crypto.randomBytes(32).toString('base64'),
      noCertificadoSAT: config.noCertificadoSAT || '00001000000504204441',
      emisorNombre: config.razonSocial,
      emisorRfc: config.rfc,
      modoPrueba: true
    };
  }
}

module.exports = StampingService;
