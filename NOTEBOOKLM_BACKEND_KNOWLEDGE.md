# 🏥 Base de Conocimiento para NotebookLM: Arquitectura y Lógica del Backend

## 1. Resumen Ejecutivo y Propósito
El backend es una API RESTful con soporte de WebSockets en tiempo real, diseñada para la gestión integral de clínicas médicas, consultorios, laboratorios de análisis clínicos, farmacias hospitalarias y facturación fiscal digital. 
Está construido con **Node.js**, **Express 5**, y **MongoDB** (mediante **Mongoose**), siguiendo estrictamente la modularización **CommonJS** (`require` y `module.exports`), arquitectura multicapa (Rutas -> Controladores -> Servicios / Validadores -> Modelos) y soporte nativo Multi-Tenant.

---

## 2. Tecnologías y Librerías Principales
- **Entorno de ejecución:** Node.js.
- **Framework Web:** Express 5.
- **Base de Datos:** MongoDB con ODM Mongoose 8.
- **Validación de Datos:** Joi (`backend/validators/`).
- **Seguridad:** JWT (JSON Web Tokens), Argon2/Bcryptjs para hash de contraseñas, Helmet, HPP, Express Rate Limit, Cookie Parser.
- **Comunicación en Tiempo Real:** Socket.io (notificaciones instantáneas, pantalla de turnos en TV y sincronización de WhatsApp).
- **Inteligencia Artificial:** `@google/generative-ai` (Gemini Pro/Flash) para asistencia en consultas clínicas, sincronización de fármacos y chatbot conversacional de WhatsApp.
- **Integraciones:**
  - **WhatsApp:** `whatsapp-web.js` con soporte multi-sesión por clínica y cron automático de recordatorios 24h.
  - **Facturación SAT (México):** `facturapi` (CFDI 4.0), generación y firmado de timbres fiscales, códigos QR de validación fiscal.
  - **Generación de Documentos:** `pdfkit` (recetas médicas oficiales con QR, resultados de laboratorio con firma electrónica y códigos de barras, expedientes clínicos y reportes en Excel con `exceljs`).

---

## 3. Modelo de Datos y Esquemas Mongoose (`backend/models/`)
Todos los modelos cuentan con indexación y aislamiento de datos por clínica a través del campo `tenantId`:

1. **`Usuario.js`:** Personal de la clínica (administradores, médicos, laboratoristas, recepcionistas, cajeros, farmacéuticos). Maneja contraseñas hasheadas, roles (`admin`, `medico`, `recepcion`, `laboratorista`, `farmacia`, `cajero`), tokens 2FA (TOTP) y estado de activación.
2. **`paciente.js`:** Ficha de identificación completa, antecedentes heredofamiliares, patológicos y no patológicos, alergias registradas (crítico para seguridad farmacológica), tipo de sangre, signos vitales históricos y contacto de emergencia.
3. **`citas.js`:** Gestión de agenda médica. Relaciona paciente y médico, fecha y hora, motivo de consulta, estado (`pendiente`, `agendada`, `confirmada`, `cancelada`, `completada`), notas clínicas y bandera `recordatorio24hEnviado`.
4. **`Turno.js`:** Flujo de sala de espera y asignación de ventanilla/consultorio. Códigos alfanuméricos de turno (ej. C-01, L-05), tiempos de espera y atención, estados (`esperando`, `llamando`, `atendiendo`, `completado`, `cancelado`).
5. **`farmaco.js`:** Inventario de medicamentos bajo estrategia **FEFO** (First Expired, First Out). Control de lotes, fechas de vencimiento, stock actual, stock mínimo, precio de adquisición, precio de venta, clasificación terapéutica y alertas de riesgo.
6. **`receta.js`:** Prescripciones emitidas por médicos. Detalle de medicamentos (dosis, frecuencia, duración), diagnóstico codificado con CIE-11, observaciones, firma digital, código de autenticación hash y código QR verificable.
7. **`resultado.js` / `estudioClinico.js`:** Pruebas y análisis de laboratorio. Valores de referencia, unidades de medida, parámetros evaluados, interpretación clínica, firma electrónica del responsable del laboratorio y código de verificación pública.
8. **`Factura.js`:** Comprobantes fiscales digitales (CFDI 4.0). Información del emisor y receptor (RFC, régimen fiscal, código postal), desglose de conceptos, impuestos (IVA/ISR), UUID fiscal timbrado por SAT/Facturapi y PDF/XML almacenados.
9. **`WhatsAppConfig.js` / `WhatsAppMensaje.js`:** Parámetros de automatización del bot por clínica (prompt personalizado de IA, bienvenida, respuestas rápidas, números autorizados) e historial de mensajes entrantes y salientes.
10. **`Log.js`:** Bitácora inmutable de auditoría del sistema: almacena usuario, acción (`login`, `crear_cita`, `dispensar_farmaco`, `firmar_resultado`), recurso, dirección IP del cliente y User-Agent.

---

## 4. Estructura de Rutas y Endpoints API (`backend/routes/`)
Todos los endpoints protegidos requieren autenticación mediante JWT procesada en `backend/middleware/validar.js`.

