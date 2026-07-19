require('dotenv').config({ path: '.env.development' });
const geminiService = require('./services/geminiService');

async function test() {
  console.log("Testing Gemini Jarvis...");
  const res = await geminiService.procesarComandoAdministrativo("Hola Jarvis, ¿cómo te encuentras el día de hoy?");
  console.log("Result:", res);
}
test();
