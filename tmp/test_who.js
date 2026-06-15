const path = require('path');
const dotenv = require('dotenv');

// Cargar el env desde la misma ruta que el backend
const envPath = path.resolve('backend/.env.development');
dotenv.config({ path: envPath });

console.log('--- TEST WHO SERVICE ---');
console.log('Env Path:', envPath);
console.log('WHO_CLIENT_ID exists:', !!process.env.WHO_CLIENT_ID);
console.log('WHO_CLIENT_ID length:', process.env.WHO_CLIENT_ID?.length);

const whoService = require('./backend/services/whoService');

async function test() {
    console.log('Solicitando token...');
    const token = await whoService.getAccessToken();
    if (token) {
        console.log('✅ Token obtenido con éxito');
        console.log('Buscando "diabetes"...');
        const results = await whoService.buscarDiagnosticos('diabetes');
        console.log(`✅ Resultados obtenidos: ${results.length}`);
        if (results.length > 0) {
            console.log('Primer resultado:', results[0].nombre);
        }
    } else {
        console.log('❌ Falló la obtención del token');
    }
}

test();
