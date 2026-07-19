/**
 * Middleware de Validación de API Key
 * Comprueba que el header X-API-KEY coincida con la configuración del servidor.
 */
module.exports = (req, res, next) => {
    const apiKey = req.headers['x-api-key'];
    const validApiKey = process.env.MACHINE_API_KEY;

    if (!validApiKey) {
        console.error('⚠️ ALERTA: MACHINE_API_KEY no configurado en el servidor.');
        // En desarrollo permitimos pasar si no está configurada, pero avisamos.
        // En producción bloqueamos por seguridad.
        if (process.env.NODE_ENV === 'production') {
            return res.status(500).json({ error: 'Configuración de seguridad incompleta en el servidor' });
        }
        return next();
    }

    if (!apiKey || apiKey !== validApiKey) {
        console.warn(`🛑 Intento de acceso no autorizado a endpoint protegido por API Key desde IP: ${req.ip}`);
        return res.status(401).json({ error: 'API Key inválida o faltante' });
    }

    next();
};
