import axios from "axios";

axios.defaults.headers.common['x-requested-by'] = undefined;


const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true
});

axiosInstance.interceptors.response.use(
  response => response,
  error => {
    console.error("Error en la respuesta Axios:", error.response?.status, error.message);
    return Promise.reject(error);
  }
);

export default axiosInstance;