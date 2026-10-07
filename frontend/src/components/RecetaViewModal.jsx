import React, { useState, useEffect } from 'react';
import { 
  DocumentTextIcon, 
  UserIcon, 
  BeakerIcon, 
  CalendarIcon,
  ArrowDownTrayIcon,
  PrinterIcon,
  PaperAirplaneIcon,
  ShieldCheckIcon,
  IdentificationIcon,
  SparklesIcon,
  CheckBadgeIcon
} from '@heroicons/react/24/outline';
import { toast } from 'react-toastify';
import QRCode from 'qrcode';
import { descargarRecetaPDF, enviarRecetaWhatsApp } from '@/api/recetas';
import { obtenerConfiguracion } from '@/api/configuracion';
import { UI } from './ui/UI';

export default function RecetaViewModal({ isOpen, onClose, receta }) {
  const [enviandoWA, setEnviandoWA] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [config, setConfig] = useState(null);
  const [logoUrl, setLogoUrl] = useState(null);
  const [qrCodeUrl, setQrCodeUrl] = useState(null);

  // Cargar configuración de la clínica y generar QR al abrir
  useEffect(() => {
    if (!isOpen || !receta) return;

    let cancelado = false;
    let blobUrlCreado = null;

    const cargarDatos = async () => {
      try {
        const res = await obtenerConfiguracion();
        if (cancelado) return;
        const cfg = res.data || {};
        setConfig(cfg);

        // 1. Extraer logo si existe en el payload
        if (cfg.logo?.data) {
          const rawBytes = cfg.logo.data?.data || cfg.logo.data;
          if (rawBytes) {
            const blob = new Blob([new Uint8Array(rawBytes)], { 
              type: cfg.logo.contentType || 'image/png' 
            });
            blobUrlCreado = URL.createObjectURL(blob);
            setLogoUrl(blobUrlCreado);
          }
        } else {
          // Fallback a endpoint público de logo
          const defaultApiHost = `${window.location.protocol}//${window.location.hostname}:3000`;
          const apiUrl = (import.meta.env.VITE_API_URL || defaultApiHost).replace(/\/api$/, '');
          setLogoUrl(`${apiUrl}/api/configuracion/logo`);
        }
      } catch (err) {
        console.warn('Aviso: No se pudo cargar configuración institucional:', err.message);
      }

      // 2. Generar Código QR de verificación criptográfica
      try {
        const hash = receta.hashValidacion || receta._id || 'RECETA-OFICIAL';
        const verifyUrl = `${window.location.origin}/verificar-receta/${hash}`;
        const qr = await QRCode.toDataURL(verifyUrl, {
          width: 140,
          margin: 1,
          color: { dark: '#1e1b4b', light: '#ffffff' }
        });
        if (!cancelado) setQrCodeUrl(qr);
      } catch (err) {
        console.warn('Error generando código QR:', err);
      }
    };

    cargarDatos();

    return () => {
      cancelado = true;
      if (blobUrlCreado) URL.revokeObjectURL(blobUrlCreado);
    };
  }, [isOpen, receta]);

  if (!receta) return null;

  // Descarga del PDF oficial generado en el servidor
  const handleDescargarPDF = async () => {
    setDescargando(true);
    try {
      const res = await descargarRecetaPDF(receta._id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      const pacienteNom = receta.paciente?.nombre ? `${receta.paciente.nombre}_${receta.paciente.apellidoPaterno || ''}` : 'Paciente';
      link.setAttribute('download', `Receta_${pacienteNom}_${new Date(receta.fecha).toISOString().slice(0, 10)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("✅ Receta PDF descargada correctamente");
    } catch (e) {
      toast.error("Error al generar el PDF de la receta");
    } finally {
      setDescargando(false);
    }
  };

  // Enviar receta al WhatsApp del paciente
  const handleEnviarWhatsApp = async () => {
    setEnviandoWA(true);
    const toastId = toast.loading("📲 Preparando envío por WhatsApp...");
    try {
      const tel = receta.paciente?.telefono;
      const res = await enviarRecetaWhatsApp(receta._id, tel);
      toast.dismiss(toastId);
      if (res.data?.success) {
        toast.success(res.data.mensaje || "✅ Receta enviada por WhatsApp");
        if (res.data.directWhatsappUrl) {
          window.open(res.data.directWhatsappUrl, '_blank', 'noopener,noreferrer');
        }
      }
    } catch (e) {
      toast.dismiss(toastId);
      toast.error(e.response?.data?.error || "Error al enviar receta por WhatsApp");
    } finally {
      setEnviandoWA(false);
    }
  };

  // Impresión directa del documento membretado sin recortes de modal
  const handleImprimir = () => {
    const recetaEl = document.getElementById('hoja-receta-medica');
    if (!recetaEl) {
      window.print();
      return;
    }

    // Crear un iframe temporal aislado para imprimir el documento completo
    const iframe = document.createElement('iframe');
    iframe.name = 'print_receta_frame';
    iframe.style.position = 'fixed';
    iframe.style.top = '-9999px';
    iframe.style.left = '-9999px';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    // Obtener hojas de estilo activas (Tailwind CSS, fuentes y temas)
    const headStyles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map(node => node.outerHTML)
      .join('\n');

    const iframeDoc = iframe.contentWindow.document;
    iframeDoc.open();
    iframeDoc.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="utf-8">
          <title>Receta Médica - ${nombrePaciente}</title>
          ${headStyles}
          <style>
            @page {
              size: letter portrait;
              margin: 8mm 10mm;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              box-sizing: border-box !important;
            }
            html, body {
              background: #ffffff !important;
              color: #0f172a !important;
              margin: 0 !important;
              padding: 0 !important;
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
            }
            #hoja-receta-medica {
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 12px 16px !important;
              border: none !important;
              box-shadow: none !important;
              border-radius: 0 !important;
              position: static !important;
              overflow: visible !important;
            }
            .no-print {
              display: none !important;
            }
          </style>
        </head>
        <body>
          <div id="hoja-receta-medica">
            ${recetaEl.innerHTML}
          </div>
        </body>
      </html>
    `);
    iframeDoc.close();

    // Esperar a que se rendericen los estilos e imágenes antes de invocar el diálogo de impresión
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (err) {
        console.error('Error al imprimir iframe:', err);
        window.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        }, 1500);
      }
    }, 300);
  };

  // Cálculos de datos para la receta
  const nombreClinica = config?.nombreClinica || config?.razonSocial || 'UNIDAD MÉDICA Y DIAGNÓSTICO';
  const direccionClinica = config?.direccion || 'Atención Médica General y Especialidades';
  const telefonoClinica = config?.telefono || '';
  const correoClinica = config?.correo || config?.email || '';

  const medico = receta.medico || {};
  const nombreMedico = [
    medico.nombre || '',
    medico.apellidoPaterno || '',
    medico.apellidoMaterno || ''
  ].filter(Boolean).join(' ') || 'Médico General';
  const especialidadMedico = medico.especialidad || 'Medicina General';
  const cedulaGeneral = medico.cedulaProfesional || medico.cedula || 'En trámite oficial';
  const cedulaEsp = medico.cedulaEspecialidad || null;

  const paciente = receta.paciente || {};
  const nombrePaciente = [
    paciente.nombre || '',
    paciente.apellidoPaterno || paciente.apellido || '',
    paciente.apellidoMaterno || ''
  ].filter(Boolean).join(' ') || 'Paciente General';

  const calcularEdad = (fecha) => {
    if (!fecha) return null;
    const nac = new Date(fecha);
    const hoy = new Date();
    let edad = hoy.getFullYear() - nac.getFullYear();
    const m = hoy.getMonth() - nac.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
    return edad >= 0 ? `${edad} años` : null;
  };
  const edadPaciente = calcularEdad(paciente.fechaNacimiento);

  const folioReceta = (receta.hashValidacion ? receta.hashValidacion.substring(0, 8) : receta._id?.toString().substring(0, 8) || '00000000').toUpperCase();
  const fechaEmision = new Date(receta.fecha || Date.now());

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="Vista Previa y Emisión de Receta Médica"
      subtitulo="Formato oficial membretado listo para impresión y envío digital"
      tamano="4xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full no-print">
          <div className="flex flex-wrap gap-2.5">
            <UI.Btn 
              variant="success" 
              icon={PaperAirplaneIcon} 
              onClick={handleEnviarWhatsApp}
              disabled={enviandoWA}
              title="Compartir prescripción médica directamente al WhatsApp del paciente"
            >
              {enviandoWA ? 'Enviando...' : 'Enviar por WhatsApp'}
            </UI.Btn>
            <UI.Btn 
              variant="primary" 
              icon={ArrowDownTrayIcon} 
              onClick={handleDescargarPDF}
              disabled={descargando}
              title="Descargar documento PDF oficial con membrete y QR"
            >
              {descargando ? 'Generando...' : 'Descargar PDF'}
            </UI.Btn>
            <UI.Btn 
              variant="secondary" 
              icon={PrinterIcon} 
              onClick={handleImprimir}
              title="Imprimir hoja de receta médica"
            >
              Imprimir
            </UI.Btn>
          </div>
          <UI.Btn variant="secondary" onClick={onClose}>
            Cerrar
          </UI.Btn>
        </div>
      }
    >
      {/* 🖨️ Reglas CSS estrictas para impresión física limpia */}
      <style>{`
        @media print {
          @page {
            size: letter portrait;
            margin: 8mm 10mm;
          }
          html, body {
            overflow: visible !important;
            height: auto !important;
            background: #ffffff !important;
          }
          body * {
            visibility: hidden !important;
          }
          #hoja-receta-medica, #hoja-receta-medica * {
            visibility: visible !important;
          }
          /* Neutralizar modales y backdrops para que no recorten ni centren la hoja */
          div[role="dialog"], [data-portal], .fixed, .inset-0, .overflow-y-auto {
            position: static !important;
            overflow: visible !important;
            transform: none !important;
            filter: none !important;
            max-height: none !important;
            height: auto !important;
            display: block !important;
            margin: 0 !important;
            padding: 0 !important;
            background: transparent !important;
          }
          #hoja-receta-medica {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            min-height: auto !important;
            margin: 0 !important;
            padding: 12px 16px !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            z-index: 999999 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* 📄 CONTENEDOR DE LA RECETA MÉDICA (HOJA MEMBRETADA CLÍNICA) */}
      <div 
        id="hoja-receta-medica"
        className="bg-white text-slate-800 rounded-3xl p-6 sm:p-8 md:p-10 border border-slate-200/80 shadow-lg relative overflow-hidden font-sans transition-all"
      >
        {/* Decoración sutil de fondo */}
        <div className="absolute -top-16 -right-16 w-56 h-56 bg-indigo-50/50 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-blue-50/50 rounded-full blur-3xl pointer-events-none" />

        {/* ========================================================================= */}
        {/* 1. CABECERA INSTITUCIONAL Y MEMBRETE CON LOGO                             */}
        {/* ========================================================================= */}
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 pb-6 border-b-2 border-indigo-600/20">
          
          {/* Esquina Superior Izquierda: Logo Oficial de la Empresa + Datos de la Clínica */}
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <div className="h-16 sm:h-20 w-24 sm:w-28 flex items-center justify-center p-1.5 bg-white rounded-2xl border border-slate-100 shadow-xs shrink-0 overflow-hidden">
                <img 
                  src={logoUrl} 
                  alt="Logo Empresa" 
                  className="max-h-full max-w-full object-contain"
                  onError={() => setLogoUrl(null)}
                />
              </div>
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-indigo-700 via-indigo-600 to-blue-500 text-white flex flex-col items-center justify-center shadow-md shadow-indigo-100 shrink-0">
                <DocumentTextIcon className="w-8 h-8 sm:w-9 sm:h-9" />
                <span className="text-[8px] font-black uppercase tracking-wider mt-0.5">SALUD</span>
              </div>
            )}

            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 uppercase tracking-tight leading-tight">
                {nombreClinica}
              </h2>
              <p className="text-xs text-indigo-700 font-bold uppercase tracking-wider mt-0.5">
                Atención Médica Integral & Diagnóstico
              </p>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed max-w-md mt-1">
                {direccionClinica}
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-500 font-mono mt-1">
                {telefonoClinica && <span>📞 Tel: <strong>{telefonoClinica}</strong></span>}
                {correoClinica && <span>✉️ {correoClinica}</span>}
              </div>
            </div>
          </div>

          {/* Esquina Superior Derecha: Folio, Fecha e Insignia Oficial */}
          <div className="text-left sm:text-right w-full sm:w-auto shrink-0 flex flex-col items-start sm:items-end">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-black tracking-widest uppercase">
              <CheckBadgeIcon className="w-3.5 h-3.5 text-indigo-600" />
              RECETA MÉDICA
            </span>
            <p className="font-mono text-xs font-black text-slate-800 mt-2 tracking-wide">
              FOLIO: <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">RX-{folioReceta}</span>
            </p>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              Fecha: {fechaEmision.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
            <p className="text-[10px] text-slate-400 font-mono">
              Hora: {fechaEmision.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 2. DATOS DEL MÉDICO PRESCRIPTOR Y DATOS DEL PACIENTE                      */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
          
          {/* Tarjeta del Médico */}
          <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/60 shadow-xs flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
              <IdentificationIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black text-indigo-600 uppercase tracking-widest mb-0.5">Médico Prescriptor</p>
              <h3 className="font-black text-slate-900 text-sm sm:text-base leading-tight">
                DR(A). {nombreMedico.toUpperCase()}
              </h3>
              <p className="text-xs text-slate-600 font-bold mt-0.5">
                {especialidadMedico}
              </p>
              <div className="flex flex-wrap gap-2 text-[10px] text-slate-600 font-mono mt-1.5">
                <span className="bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  Cédula Prof: <strong>{cedulaGeneral}</strong>
                </span>
                {cedulaEsp && (
                  <span className="bg-white px-2 py-0.5 rounded-md border border-slate-200">
                    Céd. Esp: <strong>{cedulaEsp}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Tarjeta del Paciente */}
          <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/60 shadow-xs flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
              <UserIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-0.5">Paciente Atendido</p>
              <h3 className="font-black text-slate-900 text-sm sm:text-base leading-tight">
                {nombrePaciente.toUpperCase()}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1">
                {edadPaciente && (
                  <span className="font-bold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200 text-[10px]">
                    Edad: {edadPaciente}
                  </span>
                )}
                {paciente.curp && (
                  <span className="font-mono text-slate-500 text-[10px]">
                    CURP: {paciente.curp}
                  </span>
                )}
              </div>

              {receta.diagnostico && (
                <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-lg">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600">Dx:</span>
                  <span className="truncate">{receta.diagnostico}</span>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* 3. CUERPO DE PRESCRIPCIÓN MÉDICA (℞)                                      */}
        {/* ========================================================================= */}
        <div className="mt-4 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl font-serif font-black text-indigo-700 leading-none">℞</span>
            <div className="flex flex-col">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Prescripción Farmacológica
              </h4>
              <p className="text-[10px] text-slate-400">
                Siga estrictamente los horarios y dosificación indicados por su médico
              </p>
            </div>
            <div className="flex-1 border-b border-dashed border-slate-200 ml-2" />
          </div>

          {/* Listado de Medicamentos */}
          <div className="space-y-3.5">
            {receta.medicamentos && receta.medicamentos.map((med, idx) => (
              <div 
                key={idx}
                className="bg-white hover:bg-slate-50/60 p-4 rounded-2xl border border-slate-200/80 shadow-2xs transition-all flex flex-col sm:flex-row sm:items-start gap-4"
              >
                {/* Indicador con número */}
                <div className="flex sm:flex-col items-center justify-between sm:justify-start gap-2 shrink-0">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center">
                    {idx + 1}
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                    <BeakerIcon className="w-4 h-4" />
                  </div>
                </div>

                {/* Contenido del fármaco */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1.5">
                    <h5 className="font-black text-slate-900 text-sm sm:text-base uppercase tracking-tight">
                      {med.nombre}
                    </h5>
                  </div>

                  {/* Dosificación */}
                  <div className="flex flex-wrap gap-2 text-xs font-medium text-slate-600 mb-2">
                    <span className="bg-indigo-50/60 text-indigo-900 border border-indigo-100 px-2.5 py-0.5 rounded-lg text-[11px]">
                      Dosis: <strong className="font-bold text-slate-900">{med.dosis}</strong>
                    </span>
                    <span className="bg-blue-50/60 text-blue-900 border border-blue-100 px-2.5 py-0.5 rounded-lg text-[11px]">
                      Frecuencia: <strong className="font-bold text-slate-900">{med.frecuencia}</strong>
                    </span>
                    <span className="bg-slate-100 text-slate-800 border border-slate-200/80 px-2.5 py-0.5 rounded-lg text-[11px]">
                      Duración: <strong className="font-bold text-slate-900">{med.duracion}</strong>
                    </span>
                  </div>

                  {/* Indicaciones especiales */}
                  {med.indicaciones && med.indicaciones !== 'N/A' && (
                    <div className="bg-amber-50/60 border border-amber-200/60 text-amber-900 p-2.5 rounded-xl text-xs flex items-start gap-2">
                      <span className="font-bold shrink-0">Indicaciones:</span>
                      <span className="italic">{med.indicaciones}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* 4. PIE DE PÁGINA: FIRMA AUTÓGRAFA, QR Y SELLO OFICIAL                     */}
        {/* ========================================================================= */}
        <div className="pt-6 border-t-2 border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
          
          {/* Firma del Médico */}
          <div className="text-center md:text-left flex flex-col items-center md:items-start order-2 md:order-1">
            <div className="w-56 h-0.5 bg-slate-400 mb-2" />
            <p className="font-black text-slate-900 text-xs tracking-wider uppercase">
              DR(A). {nombreMedico.toUpperCase()}
            </p>
            <p className="text-[10px] text-slate-500 font-medium">
              Cédula Profesional: {cedulaGeneral}
            </p>
            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full mt-1.5">
              <ShieldCheckIcon className="w-3 h-3 text-emerald-600" />
              Firma y Validez Digital Certificada
            </span>
          </div>

          {/* Validación QR y Leyenda Legal */}
          <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-200/80 max-w-md order-1 md:order-2">
            {qrCodeUrl ? (
              <img 
                src={qrCodeUrl} 
                alt="QR Validación" 
                className="w-16 h-16 rounded-xl border border-slate-200 bg-white p-0.5 shrink-0 shadow-2xs" 
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-slate-200 flex items-center justify-center shrink-0">
                <DocumentTextIcon className="w-8 h-8 text-slate-400" />
              </div>
            )}
            <div>
              <p className="text-[10px] font-black text-indigo-900 uppercase tracking-wider mb-0.5">
                Verificación Oficial en Línea
              </p>
              <p className="text-[9px] text-slate-500 leading-tight">
                Escanee este código con su teléfono celular para constatar la autenticidad, rastro criptográfico e integridad de esta receta médica.
              </p>
            </div>
          </div>

        </div>

        {/* Nota legal al fondo */}
        <div className="mt-6 pt-3 border-t border-slate-100 text-center">
          <p className="text-[8px] text-slate-400 uppercase tracking-widest font-mono">
            Documento emitido conforme a las Normas Oficiales de Salud • No válido si presenta tachaduras o enmendaduras
          </p>
        </div>

      </div>
    </UI.ModalGeneral>
  );
}
