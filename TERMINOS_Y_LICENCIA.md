# TÉRMINOS Y CONDICIONES DE USO, CONTRATO DE LICENCIA DE SOFTWARE (EULA) Y DESCARGO DE RESPONSABILIDAD MÉDICA INTEGRAL

**Última actualización:** 26 de Marzo de 2026  
**Software:** HIS PRO (Hospital & Laboratory Information System)  
**Versión de la Licencia:** 2.4-PROD  

---

## PREÁMBULO Y ACEPTACIÓN VINCULANTE

EL PRESENTE DOCUMENTO CONSTITUYE UN ACUERDO LEGAL VINCULANTE ENTRE EL USUARIO FINAL (EN ADELANTE, «EL CLIENTE», «EL LICENCIATARIO» O «EL USUARIO») Y EL DESARROLLADOR/PROVEEDOR DEL SOFTWARE (EN ADELANTE, «EL LICENCIANTE» O «EL PROVEEDOR»).

AL DESCARGAR, INSTALAR, EJECUTAR EN CONTENEDORES DOCKER, ACCEDER VÍA WEB, INICIAR SESIÓN O UTILIZAR CUALQUIER MÓDULO DEL SISTEMA **HIS PRO**, EL CLIENTE MANIFIESTA DE MANERA EXPRESA, LIBRE E INFORMADA SU CONFORMIDAD Y ACEPTACIÓN TOTAL DE TODAS Y CADA UNA DE LAS CLÁUSULAS, DESCARGOS DE RESPONSABILIDAD, LIMITACIONES DE GARANTÍA Y CONDICIONES ESTIPULADAS EN ESTE INSTRUMENTO. SI NO ESTÁ DE ACUERDO CON ESTOS TÉRMINOS, DEBERÁ ABSTENERSE DE INSTALAR, COPIAR O UTILIZAR EL SOFTWARE.

---

## 1. DEFINICIONES
* **«Software» / «Sistema»:** El conjunto de programas de cómputo, código fuente, código compilado en JavaScript/Node.js/React, contenedores Docker, bases de datos no relacionales (MongoDB), scripts de despliegue, componentes de interfaz de usuario, módulos de comunicación serial y socket (HL7/LIS), interfaces de inteligencia artificial y documentación técnica denominados colectivamente **HIS PRO**.
* **«Organización / Clínica»:** Entidad pública o privada, hospital, clínica, consultorio o laboratorio que adquiere o implementa el software para la gestión de sus procesos.
* **«Usuario Final»:** Toda persona física (médicos, químicos, laboratoristas, enfermeros, recepcionistas, administradores, pacientes o clientes) que acceda con credenciales al sistema.
* **«Expediente Clínico Electrónico»:** Conjunto de información de salud de los pacientes almacenada electrónicamente bajo la titularidad y custodia del Cliente.

---

## 2. DESCARGO DE RESPONSABILIDAD MÉDICA, FARMACOLÓGICA Y DE LABORATORIO (CRÍTICO)

### 2.1. Naturaleza No Médica del Software
El Software ha sido diseñado y programado como una **herramienta tecnológica de apoyo administrativo, archivo digital, interoperabilidad de equipos de laboratorio (LIS) y registro de información clínica**. **EN NINGÚN CASO EL SOFTWARE CONSTITUYE UN DISPOSITIVO MÉDICO DE DIAGNÓSTICO AUTOMATIZADO NI UN SISTEMA DE SOPORTE VITAL.**

### 2.2. Exclusividad del Juicio Clínico Humano
Toda decisión clínica, diagnóstica, terapéutica, quirúrgica o preventiva realizada por médicos o profesionales de la salud que utilicen el sistema es de la **exclusiva y absoluta responsabilidad del profesional firmante y colegiado**. 
* **Prescripción de Medicamentos y Dosis:** La sugerencia de fármacos, interacción de medicamentos, cálculo de dosis por peso/edad o plantillas preconfiguradas son meras referencias tipográficas. El médico tratante está obligado legal y éticamente a verificar la pertinencia, dosificación y contraindicaciones de cada receta médica antes de su firma y entrega al paciente.
* **Resultados de Laboratorio Clínico:** Los datos capturados o extraídos de analizadores automatizados mediante puertos seriales, sockets TCP/IP o tramas HL7/ASTM deben ser formalmente revisados, calibrados, validados e interpretados por un Químico Farmacobiólogo, Patólogo Clínico o profesional de laboratorio autorizado antes de emitir un dictamen diagnóstico al paciente.
* **Módulo de Inteligencia Artificial (Gemini LLM / Asistente de Voz / NLP):** Las transcripciones de voz, resúmenes de expediente y sugerencias emitidas por modelos de lenguaje son generadas de forma probabilística. Ninguna recomendación de la IA debe considerarse una orden médica sin la debida ratificación y firma del facultativo.

