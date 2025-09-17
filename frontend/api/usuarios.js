import axios from 'axios';
const API = import.meta.env.VITE_API_URL;

export const listaUsuarios = () => axios.get(`${API}/usuarios`);
 
export const crearUsuario = async (data) => {
  try 
  {
    const res = await axios.post(`${API}/usuarios`, data);
    console.log("Respuesta del backend:", res.data);
    return res;
  } catch (err) {
    console.error("Error al crear usuario:", err);
    throw err; // ✅ Reenvía el error para que el caller lo maneje
  }
};

export const actualizarUsuario = (id, data) => axios.put(`${API}/usuarios/${id}`, data);
export const eliminarUsuario = (id) => axios.delete(`${API}/usuarios/${id}`);

