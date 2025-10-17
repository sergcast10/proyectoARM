import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

import Facturas from "@/views/pages/Facturas";
import Usuarios from "@/views/pages/Usuarios";
import Cotizaciones from "@/views/pages/Cotizacion";
import Dashboard from "@/views/pages/Dashboard";
import Inicio from '@/views/pages/Inicio';
import Login from '@/views/pages/Login';
import Pacientes from '@/views/pages/Pacientes';
import Clientes from '@/views/pages/Clientes';
import Medicos from '@/views/pages/Medicos';
import Layout from '@/views/components/Layout';

// ✅ ProtectedRoute centralizado
const ProtectedRoute = ({ token, children }) => {
  return token ? children : <Navigate to="/login" replace />;
};

export default function App() {
  const [token, setToken] = useState(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    setToken(storedToken);
  }, []);

  console.log("🌐 API activa:", import.meta.env.VITE_API_URL);

  return (
    <Router>
      <Routes>
        {/* Redirección inicial */}
        <Route index element={<Navigate to={token ? "/home" : "/login"} replace />} />

        {/* Login sin protección */}
        <Route path="login" element={<Login />} />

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
        </Route>
      </Routes>
    </Router>
  );
}