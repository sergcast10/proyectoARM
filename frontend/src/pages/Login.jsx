import { useState, useEffect, useReducer } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRightIcon,
  LockClosedIcon,
  ShieldCheckIcon,
  UserIcon,
  KeyIcon,
  ArrowLeftIcon,
  DevicePhoneMobileIcon,
  LifebuoyIcon,
  EnvelopeIcon,
  ChatBubbleLeftRightIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { login } from '@/api/login';
import { login2FA, solicitarCodigoCanal } from '@/api/auth2fa';
import { UI } from '@/components/ui/UI';
import LegalDisclaimerModal from '@/components/ui/LegalDisclaimerModal';
import { actualizarAuthSocket } from '@/socket';

const loginSchema = z.object({
  nickname: z.string().trim().min(1, 'El usuario / nickname es obligatorio'),
  password: z.string().min(1, 'La contraseña es obligatoria')
});

const initialAuthState = {
  step: 'credentials',
  tempToken: '',
  codigo2FA: '',
  usuarioNickname2FA: '',
  metodo2FA: 'app',
  infoCanales: {
    tieneEmail: false,
    emailEnmascarado: '',
    tieneTelefono: false,
    telefonoEnmascarado: ''
  },
  enviandoCanal: false,
  mensajeCanalEnviado: '',
  loading: false,
  error: ''
};

function authReducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'REQUIRE_2FA':
      return {
        ...state,
        tempToken: action.payload.tempToken,
        usuarioNickname2FA: action.payload.usuarioNickname2FA,
        infoCanales: action.payload.infoCanales,
        metodo2FA: 'app',
        step: '2fa',
        error: '',
        loading: false
      };
    case 'SELECT_METODO':
      return {
        ...state,
        metodo2FA: action.payload,
        codigo2FA: '',
        error: '',
        mensajeCanalEnviado: ''
      };
    case 'SET_CODIGO_2FA':
      return { ...state, codigo2FA: action.payload, error: '' };
    case 'SET_ENVIANDO_CANAL':
      return { ...state, enviandoCanal: action.payload };
    case 'CANAL_ENVIADO':
      return { ...state, mensajeCanalEnviado: action.payload, enviandoCanal: false };
    case 'RESET_TO_CREDENTIALS':
      return {
        ...state,
        step: 'credentials',
        codigo2FA: '',
        metodo2FA: 'app',
        error: '',
        mensajeCanalEnviado: ''
      };
    default:
      return state;
  }
}

