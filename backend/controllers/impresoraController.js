const Organizacion = require('../models/Organizacion');
const Configuracion = require('../models/configuracion');
const { testConexionRed, enviarImpresionRed, formatearTicketTurno } = require('../services/impresoraService');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

/**
 * 🖨️ Diagnóstico de estado de la impresora (scoped por Tenant)
 */
exports.getEstadoImpresora = catchAsync(async (req, res) => {
  let org = null;
  if (req.tenantId) {
    org = await Organizacion.findById(req.tenantId);
  }
  const fallback = await Configuracion.findOne() || {};

  const modo = org?.modoImpresion || fallback.modoImpresion || 'navegador';
  const ipImpresora = org?.ipImpresora || fallback.ipImpresora;
  const puertoImpresora = org?.puertoImpresora || fallback.puertoImpresora || 9100;
  const anchoPapel = org?.anchoPapel || fallback.anchoPapel || '80mm';
  const autoImprimirKiosco = org?.autoImprimirKiosco !== undefined ? org.autoImprimirKiosco : (fallback.autoImprimirKiosco !== false);
  const nombreDispositivoBT = org?.nombreDispositivoBT || fallback.nombreDispositivoBT || 'Impresora Termica';

  let estadoRed = null;
  if (modo === 'red' && ipImpresora) {
    estadoRed = await testConexionRed(ipImpresora, puertoImpresora);
  }

  res.json({
    status: 'success',
    data: {
      modo,
      ipImpresora,
      puertoImpresora,
      anchoPapel,
      autoImprimirKiosco,
      nombreDispositivoBT,
      online: modo === 'red' ? (estadoRed?.online ?? false) : true,
      diagnosticoRed: estadoRed
    }
  });
});

/**
 * 🧪 Test de impresión de ticket de prueba
 */
exports.testImpresion = catchAsync(async (req, res, next) => {
  const { modo, ip, puerto } = req.body;

  let org = null;
  if (req.tenantId) {
    org = await Organizacion.findById(req.tenantId);
  }
  const fallback = await Configuracion.findOne() || {};

  const modoActivo = modo || org?.modoImpresion || fallback.modoImpresion || 'navegador';
  const ipActiva = ip || org?.ipImpresora || fallback.ipImpresora;
  const puertoActivo = puerto || org?.puertoImpresora || fallback.puertoImpresora || 9100;
  const nombreClinica = org?.nombre || fallback.nombreClinica || 'Clínica & Laboratorio';

  const turnoPrueba = {
    numero: 'TEST-01',
    servicio: 'PRUEBA DE CONEXIÓN',
    consultorio: 'KIOSCO CENTRAL',
    createdAt: new Date()
  };

  if (modoActivo === 'red') {
    try {
      const buffer = formatearTicketTurno(turnoPrueba, nombreClinica);
      const resultado = await enviarImpresionRed(ipActiva, puertoActivo, buffer);
      return res.json({
        status: 'success',
        message: 'Ticket de prueba enviado exitosamente a la impresora de red',
        data: resultado
      });
    } catch (err) {
      return next(new AppError(`No se pudo imprimir por red: ${err.message}`, 500));
    }
  }

  res.json({
    status: 'success',
    message: `Modo ${modoActivo} listo. El frontend procesará la impresión localmente.`,
    data: {
      modo: modoActivo,
      turno: turnoPrueba
    }
  });
});
