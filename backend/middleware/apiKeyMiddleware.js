const crypto = require('crypto');

/**
 * Middleware de Validación de API Key
 * Comprueba de forma segura y en tiempo constante que el header X-API-KEY coincida con MACHINE_API_KEY.
 */
module.exports = (req, res, next) => {
    const apiKey = req.headers['x-api-key'];
    const validApiKey = process.env.MACHINE_API_KEY;

    if (!validApiKey) {
        console.error('⚠️ ALERTA DE SEGURIDAD: MACHINE_API_KEY no está configurada en las variables de entorno.');
        return res.status(500).json({ error: 'Configuración de seguridad incompleta en el servidor' });
    }

    if (!apiKey) {
        console.warn(`🛑 Intento de acceso sin API Key desde IP: ${req.ip}`);
        return res.status(401).json({ error: 'API Key faltante en la cabecera X-API-KEY' });
    }

    // 🛡️ Comparación en tiempo constante para mitigar ataques de temporización (Timing Attacks)
    const apiKeyBuffer = Buffer.from(String(apiKey));
    const validKeyBuffer = Buffer.from(String(validApiKey));

    const sonIguales = apiKeyBuffer.length === validKeyBuffer.length && 
                       crypto.timingSafeEqual(apiKeyBuffer, validKeyBuffer);

    if (!sonIguales) {
        console.warn(`🛑 API Key no válida desde IP: ${req.ip}`);
        return res.status(401).json({ error: 'API Key inválida' });
    }

    next();
};
