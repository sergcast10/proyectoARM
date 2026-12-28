# 💻 Base de Conocimiento para NotebookLM: Arquitectura y Lógica del Frontend

## 1. Resumen Ejecutivo y Propósito
El frontend es una aplicación Single Page Application (SPA) moderna, responsiva y de grado médico desarrollada con **React 18**, **Vite**, **Tailwind CSS** y **Framer Motion**. 
Proporciona la interfaz interactiva para el personal clínico, administrativo y pacientes: consulta médica, agenda, monitoreo de salas de espera, dispensación en farmacia, validación de análisis clínicos y terminales de kiosco de autoservicio.

---

## 2. Tecnologías y Librerías Principales
- **Framework & Empaquetador:** React 18 con Vite (modo producción con división inteligente `manualChunks`).
- **Diseño & Estilos:** Tailwind CSS con tema hospitalario personalizado, paleta de colores semántica y modo oscuro/claro.
- **Micro-animaciones & Transiciones:** Framer Motion (`framer-motion`) para modales, alertas y transiciones de pantalla en kioscos y TV.
- **Formularios & Validación:** React Hook Form (`react-hook-form`) integrado con **Zod** (`@hookform/resolvers/zod`) para tipado estricto y prevención de errores en tiempo de ejecución.
- **Cliente HTTP:** Axios (`axiosInstance.js`) configurado con interceptores automáticos para envío de credenciales (`withCredentials: true`), captura de errores 401/403 y manejo de tokens.
- **Tiempo Real:** Socket.io-client (sincronización instantánea de turnos en TV y estado de vinculación de WhatsApp).
- **Gráficas y Reportes:** Recharts y Lucide React para iconografía médica y de control.

---

## 3. Estructura de Directorios (`frontend/src/`)
- **`pages/`:** Vistas principales de navegación y flujos de negocio.
- **`components/`:** Modales especializados, controles reutilizables (botones, tablas, inputs, badges), layout principal y barra de navegación.
- **`api/`:** Capa de abstracción de peticiones HTTP organizada por entidad (`citas.js`, `farmacos.js`, `facturas.js`, `usuarios.js`, etc.).
- **`validators/`:** Esquemas de validación con Zod (`FarmacoValidator.js`, etc.) para formularios.
- **`data/`:** Datos estáticos y guías interactivas desacopladas (`guiaUsuarioData.js`).
- **`utils/`:** Reglas clínicas puras (`clinicalRules.js`), formateadores de moneda, fechas locales y controladores de impresión térmica.
- **`context/`:** Contextos de estado global (autenticación `AuthContext`, notificaciones toast y tema visual).

---

## 4. Catálogo Detallado de Vistas (`frontend/src/pages/`)

### 1. `Inicio.jsx` & `Dashboard.jsx` (Centro de Mando)
- **Propósito:** Panel principal de bienvenida y visualización de indicadores clave (KPIs) en tiempo real.
- **Funcionalidad:** Métricas de citas programadas del día, pacientes en espera, ingresos proyectados, alertas de medicamentos por caducar y accesos directos a tareas frecuentes.

### 2. `Pacientes.jsx` (Expediente Clínico Electrónico)
- **Propósito:** Gestión integral del padrón de pacientes.
- **Funcionalidad:** Búsqueda rápida por nombre o expediente, visualización de historial clínico, captura de antecedentes patológicos, registro de alergias con alerta visual destacada y generación de ficha en PDF.
- **Componentes clave:** `PacienteModal.jsx` y `HistorialPacienteModal.jsx`.

### 3. `Citas.jsx` (Agenda y Calendario Médico)
- **Propósito:** Planificación de consultas por médico, fecha y especialidad.
- **Funcionalidad:** Calendario visual de citas, estados con código de colores (`agendada`, `en consulta`, `finalizada`, `cancelada`), reprogramación rápida y disparo manual de recordatorios por WhatsApp.

