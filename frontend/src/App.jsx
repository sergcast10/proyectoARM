import { useEffect, useState, Suspense } from 'react';
import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Layout from "./components/Layout";
import PageLoader from "./components/ui/PageLoader";
import * as Pages from "./routes/appRoutes";

// 🛡️ ProtectedRoute centralizado con validación en tiempo real de token
const ProtectedRoute = ({ token, children }) => {
  const isAuth = Boolean(token && localStorage.getItem('token'));
  return isAuth ? children : <Navigate to="/login" replace />;
};

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  useEffect(() => {
    const syncToken = () => {
      setToken(localStorage.getItem('token') || null);
    };
    window.addEventListener('storage', syncToken);

    // Silenciar advertencias inofensivas emitidas por extensiones del navegador
    const handleRejection = (event) => {
      if (event.reason && typeof event.reason.message === 'string' && event.reason.message.includes('message channel closed before a response was received')) {
        event.preventDefault();
      }
    };
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      window.removeEventListener('storage', syncToken);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  return (
    <Router>
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Redirección inicial */}
            <Route index element={<Navigate to={token ? "/home" : "/login"} replace />} />

            {/* Login y rutas públicas/independientes */}
            <Route path="login" element={<Pages.Login setToken={setToken} />} />
            <Route path="verificar-receta/:hash" element={<Pages.ValidadorPublico />} />
            <Route path="turnos-tv" element={<Pages.TurnosPantallaTV />} />
            <Route path="turnos-kiosco" element={<Pages.TurnosKiosco />} />
            <Route path="ticket-digital" element={<Pages.TicketDigital />} />
            <Route path="ticket-digital/:numero" element={<Pages.TicketDigital />} />
            <Route path="farmacos-kiosco" element={<Pages.Farmacos isKiosk={true} />} />
            <Route path="membresia-vencida" element={<Pages.MembresiaVencida />} />
            <Route path="planes" element={<Pages.MembresiaVencida />} />
            <Route path="portal-pagos" element={<Pages.MembresiaVencida />} />

            {/* Rutas protegidas bajo Layout */}
            <Route element={<ProtectedRoute token={token}><Layout /></ProtectedRoute>}>
              <Route path="home" element={<Pages.Inicio />} />
              <Route path="dashboard" element={<Pages.Dashboard />} />
              <Route path="facturas" element={<Pages.Facturas />} />
              <Route path="usuarios" element={<Pages.Usuarios />} />
              <Route path="cotizaciones" element={<Pages.Cotizaciones />} />
              <Route path="pacientes" element={<Pages.Pacientes />} />
              <Route path="clientes" element={<Pages.Clientes />} />
              <Route path="medicos" element={<Pages.Medicos />} />
              <Route path="ordenes" element={<Pages.Ordenes />} />
              <Route path="config" element={<Pages.Configuracion />} />
              <Route path="configuracion" element={<Pages.Configuracion />} />
              <Route path="logs" element={<Pages.Logs />} />
              <Route path="laboratorio" element={<Pages.Laboratorio />} />
              <Route path="monitoreo-equipos" element={<Pages.MonitoreoResultados />} />
              <Route path="monitoreo-resultados" element={<Pages.MonitoreoResultados />} />
              <Route path="reportes" element={<Pages.Reportes />} />
              <Route path="citas" element={<Pages.Citas />} />
              <Route path="recetas" element={<Pages.Recetas />} />
              <Route path="farmacos" element={<Pages.Farmacos />} />
              <Route path="turnos" element={<Pages.Turnos />} />
              <Route path="whatsapp" element={<Pages.WhatsAppAgent />} />
              <Route path="whatsapp-agent" element={<Pages.WhatsAppAgent />} />
              <Route path="organizaciones" element={<Pages.Organizaciones />} />
              {/* Fallback para rutas inexistentes protegidas */}
              <Route path="*" element={<Navigate to="/home" replace />} />
            </Route>

            {/* Fallback global */}
            <Route path="*" element={<Navigate to={token ? "/home" : "/login"} replace />} />
          </Routes>
        </Suspense>
      </MotionConfig>
      <ToastContainer limit={3} />
    </Router>
  );
}