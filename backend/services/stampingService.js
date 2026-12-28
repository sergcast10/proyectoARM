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

  /**
   * Diagnóstico Pre-Vuelo de Factura (Dry-Run / Auditoría Fiscal CFDI 4.0 & Facturapi)
   * Valida la estructura y coherencia fiscal SIN timbrar ni consumir créditos.
   * @param {Object} facturaData - Datos de la factura
   * @param {Object} [emisorConfig] - Configuración opcional de la clínica/emisor
   * @returns {Promise<Object>} Resultado del diagnóstico estructurado
   */
  static async diagnosticar(facturaData, emisorConfig = null) {
    const config = emisorConfig || await Configuracion.findOne() || {};
    
    const checklist = [];
    const advertencias = [];
    let esValido = true;

    // 1. Emisor
    const emisorRFC = config.rfc ? String(config.rfc).trim().toUpperCase() : '';
    const emisorNombre = config.razonSocial ? String(config.razonSocial).trim() : '';
    const emisorCP = config.lugarExpedicion ? String(config.lugarExpedicion).trim() : '';

    if (!emisorRFC || !/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/.test(emisorRFC)) {
      checklist.push({
        modulo: 'Emisor',
        item: 'RFC del Emisor',
        status: 'error',
        mensaje: emisorRFC ? `RFC "${emisorRFC}" tiene formato inválido` : 'Falta RFC del emisor en configuración de clínica'
      });
      esValido = false;
    } else {
      checklist.push({
        modulo: 'Emisor',
        item: 'RFC del Emisor',
        status: 'success',
        mensaje: `RFC ${emisorRFC} válido`
      });
    }

    if (!emisorNombre) {
      checklist.push({
        modulo: 'Emisor',
        item: 'Razón Social Emisor',
        status: 'error',
        mensaje: 'Falta Razón Social del emisor en configuración'
      });
      esValido = false;
    } else if (emisorNombre !== emisorNombre.toUpperCase()) {
      checklist.push({
        modulo: 'Emisor',
        item: 'Razón Social Emisor (Mayúsculas)',
        status: 'error',
        mensaje: `Debe estar en MAYÚSCULAS estrictas (Actual: "${emisorNombre}")`
      });
      esValido = false;
    } else {
      checklist.push({
        modulo: 'Emisor',
        item: 'Razón Social Emisor',
        status: 'success',
        mensaje: `${emisorNombre} (Mayúsculas estrictas)`
      });
    }

    if (!emisorCP || !/^\d{5}$/.test(emisorCP)) {
      checklist.push({
        modulo: 'Emisor',
        item: 'Lugar de Expedición (C.P.)',
        status: 'warning',
        mensaje: emisorCP ? `Código Postal "${emisorCP}" sospechoso (debe ser 5 dígitos)` : 'No se configuró lugar de expedición'
      });
    } else {
      checklist.push({
        modulo: 'Emisor',
        item: 'Lugar de Expedición (C.P.)',
        status: 'success',
        mensaje: `C.P. ${emisorCP} correcto`
      });
    }

    // 2. Receptor (Cliente)
    const receptorRFC = facturaData.rfc ? String(facturaData.rfc).trim().toUpperCase() : '';
    const receptorNombre = facturaData.Nombre ? String(facturaData.Nombre).trim() : '';
    const receptorCP = facturaData.CodigoPostal ? String(facturaData.CodigoPostal).trim() : '';
    const receptorRegimen = facturaData.regimenFiscal ? String(facturaData.regimenFiscal).trim() : '';
    const usoCFDI = facturaData.usoCFDI ? String(facturaData.usoCFDI).trim() : '';

    if (!receptorRFC || !/^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/.test(receptorRFC)) {
      checklist.push({
        modulo: 'Receptor',
        item: 'RFC del Receptor',
        status: 'error',
        mensaje: receptorRFC ? `RFC "${receptorRFC}" inválido (12 car. moral / 13 car. física)` : 'Falta RFC del receptor'
      });
      esValido = false;
    } else {
      checklist.push({
        modulo: 'Receptor',
        item: 'RFC del Receptor',
        status: 'success',
        mensaje: `RFC ${receptorRFC} correcto (${receptorRFC.length === 12 ? 'Persona Moral' : 'Persona Física'})`
      });
    }

    if (!receptorNombre) {
      checklist.push({
        modulo: 'Receptor',
        item: 'Razón Social del Receptor',
        status: 'error',
        mensaje: 'Falta Razón Social del receptor'
      });
      esValido = false;
    } else if (receptorNombre !== receptorNombre.toUpperCase()) {
      checklist.push({
        modulo: 'Receptor',
        item: 'Razón Social Receptor (Mayúsculas)',
        status: 'error',
        mensaje: 'La Razón Social debe estar en MAYÚSCULAS estrictas (SAT CFDI 4.0)'
      });
      esValido = false;
    } else {
      const regRegimenCapital = /\b(S\.?A\.?|S\.? DE R\.?L\.?|S\.?A\.?P\.?I\.?|S\.?C\.?|DE C\.?V\.?)\b/i;
      if (regRegimenCapital.test(receptorNombre)) {
        checklist.push({
          modulo: 'Receptor',
          item: 'Régimen de Capital (CFDI 4.0)',
          status: 'warning',
          mensaje: 'Alerta CFDI 4.0: El SAT rechaza razones sociales con régimen societario (ej. "S.A. DE C.V."). Debe coincidir con la CSF.'
        });
        advertencias.push('La razón social podría contener régimen societario (S.A. DE C.V.), lo cual es rechazado por el SAT en CFDI 4.0.');
      } else {
        checklist.push({
          modulo: 'Receptor',
          item: 'Razón Social del Receptor',
          status: 'success',
          mensaje: `${receptorNombre} (Válido para CFDI 4.0)`
        });
      }
    }

    if (!receptorCP || !/^\d{5}$/.test(receptorCP)) {
      checklist.push({
        modulo: 'Receptor',
        item: 'Código Postal Fiscal Receptor',
        status: 'error',
        mensaje: !receptorCP ? 'Falta Código Postal del receptor' : `Código Postal "${receptorCP}" debe ser de 5 dígitos numéricos`
      });
      esValido = false;
    } else {
      checklist.push({
        modulo: 'Receptor',
        item: 'Código Postal Fiscal Receptor',
        status: 'success',
        mensaje: `C.P. ${receptorCP} válido`
      });
    }

    const REGIMENES_VALIDOS = ['601','603','605','606','608','609','610','611','612','614','615','616','620','621','622','623','624','625','626'];
    if (!receptorRegimen || !REGIMENES_VALIDOS.includes(receptorRegimen)) {
      checklist.push({
        modulo: 'Receptor',
        item: 'Régimen Fiscal',
        status: 'error',
        mensaje: receptorRegimen ? `Régimen "${receptorRegimen}" no está en el catálogo oficial SAT` : 'Falta Régimen Fiscal'
      });
      esValido = false;
    } else {
      checklist.push({
        modulo: 'Receptor',
        item: 'Régimen Fiscal',
        status: 'success',
        mensaje: `Clave ${receptorRegimen} en catálogo SAT`
      });
    }

    if (!usoCFDI) {
      checklist.push({
        modulo: 'Receptor',
        item: 'Uso de CFDI',
        status: 'error',
        mensaje: 'Falta Uso de CFDI'
      });
      esValido = false;
    } else {
      checklist.push({
        modulo: 'Receptor',
        item: 'Uso de CFDI',
        status: 'success',
        mensaje: `Clave ${usoCFDI} asignada`
      });
    }

    // 3. Reglas SAT: Método y Forma de Pago
    const metodoPago = facturaData.metodoPago || 'PUE';
    const formaPago = facturaData.formaPago || '01';

    if (metodoPago === 'PPD' && formaPago !== '99') {
      checklist.push({
        modulo: 'Reglas SAT',
        item: 'Método vs Forma de Pago',
        status: 'error',
        mensaje: 'En método PPD (Pago en parcialidades), la forma de pago debe ser "99 - Por definir"'
      });
      esValido = false;
    } else if (metodoPago === 'PUE' && formaPago === '99') {
      checklist.push({
        modulo: 'Reglas SAT',
        item: 'Método vs Forma de Pago',
        status: 'warning',
        mensaje: 'En método PUE (Pago en una sola exhibición), no se recomienda usar forma "99 - Por definir"'
      });
    } else {
      checklist.push({
        modulo: 'Reglas SAT',
        item: 'Método y Forma de Pago',
        status: 'success',
        mensaje: `Método ${metodoPago} con Forma de Pago ${formaPago} compatible`
      });
    }

    // 4. Conceptos e Impuestos
    const conceptos = Array.isArray(facturaData.conceptos) ? facturaData.conceptos : [];
    if (conceptos.length === 0) {
      checklist.push({
        modulo: 'Conceptos',
        item: 'Conceptos de Factura',
        status: 'error',
        mensaje: 'Debe contener al menos 1 concepto o servicio'
      });
      esValido = false;
    } else {
      let subtotalCalc = 0;
      let ivaCalc = 0;
      let conceptosOk = true;

      conceptos.forEach((c, idx) => {
        const cant = Number(c.cantidad || 0);
        const pu = Number(c.precioUnitario || 0);
        const tasaIva = Number(c.iva !== undefined ? c.iva : 16);
        const claveProd = c.claveProdServ ? String(c.claveProdServ).trim() : '';

        if (cant <= 0 || pu < 0) {
          conceptosOk = false;
        }
        if (!claveProd || !/^\d{8}$/.test(claveProd)) {
          checklist.push({
            modulo: 'Conceptos',
            item: `Clave Prod/Serv Concepto #${idx + 1}`,
            status: 'warning',
            mensaje: `Clave "${claveProd}" no parece ser clave SAT de 8 dígitos (ej. 85121500)`
          });
        }
        const importe = cant * pu;
        subtotalCalc += importe;
        ivaCalc += importe * (tasaIva / 100);
      });

      if (!conceptosOk) {
        checklist.push({
          modulo: 'Conceptos',
          item: 'Cantidades y Precios',
          status: 'error',
          mensaje: 'Hay conceptos con cantidad <= 0 o precio unitario negativo'
        });
        esValido = false;
      } else {
        checklist.push({
          modulo: 'Conceptos',
          item: 'Conceptos de Factura',
          status: 'success',
          mensaje: `${conceptos.length} concepto(s) con estructura válida`
        });
      }

      // 5. Cuadre Matemático
      const totalEsperado = subtotalCalc + ivaCalc;
      const subtotalRegistrado = Number(facturaData.subtotal || 0);
      const ivaRegistrado = Number(facturaData.ivaTotal || 0);
      const totalRegistrado = Number(facturaData.totalFactura || 0);

      const difSubtotal = Math.abs(subtotalCalc - subtotalRegistrado);
      const difTotal = Math.abs(totalEsperado - totalRegistrado);

      if (difSubtotal > 0.05 || difTotal > 0.05) {
        checklist.push({
          modulo: 'Cálculo Matemático',
          item: 'Cuadre de Totales e Impuestos',
          status: 'warning',
          mensaje: `Discrepancia en centavos: Calculado $${totalEsperado.toFixed(2)} vs Registrado $${totalRegistrado.toFixed(2)}`
        });
      } else {
        checklist.push({
          modulo: 'Cálculo Matemático',
          item: 'Cuadre de Totales e Impuestos',
          status: 'success',
          mensaje: `Subtotal $${subtotalRegistrado.toFixed(2)} + IVA $${ivaRegistrado.toFixed(2)} = Total $${totalRegistrado.toFixed(2)} exacto`
        });
      }
    }

    // 6. Payload Oficial Facturapi (Dry-run de compatibilidad)
    const payloadFacturapi = {
      customer: {
        legal_name: receptorNombre,
        tax_id: receptorRFC,
        tax_system: receptorRegimen || '601',
        zip: receptorCP || '00000'
      },
      items: conceptos.map(c => ({
        quantity: Number(c.cantidad || 1),
        product: {
          description: c.servicio || 'Servicio Médico',
          product_key: c.claveProdServ || '85121500',
          price: Number(c.precioUnitario || 0),
          tax_included: false,
          taxes: [{ type: 'IVA', rate: Number(c.iva !== undefined ? c.iva : 16) / 100 }]
        }
      })),
      payment_form: formaPago,
      payment_method: metodoPago,
      use: usoCFDI || 'G03'
    };

    const facturapiConfigurado = !!process.env.FACTURAPI_KEY;
    checklist.push({
      modulo: 'Facturapi API',
      item: 'Estructura Payload JSON',
      status: esValido ? 'success' : 'error',
      mensaje: esValido ? 'Payload compatible con facturapi.invoices.create' : 'Requiere resolver los errores anteriores'
    });

    checklist.push({
      modulo: 'Facturapi API',
      item: 'Credencial FACTURAPI_KEY',
      status: facturapiConfigurado ? 'success' : 'warning',
      mensaje: facturapiConfigurado ? 'Variable configurada en el servidor' : 'No configurada aún en .env (requerida para producción real)'
    });

    return {
      valido: esValido,
      resumen: esValido 
        ? 'Factura lista para timbrado SAT sin inconsistencias detectadas.' 
        : 'Se encontraron observaciones que deben corregirse antes de timbrar.',
      totalPuntos: checklist.length,
      puntosAprobados: checklist.filter(c => c.status === 'success').length,
      puntosErrores: checklist.filter(c => c.status === 'error').length,
      puntosAdvertencias: checklist.filter(c => c.status === 'warning').length,
      advertencias,
      checklist,
      payloadFacturapi
    };
  }
}

module.exports = StampingService;
