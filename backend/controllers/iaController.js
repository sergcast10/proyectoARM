const geminiService = require('../services/geminiService');
const commandRegistry = require('../services/ia/commandRegistry');
const catchAsync = require('../utils/catchAsync');

/**
 * Controlador de Asistente de IA (J.A.R.V.I.S.)
 * Recibe un comando en texto libre, usa a Gemini para entender la intención,
 * y ejecuta la acción a través del Command Registry (Patrón Strategy).
 */
class IAController {
  procesarComando = catchAsync(async (req, res) => {
    const { comando, audioBase64, mimeType, imageBase64, imageMimeType, historial } = req.body;

    if (!comando && !audioBase64 && !imageBase64) {
      return res.status(400).json({ error: 'Debes proporcionar un comando de texto, audio o documento/imagen.' });
    }

    console.log(`🎙️ Jarvis recibió orden: ${comando ? `"${comando}"` : imageBase64 ? 'Documento/INE para Auto-Registro' : 'Audio grabado'}`);

    const audioData = audioBase64 ? { base64: audioBase64, mimeType: mimeType || 'audio/webm' } : null;
    const imageData = imageBase64 ? { base64: imageBase64, mimeType: imageMimeType || 'image/jpeg' } : null;

    // 1. Enviar el texto/audio/imagen y el historial a Gemini para estructurar la intención
    const rawIntencion = await geminiService.procesarComandoAdministrativo(comando || '', historial || [], audioData, imageData);
    const intencion = { ...rawIntencion };
    console.log(`🤖 Jarvis interpretó la intención:`, intencion);

    let resultadoAccion = null;

    // 2. Si es MULTITAREA, las herramientas ya fueron ejecutadas por el motor agéntico
    if (intencion.accion === 'MULTITAREA') {
      resultadoAccion = intencion.data || { acciones: intencion.accionesEjecutadas || [] };
    } else {
      // Ejecutar la acción individual mediante Command Registry (Patrón Strategy)
      try {
        const handler = commandRegistry.getHandler(intencion.accion);
        if (handler) {
          const ejecucion = await handler.execute(intencion);
          if (ejecucion) {
            resultadoAccion = ejecucion.data !== undefined ? ejecucion.data : null;
            if (ejecucion.respuestaVoz) {
              intencion.respuestaVoz = ejecucion.respuestaVoz;
            }
          }
        }
      } catch (error) {
        console.error('Error al ejecutar la intención:', error);
        intencion.respuestaVoz = "Entendí tu orden, pero ocurrió un problema técnico al intentar guardarla en el sistema.";
      }
    }

    // 3. Responder al frontend con la voz y el resultado visual
    res.status(200).json({
      success: true,
      comandoRecibido: intencion.comandoTranscrito || comando || "Comando de voz procesado",
      intencion: intencion.accion,
      respuestaVoz: intencion.respuestaVoz,
      data: resultadoAccion
    });
  });
}

module.exports = new IAController();