---

## 3. CONCESIÓN DE LICENCIA Y RESTRICCIONES DE USO

### 3.1. Alcance de la Licencia
Sujeto a los términos de este contrato, el Licenciante otorga al Cliente una licencia no exclusiva, intransferible, revocable y limitada para instalar y ejecutar el Software en servidores locales, instancias virtuales o contenedores Docker bajo su control administrativo directo.

### 3.2. Prohibiciones y Restricciones
El Cliente y sus usuarios se comprometen a no realizar ni permitir a terceros:
1. Utilizar el sistema para fines ilícitos, falsificación de recetas médicas, emisión de certificados de defunción apócrifos o simulación fiscal.
2. Realizar ingeniería inversa, descompilación, desensamblado o extracción no autorizada de algoritmos propietarios fuera del alcance del código de código abierto de dependencias públicas.
3. Alquilar, arrendar, sublicenciar, revender o comercializar el software a terceros bajo esquemas de franquicia no autorizados sin previo consentimiento por escrito del Licenciante.
4. Desactivar, vulnerar o alterar los mecanismos de seguridad, validación de membresías SaaS, firmas criptográficas de recetas o middlewares de autenticación (JWT/Argon2).

---

## 4. LIMITACIÓN DE GARANTÍA Y PROVISIÓN «TAL CUAL» («AS IS»)

### 4.1. Exclusión de Garantías Implícitas
EL SOFTWARE SE PROPORCIONA «TAL CUAL» («AS IS») Y «SEGÚN DISPONIBILIDAD» («AS AVAILABLE»), CON TODOS SUS DEFECTOS Y SIN GARANTÍA DE NINGÚN TIPO. EL LICENCIANTE DESCONOCE Y EXCLUYE EXPRESAMENTE TODAS LAS GARANTÍAS, CONDICIONES O DECLARACIONES, SEAN EXPRESAS, IMPLÍCITAS O LEGALES, INCLUYENDO DE MANERA ENUNCIATIVA PERO NO LIMITATIVA:
* GARANTÍAS IMPLÍCITAS DE COMERCIABILIDAD Y CALIDAD SATISFACTORIA.
* IDONEIDAD PARA UN PROPÓSITO, ESPECIALIDAD MÉDICA O RÉGIMEN FISCAL PARTICULAR.
* FUNCIONAMIENTO ININTERRUMPIDO, LIBRE DE ERRORES O 100% EXENTO DE VULNERABILIDADES INFORMÁTICAS.

### 4.2. Infraestructura y Entorno de Ejecución
El Cliente es el único responsable de suministrar y mantener el entorno operativo adecuado, incluyendo:
* Servidores con capacidad suficiente de CPU y memoria RAM para soportar Docker Desktop o Docker Engine.
* Sistemas de alimentación ininterrumpida (UPS / No-Break) para prevenir la corrupción de la base de datos de MongoDB ante cortes eléctricos.
* Conectividad a internet estable para la sincronización de APIs externas (Facturación, WhatsApp, Correo).
* Cableado de red LAN apantallado y adaptadores USB-Serial libres de interferencias electromagnéticas para la conexión con analizadores clínicos.

---

## 5. LÍMITE ABSOLUTO DE RESPONSABILIDAD E INDEMNIZACIÓN

### 5.1. Exclusión de Daños Consecuenciales y Lucro Cesante
EN NINGÚN CASO EL LICENCIANTE, SUS DESARROLLADORES, EMPLEADOS, COLABORADORES O DISTRIBUIDORES SERÁN RESPONSABLES ANTE EL CLIENTE O TERCEROS POR:
* Daños directos, indirectos, incidentales, punitivos, especiales, ejemplares o consecuenciales.
* Daño moral, reclamaciones por mala práctica médica o fallecimiento de pacientes.
* Pérdida de ingresos, lucro cesante, interrupción comercial o multas impuestas por autoridades sanitarias (COFEPRIS, FDA, etc.) o fiscales (SAT).
* Pérdida, alteración o corrupción de registros, historiales médicos, recetas o datos de pacientes.

