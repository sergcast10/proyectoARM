import axiosInstance from "./axiosInstance";

export const login = async (credentials) => {
  try {
    const res = await axiosInstance.post('/login', credentials);

    // Si el usuario tiene 2FA habilitado, retornamos la respuesta con el tempToken
    if (res?.data?.status === '2fa_required') {
      return res.data;
    }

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