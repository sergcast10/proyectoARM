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
    const { comando, historial } = req.body;

    if (!comando) {
      return res.status(400).json({ error: 'Debes proporcionar un comando de texto.' });
    }

    console.log(`🎙️ Jarvis recibió comando: "${comando}"`);

    // 1. Enviar el texto y el historial a Gemini para estructurar la intención
    const intencion = await geminiService.procesarComandoAdministrativo(comando, historial || []);
    console.log(`🤖 Jarvis interpretó la intención:`, intencion);

    let resultadoAccion = null;

    // 2. Ejecutar la acción en la base de datos usando el Patrón Strategy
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

    // 3. Responder al frontend con la voz y el resultado visual
    res.status(200).json({
      success: true,
      comandoRecibido: comando,
      intencion: intencion.accion,
      respuestaVoz: intencion.respuestaVoz,
      data: resultadoAccion
    });
  });
}

module.exports = new IAController();