### 5.2. Límite Monetario de Responsabilidad
En aquellos supuestos en que la legislación aplicable no permita la exclusión total de responsabilidad, la responsabilidad total agregada y acumulativa del Licenciante frente al Cliente por cualquier reclamación derivada de este contrato **estará estrictamente limitada al monto total efectivamente pagado por el Cliente al Licenciante por la licencia del software durante los tres (3) meses inmediatamente anteriores al hecho generador**, o a la cantidad de $100.00 USD (Cien Dólares de los Estados Unidos de América), lo que resulte menor.

---

## 6. PROTECCIÓN DE DATOS PERSONALES, PRIVACIDAD Y EXPEDIENTE CLÍNICO

### 6.1. Distinción de Roles (Responsable vs. Encargado)
* **El Cliente (Clínica / Organización):** Es el **Único y Exclusivo Responsable del Tratamiento de Datos Personales y Datos Sensibles de Salud** (Data Controller) de conformidad con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP), la Norma Oficial Mexicana NOM-004-SSA3-2012, NOM-024-SSA3-2012, el Reglamento General de Protección de Datos (GDPR) o la Ley HIPAA, según resulte aplicable territorialmente.
* **El Licenciante:** Actúa únicamente como proveedor de la herramienta de software y tecnología (Data Processor / Encargado de Infraestructura). El Licenciante no comercializa, no accede sin autorización y no es propietario de los historiales clínicos alojados en los servidores del Cliente.

### 6.2. Obligaciones del Cliente
El Cliente se obliga expresamente a:
1. Poner a disposición de sus pacientes el Aviso de Privacidad Integral correspondiente y recabar el consentimiento para el tratamiento de datos de salud.
2. Custodiar las contraseñas maestras de administrador, claves secretas del archivo `.env` (`JWT_SECRET`, `SESSION_SECRET`, `MONGO_URI`) y habilitar la autenticación de dos factores (2FA) para los usuarios que manejen datos confidenciales.
3. Ejecutar y verificar rutinariamente los respaldos de la base de datos mediante volcados de MongoDB (`mongodump`).

---

## 7. INTEGRACIONES CON PLATAFORMAS Y SERVICIOS DE TERCEROS

### 7.1. Facturación Electrónica (SAT / FacturAPI)
El sistema incluye integración técnica para timbrado de Comprobantes Fiscales Digitales por Internet (CFDI). El Cliente reconoce que:
* La validez fiscal, cálculo de impuestos, retenciones y certificados de sello digital (CSD) son de la estricta incumbencia del contribuyente emisor.
* El Licenciante no responde por caídas de los servidores del PAC (Proveedor Autorizado de Certificación) o del SAT.

### 7.2. Servicio de Mensajería WhatsApp (Meta Platforms Inc.)
La integración con WhatsApp funciona a través de librerías de automatización de sesión web autorizada por el Cliente. El Cliente acepta que:
* Está prohibido el uso del sistema para el envío de mensajes masivos no solicitados (SPAM).
* El Licenciante no se responsabiliza por bloqueos temporales, suspensiones definitivas o cambios de políticas implementados unilateralmente por Meta Platforms Inc.

### 7.3. Proveedores de Correo y Servicios Cloud
La entrega de correos electrónicos mediante SMTP (Gmail) o plataformas transaccionales (Resend) está sujeta a los límites de cuota, políticas de remitente (SPF/DKIM/DMARC) y filtros antispam del destinatario.

---

## 8. PROPIEDAD INTELECTUAL Y DERECHOS DE AUTOR
Todos los derechos de propiedad intelectual, marcas comerciales, nombres comerciales, diseños de interfaz, logotipos, arquitectura de microservicios y código fuente desarrollado corresponden exclusivamente al Licenciante. Este contrato no otorga al Cliente ningún derecho de propiedad sobre el software, sino únicamente el derecho de uso regulado por esta licencia.

---

## 9. DISPOSICIONES GENERALES

### 9.1. Divisibilidad (Severabilidad)
Si cualquier disposición de estos Términos fuese declarada nula, inválida o inejecutable por un tribunal competente, dicha disposición se interpretará de modo que conserve su validez en la mayor medida posible, y el resto de los Términos continuará en pleno vigor y efecto.

### 9.2. Jurisdicción y Ley Aplicable
Para la interpretación y cumplimiento del presente acuerdo, las partes se someten a la legislación mercantil y civil aplicable, renunciando expresamente a cualquier otro fuero que pudiera corresponderles por razón de sus domicilios presentes o futuros.

---

**HIS PRO • SISTEMA INTEGRAL DE SALUD Y LABORATORIO**  
*Documento de Blindaje Legal y Cumplimiento Normativo*
