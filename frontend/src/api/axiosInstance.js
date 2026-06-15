import axios from "axios";

axios.defaults.headers.common['x-requested-by'] = undefined;


const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true
});

// ✅ Interceptor para añadir el token a cada petición
axiosInstance.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    } else {
      console.warn("⚠️ No se encontró token en localStorage para la petición:", config.url);
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status;
    const mensaje = error.response?.data?.error || error.message;

    console.error(`🛡️ Axios error [${status || 'sin respuesta'}]: ${mensaje}`);
    
    if (status === 401 || status === 403) {
      const currentToken = localStorage.getItem('token');
      console.warn("🔐 Error de autenticación o sesión expirada. Token presente:", !!currentToken);
      if (currentToken) {
        console.warn("🎟️ Token (primeros 15 chars):", currentToken.substring(0, 15) + "...");
      }
      localStorage.removeItem('token');
      localStorage.removeItem('nickname');
      
      if (!window.location.pathname.includes('/login')) {
         window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;