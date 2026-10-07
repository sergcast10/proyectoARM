import axiosInstance from '@/api/axiosInstance';

/**
 * 🖨️ Módulo Maestro de Impresión Térmica (Thermal Printer ESC/POS)
 * Soporta:
 * 1. Impresión directa por Red TCP (a través del backend)
 * 2. Impresión por Web Bluetooth (Tabletas / Dispositivos móviles)
 * 3. Impresión por WebUSB
 * 4. Modo Kiosco Navegador Silencioso
 */

// Comandos ESC/POS estándar
const ESC = '\x1B';
const GS = '\x1D';

export const ESC_POS = {
  RESET: `${ESC}@`,
  ALIGN_LEFT: `${ESC}a\x00`,
  ALIGN_CENTER: `${ESC}a\x01`,
  ALIGN_RIGHT: `${ESC}a\x02`,
  BOLD_ON: `${ESC}E\x01`,
  BOLD_OFF: `${ESC}E\x00`,
  DOUBLE_SIZE: `${GS}!\x30`,
  NORMAL_SIZE: `${GS}!\x00`,
  FEED_3: `${ESC}d\x03`,
  CUT: `${GS}V\x41\x03`
};

/**
 * Consulta el estado y modo configurado de la impresora en el backend
 */
export async function getEstadoImpresora() {
  try {
    const res = await axiosInstance.get('/impresora/estado');
    return res.data?.data || { modo: 'navegador', online: true };
  } catch (err) {
    console.warn('No se pudo obtener estado de impresora:', err.message);
    return { modo: 'navegador', online: true, fallback: true };
  }
}

/**
 * Envía un ticket de prueba al backend
 */
export async function testImpresionBackend(configuracion = {}) {
  return axiosInstance.post('/impresora/test', configuracion);
}

/**
 * Genera el payload de texto plano ESC/POS para Bluetooth o USB
 */
export function generarPayloadTicket(turno, clinica = 'LABSYSPRO CLINICAL') {
  const fecha = new Date(turno.createdAt || Date.now()).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  return (
    ESC_POS.RESET +
    ESC_POS.ALIGN_CENTER +
    ESC_POS.BOLD_ON +
    `${clinica.toUpperCase()}\n` +
    ESC_POS.BOLD_OFF +
    `SISTEMA DE TURNOS Y ATENCION\n` +
    `--------------------------------\n` +
    `SU NUMERO DE TURNO ES:\n\n` +
    ESC_POS.DOUBLE_SIZE +
    ESC_POS.BOLD_ON +
    ` ${turno.numero || 'A-01'} \n\n` +
    ESC_POS.NORMAL_SIZE +
    ESC_POS.BOLD_OFF +
    ESC_POS.ALIGN_CENTER +
    `SERVICIO: ${turno.servicio || turno.nombrePaciente || 'GENERAL'}\n` +
    (turno.consultorio ? `AREA: ${turno.consultorio}\n` : '') +
    `--------------------------------\n` +
    `FECHA: ${fecha}\n\n` +
    `Por favor tome asiento.\n` +
    `Sera llamado en pantalla.\n` +
    ESC_POS.FEED_3 +
    ESC_POS.CUT
  );
}

/**
 * Conectar con impresora térmica por Web Bluetooth (Chrome / Edge en Android o PC)
 */
let bluetoothCharacteristic = null;

export async function conectarImpresoraBluetooth() {
  if (!navigator.bluetooth) {
    throw new Error('Web Bluetooth no es soportado por este navegador.');
  }

  try {
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [
        '000018f0-0000-1000-8000-00805f9b34fb',
        '49535343-fe7d-4ae5-8fa9-9fafd205e455',
        '0000e7ff-0000-1000-8000-00805f9b34fb',
        'e7810a71-73ae-499d-8c15-faa9aef0c3f2'
      ]
    });

    const server = await device.gatt.connect();
    const service = await server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb');
    const characteristic = await service.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb');
    bluetoothCharacteristic = characteristic;

    return { success: true, name: device.name, device };
  } catch (error) {
    console.error('Error al conectar impresora Bluetooth:', error);
    if (error.name === 'NotFoundError' && error.message?.includes('globally disabled')) {
      throw new Error('La función de Bluetooth está desactivada en tu navegador. En Chrome/Edge escribe "chrome://flags/#enable-web-bluetooth" y actívala, o utiliza el "Modo Red / IP" o "Modo Navegador".');
    }
    if (error.name === 'SecurityError' || error.message?.includes('blocked')) {
      throw new Error('El permiso de Bluetooth fue bloqueado en este navegador. Permite el acceso a dispositivos Bluetooth en la configuración del sitio.');
    }
    if (error.name === 'NotFoundError') {
      throw new Error('No se seleccionó ninguna impresora Bluetooth o no se encontraron dispositivos cercanos.');
    }
    throw error;
  }
}

/**
 * Enviar impresión directa por Bluetooth
 */
export async function imprimirBluetooth(turno, clinica = 'LABSYSPRO') {
  if (!bluetoothCharacteristic) {
    await conectarImpresoraBluetooth();
  }

  const raw = generarPayloadTicket(turno, clinica);
  const encoder = new TextEncoder();
  const data = encoder.encode(raw);

  // Enviar en fragmentos (chunks de 512 bytes) para evitar desbordar el buffer BLE
  const CHUNK_SIZE = 512;
  for (let i = 0; i < data.length; i += CHUNK_SIZE) {
    const chunk = data.slice(i, i + CHUNK_SIZE);
    await bluetoothCharacteristic.writeValue(chunk);
  }

  return { success: true };
}
