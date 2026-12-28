import api from './axiosInstance';

// 📊 Obtener estado de la conexión, QR y configuración persistente
export const obtenerEstadoWhatsApp = () => api.get('/whatsapp/status');

// 🔌 Iniciar vinculación por Código QR
export const conectarWhatsApp = () => api.post('/whatsapp/conectar');

// 🔴 Desconectar WhatsApp
export const desconectarWhatsApp = () => api.post('/whatsapp/desconectar');

// 📤 Enviar mensaje o respuesta de asesor
export const enviarMensajeWhatsApp = (data) => api.post('/whatsapp/enviar', data);

// ⚙️ Guardar parámetros y menú del Bot en MongoDB
export const actualizarConfiguracionBot = (data) => api.put('/whatsapp/config', data);

// 💬 Obtener lista de chats / conversaciones activas
export const obtenerChatsWhatsApp = () => api.get('/whatsapp/chats');

// 📜 Obtener historial de mensajes de un número específico
export const obtenerMensajesChatWhatsApp = (telefono) => api.get(`/whatsapp/chats/${telefono}`);

// ⏸️ Activar o desactivar pausa de atención humana
export const toggleAtencionHumanaWhatsApp = (data) => api.post('/whatsapp/atencion-humana', data);

// 📢 Enviar campaña de difusión masiva con anti-spam
export const enviarDifusionWhatsApp = (data) => api.post('/whatsapp/difusion', data);

