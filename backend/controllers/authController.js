const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Usuario = require('../models/usuario');
const generarToken = require('../utils/generarToken');
const AuthValidator = require('../validators/authValidator');
const logAction = require('../utils/logAction');
const getClientIp = require('../utils/obtenerIp');
const twoFactorService = require('../utils/twoFactorService');
const whatsappService = require('../services/whatsappService');

// 🔑 1. Login Paso 1: Verificación de Nickname + Password
const login = async (req, res) => {
  const ip = getClientIp(req);
  console.log('🧪 Intento de login desde IP:', ip);

  // Validación de entrada
  const { error } = AuthValidator.login(req.body);
  if (error) {
    console.warn('🔴 Validación fallida:', error.details[0].message);
    return res.status(400).json({ error: error.details[0].message });
  }

  try {
    const identificador = String(req.body.nickname || '').trim();
    const regexIdentificador = new RegExp(`^${identificador.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

    const usuario = await Usuario.findOne({
      $or: [
        { nickname: regexIdentificador },
        { email: regexIdentificador }
      ]
    }).populate('tenantId');

    if (!usuario) {
      console.warn('🔴 Intento de login fallido: Usuario o correo no encontrado:', identificador);
      await logAction({
        nickname: identificador || 'Desconocido',
        action: 'login_fallido_usuario_inexistente',
        req
      });
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }

    if (usuario.activo === false) {
      await logAction({
        userId: usuario._id,
        tenantId: usuario.tenantId?._id || usuario.tenantId || null,
        nickname: usuario.nickname,
        action: 'login_bloqueado_cuenta_inactiva',
        req
      });
      return res.status(403).json({ error: 'Tu cuenta se encuentra inactiva. Contacta al administrador.' });
    }

    // Verificar si la clínica/organización del usuario se encuentra activa
    if (usuario.tenantId && typeof usuario.tenantId === 'object' && usuario.tenantId.activo === false) {
      return res.status(403).json({ error: 'La clínica u organización a la que perteneces se encuentra inactiva o suspendida.' });
    }

    const passwordValida = await usuario.compararPassword(req.body.password);
    if (!passwordValida) {
      console.warn('🔴 Intento de login fallido: Contraseña incorrecta para:', req.body.nickname);
      await logAction({
        userId: usuario._id,
        tenantId: usuario.tenantId?._id || usuario.tenantId || null,
        nickname: usuario.nickname,
        action: 'login_fallido_password_incorrecta',
        req
      });
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }

    // 🛡️ Si el usuario tiene 2FA activado, solicitar segundo factor (TOTP / Email / WhatsApp / Backup)
    if (usuario.twoFactorEnabled) {
      if (!process.env.JWT_SECRET) {
        return res.status(500).json({ error: 'Configuración de seguridad del servidor incompleta' });
      }
      const tempToken = jwt.sign(
        { id: usuario._id, nickname: usuario.nickname, temp2FA: true },
        process.env.JWT_SECRET,
        { expiresIn: '5m' }
      );

      return res.status(200).json({
        status: '2fa_required',
        message: 'Se requiere verificación de dos factores (2FA)',
        tempToken,
        nickname: usuario.nickname,
        tieneEmail: !!usuario.email,
        emailEnmascarado: twoFactorService.enmascararEmail(usuario.email),
        tieneTelefono: !!usuario.telefono,
        telefonoEnmascarado: twoFactorService.enmascararTelefono(usuario.telefono)
      });
    }

    // Si NO tiene 2FA, emitir token de sesión final
    const token = generarToken(usuario);

    await logAction({
      userId: usuario._id,
      tenantId: usuario.tenantId?._id || usuario.tenantId || null,
      nickname: usuario.nickname,
      action: 'login',
      req
    });

    console.log('✅ Login exitoso para:', usuario.nickname);
    res.json({ 
      token, 
      rol: usuario.rol, 
      referenciaId: usuario.referenciaId, 
      nickname: usuario.nickname,
      tenantId: usuario.tenantId?._id || usuario.tenantId || null,
      clinicaNombre: usuario.tenantId?.nombre || 'Clínica Principal'
    });
  } catch (err) {
    console.error('❌ Error interno en login:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// 🛡️ 2. Login Paso 2: Verificación de Código 2FA (Aegis / Email / WhatsApp / Backup Code)
const login2FA = async (req, res) => {
  const { error } = AuthValidator.login2FA(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { tempToken, token2FA, esCodigoRespaldo } = req.body;

  try {
    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    } catch (jwtErr) {
      return res.status(401).json({ error: 'La sesión temporal de verificación ha expirado. Por favor inicia sesión nuevamente.' });
    }

    if (!decoded || !decoded.temp2FA || !decoded.id) {
      return res.status(401).json({ error: 'Token de verificación inválido.' });
    }

    const usuario = await Usuario.findById(decoded.id).populate('tenantId');
    if (!usuario || !usuario.twoFactorEnabled) {
      return res.status(400).json({ error: 'El usuario no tiene 2FA configurado o no existe.' });
    }

    if (usuario.tenantId && typeof usuario.tenantId === 'object' && usuario.tenantId.activo === false) {
      return res.status(403).json({ error: 'La clínica u organización a la que perteneces se encuentra inactiva o suspendida.' });
    }

    let validado = false;
    let metodoUsado = 'totp';

    // A. Validación por Código de Respaldo de Emergencia (8 caracteres)
    if (esCodigoRespaldo) {
      validado = await twoFactorService.validarYConsumirBackupCode(usuario, token2FA);
      if (!validado) {
        return res.status(401).json({ error: 'Código de respaldo inválido o ya utilizado previamente.' });
      }
      metodoUsado = 'backup_code';
    } else {
      // B. Primero verificar si coincide con el OTP temporal de Email o WhatsApp
      const esCanalValido = await twoFactorService.validarChannelOTP(usuario, token2FA);
      if (esCanalValido) {
        validado = true;
        metodoUsado = 'email_whatsapp_otp';
      } else {
        // C. Si no, validar contra App Authenticator (Aegis, Google Auth, etc. - TOTP)
        const secretDesencriptado = twoFactorService.desencriptarSecreto(usuario.twoFactorSecret);
        if (secretDesencriptado) {
          validado = twoFactorService.verificarToken(token2FA, secretDesencriptado);
          if (validado) {
            metodoUsado = 'totp_app';
          }
        }
      }

      if (!validado) {
        return res.status(401).json({ error: 'Código de verificación incorrecto o expirado. Asegúrate de ingresar el código actual.' });
      }
    }

    // Emisión del Token JWT Final
    const token = generarToken(usuario);

    await logAction({
      userId: usuario._id,
      tenantId: usuario.tenantId?._id || usuario.tenantId || null,
      nickname: usuario.nickname,
      action: `login_2fa_${metodoUsado}`,
      req
    });

    console.log(`✅ Login 2FA exitoso (${metodoUsado}) para:`, usuario.nickname);
    res.json({
      token,
      rol: usuario.rol,
      referenciaId: usuario.referenciaId,
      nickname: usuario.nickname,
      tenantId: usuario.tenantId?._id || usuario.tenantId || null,
      clinicaNombre: usuario.tenantId?.nombre || 'Clínica Principal'
    });
  } catch (err) {
    console.error('❌ Error en login2FA:', err.message);
    res.status(500).json({ error: 'Error interno en la verificación 2FA.' });
  }
};

// 📲 3. Solicitar código de verificación por Correo o WhatsApp
const solicitarCodigoCanal = async (req, res) => {
  const { error } = AuthValidator.solicitarCodigoCanal(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { tempToken, canal } = req.body;

  try {
    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    } catch (jwtErr) {
      return res.status(401).json({ error: 'La sesión temporal ha expirado. Inicia sesión de nuevo.' });
    }

    if (!decoded || !decoded.temp2FA || !decoded.id) {
      return res.status(401).json({ error: 'Sesión temporal inválida.' });
    }

    const usuario = await Usuario.findById(decoded.id);
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    // Generar código numérico de 6 dígitos
    const codigoOTP = twoFactorService.generarOTPNumerico();
    const codigoHash = await bcrypt.hash(codigoOTP, 10);

    // Guardar en el usuario con vigencia de 5 minutos
    usuario.twoFactorChannelOTP = {
      codigoHash,
      canal,
      expira: new Date(Date.now() + 5 * 60 * 1000)
    };
    await usuario.save();

    let destinoOculto = '';

    if (canal === 'email') {
      destinoOculto = await twoFactorService.enviarCodigoPorEmail(usuario, codigoOTP);
    } else if (canal === 'whatsapp') {
      try {
        destinoOculto = await twoFactorService.enviarCodigoPorWhatsApp(usuario, codigoOTP, whatsappService);
      } catch (wsErr) {
        if (wsErr.message && wsErr.message.includes('no está conectado')) {
          console.warn('\n⚠️ =============================================================');
          console.warn(`⚠️ [2FA WHATSAPP] AGENTE DE WHATSAPP NO CONECTADO`);
          console.warn(`👉 Para pruebas, usa el código emitido en la terminal: [  ${codigoOTP}  ]`);
          console.warn('=============================================================\n');
          throw new Error('El Agente de WhatsApp de la clínica no está vinculado (escanea el QR en el módulo de WhatsApp). Para pruebas, el código se encuentra en los logs del servidor.');
        }
        throw wsErr;
      }
    }

    await logAction({
      userId: usuario._id,
      nickname: usuario.nickname,
      action: `2fa_otp_solicitado_${canal}`,
      req
    });

    console.log(`📤 [2FA] Código OTP enviado por ${canal} a ${usuario.nickname} (${destinoOculto})`);

    res.status(200).json({
      status: 'success',
      message: `Código de verificación enviado a ${destinoOculto}`,
      canal,
      destinoOculto
    });
  } catch (err) {
    console.error(`❌ Error solicitando código por ${canal}:`, err.message);
    res.status(400).json({ error: err.message || `No se pudo enviar el código por ${canal}` });
  }
};

// 📱 4. Generar configuración 2FA (Código QR + Códigos de Respaldo)
const generar2FA = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.user.id);
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    const config2FA = await twoFactorService.generarConfiguracion2FA(usuario.nickname, 'HIS PRO');

    res.status(200).json({
      status: 'success',
      data: {
        qrCode: config2FA.qrCode,
        secret: config2FA.secret,
        backupCodes: config2FA.backupCodes,
        backupCodesHashes: config2FA.backupCodesHashes,
        email: usuario.email,
        telefono: usuario.telefono || ''
      }
    });
  } catch (err) {
    console.error('Error generando configuración 2FA:', err.message);
    res.status(500).json({ error: 'Error al generar configuración 2FA.' });
  }
};

// ✅ 5. Activar 2FA formalmente tras verificar primer código
const activar2FA = async (req, res) => {
  const { error } = AuthValidator.activar2FA(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { secret, token2FA, backupCodesHashes } = req.body;

  try {
    const usuario = await Usuario.findById(req.user.id);
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado.' });

    // Validar que el código ingresado coincida con el secret
    const esValido = twoFactorService.verificarToken(token2FA, secret);
    if (!esValido) {
      return res.status(400).json({ error: 'El código de 6 dígitos es incorrecto. Asegúrate de haberlo escaneado correctamente en Aegis o Google Authenticator.' });
    }

    // Cifrar secreto para almacenamiento seguro
    const secretCifrado = twoFactorService.encriptarSecreto(secret);

    usuario.twoFactorEnabled = true;
    usuario.twoFactorSecret = secretCifrado;
    usuario.twoFactorBackupCodes = backupCodesHashes;
    await usuario.save();

    await logAction({
      userId: usuario._id,
      nickname: usuario.nickname,
      action: '2fa_activado',
      req
    });

    res.status(200).json({
      status: 'success',
      message: '¡Autenticación de Dos Factores (2FA) activada con éxito!'
    });
  } catch (err) {
    console.error('Error activando 2FA:', err.message);
    res.status(500).json({ error: 'Error interno al activar 2FA.' });
  }
};

// 🔴 6. Desactivar 2FA
const desactivar2FA = async (req, res) => {
  const { error } = AuthValidator.desactivar2FA(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { password, token2FA } = req.body;

  try {
    const usuario = await Usuario.findById(req.user.id);
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado.' });

    // Validar contraseña actual
    const passValida = await usuario.compararPassword(password);
    if (!passValida) {
      return res.status(401).json({ error: 'Contraseña actual incorrecta.' });
    }

    // Validar código TOTP actual o código de canal
    const secretDesencriptado = twoFactorService.desencriptarSecreto(usuario.twoFactorSecret);
    let tokenValido = false;
    if (secretDesencriptado) {
      tokenValido = twoFactorService.verificarToken(token2FA, secretDesencriptado);
    }
    
    let esBackupValido = false;
    if (!tokenValido) {
      esBackupValido = await twoFactorService.validarYConsumirBackupCode(usuario, token2FA);
    }

    if (!tokenValido && !esBackupValido) {
      return res.status(401).json({ error: 'Código de autenticación incorrecto.' });
    }

    usuario.twoFactorEnabled = false;
    usuario.twoFactorSecret = null;
    usuario.twoFactorBackupCodes = [];
    usuario.twoFactorChannelOTP = { codigoHash: null, canal: null, expira: null };
    await usuario.save();

    await logAction({
      userId: usuario._id,
      nickname: usuario.nickname,
      action: '2fa_desactivado',
      req
    });

    res.status(200).json({
      status: 'success',
      message: 'Autenticación de dos factores desactivada.'
    });
  } catch (err) {
    console.error('Error desactivando 2FA:', err.message);
    res.status(500).json({ error: 'Error interno al desactivar 2FA.' });
  }
};

// ℹ️ 7. Obtener estado de 2FA del usuario actual
const obtenerEstado2FA = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.user.id);
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado.' });

    const backupCodesRestantes = (usuario.twoFactorBackupCodes || []).filter(c => !c.usado).length;

    res.status(200).json({
      status: 'success',
      data: {
        twoFactorEnabled: !!usuario.twoFactorEnabled,
        backupCodesRestantes,
        email: usuario.email,
        emailEnmascarado: twoFactorService.enmascararEmail(usuario.email),
        telefono: usuario.telefono || '',
        telefonoEnmascarado: twoFactorService.enmascararTelefono(usuario.telefono)
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al consultar estado 2FA.' });
  }
};

module.exports = { 
  login, 
  login2FA, 
  solicitarCodigoCanal,
  generar2FA, 
  activar2FA, 
  desactivar2FA, 
  obtenerEstado2FA 
};