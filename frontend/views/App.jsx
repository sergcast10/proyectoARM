import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import Facturas from '@/pages/Facturas';
import Usuarios from '@/pages/Usuarios';
import Cotizaciones from '@/pages/Cotizacion';
import Dashboard from '@/pages/Dashboard';
import Inicio from '@/pages/Inicio';
import Login from '@/pages/Login';
import Pacientes from '@/pages/Pacientes';
import Clientes from '@/pages/Clientes';
import Medicos from '@/pages/Medicos';
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/Login" />;
};

export default function App() {
  const token = localStorage.getItem('token');

  return (
    <Router>
      <Routes>
        {/* Redirección inteligente */}
        <Route index element={<Navigate to={token ? "/home" : "/Login"} />} />

        {/* Login sin protección */}
        <Route path="Login" element={<Login />} />

        {/* Rutas protegidas bajo Layout */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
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