### 4. `Farmacos.jsx` (Gestión Farmacéutica y FEFO)
- **Propósito:** Control estricto de inventario de medicamentos.
- **Funcionalidad:** 
  - Semáforo de caducidad (verde: vigente, amarillo: próximo a expirar en 60 días, rojo: vencido).
  - Control de lotes y stock crítico calculado por la base de datos.
  - Registro de ajustes de entrada/salida y consulta de Kardex individual por producto.
  - **Modularización:** Formulario desacoplado en `FarmacoModal.jsx` con validación Zod y React Hook Form.

### 5. `Recetas.jsx` (Prescripción Médica Segura)
- **Propósito:** Emisión de recetas médicas electrónicas.
- **Funcionalidad:**
  - Búsqueda interactiva de fármacos en catálogo con dosificación sugerida.
  - **Seguridad Farmacológica:** Integración con `clinicalRules.js` para alerta inmediata de alergias cruzadas del paciente e interacciones entre medicamentos prescritos.
  - Impresión directa y descarga de receta en PDF con membrete oficial, firma y código QR de validación.

### 6. `Laboratorio.jsx` & `MonitoreoResultados.jsx` (Análisis Clínicos)
- **Propósito:** Flujo operativo de muestras y estudios clínicos.
- **Funcionalidad:** Registro de parámetros evaluados, comparación automática contra valores de referencia por edad/género, alerta de valores críticos y panel de firma médica digital por parte del químico responsable.

### 7. `Turnos.jsx`, `TurnosKiosco.jsx` & `TurnosPantallaTV.jsx` (Gestión de Sala de Espera)
- **Propósito:** Flujo completo de recepción, atención y llamados de pacientes.
- **Funcionalidades:**
  - **`TurnosKiosco.jsx`:** Interfaz táctil de autoservicio en pantalla completa para que el paciente seleccione su trámite (Consulta, Laboratorio, Farmacia, Pagos) e imprima su ticket físico o escanee su ticket digital.
  - **`TurnosPantallaTV.jsx`:** Pantalla de alta legibilidad para salas de espera que reproduce llamadas sonoras (sintetizador de voz) y muestra el turno llamado y la ventanilla/consultorio asignado en tiempo real mediante WebSockets.
  - **`Turnos.jsx`:** Consola del personal para llamar al siguiente turno, transferir o finalizar atención.

### 8. `Facturas.jsx` (Facturación Fiscal SAT CFDI 4.0)
- **Propósito:** Emisión y consulta de facturas electrónicas válidas ante el SAT.
- **Funcionalidad:** Llenado asistido con autocompletado de RFC, régimen fiscal, desglose de impuestos, timbrado fiscal en un clic y descarga de archivos `.xml` y `.pdf`.

### 9. `WhatsAppAgent.jsx` (Centro de Comunicación IA)
- **Propósito:** Monitoreo y control del agente inteligente de WhatsApp de la clínica.
- **Funcionalidad:** Generación y visualización del código QR para vincular el número de WhatsApp, estado de conexión de la sesión, configuración de respuestas automáticas de Gemini, historial de chats y herramientas de difusión masiva con intervalos de seguridad anti-baneo.

### 10. `ValidadorPublico.jsx` (Portal de Verificación QR)
- **Propósito:** Acceso público de validación de autenticidad.
- **Funcionalidad:** Permite a pacientes o autoridades escanear el código QR impreso en recetas médicas o resultados de laboratorio para verificar la validez, fecha de emisión y firma médica en la base de datos de la clínica sin requerir inicio de sesión.

---

## 5. Optimizaciones de Rendimiento y Empaquetado
- **División de Chunks (`manualChunks` en Vite):**
  - `vendor-react`: Núcleo de React y ReactDOM.
  - `vendor-motion`: Animaciones fluidas con Framer Motion.
  - `vendor-charts`: Gráficas analíticas de Recharts.
  - `vendor-forms`: React Hook Form y validador Zod.
  - `vendor-socket`: Conexión de WebSockets para tiempo real.
  - `vendor-icons`: Librería de iconos Lucide.
- **Cero fugas de consola:** Errores de socket y proxy en entornos locales silenciados en `vite.config.js`.
