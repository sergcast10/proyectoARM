const path = require('path');
const dotenv = require('dotenv');

// Cargar el env desde la misma ruta que el backend
const envPath = path.resolve('backend/.env.development');
dotenv.config({ path: envPath });

console.log('--- TEST GEMINI SERVICE ---');
console.log('Env Path:', envPath);
console.log('GEMINI_API_KEY exists:', !!process.env.GEMINI_API_KEY);
console.log('GEMINI_API_KEY prefix:', process.env.GEMINI_API_KEY?.substring(0, 5));

const geminiService = require('./backend/services/geminiService');

async function test() {
    console.log('Probando sincronización de fármacos (IA)...');
    try {
        const results = await geminiService.sincronizarFarmacosGlobales();
        console.log(`✅ Resultados obtenidos: ${results.length}`);
        if (results.length > 0) {
            console.log('Primer fármaco:', results[0].nombreComercial);
            console.log('¿Es Mock?:', results[0].nombreComercial === 'Paxlovid' && !process.env.GEMINI_API_KEY ? 'Si' : 'Parece Real');
        }
    } catch (error) {
        console.error('❌ Error en test Gemini:', error.message);
    }
}

test();
