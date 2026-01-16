import { useEffect, useState } from 'react';
import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';

import Layout from "../views/components/Layout";
import Clientes from "../views/pages/Clientes";
import Configuracion from "../views/pages/Configuracion";
import Cotizaciones from "../views/pages/Cotizacion";
import Dashboard from "../views/pages/Dashboard";
import Facturas from "../views/pages/Facturas";
import Inicio from "../views/pages/Inicio";
import Login from "../views/pages/Login";
import Medicos from "../views/pages/Medicos";
import Ordenes from "../views/pages/Ordenes";
import Pacientes from "../views/pages/Pacientes";
import Usuarios from "../views/pages/Usuarios";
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

        {/* Login sin protección */}
        <Route path="login" element={<Login setToken={setToken} />} />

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
        </Route>
      </Routes>
    </Router>
  );
}