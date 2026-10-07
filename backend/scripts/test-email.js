const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

const envPath = path.resolve(__dirname, '../../.env.development');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

async function testGmail() {
  console.log('📧 Probando conexión con Gmail SMTP...');
  console.log(`Host: ${process.env.SMTP_HOST}`);
  console.log(`Port: ${process.env.SMTP_PORT}`);
  console.log(`User: ${process.env.SMTP_USER}`);

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465'),
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    tls: { rejectUnauthorized: false }
  });

  try {
    console.log('⏳ Verificando credenciales SMTP con Google...');
    await transporter.verify();
    console.log('✅ ¡Credenciales de Gmail verificadas correctamente con el servidor de Google!');

    console.log('⏳ Enviando correo de prueba a sergiocast10@outlook.com...');
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"HIS PRO Clínica" <${process.env.SMTP_USER}>`,
      to: 'sergiocast10@outlook.com',
      subject: '🧪 Prueba de Verificación Exitosa - HIS PRO',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background: #f8fafc; border-radius: 10px;">
          <h2 style="color: #2563eb;">¡Conexión SMTP con Gmail Exitosa! 🎉</h2>
          <p>Este es un correo de prueba para confirmar que tu sistema ahora puede enviar correos a cualquier destinatario sin restricciones.</p>
          <p><strong>Remitente:</strong> ${process.env.SMTP_USER}</p>
          <p><strong>Destinatario:</strong> sergiocast10@outlook.com</p>
        </div>
      `
    });

    console.log('🎉 ¡CORREO ENVIADO CON ÉXITO!');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.error('❌ Error al conectar o enviar con Gmail SMTP:', error);
  }
}

testGmail();
