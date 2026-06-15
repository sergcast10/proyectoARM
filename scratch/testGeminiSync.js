require('dotenv').config({ path: 'backend/.env.development' });
const geminiService = require('./backend/services/geminiService');

async function testSync() {
  console.log("Iniciando prueba de sincronización de fármacos con IA...");
  try {
    const data = await geminiService.sincronizarFarmacosGlobales();
    console.log("✅ Datos recibidos de la IA:", JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("❌ Error en la sincronización:", error);
  }
}

testSync();
