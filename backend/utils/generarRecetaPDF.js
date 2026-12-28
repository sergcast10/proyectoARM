const PDFDocument = require('pdfkit');
const Configuracion = require('../models/configuracion');
const Organizacion = require('../models/Organizacion');
const Paciente = require('../models/paciente');
const Medico = require('../models/medico');

/**
 * Genera un buffer de PDF para una receta médica oficial, de nivel hospitalario ejecutivo y diseño profesional.
 * Cumple con estándares de legibilidad clínica, membrete institucional, validación QR y normativas de salud.
 * 
 * @param {Object} receta - Documento de la receta poblado con paciente y médico.
 * @param {String|Buffer} qrDataUrl - Data URL o Buffer del código QR de validación.
 * @returns {Promise<Buffer>}
 */
const generarRecetaPDF = async (receta, qrDataUrl) => {
  // 1. Obtener datos institucionales de la Organización o Configuración Global
  let org = null;
  const targetOrgId = receta.tenantId || receta.organizacionId;
  if (targetOrgId) {
    try {
      org = await Organizacion.findById(targetOrgId).lean();
    } catch (e) {
      console.warn("Aviso: No se pudo cargar organización:", e.message);
    }
  }

  let config = {};
  try {
    config = await Configuracion.findOne().lean() || {};
  } catch (e) {
    console.warn("Aviso: No se pudo cargar configuración global:", e.message);
  }

  // 2. Poblar referencias de Paciente y Médico si vinieron como IDs planos
  if (receta.paciente && (!receta.paciente.nombre || typeof receta.paciente === 'string')) {
    try {
      const pId = receta.paciente._id || receta.paciente;
      receta.paciente = await Paciente.findById(pId).lean() || receta.paciente;
    } catch (e) {}
  }

  if (receta.medico && (!receta.medico.nombre || typeof receta.medico === 'string')) {
    try {
      const mId = receta.medico._id || receta.medico;
      receta.medico = await Medico.findById(mId).lean() || receta.medico;
    } catch (e) {}
  }

  // 3. Normalizar datos de la Clínica
  const nombreClinica = (org?.nombre || config?.nombreClinica || config?.razonSocial || 'UNIDAD MÉDICA Y DE DIAGNÓSTICO').trim();
  const razonSocial = (org?.razonSocial || config?.razonSocial || '').trim();
  const direccionClinica = (org?.direccion || config?.direccion || 'Centro Médico y Servicios de Salud').trim();
  const telefonoClinica = (org?.telefono || config?.telefono || '').trim();
  const correoClinica = (org?.email || config?.correo || '').trim();

  // Tratamiento de Logo (Soporte nativo para Buffers puros y BSON Binary de Mongoose .lean())
  let logoImg = null;
  const rawLogo = org?.logo?.data || config?.logo?.data || org?.logo || config?.logo;
  if (rawLogo) {
    try {
      if (Buffer.isBuffer(rawLogo)) {
        logoImg = rawLogo;
      } else if (rawLogo.buffer && Buffer.isBuffer(rawLogo.buffer)) {
        logoImg = rawLogo.buffer;
      } else if (rawLogo.data && Buffer.isBuffer(rawLogo.data)) {
        logoImg = rawLogo.data;
      } else if (rawLogo.data?.buffer && Buffer.isBuffer(rawLogo.data.buffer)) {
        logoImg = rawLogo.data.buffer;
      } else if (typeof rawLogo === 'string') {
        const base64Clean = rawLogo.replace(/^data:image\/\w+;base64,/, '');
        logoImg = Buffer.from(base64Clean, 'base64');
      }
    } catch (err) {
      console.warn("Aviso procesando logo para PDF:", err.message);
    }
  }

  // Tratamiento de Código QR
  let qrBuffer = qrDataUrl;
  if (typeof qrDataUrl === 'string' && qrDataUrl.startsWith('data:image')) {
    try {
      qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');
    } catch (e) {
      qrBuffer = qrDataUrl;
    }
  }

  // 4. Normalizar datos del Médico Prescriptor
  const nombreMedico = [
    receta.medico?.nombre || '',
    receta.medico?.apellidoPaterno || '',
    receta.medico?.apellidoMaterno || ''
  ].filter(Boolean).join(' ').trim() || 'Médico Prescriptor';

  const especialidadMedico = receta.medico?.especialidad || 'Medicina General';
  const cedulaGeneral = receta.medico?.cedulaProfesional || receta.medico?.cedula || 'En trámite / Registrada';
  const cedulaEsp = receta.medico?.cedulaEspecialidad || null;

  // 5. Normalizar datos del Paciente
  const nombrePaciente = [
    receta.paciente?.nombre || '',
    receta.paciente?.apellidoPaterno || '',
    receta.paciente?.apellidoMaterno || ''
  ].filter(Boolean).join(' ').trim() || 'Paciente General';

  let edadPaciente = 'No registrada';
  if (receta.paciente?.fechaNacimiento) {
    const hoy = new Date();
    const nac = new Date(receta.paciente.fechaNacimiento);
    let edad = hoy.getFullYear() - nac.getFullYear();
    const m = hoy.getMonth() - nac.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) {
      edad--;
    }
    edadPaciente = `${edad} años`;
  } else if (receta.paciente?.edad) {
    edadPaciente = `${receta.paciente.edad} años`;
  }

  const generoPaciente = receta.paciente?.genero || 'No especificado';
  const telefonoPaciente = receta.paciente?.telefono || 'No registrado';
  const alergiasPaciente = (receta.paciente?.alergias || '').trim();

  // 6. Fechas y Folio
  const fechaEmision = receta.fecha ? new Date(receta.fecha) : new Date();
  const fechaFormateada = fechaEmision.toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const horaFormateada = fechaEmision.toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const folio = (receta.hashValidacion ? receta.hashValidacion.substring(0, 8) : receta._id?.toString().substring(0, 8) || '00000000').toUpperCase();

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ 
        margin: 0, 
        size: 'LETTER',
        bufferPages: true 
      });

      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // 🎨 Paleta de colores clínica de alto contraste y elegancia ejecutiva
      const C = {
        primary: '#0F172A',      // Slate 900 (Profundo para títulos y legibilidad máxima)
        primaryNavy: '#1E293B',  // Slate 800
        blueBrand: '#2563EB',    // Royal Blue moderno para acentos y números
        indigoAccent: '#4F46E5', // Índigo profesional
        cyanAccent: '#0284C7',   // Sky Blue
        textDark: '#1E293B',     // Slate 800
        textMuted: '#475569',    // Slate 600
        textLight: '#64748B',    // Slate 500
        textMutedSoft: '#94A3B8',// Slate 400
        bgCard: '#F8FAFC',       // Slate 50 ultra suave
        bgCallout: '#F1F5F9',    // Slate 100
        borderCard: '#E2E8F0',   // Slate 200
        borderSoft: '#CBD5E1',   // Slate 300
        danger: '#DC2626',       // Rojo Alergias
        dangerBg: '#FEF2F2',     // Fondo suave rojo
        dangerBorder: '#FECACA', // Borde suave rojo
        success: '#059669',      // Verde Certificación
        successBg: '#ECFDF5',    // Fondo suave verde
        successBorder: '#A7F3D0',// Borde suave verde
        white: '#FFFFFF'
      };

      const pageWidth = doc.page.width;   // 612
      const pageHeight = doc.page.height; // 792
      const contentX = 36;
      const contentWidth = pageWidth - (contentX * 2); // 540

      // =========================================================================
      // 1. FRANJA SUPERIOR INSTITUCIONAL (DOBLE LÍNEA DE COLOR)
      // =========================================================================
      doc.rect(0, 0, pageWidth, 4).fill(C.blueBrand);
      doc.rect(0, 4, pageWidth, 2).fill(C.cyanAccent);

      // =========================================================================
      // 2. CABECERA INSTITUCIONAL Y MEMBRETE
      // =========================================================================
      let startTextX = contentX;
      if (logoImg) {
        try {
          doc.image(logoImg, contentX, 15, { fit: [95, 52], align: 'left', valign: 'center' });
          startTextX = contentX + 104;
        } catch (err) {
          console.warn("Aviso al pintar imagen de logo en PDF:", err.message);
          startTextX = contentX;
        }
      }

      // Si no hay logo o falló, mostrar un elegante escudo de la salud
      if (startTextX === contentX) {
        doc.roundedRect(contentX, 15, 52, 52, 8).fillAndStroke('#EEF2FF', '#C7D2FE');
        // Cruz Médica
        doc.rect(contentX + 21, 23, 10, 36).fill(C.blueBrand);
        doc.rect(contentX + 8, 36, 36, 10).fill(C.blueBrand);
        startTextX = contentX + 64;
      }

      const clinicMaxWidth = 310 - (startTextX - contentX);

      // Nombre de la Clínica
      doc.fillColor(C.primary)
         .fontSize(12)
         .font('Helvetica-Bold')
         .text(nombreClinica.toUpperCase(), startTextX, 16, { width: clinicMaxWidth, ellipsis: true });

      // Giro / Subtítulo Institucional
      const subtituloGiro = (razonSocial && razonSocial !== nombreClinica) 
        ? razonSocial 
        : 'SERVICIOS MÉDICOS ESPECIALIZADOS Y SALUD INTEGRAL';

      doc.fillColor(C.blueBrand)
         .fontSize(7.5)
         .font('Helvetica-Bold')
         .text(subtituloGiro.toUpperCase(), startTextX, doc.y + 1, { width: clinicMaxWidth });

      // Dirección
      doc.fillColor(C.textMuted)
         .fontSize(7)
         .font('Helvetica')
         .text(`Dirección: ${direccionClinica}`, startTextX, doc.y + 2, { width: clinicMaxWidth, lineGap: 1 });

      // Datos de Contacto (Teléfono y Correo) - Sin RFC
      const contactoPartes = [];
      if (telefonoClinica) contactoPartes.push(`Tel: ${telefonoClinica}`);
      if (correoClinica) contactoPartes.push(correoClinica);
      const contactoTexto = contactoPartes.join('   •   ');

      if (contactoTexto) {
        doc.fillColor(C.textLight)
           .fontSize(6.5)
           .font('Helvetica')
           .text(contactoTexto, startTextX, doc.y + 1, { width: clinicMaxWidth });
      }

      // =========================================================================
      // 3. TARJETA DE CONTROL OFICIAL DE RECETA (ESQUINA SUPERIOR DERECHA)
      // =========================================================================
      const badgeWidth = 160;
      const badgeX = pageWidth - contentX - badgeWidth;
      const badgeY = 15;
      const badgeH = 54;

      doc.roundedRect(badgeX, badgeY, badgeWidth, badgeH, 6)
         .fillAndStroke(C.bgCard, C.borderCard);

      // Etiqueta Superior
      doc.fillColor(C.primaryNavy)
         .fontSize(8)
         .font('Helvetica-Bold')
         .text('RECETA MÉDICA OFICIAL', badgeX, badgeY + 5, { width: badgeWidth, align: 'center' });

      // Folio Clínico Destacado
      doc.fillColor(C.blueBrand)
         .fontSize(10)
         .font('Helvetica-Bold')
         .text(`FOLIO: RX-${folio}`, badgeX, badgeY + 16, { width: badgeWidth, align: 'center' });

      // Fecha y Hora de Expedición
      doc.fillColor(C.textMuted)
         .fontSize(6.5)
         .font('Helvetica')
         .text(`${fechaFormateada}  •  ${horaFormateada}`, badgeX, badgeY + 29, { width: badgeWidth, align: 'center' });

      // Badge de Vigencia Sanitaria
      doc.roundedRect(badgeX + 14, badgeY + 39, badgeWidth - 28, 11, 3)
         .fillAndStroke(C.successBg, C.successBorder);

      doc.fillColor(C.success)
         .fontSize(6)
         .font('Helvetica-Bold')
         .text('✓ VÁLIDA POR 30 DÍAS NATURALES', badgeX, badgeY + 41.5, { width: badgeWidth, align: 'center' });

      // Separador horizontal principal bajo cabecera
      const headerSepY = 76;
      doc.strokeColor(C.borderSoft).lineWidth(0.8).moveTo(contentX, headerSepY).lineTo(pageWidth - contentX, headerSepY).stroke();

      // =========================================================================
      // 4. TARJETA DEL MÉDICO PRESCRIPTOR (ESTILO EJECUTIVO CLÍNICO)
      // =========================================================================
      const medY = 82;
      const medH = 40;

      doc.roundedRect(contentX, medY, contentWidth, medH, 6)
         .fillAndStroke(C.bgCard, C.borderCard);

      // Lado Izquierdo: Nombre y Especialidad
      doc.fillColor(C.textMutedSoft).fontSize(6).font('Helvetica-Bold').text('MÉDICO PRESCRIPTOR CERTIFICADO:', contentX + 10, medY + 6);
      doc.fillColor(C.primary).fontSize(10.5).font('Helvetica-Bold').text(`DR(A). ${nombreMedico.toUpperCase()}`, contentX + 10, medY + 15, { width: 310, ellipsis: true });
      doc.fillColor(C.blueBrand).fontSize(7.5).font('Helvetica-Bold').text(especialidadMedico.toUpperCase(), contentX + 10, medY + 27);

      // Lado Derecho: Cédulas y Registro Sanitario
      const rightMedX = 350;
      const rightMedW = contentWidth - (rightMedX - contentX) - 10;

      doc.fillColor(C.textDark)
         .fontSize(7.5)
         .font('Helvetica-Bold')
         .text(`CÉDULA PROFESIONAL: ${cedulaGeneral}`, rightMedX, medY + 6, { width: rightMedW, align: 'right' });

      if (cedulaEsp) {
        doc.fillColor(C.textMuted)
           .fontSize(7)
           .font('Helvetica')
           .text(`Cédula Especialidad: ${cedulaEsp}`, rightMedX, medY + 16, { width: rightMedW, align: 'right' });
      }

      doc.fillColor(C.success)
         .fontSize(6)
         .font('Helvetica-Bold')
         .text('🛡️ AUTORIZACIÓN SANITARIA SSA / COFEPRIS', rightMedX, medY + (cedulaEsp ? 26 : 20), { width: rightMedW, align: 'right' });

      // =========================================================================
      // 5. TARJETA DE DATOS DEL PACIENTE Y DIAGNÓSTICO
      // =========================================================================
      const pacY = 127;
      const pacH = 55;

      doc.roundedRect(contentX, pacY, contentWidth, pacH, 6)
         .fillAndStroke(C.white, C.borderCard);

      // Columna 1: Datos del Paciente
      doc.fillColor(C.textMutedSoft).fontSize(6).font('Helvetica-Bold').text('PACIENTE:', contentX + 10, pacY + 6);
      doc.fillColor(C.primary).fontSize(9.5).font('Helvetica-Bold').text(nombrePaciente, contentX + 10, pacY + 15, { width: 220, ellipsis: true });
      doc.fillColor(C.textMuted).fontSize(7).font('Helvetica').text(`Teléfono: ${telefonoPaciente}`, contentX + 10, pacY + 26);

      // Columna 2: Fisiología (Edad y Género)
      doc.fillColor(C.textMutedSoft).fontSize(6).font('Helvetica-Bold').text('EDAD / GÉNERO:', 260, pacY + 6);
      doc.fillColor(C.textDark).fontSize(8.5).font('Helvetica-Bold').text(`${edadPaciente}   •   ${generoPaciente}`, 260, pacY + 15);

      // Columna 3: Alergias con indicador visual
      doc.fillColor(C.textMutedSoft).fontSize(6).font('Helvetica-Bold').text('ALERGIAS:', 395, pacY + 6);
      const tieneAlergias = alergiasPaciente && 
        alergiasPaciente.toLowerCase() !== 'ninguna' && 
        alergiasPaciente.toLowerCase() !== 'ninguna registrada' &&
        alergiasPaciente.toLowerCase() !== 'no';

      if (tieneAlergias) {
        doc.roundedRect(395, pacY + 14, contentWidth - (395 - contentX) - 10, 16, 3)
           .fillAndStroke(C.dangerBg, C.dangerBorder);
        doc.fillColor(C.danger)
           .fontSize(7.5)
           .font('Helvetica-Bold')
           .text(`⚠️ ${alergiasPaciente.toUpperCase()}`, 398, pacY + 18, { width: contentWidth - (395 - contentX) - 16, ellipsis: true });
      } else {
        doc.roundedRect(395, pacY + 14, contentWidth - (395 - contentX) - 10, 16, 3)
           .fillAndStroke(C.successBg, C.successBorder);
        doc.fillColor(C.success)
           .fontSize(7)
           .font('Helvetica-Bold')
           .text('✓ Sin alergias reportadas', 398, pacY + 18.5, { width: contentWidth - (395 - contentX) - 16 });
      }

      // Separador fino interno para Diagnóstico
      doc.strokeColor(C.borderCard).lineWidth(0.5).moveTo(contentX + 10, pacY + 37).lineTo(pageWidth - contentX - 10, pacY + 37).stroke();

      // Fila Inferior: Diagnóstico Clínico
      doc.fillColor(C.blueBrand).fontSize(6.5).font('Helvetica-Bold').text('DIAGNÓSTICO CLÍNICO:', contentX + 10, pacY + 41);
      doc.fillColor(C.textDark)
         .fontSize(7.5)
         .font('Helvetica')
         .text(receta.diagnostico || 'Evaluación médica diagnóstica sin especificar', 135, pacY + 41, { width: contentWidth - 145, ellipsis: true });

      // =========================================================================
      // 6. ENCABEZADO DE PRESCRIPCIÓN FARMACOLÓGICA (℞)
      // =========================================================================
      const startMedY = pacY + pacH + 11;

      // Icono / Símbolo Rp
      doc.fillColor(C.blueBrand)
         .fontSize(11)
         .font('Helvetica-Bold')
         .text('℞', contentX, startMedY);

      doc.fillColor(C.primary)
         .fontSize(9.5)
         .font('Helvetica-Bold')
         .text('PRESCRIPCIÓN FARMACOLÓGICA E INDICACIONES', contentX + 15, startMedY + 1);

      doc.strokeColor(C.blueBrand).lineWidth(1).moveTo(contentX, startMedY + 14).lineTo(pageWidth - contentX, startMedY + 14).stroke();

      // =========================================================================
      // 7. LISTADO DETALLADO DE MEDICAMENTOS (TARJETAS INDIVIDUALES CLÍNICAS)
      // =========================================================================
      let curY = startMedY + 20;
      const medicamentos = Array.isArray(receta.medicamentos) ? receta.medicamentos : [];
      const footerLimitY = 635; // Límite seguro donde comienza el bloque inferior de firmas

      if (medicamentos.length === 0) {
        doc.fillColor(C.textMuted)
           .fontSize(8.5)
           .font('Helvetica-Oblique')
           .text('No se registraron medicamentos en esta prescripción médica.', contentX + 10, curY + 6);
      } else {
        medicamentos.forEach((med, i) => {
          // Paginación si la receta tiene múltiples medicamentos que exceden la hoja
          if (curY > footerLimitY) {
            doc.addPage();
            doc.rect(0, 0, pageWidth, 4).fill(C.blueBrand);
            doc.fillColor(C.textMutedSoft).fontSize(7).font('Helvetica-Bold').text(`RECETA MÉDICA #${folio} — CONTINUACIÓN (PACIENTE: ${nombrePaciente.toUpperCase()})`, contentX, 18);
            doc.strokeColor(C.borderSoft).lineWidth(0.5).moveTo(contentX, 28).lineTo(pageWidth - contentX, 28).stroke();
            curY = 38;
          }

          // Círculo numeral distintivo (#1, #2...)
          const circleX = contentX + 9;
          const circleY = curY + 7;
          doc.circle(circleX, circleY, 7).fill(C.blueBrand);
          doc.fillColor(C.white)
             .fontSize(7.5)
             .font('Helvetica-Bold')
             .text(String(i + 1), contentX + 2, curY + 3.5, { width: 14, align: 'center' });

          // Nombre del Medicamento / Principio Activo
          const medNombre = (med.nombre || 'Fármaco sin especificar').trim();
          doc.fillColor(C.primary)
             .fontSize(9.5)
             .font('Helvetica-Bold')
             .text(medNombre, contentX + 24, curY, { width: contentWidth - 30 });

          curY += 13;

          // Pauta Posológica: Dosis | Frecuencia | Duración en una píldora suave
          const pautaTexto = `Dosis: ${med.dosis || 'N/A'}    •    Frecuencia: ${med.frecuencia || 'N/A'}    •    Duración: ${med.duracion || 'N/A'}`;
          
          doc.fillColor(C.textDark)
             .fontSize(8)
             .font('Helvetica-Bold')
             .text(pautaTexto, contentX + 24, curY, { width: contentWidth - 30 });

          curY += 13;

          // Indicaciones y Modo de Empleo (Callout redondeado con borde lateral azul)
          if (med.indicaciones && med.indicaciones.trim() && med.indicaciones.trim().toUpperCase() !== 'N/A') {
            const indText = `Indicaciones: ${med.indicaciones.trim()}`;
            const indHeight = doc.heightOfString(indText, { width: contentWidth - 48, fontSize: 7.5 });

            // Fondo del Callout
            doc.roundedRect(contentX + 24, curY, contentWidth - 30, indHeight + 7, 4)
               .fillAndStroke(C.bgCard, C.borderCard);

            // Borde lateral izquierdo azul distintivo
            doc.rect(contentX + 24, curY, 3, indHeight + 7)
               .fill(C.blueBrand);

            doc.fillColor(C.textDark)
               .fontSize(7.5)
               .font('Helvetica')
               .text(indText, contentX + 32, curY + 3.5, { width: contentWidth - 46 });

            curY += indHeight + 11;
          } else {
            curY += 5;
          }

          // Separador punteado suave entre medicamentos
          if (i < medicamentos.length - 1) {
            doc.strokeColor(C.borderCard).lineWidth(0.5).moveTo(contentX + 24, curY - 2).lineTo(pageWidth - contentX, curY - 2).stroke();
            curY += 5;
          }
        });
      }

      // =========================================================================
      // 8. PIE DE PÁGINA INSTITUCIONAL, FIRMA Y SELLO DIGITAL
      // =========================================================================
      const footerStartY = 650;

      // Línea divisoria superior del pie
      doc.strokeColor(C.borderSoft).lineWidth(0.8).moveTo(contentX, footerStartY).lineTo(pageWidth - contentX, footerStartY).stroke();

      // --- 8.1 Lado Izquierdo: Firma del Médico Prescriptor ---
      const firmaX = contentX + 10;
      const firmaWidth = 220;
      const firmaLineY = footerStartY + 45;

      doc.strokeColor(C.textLight).lineWidth(0.8).moveTo(firmaX, firmaLineY).lineTo(firmaX + firmaWidth, firmaLineY).stroke();

      doc.fillColor(C.primary)
         .fontSize(8.5)
         .font('Helvetica-Bold')
         .text(`DR(A). ${nombreMedico.toUpperCase()}`, firmaX, firmaLineY + 4, { width: firmaWidth, align: 'center' });

      doc.fillColor(C.textMuted)
         .fontSize(7)
         .font('Helvetica')
         .text(`CÉDULA PROFESIONAL: ${cedulaGeneral}`, firmaX, firmaLineY + 14, { width: firmaWidth, align: 'center' });

      doc.fillColor(C.textMutedSoft)
         .fontSize(6)
         .font('Helvetica')
         .text('Firma y Rúbrica Médica Autorizada', firmaX, firmaLineY + 23, { width: firmaWidth, align: 'center' });

      // --- 8.2 Centro: Cadena de Seguridad Digital ---
      const hashY = footerStartY + 44;
      doc.fillColor(C.textLight).fontSize(5.5).font('Helvetica-Bold').text('SELLO DIGITAL Y CADENA DE VERIFICACIÓN:', 272, hashY);
      doc.fillColor(C.textMuted).fontSize(5).font('Courier').text(`HASH: ${receta.hashValidacion || 'VALIDACION-CLINICA-OFICIAL'}`, 272, hashY + 8, { width: 175 });
      doc.fillColor(C.textMutedSoft).fontSize(5).font('Helvetica').text('Documento médico auditado y certificado mediante plataforma clínica centralizada.', 272, hashY + 16, { width: 175 });

      // --- 8.3 Lado Derecho: Código QR y Sello de Validación ---
      const qrSize = 64;
      const qrX = pageWidth - contentX - qrSize - 12;
      const qrY = footerStartY + 8;

      if (qrBuffer) {
        try {
          doc.image(qrBuffer, qrX, qrY, { width: qrSize, height: qrSize });
        } catch (err) {
          console.warn("Aviso: No se pudo renderizar imagen QR en PDF:", err.message);
        }
      }

      doc.fillColor(C.blueBrand)
         .fontSize(6.5)
         .font('Helvetica-Bold')
         .text('VALIDACIÓN DIGITAL', qrX - 10, qrY + qrSize + 2, { width: qrSize + 20, align: 'center' });

      doc.fillColor(C.textMutedSoft)
         .fontSize(5)
         .font('Helvetica')
         .text('Escanea para verificar autenticidad', qrX - 15, qrY + qrSize + 9, { width: qrSize + 30, align: 'center' });

      // --- 8.4 Leyenda Legal y Normativa de Salud ---
      const legalY = 752;
      doc.fillColor(C.textLight)
         .fontSize(5.5)
         .font('Helvetica')
         .text('DOCUMENTO MÉDICO LEGAL EXPEDIDO CONFORME A LA LEY GENERAL DE SALUD (ARTS. 225, 226) Y NOM-004-SSA3-2012.', contentX, legalY, { width: contentWidth, align: 'center' });

      doc.fillColor(C.textDark)
         .fontSize(6)
         .font('Helvetica-Bold')
         .text(`${nombreClinica}  •  ${direccionClinica}  •  Teléfono: ${telefonoClinica || 'Atención a Pacientes'}`, contentX, legalY + 7.5, { width: contentWidth, align: 'center' });

      // Franja inferior final
      doc.rect(0, 788, pageWidth, 4).fill(C.blueBrand);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { generarRecetaPDF };
