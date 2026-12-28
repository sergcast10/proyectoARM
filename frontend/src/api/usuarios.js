import axiosInstance from "./axiosInstance";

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

// ✅ Listar usuarios
export const listaUsuarios = (campo, valor) => {
  const params = (campo && valor) ? `?campo=${campo}&valor=${valor}` : "";
  return axiosInstance.get(`/usuarios${params}`);
};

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
    console.error('❌ Error al crear usuario:', err.response?.data?.message || err.response?.data?.error || err.response?.data || err.message);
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