export default function LoginUsuario({ setToken }) {
  const [state, dispatch] = useReducer(authReducer, initialAuthState);
  const {
    step,
    tempToken,
    codigo2FA,
    usuarioNickname2FA,
    metodo2FA,
    infoCanales,
    enviandoCanal,
    mensajeCanalEnviado,
    loading,
    error
  } = state;

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { nickname: '', password: '' }
  });

  // Temporizador de reenvío independiente
  const [cooldownCanal, setCooldownCanal] = useState(0);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const navigate = useNavigate();

  // Reducir temporizador de cooldown
  useEffect(() => {
    let timer;
    if (cooldownCanal > 0) {
      timer = setInterval(() => {
        setCooldownCanal(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldownCanal]);

  // Manejar Login Paso 1 (Credenciales)
  async function onSubmitCredentials(data) {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: '' });

    try {
      const res = await login(data);
      
      // 🛡️ Si el backend indica que requiere 2FA
      if (res.status === '2fa_required') {
        dispatch({
          type: 'REQUIRE_2FA',
          payload: {
            tempToken: res.tempToken,
            usuarioNickname2FA: res.nickname || data.nickname,
            infoCanales: {
              tieneEmail: res.tieneEmail,
              emailEnmascarado: res.emailEnmascarado,
              tieneTelefono: res.tieneTelefono,
              telefonoEnmascarado: res.telefonoEnmascarado
            }
          }
        });
        toast.info('📱 Selecciona tu método preferido para verificar tu acceso.', {
          position: "top-center",
          autoClose: 4000
        });
        return;
      }

      // Si no requiere 2FA, ingreso directo
      completarInicioSesion(res);
    } catch (err) {
      let msg = 'Credenciales incorrectas';
      if (err.response?.data?.error) {
        msg = err.response.data.error;
      } else if (err.message === 'Network Error' || !err.response) {
        msg = 'No se pudo conectar con el servidor (puerto 3000). Revisa que el backend esté iniciado.';
      }
      dispatch({ type: 'SET_ERROR', payload: msg });
      toast.error(msg);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }

  // Solicitar código por Correo o WhatsApp
  async function handleSolicitarCodigo(canal) {
    if (cooldownCanal > 0 || enviandoCanal) return;
    dispatch({ type: 'SET_ENVIANDO_CANAL', payload: true });
    dispatch({ type: 'SET_ERROR', payload: '' });
    try {
      const res = await solicitarCodigoCanal({ tempToken, canal });
      dispatch({ type: 'CANAL_ENVIADO', payload: res.message });
      setCooldownCanal(60); // 60 segundos de espera
      toast.success(res.message, { position: "top-center", autoClose: 5000 });
    } catch (err) {
      const msg = err.response?.data?.error || `No se pudo enviar el código por ${canal}`;
      dispatch({ type: 'SET_ERROR', payload: msg });
      toast.error(msg);
    } finally {
      dispatch({ type: 'SET_ENVIANDO_CANAL', payload: false });
    }
  }

  // Cambiar método de 2FA
  function seleccionarMetodo(metodo) {
    dispatch({ type: 'SELECT_METODO', payload: metodo });
    if (metodo === 'email') {
      if (!infoCanales?.tieneEmail) {
        toast.warning('Tu cuenta no tiene un correo electrónico configurado para recibir códigos.');
        return;
      }
      handleSolicitarCodigo(metodo);
    } else if (metodo === 'whatsapp') {
      if (!infoCanales?.tieneTelefono) {
        toast.warning('Tu cuenta no tiene un número telefónico móvil configurado en tu perfil para recibir mensajes de WhatsApp.');
        return;
      }
      handleSolicitarCodigo(metodo);
    }
  }

  // Manejar Login Paso 2 (Verificación 2FA)
  async function handleSubmit2FA(e) {
    e.preventDefault();
    if (!codigo2FA.trim()) {
      return dispatch({
        type: 'SET_ERROR',
        payload: metodo2FA === 'backup' ? 'Ingrese su código de respaldo de 8 caracteres' : 'Ingrese el código de 6 dígitos'
      });
    }

    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: '' });

    try {
      const res = await login2FA({
        tempToken,
        token2FA: codigo2FA.trim(),
        esCodigoRespaldo: metodo2FA === 'backup'
      });

      completarInicioSesion(res);
    } catch (err) {
      const msg = err.response?.data?.error || 'Código de autenticación incorrecto o expirado';
      dispatch({ type: 'SET_ERROR', payload: msg });
      toast.error(msg);
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }

  function completarInicioSesion(res) {
    localStorage.setItem('token', res.token);
    localStorage.setItem('nickname', res.nickname);
    localStorage.setItem('rol', res.rol);
    localStorage.setItem('referenciaId', res.referenciaId || '');
    if (res.tenantId) localStorage.setItem('tenantId', res.tenantId);
    if (res.clinicaNombre) localStorage.setItem('clinicaNombre', res.clinicaNombre);
    setToken(res.token);
    actualizarAuthSocket(res.token);

    toast.success(`¡Bienvenido de nuevo, ${res.nickname}!`, {
      position: "top-center",
      autoClose: 2000
    });

    navigate('/home');
  }

  function handleVolver() {
    dispatch({ type: 'RESET_TO_CREDENTIALS' });
  }

  const styles = UI.styles.auth;

  return (
    <div className={styles.screen}>
      {/* Orbes decorativos de fondo */}
      <div className={styles.bgOrbIndigo}></div>
      <div className={styles.bgOrbEmerald}></div>
      
      <div className={styles.container}>
        <UI.AnimatedBox animation="page">
          {/* Header del Login */}
          <div className={styles.headerWrapper}>
            <div className={styles.logoWrapper}>
              <ShieldCheckIcon className={styles.logoIcon} />
            </div>
            <h1 className={styles.title}>
              HIS <span className={styles.titleAccent}>PRO</span>
            </h1>
            <p className={styles.subtitle}>Hospital Information System</p>
          </div>

          {/* Card de Login */}
          <div className={styles.card}>
            <div className={styles.cardGlass}></div>

            <UI.AnimatePresence mode="wait">
              {step === 'credentials' ? (
                /* PASO 1: NICKNAME & PASSWORD */
                <UI.AnimatedBox key="step-credentials" animation="fade">
                  <form onSubmit={handleSubmit(onSubmitCredentials)} noValidate className={styles.formWrapper}>
                    <div className={styles.fieldStack}>
                      <UI.Input 
                        label="Usuario / Nickname"
                        autoComplete="username"
                        iconLeft={<UserIcon className="w-5 h-5" />}
                        placeholder="ej. dr_garcia"
                        error={errors.nickname?.message}
                        autoFocus
                        {...register('nickname', {
                          onChange: () => {
                            if (error) dispatch({ type: 'SET_ERROR', payload: '' });
                          }
                        })}
                      />
                      
                      <UI.Input 
                        label="Contraseña"
                        type="password"
                        autoComplete="current-password"
                        iconLeft={<LockClosedIcon className="w-5 h-5" />}
                        placeholder="••••••••"
                        error={errors.password?.message}
                        {...register('password', {
                          onChange: () => {
                            if (error) dispatch({ type: 'SET_ERROR', payload: '' });
                          }
                        })}
                      />
                    </div>

                    <UI.AnimatePresence>
                      {error && (
                        <UI.AnimatedBox 
                          animation="slide"
                          className={styles.errorBox}
                        >
                          <p className={styles.errorText}>{error}</p>
                        </UI.AnimatedBox>
                      )}
                    </UI.AnimatePresence>

                    <button 
                      type="submit"
                      disabled={loading}
                      className={styles.submitButton}
                    >
                      {loading ? (
                        <div className={styles.submitSpinner}></div>
                      ) : (
                        <>
                          Entrar al Portal <ArrowRightIcon className={styles.submitIcon} />
                        </>
                      )}
                    </button>
                  </form>
                </UI.AnimatedBox>
              ) : (
                /* PASO 2: VERIFICACIÓN 2FA MULTICANAL (AEGIS, EMAIL, WHATSAPP, BACKUP) */
                <UI.AnimatedBox key="step-2fa" animation="fade">
                  <form onSubmit={handleSubmit2FA} className={styles.formWrapper}>
                    <div className="text-center space-y-1 mb-2">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto border border-indigo-100 shadow-sm">
                        {metodo2FA === 'app' && <DevicePhoneMobileIcon className="w-6 h-6 text-indigo-600 animate-pulse" />}
                        {metodo2FA === 'email' && <EnvelopeIcon className="w-6 h-6 text-blue-600" />}
                        {metodo2FA === 'whatsapp' && <ChatBubbleLeftRightIcon className="w-6 h-6 text-emerald-600" />}
                        {metodo2FA === 'backup' && <LifebuoyIcon className="w-6 h-6 text-amber-600" />}
                      </div>
                      <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">
                        {metodo2FA === 'app' && 'App Autenticadora (Aegis / Google)'}
                        {metodo2FA === 'email' && (infoCanales?.emailEnmascarado ? `Código enviado a ${infoCanales.emailEnmascarado}` : 'Código enviado a tu Correo')}
                        {metodo2FA === 'whatsapp' && (infoCanales?.telefonoEnmascarado ? `Código enviado a WhatsApp (${infoCanales.telefonoEnmascarado})` : 'Código enviado por WhatsApp')}
                        {metodo2FA === 'backup' && 'Código de Respaldo de Emergencia'}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium">
                        Verificando acceso para <strong>{usuarioNickname2FA}</strong>
                      </p>
                    </div>

                    {/* Selector de Métodos de 2FA */}
                    <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100/80 rounded-2xl border border-slate-200/60">
                      <button
                        type="button"
                        onClick={() => seleccionarMetodo('app')}
                        title="App Aegis / Google Authenticator"
                        className={`flex flex-col items-center py-2 px-1 rounded-xl text-[10px] font-bold transition-all ${
                          metodo2FA === 'app' 
                            ? 'bg-white text-indigo-700 shadow-sm border border-slate-200' 
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <DevicePhoneMobileIcon className="w-4 h-4 mb-0.5" />
                        App
                      </button>

                      <button
                        type="button"
                        onClick={() => seleccionarMetodo('email')}
                        title={infoCanales?.tieneEmail ? `Enviar a ${infoCanales.emailEnmascarado}` : "Sin correo"}
                        className={`flex flex-col items-center py-2 px-1 rounded-xl text-[10px] font-bold transition-all ${
                          metodo2FA === 'email' 
                            ? 'bg-white text-blue-700 shadow-sm border border-slate-200' 
                            : 'text-slate-500 hover:text-slate-800'
                        } ${!infoCanales?.tieneEmail ? 'opacity-60' : ''}`}
                      >
                        <EnvelopeIcon className="w-4 h-4 mb-0.5" />
                        Correo
                      </button>

                      <button
                        type="button"
                        onClick={() => seleccionarMetodo('whatsapp')}
                        title={infoCanales?.tieneTelefono ? `Enviar a ${infoCanales.telefonoEnmascarado}` : "Sin número de WhatsApp"}
                        className={`flex flex-col items-center py-2 px-1 rounded-xl text-[10px] font-bold transition-all ${
                          metodo2FA === 'whatsapp' 
                            ? 'bg-white text-emerald-700 shadow-sm border border-slate-200' 
                            : 'text-slate-500 hover:text-slate-800'
                        } ${!infoCanales?.tieneTelefono ? 'opacity-60' : ''}`}
                      >
                        <ChatBubbleLeftRightIcon className="w-4 h-4 mb-0.5" />
                        WhatsApp
                      </button>

                      <button
                        type="button"
                        onClick={() => seleccionarMetodo('backup')}
                        title="Código de Emergencia"
                        className={`flex flex-col items-center py-2 px-1 rounded-xl text-[10px] font-bold transition-all ${
                          metodo2FA === 'backup' 
                            ? 'bg-white text-amber-700 shadow-sm border border-slate-200' 
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <LifebuoyIcon className="w-4 h-4 mb-0.5" />
                        Respaldo
                      </button>
                    </div>

                    {/* Mensaje de estado del canal enviado */}
                    {mensajeCanalEnviado && (
                      <div className="p-2.5 rounded-xl bg-indigo-50/80 border border-indigo-100 text-center text-xs font-semibold text-indigo-800">
                        {mensajeCanalEnviado}
                      </div>
                    )}

                    {/* Campo de Entrada del Código */}
                    <div className="space-y-4 pt-1">
                      {metodo2FA === 'backup' ? (
                        <UI.Input 
                          label="Código de Respaldo (8 caracteres)"
                          name="codigoRespaldo"
                          iconLeft={<KeyIcon className="w-5 h-5 text-amber-600" />}
                          value={codigo2FA}
                          onChange={(e) => dispatch({ type: 'SET_CODIGO_2FA', payload: e.target.value.toUpperCase() })}
                          placeholder="Ej. A8F9-2K11"
                          autoFocus
                        />
                      ) : (
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-700 text-center">
                            Código de 6 dígitos
                          </label>
                          <input 
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={codigo2FA}
                            onChange={(e) => dispatch({ type: 'SET_CODIGO_2FA', payload: e.target.value.replace(/\D/g, '') })}
                            placeholder="000000"
                            autoFocus
                            className="w-full text-center tracking-[0.4em] text-2xl font-black font-mono py-3.5 px-4 rounded-2xl bg-slate-50 border-2 border-indigo-200 focus:bg-white focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 text-slate-800 transition-all"
                          />
                        </div>
                      )}
                    </div>

                    {/* Botón de reenvío de código para Correo o WhatsApp */}
                    {(metodo2FA === 'email' || metodo2FA === 'whatsapp') && (
                      <div className="flex items-center justify-center">
                        <button
                          type="button"
                          disabled={cooldownCanal > 0 || enviandoCanal}
                          onClick={() => handleSolicitarCodigo(metodo2FA)}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 disabled:text-slate-400 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <ArrowPathIcon className={`w-3.5 h-3.5 ${enviandoCanal ? 'animate-spin' : ''}`} />
                          {cooldownCanal > 0 
                            ? `Reenviar código en ${cooldownCanal}s` 
                            : enviandoCanal 
                              ? 'Enviando código...' 
                              : `Reenviar código por ${metodo2FA === 'email' ? 'Correo' : 'WhatsApp'}`
                          }
                        </button>
                      </div>
                    )}

                    <UI.AnimatePresence>
                      {error && (
                        <UI.AnimatedBox 
                          animation="slide"
                          className={styles.errorBox}
                        >
                          <p className={styles.errorText}>{error}</p>
                        </UI.AnimatedBox>
                      )}
                    </UI.AnimatePresence>

                    <button 
                      type="submit"
                      disabled={loading || (metodo2FA === 'backup' ? codigo2FA.length < 4 : codigo2FA.length !== 6)}
                      className={styles.submitButton}
                    >
                      {loading ? (
                        <div className={styles.submitSpinner}></div>
                      ) : (
                        <>
                          Confirmar e Ingresar <ArrowRightIcon className={styles.submitIcon} />
                        </>
                      )}
                    </button>

                    <div className="pt-2 flex flex-col items-center gap-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={handleVolver}
                        className="text-xs font-medium text-slate-400 hover:text-slate-600 inline-flex items-center gap-1 mt-1 transition-colors"
                      >
                        <ArrowLeftIcon className="w-3.5 h-3.5" /> Volver al inicio de sesión
                      </button>
                    </div>
                  </form>
                </UI.AnimatedBox>
              )}
            </UI.AnimatePresence>
          </div>

          {/* Footer del Login */}
          <div className={`${styles.footerWrapper} flex flex-col items-center gap-1.5`}>
            <p className={styles.footerText}>
              &copy; 2026 HIS PRO. Todos los derechos reservados.
            </p>
            <button
              type="button"
              onClick={() => setShowLegalModal(true)}
              className="text-[11px] text-slate-400 hover:text-indigo-600 underline underline-offset-2 transition-colors"
            >
              Términos de Uso, Privacidad y Descargo Médico
            </button>
          </div>

          <LegalDisclaimerModal
            isOpen={showLegalModal}
            onClose={() => setShowLegalModal(false)}
          />
        </UI.AnimatedBox>
      </div>
    </div>
  );
}
