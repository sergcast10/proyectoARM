import axiosInstance from "./axiosInstance";

export const obtenerLogs = async (page = 1, limit = 50, campo, valor) => {
  try {
    let url = `/logs?page=${page}&limit=${limit}`;
    if (campo && valor) url += `&campo=${campo}&valor=${valor}`;
    const res = await axiosInstance.get(url);
    return res.data;
  } catch (err) {
    console.error("Error al obtener logs:", err);
    throw err;
  }
};
