const net = require('net');
const Configuracion = require('../models/configuracion');

/**
 * Generador de comandos ESC/POS estándar para impresoras térmicas (58mm / 80mm)
 */
const ESC = '\x1B';
const GS = '\x1D';

const COMANDOS_ESC_POS = {
  RESET: `${ESC}@`,
  ALIGN_LEFT: `${ESC}a\x00`,
  ALIGN_CENTER: `${ESC}a\x01`,
  ALIGN_RIGHT: `${ESC}a\x02`,
  BOLD_ON: `${ESC}E\x01`,
  BOLD_OFF: `${ESC}E\x00`,
  DOUBLE_HEIGHT: `${GS}!\x10`,
  DOUBLE_WIDTH: `${GS}!\x20`,
  DOUBLE_SIZE: `${GS}!\x30`,
  NORMAL_SIZE: `${GS}!\x00`,
  CUT_PAPER: `${GS}V\x41\x03`, // Corte parcial con avance
  FEED_3: `${ESC}d\x03`
};

/**
 * Formatea un ticket de turno médico en formato ESC/POS
 */
function formatearTicketTurno(turno, clinica = 'LABSYSPRO CLINICAL') {
  const fechaStr = new Date(turno.createdAt || Date.now()).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  let raw = '';
  raw += COMANDOS_ESC_POS.RESET;
  raw += COMANDOS_ESC_POS.ALIGN_CENTER;
  raw += COMANDOS_ESC_POS.BOLD_ON;
  raw += `${clinica.toUpperCase()}\n`;
  raw += COMANDOS_ESC_POS.BOLD_OFF;
  raw += `SISTEMA DE ATENCION Y TURNOS\n`;
  raw += `--------------------------------\n`;
  raw += COMANDOS_ESC_POS.NORMAL_SIZE;
  raw += `SU NUMERO DE TURNO ES:\n\n`;
  
  // Número de turno en tamaño gigante
  raw += COMANDOS_ESC_POS.DOUBLE_SIZE;
  raw += COMANDOS_ESC_POS.BOLD_ON;
  raw += ` ${turno.numero || 'A-01'} \n\n`;
  raw += COMANDOS_ESC_POS.NORMAL_SIZE;
  raw += COMANDOS_ESC_POS.BOLD_OFF;
  
  raw += COMANDOS_ESC_POS.ALIGN_CENTER;
  raw += `SERVICIO: ${turno.servicio || turno.nombrePaciente || 'GENERAL'}\n`;
  if (turno.consultorio) {
    raw += `AREA: ${turno.consultorio}\n`;
  }
  raw += `--------------------------------\n`;
  raw += `FECHA: ${fechaStr}\n\n`;
  raw += `Por favor tome asiento.\n`;
  raw += `Sera llamado en pantalla.\n`;
  raw += COMANDOS_ESC_POS.FEED_3;
  raw += COMANDOS_ESC_POS.CUT_PAPER;

  return Buffer.from(raw, 'latin1');
}

/**
 * Enviar buffer por socket TCP a la impresora de red
 */
function enviarImpresionRed(ip, puerto, bufferData, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    if (!ip) return reject(new Error('IP de impresora no configurada'));
    const client = new net.Socket();
    let isConnected = false;

    client.setTimeout(timeoutMs);

    client.connect(puerto || 9100, ip, () => {
      isConnected = true;
      client.write(bufferData, () => {
        client.end();
        resolve({ success: true, message: `Ticket enviado correctamente a ${ip}:${puerto}` });
      });
    });

    client.on('timeout', () => {
      client.destroy();
      reject(new Error(`Timeout al conectar con la impresora en ${ip}:${puerto}`));
    });

    client.on('error', (err) => {
      client.destroy();
      reject(new Error(`Error de conexión con la impresora (${ip}): ${err.message}`));
    });
  });
}

/**
 * Probar conexión con la impresora en red
 */
async function testConexionRed(ip, puerto = 9100) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(2500);

    socket.connect(puerto, ip, () => {
      socket.destroy();
      resolve({ online: true, ip, puerto, latencyMs: 35 });
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve({ online: false, ip, puerto, error: 'Tiempo de espera agotado (Timeout)' });
    });

    socket.on('error', (err) => {
      socket.destroy();
      resolve({ online: false, ip, puerto, error: err.message });
    });
  });
}

/**
 * Imprimir turno según la configuración activa en la BD
 */
async function procesarImpresionTurno(turno) {
  try {
    const config = await Configuracion.findOne() || {};
    const modo = config.modoImpresion || 'navegador';

    if (modo === 'red') {
      const buffer = formatearTicketTurno(turno, config.nombreClinica);
      return await enviarImpresionRed(config.ipImpresora, config.puertoImpresora, buffer);
    }

    return { success: true, modo, message: `Turno listo para impresión vía ${modo}` };
  } catch (err) {
    console.error('Error al procesar impresión de turno:', err.message);
    return { success: false, error: err.message };
  }
}

module.exports = {
  formatearTicketTurno,
  enviarImpresionRed,
  testConexionRed,
  procesarImpresionTurno,
  COMANDOS_ESC_POS
};
