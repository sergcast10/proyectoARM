const nodemailer = require('nodemailer');

/**
 * Service para envío de correos electrónicos (2FA, Facturas, Cotizaciones, Reportes)
 * Soporta:
 * 1. Resend API (HTTPS directo a api.resend.com - Inmune a bloqueos de puertos SMTP)
 * 2. SMTP Estándar (Gmail, Outlook, Hostinger, AWS SES)
 * 3. Modo Simulación local si no hay credenciales
 */
let transporter = null;

function getTransporter() {
  if (!transporter) {
    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.SMTP_PORT || '465');
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (user && pass) {
      transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
        tls: { rejectUnauthorized: false }
      });
    } else {
      transporter = {
        sendMail: async (mailOptions) => {
          console.log('\n📧 -------------------------------------------------------------');
          console.log(`📧 [SIMULACIÓN SMTP LOCAL] Correo para: ${mailOptions.to}`);
          console.log(`📧 Asunto: ${mailOptions.subject}`);
          console.log('📧 (Para recibir correos reales, configure RESEND_API_KEY o SMTP_PASS en .env.development)');
          console.log('📧 -------------------------------------------------------------\n');
          return { messageId: `simulated-${Date.now()}` };
        }
      };
    }
  }
  return transporter;
}

/**
 * Envío directo a través de la API REST de Resend (HTTPS / Puerto 443)
 */
async function enviarViaResendAPI({ apiKey, from, to, subject, html, attachments = [] }) {
  const url = 'https://api.resend.com/emails';
  
  const payload = {
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    html
  };

  if (attachments && attachments.length > 0) {
    payload.attachments = attachments.map(att => ({
      filename: att.filename,
      content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content
    }));
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (!response.ok) {
    console.error('❌ Error de respuesta Resend API:', data);
    throw new Error(data.message || 'Error al despachar correo a través de Resend API');
  }

  console.log(`✅ [Resend API] Correo enviado exitosamente a ${to}. ID: ${data.id}`);
  return data;
}

/**
 * Envía un correo electrónico con archivos adjuntos
 * @param {Object} options - { destinatario, asunto, cuerpoHtml, adjuntos }
 */
exports.enviarCorreoDocumento = async ({ destinatario, asunto, cuerpoHtml, adjuntos = [] }) => {
  try {
    if (!destinatario) {
      throw new Error('El correo electrónico del destinatario es obligatorio');
    }

    const isCustomSMTP = process.env.SMTP_USER && process.env.SMTP_PASS && !process.env.SMTP_PASS.startsWith('re_');
    const resendKey = !isCustomSMTP ? (process.env.RESEND_API_KEY || (process.env.SMTP_PASS?.startsWith('re_') ? process.env.SMTP_PASS : null)) : null;
    const remitente = process.env.SMTP_FROM || (isCustomSMTP ? `"HIS PRO Clínica" <${process.env.SMTP_USER}>` : `"HIS PRO Clínica" <onboarding@resend.dev>`);

    // Si disponemos de API Key de Resend (y no hay SMTP configurado), despachar por HTTPS directo
    if (resendKey) {
      return await enviarViaResendAPI({
        apiKey: resendKey,
        from: remitente,
        to: destinatario,
        subject: asunto,
        html: cuerpoHtml || `<p>Estimado usuario, adjunto a este correo encontrará su documento digital.</p>`,
        attachments: adjuntos
      });
    }

    // De lo contrario, usar Nodemailer SMTP tradicional o simulación
    const mailOptions = {
      from: remitente,
      to: destinatario,
      subject: asunto,
      html: cuerpoHtml || `<p>Estimado usuario, adjunto a este correo encontrará su documento digital.</p>`,
      attachments: adjuntos.map(adj => ({
        filename: adj.filename,
        content: adj.content,
        contentType: adj.contentType
      }))
    };

    const mailer = getTransporter();
    const info = await mailer.sendMail(mailOptions);
    return info;
  } catch (error) {
    console.error('Error al enviar correo electrónico:', error.message);
    throw error;
  }
};
