import { useEffect, useState } from 'react';
import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Layout from "./components/Layout";
import Clientes from "./pages/Clientes";
import Configuracion from "./pages/Configuracion";
import Cotizaciones from "./pages/Cotizacion";
import Dashboard from "./pages/Dashboard";
import Facturas from "./pages/Facturas";
import Inicio from "./pages/Inicio";
import Laboratorio from "./pages/Laboratorio";
import Login from "./pages/Login";
import Logs from "./pages/Logs";
import Medicos from "./pages/Medicos";
import MonitoreoResultados from "./pages/MonitoreoResultados";
import Ordenes from "./pages/Ordenes";
import Pacientes from "./pages/Pacientes";
import Reportes from "./pages/Reportes";
import Usuarios from "./pages/Usuarios";
import ValidadorPublico from "./pages/ValidadorPublico";
import PruebaPDF from "./pages/PruebaPDF";
import Citas from "./pages/Citas";
import Recetas from "./pages/Recetas";
import Farmacos from "./pages/Farmacos";

// ✅ ProtectedRoute centralizado
const ProtectedRoute = ({ token, children }) => {
  return token ? children : <Navigate to="/login" replace />;
};

export default function App() {
  const [token, setToken] = useState(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) setToken(storedToken);
  }, []);

  console.log("🌐 API activa:", import.meta.env.VITE_API_URL);
  console.log("🔐 Token en App:", token);

  return (
    <Router>
      <Routes>
        {/* Redirección inicial */}
        <Route index element={<Navigate to={token ? "/home" : "/login"} replace />} />

        {/* Login y rutas sin protección */}
        <Route path="login" element={<Login setToken={setToken} />} />
        <Route path="verificar-receta/:hash" element={<ValidadorPublico />} />
        <Route path="prueba-pdf" element={<PruebaPDF />} />

        {/* Rutas protegidas bajo Layout */}
        <Route element={<ProtectedRoute token={token}><Layout /></ProtectedRoute>}>
          <Route path="home" element={<Inicio />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="facturas" element={<Facturas />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="cotizaciones" element={<Cotizaciones />} />
          <Route path="pacientes" element={<Pacientes />} />
          <Route path="clientes" element={<Clientes />} />
          <Route path="medicos" element={<Medicos />} />
          <Route path="ordenes" element={<Ordenes />} />
          <Route path="config" element={<Configuracion />} />
          <Route path="logs" element={<Logs />} />
          <Route path="laboratorio" element={<Laboratorio />} />
          <Route path="monitoreo-equipos" element={<MonitoreoResultados />} />
          <Route path="reportes" element={<Reportes />} />
          <Route path="citas" element={<Citas />} />
          <Route path="recetas" element={<Recetas />} />
          <Route path="farmacos" element={<Farmacos />} />
        </Route>
      </Routes>
      <ToastContainer limit={3} />
    </Router>
  );
}