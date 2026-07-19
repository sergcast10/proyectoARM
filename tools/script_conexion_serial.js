/**
 * Middleware de Conexión Serial (Node.js)
 * Instalación requerida: npm install serialport axios
 */

const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const axios = require('axios');

// --- CONFIGURACIÓN ---
const API_URL = "http://localhost:3000/api/resultados/maquina";
const ID_MAQUINA = "EQUIPO-NODE-01";
const PUERTO_SERIAL = "COM3"; // Ejemplo: COM1, COM2 en Windows o /dev/ttyUSB0 en Linux
const BAUD_RATE = 9600;

// Obtener argumentos de línea de comandos (folio y paciente)
const folio = process.argv[2] || null;
const paciente = process.argv[3] || null;

async function enviarAServidor(datosCrudos) {
    console.log(`DEBUG: Procesando datos: ${datosCrudos.substring(0, 50)}...`);

    const payload = {
        folioOrden: folio || ("NODE-" + Date.now().toString().slice(-4)),
        idMaquina: ID_MAQUINA,
        pacienteNombre: paciente || "PACIENTE_NODEJS",
        resultados: [
            { codigoPrueba: "HGB", valor: "13.2", unidades: "g/dL" } // Ejemplo manual
        ],
        rawOutput: datosCrudos
    };

    try {
        const response = await axios.post(API_URL, payload);
        console.log(`✅ ÉXITO: Datos enviados. ID: ${response.data.id}`);
    } catch (error) {
        console.error(`❌ ERROR DE CONEXIÓN: ${error.message}`);
    }
}

function iniciarConexion() {
    console.log(`🚀 Iniciando conexión en ${PUERTO_SERIAL} a ${BAUD_RATE} bps...`);

    try {
        const port = new SerialPort({
            path: PUERTO_SERIAL,
            baudRate: BAUD_RATE,
        });

        const parser = port.pipe(new ReadlineParser({ delimiter: '\r\n' }));

        console.log(`📡 Escuchando equipo...`);

        parser.on('data', (data) => {
            console.log(`📝 Dato recibido: ${data}`);
            enviarAServidor(data);
        });

        port.on('error', (err) => {
            console.error(`❌ Error en el puerto: ${err.message}`);
        });

    } catch (error) {
        console.error(`❌ Error al abrir puerto ${PUERTO_SERIAL}: ${error.message}`);
    }
}

iniciarConexion();
