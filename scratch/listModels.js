require('dotenv').config({ path: 'backend/.env.development' });
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function listModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  let cleanKey = apiKey.trim();
  cleanKey = cleanKey.startsWith('tuAI') ? cleanKey.substring(2) : cleanKey;
  
  const genAI = new GoogleGenerativeAI(cleanKey);
  
  try {
    console.log("Consultando modelos disponibles...");
    // Nota: El SDK de JS a veces no tiene un método directo expuesto fácilmente para listModels en versiones viejas, 
    // pero podemos probar a instanciar uno genérico o usar fetch.
    
    // Probaremos con un fetch directo a la API restringida por la llave para estar seguros
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${cleanKey}`);
    const data = await response.json();
    
    if (data.models) {
      console.log("✅ Modelos encontrados:");
      data.models.forEach(m => {
        console.log(`- ${m.name} (Soporta generateContent: ${m.supportedGenerationMethods.includes('generateContent')})`);
      });
    } else {
      console.log("❌ No se encontraron modelos o la respuesta fue inesperada:", JSON.stringify(data));
    }
  } catch (error) {
    console.error("❌ Error listando modelos:", error);
  }
}

listModels();
