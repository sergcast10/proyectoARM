import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { 
  UserIcon, 
  LockClosedIcon, 
  ArrowRightIcon,
  ShieldCheckIcon,
  PlusCircleIcon
} from '@heroicons/react/24/outline';

import { login } from '@/api/login';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '../styles/UIClasses';

export default function LoginUsuario({ setToken }) {
  const [form, setForm] = useState({ nickname: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.nickname || !form.password) {
      return setError('Por favor completa todos los campos');
    }

    setLoading(true);
    try {
      const res = await login(form);
      
      // ✅ Persistencia
      localStorage.setItem('token', res.token);
      localStorage.setItem('nickname', res.nickname);
      localStorage.setItem('rol', res.rol);
      localStorage.setItem('referenciaId', res.referenciaId || '');
      setToken(res.token);

      toast.success(`¡Bienvenido de nuevo, ${res.nickname}!`, {
        position: "top-center",
        autoClose: 2000
      });

      navigate('/home');
    } catch (err) {
      const msg = err.response?.data?.error || 'Credenciales incorrectas';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={UIClasses.auth.screen}>
      {/* Elementos Decorativos de Fondo */}
      <div className={UIClasses.auth.bgOrbIndigo}></div>
      <div className={UIClasses.auth.bgOrbEmerald}></div>
      
      <div className={UIClasses.auth.container}>
        <Motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="space-y-8"
        >
          {/* Header del Login */}
          <div className="text-center space-y-2">
            <div className={UIClasses.auth.logoWrapper}>
              <ShieldCheckIcon className="w-8 h-8 text-indigo-400" />
            </div>
            <h1 className={UIClasses.auth.title}>
                HIS <span className="text-indigo-400">PRO</span>
            </h1>
            <p className={UIClasses.auth.subtitle}>Hospital Information System</p>
          </div>

          {/* Card de Login */}
          <div className={UIClasses.auth.card}>
             {/* Brillo sutil al pasar el mouse */}
             <div className={UIClasses.auth.cardGlass}></div>

             <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                <div className="space-y-4">
                  <UI.Input 
                    label="Usuario / Nickname"
                    name="nickname"
                    iconLeft={<UserIcon className="w-5 h-5" />}
                    value={form.nickname}
                    onChange={handleChange}
                    placeholder="ej. dr_garcia"
                    className="!space-y-0"
                  />
                  
                  <UI.Input 
                    label="Contraseña"
                    name="password"
                    type="password"
                    iconLeft={<LockClosedIcon className="w-5 h-5" />}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="!space-y-0"
                  />
                </div>

                <AnimatePresence>
                  {error && (
                    <Motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className={UIClasses.auth.errorBox}
                    >
                      <p className={UIClasses.auth.errorText}>{error}</p>
                    </Motion.div>
                  )}
                </AnimatePresence>

                <button 
                  type="submit"
                  disabled={loading}
                  className={UIClasses.auth.submitButton}
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      Entrar al Portal <ArrowRightIcon className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
             </form>
          </div>

          {/* Footer del Login */}
          <div className="text-center pt-4">
            <p className={UIClasses.auth.footerText}>
              &copy; 2026 HIS PRO. Todos los derechos reservados.
            </p>
          </div>
        </Motion.div>
      </div>
    </div>
  );
}
