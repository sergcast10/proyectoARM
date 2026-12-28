const crypto = require('crypto');
const { generateSecret, generateURI, verifySync } = require('otplib');
const QRCode = require('qrcode');
const bcrypt = require('bcryptjs');
const emailService = require('./emailService');

// Clave de encriptación para secretos en reposo (AES-256-CBC)
const ENCRYPTION_KEY = crypto
  .createHash('sha256')
  .update(process.env.TWO_FACTOR_SECRET_KEY || 'his_pro_medical_2fa_secret_key_production_32b')
  .digest(); // 32 bytes

const IV_LENGTH = 16;

/**
 * Cifra el secreto TOTP antes de guardarlo en la base de datos
 */
function encriptarSecreto(textoPlano) {
  if (!textoPlano) return null;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(textoPlano, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * Descifra el secreto TOTP almacenado
 */
function desencriptarSecreto(textoCifrado) {
  if (!textoCifrado || !textoCifrado.includes(':')) return null;
  try {
    const [ivHex, encryptedText] = textoCifrado.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('❌ Error al descifrar secreto 2FA:', err.message);
    return null;
  }
}

/**
 * Genera un código numérico aleatorio de 6 dígitos para Correo o WhatsApp
 */
function generarOTPNumerico() {
  return String(crypto.randomInt(100000, 999999));
}

/**
 * Enmascara un correo electrónico para mostrarlo de forma segura (ej. j***z@hospital.com)
 */
function enmascararEmail(email) {
  if (!email || !email.includes('@')) return 'correo***';
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `${user.charAt(0)}***@${domain}`;
  return `${user.charAt(0)}***${user.charAt(user.length - 1)}@${domain}`;
}

/**
 * Enmascara un número telefónico (ej. ******1234)
 */
function enmascararTelefono(telefono) {
  if (!telefono) return 'teléfono***';
  const limpio = String(telefono).replace(/\D/g, '');
  if (limpio.length < 4) return '******';
  return `******${limpio.slice(-4)}`;
}

/**
 * Genera un código de respaldo aleatorio de 8 caracteres (formato: XXXX-XXXX)
 */
function generarCodigoRespaldo() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // Sin caracteres confusos (0, O, 1, I)
  let code = '';
  for (let i = 0; i < 8; i++) {
    if (i === 4) code += '-';
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Genera un nuevo secreto TOTP, URI para apps (Aegis, Google Auth), código QR y 8 códigos de respaldo
 */
async function generarConfiguracion2FA(nickname, appName = 'HIS PRO') {
  const secret = generateSecret();
  const otpauth = generateURI({
    secret,
    label: nickname,
    issuer: appName
  });

  const qrCodeDataUrl = await QRCode.toDataURL(otpauth, {
    margin: 2,
    width: 256,
    color: {
      dark: '#1e1b4b',
      light: '#ffffff'
    }
  });

  const backupCodes = [];
  const backupCodesHashes = [];

  for (let i = 0; i < 8; i++) {
    const rawCode = generarCodigoRespaldo();
    backupCodes.push(rawCode);
    const hash = await bcrypt.hash(rawCode.replace('-', '').toUpperCase(), 10);
    backupCodesHashes.push({
      codigoHash: hash,
      usado: false,
      fechaUso: null
    });
  }

  return {
    secret,
    otpauth,
    qrCode: qrCodeDataUrl,
    backupCodes,
    backupCodesHashes
  };
}

/**
 * Verifica un código TOTP de 6 dígitos con tolerancia de ventana
 */
function verificarToken(token, secret) {
  if (!token || !secret) return false;
  try {
    const cleanToken = String(token).replace(/\s+/g, '').trim();
    const result = verifySync({
      token: cleanToken,
      secret: secret,
      window: 1 // Permite ventana de +/- 30 segundos
    });
    return result && result.valid === true;
  } catch (err) {
    console.warn('⚠️ Error verificando token TOTP:', err.message);
    return false;
  }
}

/**
 * Valida y consume un código de respaldo de emergencia
 */
async function validarYConsumirBackupCode(usuario, rawCode) {
  if (!usuario.twoFactorBackupCodes || usuario.twoFactorBackupCodes.length === 0) {
    return false;
  }

  const cleanCode = String(rawCode).replace(/[\s-]+/g, '').toUpperCase().trim();

  for (const item of usuario.twoFactorBackupCodes) {
    if (!item.usado) {
      const coincide = await bcrypt.compare(cleanCode, item.codigoHash);
      if (coincide) {
        item.usado = true;
        item.fechaUso = new Date();
        await usuario.save();
        return true;
      }
    }
  }

  return false;
}

/**
 * Envía el código de verificación OTP al correo electrónico del usuario
 */
async function enviarCodigoPorEmail(usuario, codigo) {
  if (!usuario.email) {
    throw new Error('El usuario no tiene una dirección de correo electrónico registrada.');
  }

  const cuerpoHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden;">
      <div style="background: #1e1b4b; padding: 24px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 1px;">HIS <span style="color: #818cf8;">PRO</span></h1>
        <p style="color: #cbd5e1; margin: 4px 0 0 0; font-size: 12px;">Hospital Information System</p>
      </div>
      <div style="padding: 32px 24px; text-align: center;">
        <h2 style="color: #1e293b; font-size: 18px; margin: 0 0 12px 0;">Código de Verificación de Acceso</h2>
        <p style="color: #64748b; font-size: 14px; margin: 0 0 24px 0;">
          Hola <strong>${usuario.nombre || usuario.nickname}</strong>, has solicitado un código de verificación para iniciar sesión en tu cuenta.
        </p>
        <div style="display: inline-block; background: #f8fafc; border: 2px dashed #6366f1; border-radius: 12px; padding: 14px 32px; margin: 0 0 24px 0;">
          <span style="font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #4338ca;">${codigo}</span>
        </div>
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">
          Este código es válido por <strong>5 minutos</strong>. Si no reconoces esta actividad, cambia tu contraseña de inmediato.
        </p>
      </div>
      <div style="background: #f8fafc; padding: 14px 24px; text-align: center; border-top: 1px solid #f1f5f9;">
        <p style="color: #94a3b8; font-size: 11px; margin: 0;">© 2026 HIS PRO • Seguridad y Privacidad Clínica</p>
      </div>
    </div>
  `;

  console.log('\n=============================================================');
  console.log(`🔐 [2FA CÓDIGO GENERADO] Usuario: ${usuario.nickname} (${usuario.email})`);
  console.log(`🔑 CÓDIGO DE VERIFICACIÓN 2FA: [  ${codigo}  ]`);
  console.log('=============================================================\n');

  await emailService.enviarCorreoDocumento({
    destinatario: usuario.email,
    asunto: `🔒 Tu código de verificación 2FA: ${codigo} - HIS PRO`,
    cuerpoHtml
  });

  return enmascararEmail(usuario.email);
}

/**
 * Envía el código de verificación OTP por WhatsApp
 */
async function enviarCodigoPorWhatsApp(usuario, codigo, whatsappService) {
  const telefono = usuario.telefono;
  if (!telefono) {
    throw new Error('No tienes un número de teléfono móvil configurado en tu perfil para recibir mensajes de WhatsApp.');
  }

  const mensaje = `🏥 *HIS PRO - Verificación de Seguridad*\n\nHola *${usuario.nombre || usuario.nickname}*,\n\nTu código de verificación de 6 dígitos es:\n👉 *${codigo}*\n\n⏱️ Este código expira en *5 minutos*.\n⚠️ No compartas este código con nadie.`;

  console.log('\n=============================================================');
  console.log(`🔐 [2FA WHATSAPP CÓDIGO GENERADO] Usuario: ${usuario.nickname} (${usuario.telefono})`);
  console.log(`🔑 CÓDIGO DE VERIFICACIÓN 2FA (WHATSAPP): [  ${codigo}  ]`);
  console.log('=============================================================\n');

  try {
    await whatsappService.enviarTexto(telefono, mensaje, 'sistema', usuario._id, usuario.tenantId);
  } catch (err) {
    console.warn(`⚠️ [2FA WhatsApp] Error al enviar mensaje por WhatsApp: ${err.message}`);
    throw err;
  }

  return enmascararTelefono(telefono);
}

/**
 * Valida si el código de 6 dígitos coincide con el OTP temporal enviado por Email o WhatsApp
 */
async function validarChannelOTP(usuario, codigoIngresado) {
  if (!usuario.twoFactorChannelOTP || !usuario.twoFactorChannelOTP.codigoHash) {
    return false;
  }

  // Verificar si expiró
  if (!usuario.twoFactorChannelOTP.expira || new Date() > new Date(usuario.twoFactorChannelOTP.expira)) {
    return false;
  }

  const limpio = String(codigoIngresado).replace(/\D/g, '').trim();
  const coincide = await bcrypt.compare(limpio, usuario.twoFactorChannelOTP.codigoHash);

  if (coincide) {
    // Limpiar el OTP usado
    usuario.twoFactorChannelOTP = {
      codigoHash: null,
      canal: null,
      expira: null
    };
    await usuario.save();
    return true;
  }

  return false;
}

module.exports = {
  encriptarSecreto,
  desencriptarSecreto,
  generarOTPNumerico,
  enmascararEmail,
  enmascararTelefono,
  generarConfiguracion2FA,
  verificarToken,
  validarYConsumirBackupCode,
  enviarCodigoPorEmail,
  enviarCodigoPorWhatsApp,
  validarChannelOTP
};
