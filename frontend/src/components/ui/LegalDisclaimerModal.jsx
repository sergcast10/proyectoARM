import React, { useState, useMemo } from 'react';
import { 
  ShieldCheckIcon, 
  ExclamationTriangleIcon, 
  DocumentTextIcon, 
  LockClosedIcon, 
  CpuChipIcon,
  ScaleIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
  ArrowPathIcon,
  DocumentDuplicateIcon,
  CheckIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';

export default function LegalDisclaimerModal({ isOpen, onClose }) {
  const [tabActiva, setTabActiva] = useState('medico');
  const [nivelZoom, setNivelZoom] = useState(1); // 0: Pequeña (11px), 1: Normal (13px), 2: Mediana (15px), 3: Grande (18px), 4: Extra Grande (21px)
  const [busqueda, setBusqueda] = useState('');
  const [copiado, setCopiado] = useState(false);

  // Escalas de tipografía dinámicas para la lupa
  const zoomStyles = [
    { label: '85%', textClass: 'text-[11px] leading-relaxed', titleClass: 'text-xs' },
    { label: '100%', textClass: 'text-[13px] leading-relaxed', titleClass: 'text-sm' },
    { label: '125%', textClass: 'text-[15px] leading-loose', titleClass: 'text-base' },
    { label: '150%', textClass: 'text-[17px] leading-loose', titleClass: 'text-lg' },
    { label: '175%', textClass: 'text-[19px] leading-loose', titleClass: 'text-xl' },
  ];

  const currentZoom = zoomStyles[nivelZoom] || zoomStyles[1];

  const aumentarZoom = () => {
    setNivelZoom(prev => Math.min(prev + 1, zoomStyles.length - 1));
  };

  const disminuirZoom = () => {
    setNivelZoom(prev => Math.max(prev - 1, 0));
  };

  const resetearZoom = () => {
    setNivelZoom(1);
  };

  const handleCopiarTexto = () => {
    const textoCompleto = `HIS PRO - TÉRMINOS Y CONDICIONES, LICENCIA EULA Y DESCARGO DE RESPONSABILIDAD MÉDICA\n` +
      `1. DESCARGO MÉDICO: El software es una herramienta administrativa y no constituye un dispositivo médico de diagnóstico automatizado.\n` +
      `2. LICENCIA AS IS: El software se suministra tal cual, sin garantías implícitas de comerciabilidad.\n` +
      `3. LÍMITE DE RESPONSABILIDAD: Exclusión total por lucro cesante, caídas de red o daño moral.\n` +
      `4. DATOS DE SALUD: La clínica es el Responsable del Tratamiento de Datos Personales Sensibles (NOM-024/LFPDPPP).\n` +
      `5. TERCEROS: Deslinde de responsabilidad por APIs de FacturAPI/SAT o Meta/WhatsApp.`;
    navigator.clipboard.writeText(textoCompleto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  if (!isOpen) return null;

  const tabs = [
    { id: 'medico', label: '1. Descargo Médico', icon: ExclamationTriangleIcon, color: 'text-amber-600' },
    { id: 'licencia', label: '2. Licencia «AS IS»', icon: ShieldCheckIcon, color: 'text-indigo-600' },
    { id: 'responsabilidad', label: '3. Límite de Daños', icon: ScaleIcon, color: 'text-rose-600' },
    { id: 'privacidad', label: '4. Datos & NOM-024', icon: LockClosedIcon, color: 'text-emerald-600' },
    { id: 'terceros', label: '5. APIs de Terceros', icon: CpuChipIcon, color: 'text-slate-600' },
    { id: 'completo', label: '6. Contrato Completo', icon: DocumentTextIcon, color: 'text-blue-600' }
  ];

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="⚖️ Términos de Uso, Licencia EULA y Descargo Médico"
      subtitulo="HIS PRO v2026 • Documento de Cumplimiento Legal y Normativo de Salud"
      tamano="3xl"
      className="!my-auto"
      footer={
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 w-full pt-1">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <CheckCircleIcon className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Aceptación vinculante al iniciar sesión o desplegar el sistema</span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <UI.Btn variant="secondary" onClick={handleCopiarTexto} size="sm" className="!text-xs">
              {copiado ? (
                <>
                  <CheckIcon className="w-4 h-4 text-emerald-600" /> Copiado
                </>
              ) : (
                <>
                  <DocumentDuplicateIcon className="w-4 h-4" /> Copiar Resumen
                </>
              )}
            </UI.Btn>
            <UI.Btn variant="primary" onClick={onClose} size="sm" className="!text-xs font-bold px-5">
              He leído y Acepto los Términos
            </UI.Btn>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5 -mt-1">
        
        {/* Barra superior de herramientas: Lupa de Zoom + Buscador rápido */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 bg-slate-100/90 border border-slate-200/90 rounded-xl">
          {/* Controles de Lupa y Tamaño de Letra */}
          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-sm">
            <span className="text-[11px] font-bold text-slate-500 mr-1 flex items-center gap-1">
              <MagnifyingGlassIcon className="w-3.5 h-3.5 text-indigo-600" />
              Lupa de Texto:
            </span>
            <button
              type="button"
              onClick={disminuirZoom}
              disabled={nivelZoom === 0}
              title="Disminuir tamaño de letra"
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-700 transition-colors"
            >
              <MagnifyingGlassMinusIcon className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono font-bold text-indigo-700 w-10 text-center select-none">
              {currentZoom.label}
            </span>
            <button
              type="button"
              onClick={aumentarZoom}
              disabled={nivelZoom === zoomStyles.length - 1}
              title="Aumentar tamaño de letra"
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-700 transition-colors"
            >
              <MagnifyingGlassPlusIcon className="w-4 h-4" />
            </button>
            {nivelZoom !== 1 && (
              <button
                type="button"
                onClick={resetearZoom}
                title="Restablecer tamaño (100%)"
                className="text-[10px] text-slate-400 hover:text-indigo-600 ml-1 underline transition-colors"
              >
                Reset
              </button>
            )}
          </div>

          {/* Buscador de términos dentro del documento */}
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar cláusula, ley o término..."
              className="w-full pl-8 pr-3 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 text-slate-700 placeholder:text-slate-400"
            />
            <MagnifyingGlassIcon className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Pestañas de Navegación temáticas */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5 p-1.5 bg-slate-100/70 rounded-xl border border-slate-200/80">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const activa = tabActiva === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTabActiva(tab.id)}
                className={`flex items-center justify-center sm:justify-start gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activa
                    ? 'bg-white text-indigo-900 shadow-sm border border-slate-200/90'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${activa ? tab.color : 'text-slate-500'}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Contenedor del documento legal con encuadre proporcional y scroll fluido */}
        <div className={`bg-slate-50 border border-slate-200/90 rounded-2xl p-5 h-[340px] overflow-y-auto text-slate-700 ${currentZoom.textClass} space-y-4 shadow-inner custom-scrollbar`}>
          
          {/* TAB 1: DESCARGO MÉDICO */}
          {tabActiva === 'medico' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl text-amber-950">
                <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className={`font-bold text-amber-950 mb-1 ${currentZoom.titleClass}`}>
                    Cláusula 1: No Sustitución del Criterio Clínico y Prescripción
                  </h4>
                  <p className="text-[12px] opacity-90 leading-relaxed">
                    HIS PRO es una plataforma informática de apoyo administrativo, archivo y gestión. <strong>NO CONSTITUYE UN DISPOSITIVO MÉDICO DE DIAGNÓSTICO AUTÓNOMO NI UN SISTEMA DE SOPORTE VITAL.</strong>
                  </p>
                </div>
              </div>
              
              <div className="space-y-2.5 text-slate-600">
                <p>
                  <strong className="text-slate-900 font-semibold">1.1. Responsabilidad de Recetas Médicas:</strong> Toda prescripción, dosificación, cálculo farmacológico o tratamiento registrado mediante el sistema es de la <em>exclusiva responsabilidad del profesional médico titulado y colegiado</em> con cédula profesional que firma la receta.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">1.2. Validación de Analizadores de Laboratorio (LIS):</strong> Los datos transmitidos automáticamente mediante protocolos HL7, ASTM o puerto serial RS-232/USB deben ser calibrados, revisados y autorizados por el Químico Responsable o Patólogo Clínico antes de su entrega al paciente.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">1.3. Modelos de Inteligencia Artificial (Gemini):</strong> Las transcripciones de voz, resúmenes y sugerencias de IA son probabilísticas y orientativas. Ninguna recomendación de la IA debe considerarse una orden médica sin ratificación humana.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: LICENCIA Y AS-IS */}
          {tabActiva === 'licencia' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3.5 bg-indigo-50/90 border border-indigo-200 rounded-xl text-indigo-950">
                <ShieldCheckIcon className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className={`font-bold text-indigo-950 mb-1 ${currentZoom.titleClass}`}>
                    Cláusula 2: Provisión «Tal Cual» («AS IS») y Licencia de Uso
                  </h4>
                  <p className="text-[12px] opacity-90 leading-relaxed">
                    El software se suministra bajo licencia no exclusiva, sin garantías implícitas de comerciabilidad ni aptitud para propósitos particulares.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-slate-600">
                <p>
                  <strong className="text-slate-900 font-semibold">2.1. Concesión de Licencia:</strong> Se otorga una licencia limitada para ejecutar el software en servidores locales o contenedores Docker bajo el control directo de la clínica.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">2.2. Restricciones de Seguridad:</strong> Queda estrictamente prohibida la alteración de los mecanismos de cifrado, middlewares de autenticación (JWT/Argon2) o firmas criptográficas de recetas.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">2.3. Infraestructura y Energía:</strong> La clínica debe mantener sistemas de energía ininterrumpida (UPS / No-Break) para evitar daños en la base de datos de MongoDB ante apagones.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: LÍMITE DE DAÑOS */}
          {tabActiva === 'responsabilidad' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3.5 bg-rose-50/90 border border-rose-200 rounded-xl text-rose-950">
                <ScaleIcon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className={`font-bold text-rose-950 mb-1 ${currentZoom.titleClass}`}>
                    Cláusula 3: Exclusión de Daños Consecuenciales y Lucro Cesante
                  </h4>
                  <p className="text-[12px] opacity-90 leading-relaxed">
                    En ningún caso el desarrollador o distribuidores serán responsables por lucro cesante, daño moral, multas sanitarias o interrupción comercial.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-slate-600">
                <p>
                  <strong className="text-slate-900 font-semibold">3.1. Exclusión de Responsabilidad Indirecta:</strong> El desarrollador queda exento de cualquier indemnización derivada de errores humanos en la captura de datos, fallas en telecomunicaciones o suspensiones de servicios de terceros.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">3.2. Límite Monetario Agregado:</strong> En caso de que la legislación restrinja la exclusión de responsabilidad, la compensación máxima acumulada se limitará al monto efectivamente pagado por la licencia durante los últimos tres (3) meses o $100.00 USD, lo que resulte menor.
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: DATOS DE SALUD */}
          {tabActiva === 'privacidad' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3.5 bg-emerald-50/90 border border-emerald-200 rounded-xl text-emerald-950">
                <LockClosedIcon className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className={`font-bold text-emerald-950 mb-1 ${currentZoom.titleClass}`}>
                    Cláusula 4: Custodia de Datos Sensibles (NOM-004 / NOM-024 / LFPDPPP)
                  </h4>
                  <p className="text-[12px] opacity-90 leading-relaxed">
                    La Clínica u Organización actúa como <strong>Responsable del Tratamiento de Datos Personales de Salud</strong> (Data Controller).
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-slate-600">
                <p>
                  <strong className="text-slate-900 font-semibold">4.1. Consentimiento Informado:</strong> La clínica tiene la obligación legal de recabar los consentimientos y avisos de privacidad ante sus pacientes.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">4.2. Respaldos Periódicos:</strong> La integridad y copias de seguridad de la base de datos (MongoDB) recaen exclusivamente en el Administrador de Sistemas de la clínica.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">4.3. Claves de Acceso y 2FA:</strong> Los usuarios son responsables de resguardar sus credenciales y activar la verificación en dos pasos (2FA).
                </p>
              </div>
            </div>
          )}

          {/* TAB 5: TERCEROS */}
          {tabActiva === 'terceros' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3.5 bg-slate-100 border border-slate-300 rounded-xl text-slate-900">
                <CpuChipIcon className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className={`font-bold text-slate-950 mb-1 ${currentZoom.titleClass}`}>
                    Cláusula 5: Régimen de Integraciones con Servicios de Terceros
                  </h4>
                  <p className="text-[12px] opacity-90 leading-relaxed">
                    El sistema interactúa con APIs de proveedores externos bajo las credenciales y responsabilidad del Cliente.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-slate-600">
                <p>
                  <strong className="text-slate-900 font-semibold">5.1. Facturación Fiscal (SAT / FacturAPI):</strong> La validez fiscal de los CFDI y Sellos Digitales (CSD) corresponden estrictamente al contribuyente emisor.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">5.2. WhatsApp (Meta Platforms Inc.):</strong> El Cliente se compromete a no realizar envíos masivos tipo SPAM y acepta que el desarrollador no responde por bloqueos efectuados por Meta.
                </p>
                <p>
                  <strong className="text-slate-900 font-semibold">5.3. Servicios SMTP / Correo:</strong> La entrega efectiva de notificaciones por correo depende del estado y cuota del proveedor configurado.
                </p>
              </div>
            </div>
          )}

          {/* TAB 6: CONTRATO COMPLETO */}
          {tabActiva === 'completo' && (
            <div className="space-y-4 font-mono text-slate-600 text-[12px]">
              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-950 font-sans">
                <h4 className="font-bold mb-1">CONTRATO DE LICENCIA DE USUARIO FINAL (EULA) Y TÉRMINOS MAESTROS</h4>
                <p className="text-xs">Documento íntegro homologado con TERMINOS_Y_LICENCIA.md</p>
              </div>
              <p><strong>PREÁMBULO:</strong> El acceso o uso de HIS PRO constituye la aceptación incondicional de los presentes Términos.</p>
              <p><strong>1. DEFINICIONES:</strong> Regulan Software, Organización, Usuario Final y Expediente Clínico.</p>
              <p><strong>2. DESCARGO MÉDICO:</strong> El software no sustituye el juicio clínico. Las recetas y dosis son responsabilidad del médico colegiado.</p>
              <p><strong>3. LICENCIA AS-IS:</strong> Provisión sin garantías implícitas de comerciabilidad.</p>
              <p><strong>4. LIMITACIÓN DE RESPONSABILIDAD:</strong> Exclusión de lucro cesante y tope monetario acumulado.</p>
              <p><strong>5. PRIVACIDAD (NOM-024):</strong> La clínica es el Data Controller responsable de consentimientos y respaldos.</p>
              <p><strong>6. JURISDICCIÓN:</strong> Se somete a la legislación mercantil y civil aplicable.</p>
            </div>
          )}

        </div>

        {/* Pie informativo */}
        <div className="flex justify-between items-center px-1 text-[11px] text-slate-400">
          <span>Consulta el texto íntegro en <code className="text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded font-mono font-semibold">TERMINOS_Y_LICENCIA.md</code></span>
          <span>Versión 2.4-PROD</span>
        </div>
      </div>
    </UI.ModalGeneral>
  );
}
