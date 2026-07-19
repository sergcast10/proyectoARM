# Documentación del Proyecto - Dashboard Administrativo

Este documento proporciona una visión general técnica del sistema, incluyendo las librerías utilizadas, la estructura de la API, y el funcionamiento tanto del backend como del frontend.

---

## 🛠️ Librerías y Sistemas de Instalación

### Requisitos Previos
- **Node.js**: Entorno de ejecución para Javascript.
- **MongoDB**: Base de datos NoSQL utilizada para el almacenamiento.

### Instalación General
Para preparar el sistema por primera vez, ejecute los siguientes comandos en la raíz del proyecto:

```bash
# 1. Instalar dependencias de la raíz (Administrador de procesos)
npm install

# 2. Instalar dependencias del Backend
cd backend
npm install

# 3. Instalar dependencias del Frontend
cd ../frontend
npm install
```

### Librerías Principales
| Módulo | Librerías Clave | Propósito |
| :--- | :--- | :--- |
| **Backend** | `express`, `mongoose` | Framework web y ORM para base de datos. |
| | `jsonwebtoken`, `bcryptjs` | Seguridad, autenticación y cifrado de contraseñas. |
| | `pdfkit`, `exceljs` | Generación dinámica de reportes y documentos. |
| | `socket.io` | Comunicación en tiempo real (notificaciones). |
| | `swagger-ui-express` | Documentación interactiva de la API. |
| **Frontend** | `react`, `vite` | Librería de UI y herramienta de construcción rápida. |
| | `axios` | Cliente HTTP para consumo de API. |
| | `react-hook-form`, `zod` | Gestión de formularios y validaciones estrictas. |
| | `framer-motion` | Animaciones fluidas y transiciones premium. |
| | `recharts` | Visualización de datos y gráficos analíticos. |
| | `sweetalert2`, `react-toastify` | Notificaciones y diálogos interactivos. |

---

## 📡 Resumen de la API

La API es el núcleo del sistema, desarrollada con **Node.js (Express)** y **MongoDB**. Su función principal es servir como puente entre la base de datos y la interfaz de usuario, gestionando:
- Procesamiento de datos CFDI 4.0 para facturación.
- Gestión de catálogos (Médicos, Clientes, Pacientes).
- Lógica de negocio para presupuestos y órdenes de servicio.
- Registro de auditoría (Logs) de todas las acciones críticas.

---

## 🏗️ Arquitectura del Backend

### 📝 Modelos (Models)
Ubicados en `backend/models/`, definen la estructura de los datos:
- **`usuario.js`**: Perfiles de acceso, roles y credenciales seguras.
- **`cliente.js`**: Datos fiscales (RFC, Razón Social) y contacto de clientes comerciales.
- **`paciente.js`**: Información personal y clínica de los pacientes.
- **`medico.js`**: Catálogo de médicos con especialidades.
- **`factura.js`**: Estructura compleja de facturas con conceptos, impuestos (IVA), y metadatos del SAT (UUID, Sellos).
- **`cotizaciones.js`**: Detalle de presupuestos con estados de "facturado" o "pendiente".
- **`ordenes.js`**: Registro técnico de servicios solicitados.
- **`configuracion.js`**: Datos globales del emisor (Tu empresa) y folios iniciales.
- **`log.js`**: Registro histórico de acciones realizadas en el sistema.

### 🎮 Controladores (Controllers)
Ubicados en `backend/controllers/`, contienen la lógica detrás de cada ruta:
- **`authController.js`**: Maneja el inicio de sesión y la validación de tokens.
- **`facturaController.js`**: Controla el ciclo de vida de una factura, incluyendo el "Timbrado" (simulación oficial), y la generación de archivos PDF/Excel.
- **`cotizacionController.js`**: Gestiona la creación de presupuestos y su conversión automática a facturas.
- **`clienteController.js` / `pacienteController.js`**: Funciones CRUD para el mantenimiento de catálogos.
- **`configuracionController.js`**: Permite actualizar el logo y datos fiscales del emisor.

---

## 💻 Arquitectura del Frontend

### 🖼️ Páginas Principales (Views)
- **Dashboard**: Panel de control con métricas financieras y estadísticas.
- **Facturas**: Vista de administración de documentos emitidos con opciones de descarga y timbrado.
- **Cotización**: Gestión de presupuestos con filtros avanzados.
- **Pacientes/Clientes/Médicos/Usuarios**: Módulos de gestión de catálogos.
- **Logs**: Bitácora de actividades del sistema en tiempo real.

### 🧩 Componentes Críticos y Métodos

#### `FacturaModal.jsx` (Gestión de Facturación)
- **`handleTimbradoClick`**: Realiza una validación doble antes de enviar los datos al proceso de timbrado oficial, mostrando un resumen final al usuario.
- **`aplicarDatosCotizacion`**: Importa automáticamente todos los datos de un presupuesto existente para evitar errores de captura manual.
- **`cargarDatosEjemplo`**: Función de utilidad para acelerar pruebas llenando el formulario con datos válidos predefinidos.
- **`capturarFactura`**: Envía el payload final a la API para persistencia.

#### `CotizacionModal.jsx` (Generador de Presupuestos)
- **`agregarServicio`**: Permite añadir múltiples conceptos a la tabla. Soporta dos modos:
    - *Por Cantidad*: Suma servicios de forma numérica.
    - *Por Paciente*: Genera una línea por cada paciente seleccionado para un seguimiento detallado.
- **`onSubmit`**: Valida y procesa el guardado o actualización de la cotización.
- **`actualizarCampoFila`**: Permite editar precios y cantidades directamente dentro de la tabla de servicios.

#### `AdvancedFilter.jsx`
- Componente especializado en realizar búsquedas multidimensionales (por cliente, rango de fechas, estados, etc.) en las tablas principales.

#### `Sidebar.jsx`
- Navegación principal del sistema con animaciones interactivas y organización lógica de módulos.

---
*Documentación generada para facilitar el mantenimiento y escalabilidad del proyecto.*
