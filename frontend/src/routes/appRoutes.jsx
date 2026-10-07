import { lazy } from 'react';

// 🚀 Carga perezosa (Code Splitting) de páginas independientes y públicas
export const Login = lazy(() => import('../pages/Login'));
export const ValidadorPublico = lazy(() => import('../pages/ValidadorPublico'));
export const TurnosPantallaTV = lazy(() => import('../pages/TurnosPantallaTV'));
export const TurnosKiosco = lazy(() => import('../pages/TurnosKiosco'));
export const TicketDigital = lazy(() => import('../pages/TicketDigital'));
export const MembresiaVencida = lazy(() => import('../pages/MembresiaVencida'));

// 🚀 Carga perezosa de páginas protegidas (dentro del Layout principal)
export const Inicio = lazy(() => import('../pages/Inicio'));
export const Dashboard = lazy(() => import('../pages/Dashboard'));
export const Facturas = lazy(() => import('../pages/Facturas'));
export const Usuarios = lazy(() => import('../pages/Usuarios'));
export const Cotizaciones = lazy(() => import('../pages/Cotizacion'));
export const Pacientes = lazy(() => import('../pages/Pacientes'));
export const Clientes = lazy(() => import('../pages/Clientes'));
export const Medicos = lazy(() => import('../pages/Medicos'));
export const Ordenes = lazy(() => import('../pages/Ordenes'));
export const Configuracion = lazy(() => import('../pages/Configuracion'));
export const Logs = lazy(() => import('../pages/Logs'));
export const Laboratorio = lazy(() => import('../pages/Laboratorio'));
export const MonitoreoResultados = lazy(() => import('../pages/MonitoreoResultados'));
export const Reportes = lazy(() => import('../pages/Reportes'));
export const Citas = lazy(() => import('../pages/Citas'));
export const Recetas = lazy(() => import('../pages/Recetas'));
export const Farmacos = lazy(() => import('../pages/Farmacos'));
export const Turnos = lazy(() => import('../pages/Turnos'));
export const WhatsAppAgent = lazy(() => import('../pages/WhatsAppAgent'));
export const Organizaciones = lazy(() => import('../pages/Organizaciones'));
