import axiosInstance from "./axiosInstance";

export const login = async (credentials) => {
  try {
    const res = await axiosInstance.post('/login', credentials);

    console.log("🧪 Respuesta completa del backend:", res);

    const token = res?.data?.token;
    if (!token) {
      throw new Error("❌ Token no recibido en la respuesta");
    }

    console.log("🔐 Token recibido:", token);
    return res.data;
  } catch (err) {
    console.error("❌ Error al iniciar sesión:", err.message);
    throw err;
  }
};