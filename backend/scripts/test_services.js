require('../config/env');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const whoService = require('../services/whoService');
const geminiService = require('../services/geminiService');

async function testServices() {
    console.log('--- 🧪 PRUEBA DE SERVICIOS MÉDICOS ---');
    
    // 1. Prueba WHO
    console.log('\n[1/2] Probando WHO ICD-API...');
    try {
        const whoResults = await whoService.buscarDiagnosticos('diabetes');
        console.log(`✅ WHO: Conectado. Se encontraron ${whoResults.length} resultados.`);
    } catch (e) {
        console.error('❌ WHO: Error en la conexión.', e.message);
    }

    // 2. Prueba Gemini
    console.log('\n[2/2] Probando Google Gemini AI...');
    const apiVersions = ['v1', 'v1beta'];
    const modelNames = ['gemini-1.5-flash', 'gemini-1.5-flash-latest', 'gemini-pro', 'gemini-2.0-flash-exp'];
    
    let success = false;
    const rawKey = process.env.GEMINI_API_KEY || '';
    const apiKey = rawKey.trim().startsWith('tu') 
        ? rawKey.trim().substring(2) 
        : rawKey.trim();

    if (!apiKey) {
        console.error('❌ No se encontró GEMINI_API_KEY en el entorno.');
    } else {
        for (const apiVersion of apiVersions) {
            if (success) break;
            console.log(`\n--- Probando con API Version: ${apiVersion} ---`);
            try {
                const genAI = new GoogleGenerativeAI(apiKey, { apiVersion });
                
                for (const modelName of modelNames) {
                    console.log(`   Tentativa con modelo: ${modelName}...`);
                    try {
                        const model = genAI.getGenerativeModel({ model: modelName });
                        const result = await model.generateContent("Di 'OK' si funcionas.");
                        const response = await result.response;
                        console.log(`   ✅ ¡ÉXITO! ${modelName} responde: ${response.text().trim()}`);
                        success = true;
                        break;
                    } catch (e) {
                        console.log(`   ❌ Falló ${modelName}: ${e.message.split('\n')[0]}`);
                    }
                }
            } catch (vError) {
                console.log(`   ❌ Error con versión ${apiVersion}: ${vError.message}`);
            }
        }
    }

    if (!success && apiKey) {
        console.error('\n❌ Gemini: Todos los intentos fallaron. Posible bloqueo de API KEY o Región.');
    }
    
    console.log('\n--- 🏁 PRUEBA FINALIZADA ---');
}

testServices();
