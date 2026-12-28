import axios from "axios";

axios.defaults.headers.common['x-requested-by'] = undefined;


const getBaseUrl = () => {
  // En navegador, usar siempre ruta relativa '/api' con el proxy de Vite
  // Esto hace que la comunicación sea Same-Origin y erradica los bloqueos de Brave Shields y CORS
  if (typeof window !== 'undefined') {
    return '/api';
  }
  return import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
};

const axiosInstance = axios.create({
  baseURL: getBaseUrl(),
  adapter: 'fetch',
  withCredentials: false
});

// ✅ Interceptor para añadir el token y contexto de tenant a cada petición
axiosInstance.interceptors.request.use(
  config => {
    const rawToken = localStorage.getItem('token');
    if (rawToken) {
      const cleanToken = rawToken.replace(/^(Bearer\s+)+/i, '').trim();
      config.headers['Authorization'] = `Bearer ${cleanToken}`;
    } else if (!config.url?.includes('/login') && !config.url?.includes('/auth')) {
      console.warn("⚠️ No se encontró token en localStorage para la petición:", config.url);
    }

    const tenantId = localStorage.getItem('tenantId');
    if (tenantId) {
      config.headers['X-Tenant-Id'] = tenantId;
    }

    const kioscoToken = localStorage.getItem('kiosco_device_token');
    if (kioscoToken) {
      config.headers['X-Kiosco-Token'] = kioscoToken;
    }

    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  response => {
    // Si el backend envía advertencia de membresía por vencer o periodo de gracia (Solo para superadmin)
    const alertaMembresia = response.headers?.['x-membresia-alerta'];
    const rolActual = typeof window !== 'undefined' ? localStorage.getItem('rol') : null;
    if (alertaMembresia && typeof window !== 'undefined' && rolActual === 'superadmin') {
      window.dispatchEvent(new CustomEvent('saas:alerta_membresia', {
        detail: {
          tipo: alertaMembresia,
          dias: response.headers['x-membresia-dias'] || response.headers['x-membresia-dias-gracia']
        }
      }));
    }
    return response;
  },
  error => {
    // Si la petición fue abortada por cambio de página, ignorar silenciosamente
    if (error.code === 'ERR_CANCELED' || error.message === 'canceled') {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const mensaje = error.response?.data?.message || error.response?.data?.error || error.message;

    // Solo loguear si no es un 401 esperado en formulario de login
    const esPeticionLogin = error.config?.url?.includes('/login');
    if (!esPeticionLogin) {
      console.error(`🛡️ Axios error [${status || 'sin respuesta'}]: ${mensaje}`);
    }

    // Si la membresía SaaS de la clínica expiró (402 Payment Required - Solo para superadmin)
    if (status === 402 && typeof window !== 'undefined') {
      const rol = localStorage.getItem('rol');
      if (rol === 'superadmin') {
        const dataVencida = error.response?.data;
        if (dataVencida) {
          localStorage.setItem('datosMembresiaVencida', JSON.stringify(dataVencida));
        }
        if (!window.location.pathname.includes('/membresia-vencida')) {
          window.location.replace('/membresia-vencida');
        }
      }
      return Promise.reject(error);
    }
    
    // Si la sesión expiró dentro de una ruta protegida
    if ((status === 401 || status === 403) && !esPeticionLogin) {
      localStorage.removeItem('token');
      localStorage.removeItem('nickname');
      localStorage.removeItem('rol');
      localStorage.removeItem('tenantId');
      localStorage.removeItem('clinicaNombre');
      
      if (!window.location.pathname.includes('/login')) {
         window.location.replace('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;