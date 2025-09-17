import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
 
import Swal from 'sweetalert2';
// Se usa "Motion" como alias para evitar advertencias
import { motion as Motion } from 'framer-motion';
import { login } from '../../api/login';

export default function LoginUsuario() {
  const [form, setForm] = useState({ nickname: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  function validarCampos(formulario) {
    const errores = [];

    if (!formulario.nickname.trim()) errores.push('⛔ Nickname es obligatorio');
    if (!formulario.password.trim()) errores.push('⛔ Contraseña es obligatoria');

    // Ordenamos por prioridad (Nickname primero)
    const prioridad = ['nickname', 'password'];;
    errores.sort((a, b) => {
      const aIndex = prioridad.findIndex(p => a.includes(p));
      const bIndex = prioridad.findIndex(p => b.includes(p));
      return aIndex - bIndex;
    });

    return errores;
  }

 async function handleSubmit(e) {
  e.preventDefault();
  const errores = validarCampos(form);

  if (errores.length > 0) {
    Swal.fire({
      title: 'Campos inválidos',
      text: errores.join('\n'),
      icon: 'warning',
      confirmButtonText: 'Entendido',
    });
    return;
  }

  setLoading(true);
  try 
  {
    const res = await login(form);

    // ✅ Guardar token y nickname si el login fue exitoso
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('nickname', res.data.nickname);

    navigate('/home');
  } 
  catch (err) 
  {
    // ✅ Leer el mensaje del backend si existe
    console.log("Error completo:", err);
    console.log("err.response:", err.response);
    console.log("err.response.data:", err.response?.data);

 if (err.response) {
    const mensajeError = err.response.data?.error || '❌ Error desconocido del servidor';
    Swal.fire({
      title: 'Error de autenticación',
      text: mensajeError,
      icon: 'error',
      confirmButtonText: 'Intentar de nuevo',
    });
  } else if (err.request) {
    Swal.fire({
      title: 'Sin respuesta del servidor',
      text: 'Verifica tu conexión o que el servidor esté activo',
      icon: 'warning',
      confirmButtonText: 'Entendido',
    });
  } else {
    Swal.fire({
      title: 'Error inesperado',
      text: err.message,
      icon: 'error',
      confirmButtonText: 'Entendido',
    });
  }

  } 
  finally 
  {
    setLoading(false);
  }
}

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-800 to-sky-400 flex items-center justify-center">
      <Motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="backdrop-blur-lg bg-white/10 border border-white/30 shadow-xl rounded-xl p-6 w-full max-w-md text-white"
      >
        <h2 className="text-3xl font-bold text-center mb-6">🔐 Iniciar sesión</h2>

        <input
          type="text"
          name="nickname"
          value={form.nickname}
          onChange={handleChange}
          placeholder="Usuario"
          className="w-full px-4 py-2 rounded bg-white/20 text-white placeholder-white/70 border border-white/30 mb-4 focus:outline-none focus:ring-2 focus:ring-white/70"
        />

        <input
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Contraseña"
          className="w-full px-4 py-2 rounded bg-white/20 text-white placeholder-white/70 border border-white/30 mb-6 focus:outline-none focus:ring-2 focus:ring-white/70"
        />

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2 rounded text-white font-semibold transition ${
            loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-sky-600 hover:bg-sky-700'
          }`}
        >
          {loading ? 'Ingresando...' : 'Acceder'}
        </button>
      </Motion.form>
    </div>
  );
}