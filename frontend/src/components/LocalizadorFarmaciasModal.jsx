import React, { useEffect, useState } from 'react';
import { 
  MapPinIcon, 
  ArrowTopRightOnSquareIcon, 
  SparklesIcon, 
  ShieldCheckIcon,
  ShieldExclamationIcon,
  DocumentDuplicateIcon,
  CheckCircleIcon,
  PaperAirplaneIcon,
  XMarkIcon,
  ArrowPathIcon,
  CurrencyDollarIcon,
  BuildingStorefrontIcon
} from '@heroicons/react/24/outline';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { localizarFarmacoExterno } from '@/api/farmacos';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';

export default function LocalizadorFarmaciasModal({ isOpen, onClose, farmaco }) {
  const [loading, setLoading] = useState(false);
  const [dataLocalizacion, setDataLocalizacion] = useState(null);
  const [copiado, setCopiado] = useState(false);
  const [telefonoWhatsApp, setTelefonoWhatsApp] = useState('');

  useEffect(() => {
    if (isOpen && farmaco) {
      cargarLocalizacion();
    } else {
      setDataLocalizacion(null);
      setLoading(false);
      setCopiado(false);
    }
  }, [isOpen, farmaco]);

  const cargarLocalizacion = async () => {
    setLoading(true);
    try {
      const nombre = farmaco.nombreComercial || farmaco.nombre || farmaco.nombreGenerico || '';
      const sustancia = farmaco.sustanciaActiva || farmaco.nombreGenerico || '';
      const id = farmaco._id || undefined;

      const res = await localizarFarmacoExterno({ id, nombre, sustancia });
      if (res.data?.data) {
        setDataLocalizacion(res.data.data);
      } else {
        toast.error("No se pudo obtener información de localización.");
      }
    } catch (err) {
      console.error("Error al localizar fármaco externo:", err);
      toast.error(err.response?.data?.message || "Error al conectar con el servicio de localización.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopiarWhatsApp = () => {
    if (!dataLocalizacion?.textoWhatsApp) return;
    navigator.clipboard.writeText(dataLocalizacion.textoWhatsApp);
    setCopiado(true);
    toast.success("¡Texto con enlaces copiado al portapapeles!");
    setTimeout(() => setCopiado(false), 3000);
  };

  const handleEnviarWhatsAppDirecto = () => {
    if (!dataLocalizacion?.textoWhatsApp) return;
    let tel = telefonoWhatsApp.replace(/\D/g, '');
    if (!tel) {
      Swal.fire({
        title: 'Enviar a Paciente por WhatsApp',
        input: 'text',
        inputLabel: 'Número de WhatsApp (con lada, ej: 5219999999999):',
        inputPlaceholder: '52...',
        showCancelButton: true,
        confirmButtonText: 'Abrir WhatsApp',
        cancelButtonText: 'Cancelar',
        inputValidator: (v) => (!v || v.trim().length < 8) && 'Ingresa un número válido'
      }).then((result) => {
        if (result.isConfirmed && result.value) {
          const num = result.value.replace(/\D/g, '');
          const url = `https://wa.me/${num}?text=${encodeURIComponent(dataLocalizacion.textoWhatsApp)}`;
          window.open(url, '_blank');
        }
      });
      return;
    }

    const url = `https://wa.me/${tel}?text=${encodeURIComponent(dataLocalizacion.textoWhatsApp)}`;
    window.open(url, '_blank');
  };

  if (!isOpen) return null;

  const nombreMostrar = farmaco?.nombreComercial || farmaco?.nombre || farmaco?.nombreGenerico || 'Fármaco';
  const analisis = dataLocalizacion?.analisis;

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="Localizador Externo de Medicamentos & Cadenas Comerciales"
      tamano="4xl"
      footer={
        <div className="flex items-center justify-between w-full flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <MapPinIcon className="w-4 h-4 text-purple-600" />
            <span>Búsqueda asistida en cadenas farmacéuticas en México y Google Maps</span>
          </div>
          <div className="flex items-center gap-2">
            <UI.Btn variant="secondary" onClick={onClose} type="button">
              Cerrar
            </UI.Btn>
            <UI.Btn 
              variant="magic" 
              onClick={handleCopiarWhatsApp} 
              icon={copiado ? CheckCircleIcon : DocumentDuplicateIcon}
              type="button"
            >
              {copiado ? "¡Copiado!" : "Copiar Guía"}
            </UI.Btn>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        
        {/* Cabecera del Medicamento Consultado */}
        <div className="p-4 rounded-3xl bg-slate-900 text-white flex items-center justify-between flex-wrap gap-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-black shadow-md shadow-purple-900/40 shrink-0">
              <BuildingStorefrontIcon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black uppercase tracking-tight text-white">
                  {nombreMostrar}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  🔴 Sin Stock en Clínica
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Principio activo: <strong className="text-purple-300">{analisis?.principioActivo || farmaco?.sustanciaActiva || farmaco?.nombreGenerico || nombreMostrar}</strong>
                {farmaco?.presentacion && ` • ${farmaco.presentacion}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={cargarLocalizacion}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-all cursor-pointer"
            title="Recargar análisis de mercado"
          >
            <ArrowPathIcon className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-black text-slate-700 uppercase tracking-widest">
              Consultando catálogos de farmacias y equivalencias con Gemini IA...
            </p>
            <p className="text-[11px] text-slate-400">
              Comparando precios de patente vs. genérico intercambiable en México
            </p>
          </div>
        ) : (
          <>
            {/* 🏷️ COMPARATIVA PATENTE VS. GENÉRICO ECONÓMICO */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Opción Patente / Líder */}
              <div className="p-4 rounded-3xl bg-indigo-50/60 border border-indigo-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-100 text-indigo-700 border border-indigo-200">
                    Marca Líder / Patente
                  </span>
                  <span className="text-xs font-black text-indigo-900">
                    {analisis?.marcaLiderPatente?.precioAproximadoMXN || '$150 - $250 MXN'}
                  </span>
                </div>
                <h4 className="text-sm font-black text-slate-800">
                  {analisis?.marcaLiderPatente?.nombre || nombreMostrar}
                </h4>
                <p className="text-xs text-slate-600">
                  {analisis?.marcaLiderPatente?.presentacion || 'Presentación de laboratorio comercial'}
                </p>
                {analisis?.marcaLiderPatente?.laboratorio && (
                  <p className="text-[10px] text-slate-400 font-medium">
                    Fabricante: {analisis.marcaLiderPatente.laboratorio}
                  </p>
                )}
              </div>

              {/* Opción Genérica / Económica */}
              <div className="p-4 rounded-3xl bg-emerald-50/60 border border-emerald-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Genérico Intercambiable (Ahorro {analisis?.opcionGenericaEconomica?.ahorroEstimadoPorcentaje || '60%'})
                  </span>
                  <span className="text-xs font-black text-emerald-900">
                    {analisis?.opcionGenericaEconomica?.precioAproximadoMXN || '$40 - $70 MXN'}
                  </span>
                </div>
                <h4 className="text-sm font-black text-slate-800">
                  {analisis?.opcionGenericaEconomica?.nombre || `${analisis?.principioActivo || nombreMostrar} GI`}
                </h4>
                <p className="text-xs text-slate-600">
                  {analisis?.opcionGenericaEconomica?.presentacion || 'Misma sustancia activa y biodisponibilidad'}
                </p>
                <p className="text-[10px] text-emerald-700 font-bold">
                  ✨ Disponible habitualmente en Farmacias Similares o del Ahorro
                </p>
              </div>

            </div>

            {/* 🛡️ Aviso Regulatorio COFEPRIS & Consejo */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
              <ShieldExclamationIcon className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-amber-950">
                  {analisis?.regulacionCOFEPRIS?.avisoPaciente || 'Presentar la receta médica emitida al adquirir el medicamento.'}
                </p>
                {analisis?.consejoParaElPaciente && (
                  <p className="text-[11px] text-amber-800">
                    💡 <em>Consejo Clínico:</em> {analisis.consejoParaElPaciente}
                  </p>
                )}
              </div>
            </div>

            {/* 🌐 ENLACES DIRECTOS A FARMACIAS EN MÉXICO (DEEP LINKS) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <BuildingStorefrontIcon className="w-4 h-4 text-purple-600" />
                  Cadenas Comerciales y Buscadores en Línea (1-Clic):
                </h4>
                <span className="text-[10px] text-slate-400 font-semibold">
                  Abre la búsqueda en tiempo real
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {dataLocalizacion?.deepLinks?.map((dl) => (
                  <a
                    key={dl.id}
                    href={dl.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 bg-white rounded-2xl border border-slate-200 hover:border-purple-300 hover:shadow-md transition-all group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-black text-xs text-slate-800 group-hover:text-purple-600 transition-colors">
                          {dl.cadena}
                        </span>
                        <ArrowTopRightOnSquareIcon className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
                      </div>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-600 uppercase">
                        {dl.badge}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-2 leading-snug">
                        {dl.descripcion}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-purple-600">
                      <span>Buscar disponibilidad</span>
                      <span>→</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            {/* 📱 SECCIÓN DE ENVÍO DIRECTO AL PACIENTE POR WHATSAPP */}
            <div className="p-4 rounded-3xl bg-purple-50/70 border border-purple-200 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    💬
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-slate-800 uppercase tracking-tight">
                      Enviar Guía de Compra al Paciente por WhatsApp
                    </h5>
                    <p className="text-[10px] text-slate-500">
                      Comparte las opciones de compra, genérico económico y enlaces directos con 1 clic
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleEnviarWhatsAppDirecto}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <PaperAirplaneIcon className="w-3.5 h-3.5" />
                  <span>Enviar por WhatsApp</span>
                </button>
              </div>

              {/* Vista previa del mensaje */}
              <div className="p-3 bg-white rounded-xl border border-purple-100 text-[11px] text-slate-700 font-mono whitespace-pre-line leading-relaxed max-h-36 overflow-y-auto custom-scrollbar">
                {dataLocalizacion?.textoWhatsApp}
              </div>
            </div>
          </>
        )}

      </div>
    </UI.ModalGeneral>
  );
}
