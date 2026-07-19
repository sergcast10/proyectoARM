require('dotenv').config({ path: 'backend/.env.development' });
const geminiService = require('./backend/services/geminiService');

async function test() {
  console.log("Testing Gemini Jarvis...");
  const res = await geminiService.procesarComandoAdministrativo("registra un paciente llamado carlos slim");
  console.log("Result:", res);
}
test();
