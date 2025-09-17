import axios from 'axios';
const API = import.meta.env.VITE_API_URL;


export const login = async (data) => {
  try {
    const res = await axios.post(`${API}/login`, data);
    console.log("Respuesta del backend:", res.data);
    return res;
  } catch (err) {
    console.error("Error al iniciar sesión:", err);
    throw err; // ✅ Reenvía el error para que el caller lo maneje
  }
};
 