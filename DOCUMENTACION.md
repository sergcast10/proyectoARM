# Documentación Técnica: Proyecto Dashboard Invoicing

Este documento proporciona una visión general completa del proyecto, su arquitectura, dependencias y funcionalidades clave.

## 📋 Índice
1. [Resumen del Proyecto](#resumen-del-proyecto)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
   - [Estructura del Backend](#estructura-del-backend)
   - [Estructura del Frontend](#estructura-del-frontend)
3. [Dependencias y Tecnologías](#dependencias-y-tecnologías)
   - [Backend (Node.js)](#backend-nodejs)
   - [Frontend (React)](#frontend-react)
4. [Módulos Principales](#módulos-principales)
5. [Instrucciones de Ejecución](#instrucciones-de-ejecución)
6. [Seguridad y Validaciones](#seguridad-y-validaciones)

---

## 🚀 Resumen del Proyecto
El sistema es una plataforma de gestión administrativa y facturación electrónica (CFDI 4.0) diseñada para el sector médico/administrativo. Permite gestionar pacientes, clientes, doctores, cotizaciones y emitir facturas con timbrado electrónico.

**Tecnologías Base:** stack MERN (MongoDB, Express, React, Node.js).

---

## 🏗️ Arquitectura del Sistema

### Estructura del Backend (`/backend`)
El servidor está construido con Express y sigue un patrón de diseño modular:
- **`models/`**: Definiciones de esquemas de MongoDB (Mongoose). Ej: `factura.js`, `usuario.js`.
- **`controllers/`**: Lógica de negocio y procesamiento de datos.
- **`routes/`**: Definición de los endpoints de la API.
- **`middleware/`**: Funciones intermedias como la validación de tokens JWT (`validar.js`).
- **`utils/`**: Utilidades para generación de PDF, Excel, XML y logs de actividad.
- **`validators/`**: Esquemas de validación manual (Joi) para asegurar la integridad de los datos.
- **`socketHandlers/`**: Gestión de eventos en tiempo real (Socket.io).

### Estructura del Frontend (`/frontend`)
Aplicación SPA moderna construida con React y Vite:
- **`views/pages/`**: Pantallas principales (Dashboard, Bitácora, Facturas, Clientes).
- **`views/components/`**: Componentes de UI reutilizables (Modales, Tablas, Inputs personalizados).
- **`api/`**: Clientes de Axios centralizados para la comunicación con el backend.
- **`hooks/`**: Lógica de estado compartida y efectos personalizados.

---

## 📦 Dependencias y Tecnologías

### Backend (Node.js)
| Paquete | Propósito |
| :--- | :--- |
| `express` | Framework web principal. |
| `mongoose` | ORM para interactuar con MongoDB. |
| `jsonwebtoken` | Generación y verificación de tokens de seguridad (JWT). |
| `joi` | Validación de esquemas de datos entrantes. |
| `pdfkit` | Generación dinámica de facturas en PDF. |
| `exceljs` | Generación de reportes y facturas en formato Excel. |
| `socket.io` | Comunicación bidireccional en tiempo real para notificaciones. |
| `argon2` / `bcryptjs` | Hashing seguro de contraseñas. |
| `multer` | Gestión de carga de archivos (imágenes/documentos). |
| `xml2js` | Manipulación de XML necesaria para facturación CFDI. |
| `dotenv` | Gestión de variables de entorno seguras. |

### Frontend (React)
| Paquete | Propósito |
| :--- | :--- |
| `react` / `react-dom` | Biblioteca core para la interfaz de usuario. |
| `react-router-dom` | Gestión de navegación y rutas protegidas. |
| `axios` | Cliente HTTP para consumir la API del backend. |
| `tailwindcss` | Framework de estilos CSS para diseño moderno y responsivo. |
| `framer-motion` | Animaciones fluidas en la interfaz. |
| `react-hook-form` | Gestión optimizada de formularios. |
| `zod` | Esquemas de validación tipados para el frontend. |
| `recharts` | Visualización de datos y gráficos analíticos. |
| `sweetalert2` | Diálogos y alertas interactivas premium. |
| `react-toastify` | Notificaciones flotantes tipo "toast". |

---

## 🛠️ Módulos Principales
1. **Facturación (CFDI 4.0)**: Generación, timbrado (simulado y real), cancelación y visualización de facturas.
2. **Asistente Mágico ✨**: Sistema de pre-llenado inteligente basado en datos de clientes existentes.
3. **Gestión de Clientes/Pacientes**: CRUD completo con validación de datos fiscales.
4. **Bitácora (Logs)**: Registro detallado de todas las acciones de los usuarios para auditoría.
5. **Dashboard**: Resumen visual de métricas financieras y actividades recientes.

---

## ⚙️ Instrucciones de Ejecución
En la raíz del proyecto, ejecuta el siguiente comando para iniciar ambos entornos (Frontend y Backend) simultáneamente:

```bash
npm run dev
```

---

## 🛡️ Seguridad y Validaciones
- **Autenticación**: Las rutas sensibles requieren un encabezado `Authorization: Bearer <token>`.
- **Integridad**: Todas las entradas son validadas por esquemas robustos antes de ser procesadas por la base de datos.
- **Trazabilidad**: Cada cambio (creación, edición, eliminación) se registra automáticamente con el usuario, IP y marca de tiempo.