### Autenticación y Cuentas (`/api/auth`)
- `POST /api/auth/login`: Autenticación con usuario/correo y contraseña. Genera JWT en cookie `HttpOnly` y emite registro en bitácora con IP.
- `POST /api/auth/logout`: Invalidación de sesión y limpieza de cookies.
- `GET /api/auth/perfil`: Consulta de datos del usuario en sesión activa.
- `POST /api/auth/2fa/generar` & `POST /api/auth/2fa/verificar`: Configuración de doble factor con TOTP (Google Authenticator).

### Pacientes (`/api/pacientes`)
- `GET /api/pacientes`: Búsqueda y listado paginado de pacientes (filtro por nombre, CURP, expediente).
- `POST /api/pacientes`: Alta de nuevo paciente (validado con Joi).
- `GET /api/pacientes/:id`: Expediente clínico integral e historial de consultas.
- `PUT /api/pacientes/:id`: Actualización de datos demográficos o clínicos.
- `GET /api/pacientes/:id/historial-pdf`: Generación al vuelo de expediente en PDF.

### Citas Médicas (`/api/citas`)
- `GET /api/citas`: Consulta de agenda médica por rango de fechas, médico o estado.
- `POST /api/citas`: Creación y reserva de cita médica con validación de disponibilidad horaria.
- `PUT /api/citas/:id/estado`: Cambio de estado (`confirmada`, `cancelada`, `en_consulta`).
- `GET /api/citas/kpis`: Métricas de ausentismo, puntualidad y ocupación.

### Farmacia y Dispensación (`/api/farmacos`)
- `GET /api/farmacos`: Catálogo de inventario con semáforo de caducidad y cálculo de stock crítico nativo en MongoDB con `$expr`.
- `POST /api/farmacos`: Registro de nuevo medicamento o lote (validado con Joi).
- `PUT /api/farmacos/:id`: Modificación de precios, límites de stock y alertas.
- `POST /api/farmacos/dispensar`: Dispensación de recetas aplicando política FEFO y registro en Kardex.
- `GET /api/farmacos/kpis`: Métricas financieras calculadas con pipeline de `$aggregate` (valor total del inventario, productos por expirar, margen promedio).

### Recetas Médicas (`/api/recetas`)
- `GET /api/recetas`: Listado y búsqueda de recetas emitidas.
- `POST /api/recetas`: Generación de receta con validación de interacciones y alergias.
- `GET /api/recetas/:id/pdf`: Emisión de PDF oficial de la receta con código QR firmado.

### Laboratorio y Resultados (`/api/laboratorio`, `/api/resultados`)
- `GET /api/resultados`: Lista de órdenes de laboratorio y estado de proceso.
- `POST /api/resultados`: Captura de valores de análisis.
- `POST /api/resultados/:id/validar-firma`: Firma médica electrónica del responsable; registra log de auditoría con IP.
- `GET /api/resultados/:id/pdf`: Descarga del informe con membrete, firma y código QR.

### Turnos y Sala de Espera (`/api/turnos`)
- `POST /api/turnos/kiosco`: Emisión rápida de ticket desde terminal de autoservicio.
- `GET /api/turnos/pantalla`: Endpoint optimizado para la pantalla de televisión/llamado en sala.
- `POST /api/turnos/:id/llamar`: Emisión de evento WebSocket para anunciar turno por voz/pantalla.

### WhatsApp y Recordatorios (`/api/whatsapp`)
- `GET /api/whatsapp/qr`: Generación de código QR para vinculación de la sesión de WhatsApp Web.
- `GET /api/whatsapp/estado`: Consulta de conectividad del agente.
- `POST /api/whatsapp/difusion`: Envíos masivos con pausas anti-spam automáticas.
- `POST /api/whatsapp/enviar`: Envío directo de confirmaciones o documentos PDF (recetas/resultados).

### Facturación Fiscal SAT (`/api/facturas`)
- `POST /api/facturas/timbrar`: Emisión de CFDI 4.0 con Facturapi, sellado digital y generación de código QR fiscal.
- `GET /api/facturas/:id/xml` & `GET /api/facturas/:id/pdf`: Descarga de comprobantes fiscales legales.

---

## 5. Servicios y Procesos en Segundo Plano (`backend/services/`)
- **`whatsappService.js`:** Orquestador de instancias de WhatsApp por clínica. Soporta recepción de respuestas automáticas de pacientes (confirmar cita con "1", cancelar con "2").
- **`whatsappRemindersCron.js`:** Tarea programada en segundo plano que busca periódicamente citas de las próximas 24 horas y envía el mensaje de recordatorio interactivo.
- **`geminiService.js`:** Integración con Google Gemini para análisis de síntomas, síntesis de recetas e inteligencia farmacéutica.
- **`stampingService.js`:** Conexión y timbrado con PAC/Facturapi para el SAT.
- **`qrSAT.js`:** Construcción del formato oficial del código QR bidimensional del SAT.
- **`tenantContext.js`:** Manejo del contexto de inquilino asíncrono para garantizar que cada clínica sólo acceda a su propia información en bases de datos compartidas.
