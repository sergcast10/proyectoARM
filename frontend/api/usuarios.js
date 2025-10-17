import axios from 'axios';

const API = "http://localhost:3000/api";

const axiosInstance = axios.create({baseURL: API,withCredentials: true});

// ✅ Autenticación institucional
export const iniciarSesion = async (credenciales) => {
  try {
    if (!credenciales?.email || !credenciales?.password) {
      throw new Error('❌ Credenciales incompletas');
    }

    const res = await axiosInstance.post('/login', credenciales);
    console.log('🔐 Sesión iniciada:', res.data);
    return res;
  } catch (err) {
    console.error('❌ Error al iniciar sesión:', err.response?.data || err.message);
    throw err;
  }
};
// ✅ Interceptor institucional para trazabilidad y diagnóstico
axiosInstance.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status;
    const mensaje = error.response?.data?.error || error.message;

    console.error(`🛡️ Axios error [${status || 'sin respuesta'}]: ${mensaje}`);

    // Diagnóstico automático
    if (!error.response) {
      console.warn('🔍 Posible error de red, CORS o dominio mal enroutado');
    } else if (status === 404) {
      console.warn('🔍 Ruta no encontrada en el backend. Verifica /api/usuarios o /api/login');
    } else if (status === 401 || status === 403) {
      console.warn('🔐 Error de autenticación o sesión expirada');
    }

    return Promise.reject(error);
  }
);

// ✅ Listar usuarios
export const listaUsuarios = () => axiosInstance.get('/usuarios');

// ✅ Crear usuario con validación defensiva
export const crearUsuario = async (data) => {
  try 
  {
    if (!data || typeof data !== 'object') 
    {
      throw new Error('❌ Datos inválidos para crear usuario');
    }

    const res = await axiosInstance.post('/usuarios', data);
    console.log('✅ Usuario creado:', res.data);
    return res;
  } 
  catch (err) 
  {
    console.error('❌ Error al crear usuario:', err.response?.data || err.message);
    throw err;
  }
};

// ✅ Actualizar usuario
export const actualizarUsuario = (id, data) => {
  if (!id || !data) throw new Error('❌ ID y datos requeridos para actualizar');
  return axiosInstance.put(`/usuarios/${id}`, data);
};

// ✅ Eliminar usuario
export const eliminarUsuario = (id) => {
  if (!id) throw new Error('❌ ID requerido para eliminar usuario');
  return axiosInstance.delete(`/usuarios/${id}`);
};