import React, { useEffect, useState, useRef } from 'react';
import { 
  SparklesIcon, 
  DocumentPlusIcon, 
  TrashIcon, 
  DocumentArrowDownIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  UserIcon,
  ShieldExclamationIcon,
  DocumentDuplicateIcon,
  XMarkIcon,
  BoltIcon,
  CheckCircleIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { buscarEnfermedades } from '../api/cie11';
import { listaPacientes } from '../api/paciente';
import { listarMedicos } from '../api/medicos';
import { crearReceta, descargarRecetaPDF, obtenerRecomendacionIA, procesarAudioAmbientalIA, enviarRecetaWhatsApp } from '../api/recetas';
import { busquedaInteligenteFarmacos } from '../api/farmacos';
import { UIClasses } from '../styles/UIClasses';
import AmbientAIModal from './AmbientAIModal';
import LocalizadorFarmaciasModal from './LocalizadorFarmaciasModal';
import { UI } from '@/components/ui/UI';
import { 
  PLANTILLAS_FRECUENTES, 
  CHIPS_FRECUENCIA, 
  CHIPS_DURACION, 
  FARMACOS_PREDICTIVOS 
} from '@/utils/plantillasRecetas';

// Helper para calcular la edad exacta en base a la fecha de nacimiento
const calcularEdad = (fechaNacimiento) => {
  if (!fechaNacimiento) return null;
  const nacimiento = new Date(fechaNacimiento);
  if (isNaN(nacimiento.getTime())) return null;
  const hoy = new Date();
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const m = hoy.getMonth() - nacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
    edad--;
  }
  return edad > 0 ? `${edad} años` : 'Menor de 1 año';
};

// Helper para detectar contraindicaciones o alergias en tiempo real
const verificarAlertaAlergia = (medNombre, alergiasStr) => {
  if (!medNombre || !alergiasStr) return false;
  const m = medNombre.toLowerCase();
  const a = alergiasStr.toLowerCase();
  
  const penicilinas = ['penicilina', 'amoxicilina', 'ampicilina', 'cefalexina', 'ceftriaxona', 'clavulánico', 'clavulanico'];
  const aines = ['ibuprofeno', 'aspirina', 'naproxeno', 'ketorolaco', 'diclofenaco', 'meloxicam', 'aines', 'acido acetilsalicilico'];
  const sulfas = ['sulfametoxazol', 'trimetoprim', 'sulfa', 'sulfas'];

  if (a.includes('penicil') && penicilinas.some(p => m.includes(p))) return true;
  if ((a.includes('aine') || a.includes('aspirina') || a.includes('ibuprofeno')) && aines.some(p => m.includes(p))) return true;
  if (a.includes('sulfa') && sulfas.some(p => m.includes(p))) return true;

  const palabrasAlergia = a.split(/[,;\s]+/).filter(w => w.length > 3);
  return palabrasAlergia.some(p => m.includes(p));
};

// Helper para detectar interacciones medicamentosas simultáneas
const detectarInteraccionesReceta = (listaMeds) => {
  if (!Array.isArray(listaMeds) || listaMeds.length < 2) return [];
  const alertas = [];

  const aines = ['ibuprofeno', 'ketorolaco', 'diclofenaco', 'naproxeno', 'meloxicam', 'aspirina', 'ácido acetilsalicílico', 'indometacina', 'celecoxib', 'piroxicam'];
  const anticoagulantes = ['warfarina', 'acenocumarol', 'rivaroxaban', 'apixaban', 'dabigatran', 'enoxaparina', 'heparina', 'clopidogrel'];
  const ieca_ara2 = ['enalapril', 'captopril', 'losartan', 'losartán', 'valsartan', 'valsartán', 'lisinopril', 'telmisartan'];
  const ahorradores_k = ['espironolactona', 'amilorida', 'eplerenona'];
  const serotoninergicos = ['fluoxetina', 'sertralina', 'escitalopram', 'paroxetina', 'duloxetina', 'venlafaxina'];
  const opioides = ['tramadol', 'codeina', 'codeína', 'morfina', 'buprenorfina'];

  const ainesDetectados = listaMeds.filter(m => aines.some(a => (m.nombre || '').toLowerCase().includes(a)));
  if (ainesDetectados.length >= 2) {
    alertas.push({
      farmacoA: ainesDetectados[0].nombre,
      farmacoB: ainesDetectados[1].nombre,
      gravedad: 'alta',
      mensaje: `Duplicidad de AINEs (${ainesDetectados[0].nombre} + ${ainesDetectados[1].nombre}). No incrementa la analgesia y multiplica el riesgo de hemorragia digestiva y daño renal agudo.`
    });
  }

  const antiCoag = listaMeds.find(m => anticoagulantes.some(a => (m.nombre || '').toLowerCase().includes(a)));
  const aine = listaMeds.find(m => aines.some(a => (m.nombre || '').toLowerCase().includes(a)));
  if (antiCoag && aine) {
    alertas.push({
      farmacoA: antiCoag.nombre,
      farmacoB: aine.nombre,
      gravedad: 'critica',
      mensaje: `Interacción Crítica: Combinación de anticoagulante (${antiCoag.nombre}) con AINE (${aine.nombre}). Elevado riesgo de sangrado severo.`
    });
  }

  const isrs = listaMeds.find(m => serotoninergicos.some(a => (m.nombre || '').toLowerCase().includes(a)));
  const opio = listaMeds.find(m => opioides.some(a => (m.nombre || '').toLowerCase().includes(a)));
  if (isrs && opio) {
    alertas.push({
      farmacoA: isrs.nombre,
      farmacoB: opio.nombre,
      gravedad: 'alta',
      mensaje: `Riesgo de Síndrome Serotoninérgico por coadministración de ${isrs.nombre} con ${opio.nombre}.`
    });
  }

  const ieca = listaMeds.find(m => ieca_ara2.some(a => (m.nombre || '').toLowerCase().includes(a)));
  const espiro = listaMeds.find(m => ahorradores_k.some(a => (m.nombre || '').toLowerCase().includes(a)));
  if (ieca && espiro) {
    alertas.push({
      farmacoA: ieca.nombre,
      farmacoB: espiro.nombre,
      gravedad: 'moderada',
      mensaje: `Riesgo de hiperpotasemia severa entre ${ieca.nombre} y ${espiro.nombre}. Monitorear niveles de potasio y función renal.`
    });
  }

  return alertas;
};

export default function RecetaModal({ isOpen, onClose, onSuccess }) {
  const [pacientes, setPacientes] = useState([]);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);
  const [busquedaPaciente, setBusquedaPaciente] = useState('');
  
  const [diagnosticoSeleccionado, setDiagnosticoSeleccionado] = useState(null);

  const [medicamentos, setMedicamentos] = useState([]);
  const [loadingIA, setLoadingIA] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Estado del Modal Conversacional IA
  const [isAmbientModalOpen, setIsAmbientModalOpen] = useState(false);
  const [medicosList, setMedicosList] = useState([]);
  const [isFallbackRecommendation, setIsFallbackRecommendation] = useState(false);

  // Estado para autocompletado inteligente con inventario en vivo
  const [activeSuggestIdx, setActiveSuggestIdx] = useState(null);
  const [sugerenciasFarmacos, setSugerenciasFarmacos] = useState([]);
  const [buscandoFarmaco, setBuscandoFarmaco] = useState(false);
  const [metodoBusqueda, setMetodoBusqueda] = useState('catalogo');
  const [farmacoParaLocalizar, setFarmacoParaLocalizar] = useState(null);
  const searchTimeoutRef = useRef(null);

  // Cargar pacientes y médicos iniciales
  useEffect(() => {
    if (isOpen) {
      cargarPacientes();
      cargarMedicos();
    } else {
      resetForm();
    }
  }, [isOpen]);

  const resetForm = () => {
    setPacienteSeleccionado(null);
    setDiagnosticoSeleccionado(null);
    setMedicamentos([]);
    setBusquedaPaciente('');
    setActiveSuggestIdx(null);
    setSugerenciasFarmacos([]);
    setBuscandoFarmaco(false);
    setFarmacoParaLocalizar(null);
  };

  const cargarPacientes = async () => {
    try {
      const res = await listaPacientes('', '');
      setPacientes(res.data?.data || res.data || []);
    } catch (error) {
      toast.error("Error al cargar pacientes");
    }
  };

  const cargarMedicos = async () => {
    try {
      const res = await listarMedicos();
      setMedicosList(res.data?.data || res.data || []);
    } catch (error) {
      console.error("Error al cargar medicos:", error);
    }
  };

  // Consultar IA de Gemini
  const handleConsultarIA = async () => {
    if (!pacienteSeleccionado || !diagnosticoSeleccionado) {
      return toast.warning("Selecciona un paciente y un diagnóstico CIE-11 primero");
    }

    setLoadingIA(true);
    setIsFallbackRecommendation(false);
    try {
      const res = await obtenerRecomendacionIA(pacienteSeleccionado._id, diagnosticoSeleccionado.nombre);
      const rec = res.data?.data;
      const isFallback = res.data?.isFallback;
      
      if (rec) {
        if (isFallback) {
          setIsFallbackRecommendation(true);
          toast.info("Generada sugerencia de respaldo (Cuota IA)");
        } else {
          toast.success("¡IA ha generado una recomendación clínica!");
        }
        
        const nuevoMed = {
          nombre: rec.farmacoSugerido,
          dosis: rec.dosisSugerida,
          frecuencia: "Cada 8 horas",
          duracion: rec.duracionSugerida,
          indicaciones: `${rec.justificativa}. ADVERTENCIA: ${rec.advertencias}`
        };
        setMedicamentos([...medicamentos, nuevoMed]);
      }
    } catch (error) {
      toast.error("Error al conectar con Gemini AI");
    } finally {
      setLoadingIA(false);
    }
  };

  // Confirmación desde la Sala de Co-Piloto Ambiental
  const handleAmbientConfirmation = (prescripcionesIA, diagnosticoHistorial) => {
    let flagExito = false;

    if (diagnosticoHistorial) {
      setDiagnosticoSeleccionado({ nombre: diagnosticoHistorial, idEnfermedad: 'HIST' });
      flagExito = true;
    }

    if (prescripcionesIA && prescripcionesIA.length > 0) {
      setMedicamentos(prescripcionesIA);
      flagExito = true;
    }

    if (flagExito) {
      if (!prescripcionesIA || prescripcionesIA.length === 0) {
        toast.info("Diagnóstico actualizado. (No se detectaron medicamentos específicos)");
      } else {
        toast.success("¡Receta poblada exitosamente!");
      }
    } else {
      toast.warning("El dictado no contenía información procesable.");
    }
  };

  // Operaciones de Fármacos
  const handleAddMedicamento = () => {
    setMedicamentos([...medicamentos, { nombre: '', dosis: '', frecuencia: 'Cada 8 horas', duracion: '5 días', indicaciones: '' }]);
  };

  const handleDuplicateMedicamento = (idx) => {
    const original = medicamentos[idx];
    if (!original) return;
    const copia = { ...original };
    const list = [...medicamentos];
    list.splice(idx + 1, 0, copia);
    setMedicamentos(list);
    toast.info("Medicamento duplicado");
  };

  const handleRemoveMedicamento = (idx) => {
    const list = [...medicamentos];
    list.splice(idx, 1);
    setMedicamentos(list);
  };

  const handleMedChange = (idx, field, value) => {
    const list = [...medicamentos];
    list[idx][field] = value;
    setMedicamentos(list);
  };

  // Búsqueda inteligente con debounce en tiempo real conectada a la base de datos de la farmacia
  const handleBuscarFarmacos = (idx, valor) => {
    handleMedChange(idx, 'nombre', valor);
    setActiveSuggestIdx(idx);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!valor || valor.trim().length < 2) {
      setSugerenciasFarmacos([]);
      setBuscandoFarmaco(false);
      return;
    }

    setBuscandoFarmaco(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await busquedaInteligenteFarmacos(valor.trim());
        if (res.data?.ok && Array.isArray(res.data.farmacos) && res.data.farmacos.length > 0) {
          setSugerenciasFarmacos(res.data.farmacos);
          setMetodoBusqueda(res.data.metodo || 'catalogo');
        } else {
          // Respaldo de contingencia local
          const fallbacks = FARMACOS_PREDICTIVOS
            .filter(f => f.nombre.toLowerCase().includes(valor.toLowerCase()))
            .map(f => ({
              nombreComercial: f.nombre,
              nombreGenerico: f.nombre,
              presentacion: f.dosis,
              stockActual: 0,
              fraccionControl: 'libre_venta',
              esLocalFallback: true
            }));
          setSugerenciasFarmacos(fallbacks);
          setMetodoBusqueda('fallback');
        }
      } catch (err) {
        console.warn("Búsqueda de inventario con respaldo local:", err);
        const fallbacks = FARMACOS_PREDICTIVOS
          .filter(f => f.nombre.toLowerCase().includes(valor.toLowerCase()))
          .map(f => ({
            nombreComercial: f.nombre,
            nombreGenerico: f.nombre,
            presentacion: f.dosis,
            stockActual: 0,
            fraccionControl: 'libre_venta',
            esLocalFallback: true
          }));
        setSugerenciasFarmacos(fallbacks);
      } finally {
        setBuscandoFarmaco(false);
      }
    }, 220);
  };

  // Cargar una plantilla médica frecuente (1-Clic)
  const handleAplicarPlantilla = (plantilla) => {
    if (!diagnosticoSeleccionado && plantilla.diagnostico) {
      setDiagnosticoSeleccionado({ nombre: plantilla.diagnostico, idEnfermedad: 'PLANTILLA' });
    }
    setMedicamentos([...medicamentos, ...plantilla.medicamentos.map(m => ({ ...m }))]);
    toast.success(`Combo cargado: ${plantilla.nombre}`);
  };

  // Seleccionar sugerencia del catálogo con stock real y fracción COFEPRIS
  const handleSeleccionarSugerencia = (idx, sug) => {
    const list = [...medicamentos];
    const nombreGenerico = sug.nombreGenerico ? ` (${sug.nombreGenerico})` : '';
    const presentacion = sug.presentacion ? ` ${sug.presentacion}` : '';
    const nombreFinal = sug.nombreComercial 
      ? `${sug.nombreComercial}${nombreGenerico}${presentacion}`.trim()
      : (sug.nombre || sug.nombreGenerico || '');

    list[idx] = {
      ...list[idx],
      nombre: nombreFinal,
      dosis: sug.presentacion || sug.dosis || list[idx].dosis || '1 dosis',
      frecuencia: sug.frecuencia || list[idx].frecuencia || 'Cada 8 horas',
      duracion: sug.duracion || list[idx].duracion || '5 días',
      farmacoId: sug._id || null,
      stockActual: typeof sug.stockActual === 'number' ? sug.stockActual : null,
      disponibleEnFarmacia: typeof sug.stockActual === 'number' ? sug.stockActual > 0 : false,
      fraccionControl: sug.fraccionControl || 'libre_venta',
      sustanciaActiva: sug.sustanciaActiva || ''
    };
    setMedicamentos(list);
    setActiveSuggestIdx(null);
    setSugerenciasFarmacos([]);
  };

  // Envío del Formulario
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pacienteSeleccionado) {
      return toast.error("Selecciona un paciente antes de emitir la receta");
    }
    if (medicamentos.length === 0) {
      return toast.error("Agrega al menos un medicamento a la prescripción");
    }

    const medsInvalidos = medicamentos.some(m => !m.nombre?.trim());
    if (medsInvalidos) {
      return toast.error("Todos los medicamentos deben contar con un nombre");
    }

    setIsSubmitting(true);
    try {
      let medicoId = localStorage.getItem('referenciaId') || localStorage.getItem('userId');
      if (!medicoId || medicoId.length !== 24) {
        medicoId = medicosList[0]?._id;
      }

      if (!medicoId) {
        return toast.error("No se pudo identificar un médico válido para emitir la receta");
      }

      const payload = {
        paciente: pacienteSeleccionado._id,
        medico: medicoId,
        medicamentos,
        diagnostico: diagnosticoSeleccionado?.nombre || 'Consulta General'
      };

      const res = await crearReceta(payload);
      const nuevaReceta = res.data?.data;
      toast.success("¡Receta médica emitida y firmada con éxito!");
      
      onSuccess?.();
      onClose();

      // Prompt para enviar el PDF de la receta con código QR por WhatsApp
      if (nuevaReceta?._id && pacienteSeleccionado) {
        const telPaciente = pacienteSeleccionado.telefono || '';
        const nombrePac = `${pacienteSeleccionado.nombre} ${pacienteSeleccionado.apellidoPaterno || ''}`.trim();

        const pregWhats = await Swal.fire({
          icon: 'success',
          title: '¡Receta Médica Emitida!',
          html: `
            <div class="text-left text-xs text-slate-600 space-y-2">
              <p>La receta oficial con certificación QR ha sido archivada en el expediente de <b>${nombrePac}</b>.</p>
              <p class="font-bold text-slate-800 text-sm mt-3">¿Deseas enviar el PDF oficial por WhatsApp al paciente ahora?</p>
              <p class="text-[11px] text-slate-500">Teléfono registrado: ${telPaciente || 'Sin teléfono (podrás ingresarlo)'}</p>
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: '📱 Enviar por WhatsApp',
          cancelButtonText: 'Finalizar sin enviar',
          confirmButtonColor: '#10B981',
          cancelButtonColor: '#6B7280'
        });

        if (pregWhats.isConfirmed) {
          let telDestino = telPaciente;
          if (!telDestino) {
            const { value: telInput } = await Swal.fire({
              title: 'Número de WhatsApp',
              input: 'text',
              inputPlaceholder: 'Ej: 5219999999999 o 9999999999',
              showCancelButton: true,
              confirmButtonText: 'Enviar Receta',
              cancelButtonText: 'Cancelar',
              confirmButtonColor: '#10B981',
              inputValidator: (v) => (!v || v.trim().length < 8) && 'Por favor ingresa un número válido (mínimo 8 dígitos)'
            });
            telDestino = telInput;
          }

          if (telDestino) {
            try {
              toast.info("Enviando receta médica por WhatsApp...");
              const resEnvio = await enviarRecetaWhatsApp(nuevaReceta._id, telDestino.trim());
              if (resEnvio.data?.envioDirecto) {
                Swal.fire({
                  icon: 'success',
                  title: '¡Receta Enviada!',
                  text: `El PDF oficial y los accesos de verificación fueron entregados a ${nombrePac}.`
                });
              } else if (resEnvio.data?.directWhatsappUrl) {
                window.open(resEnvio.data.directWhatsappUrl, '_blank');
                toast.info("Abriendo WhatsApp Web para compartir la receta...");
              }
            } catch (errWhats) {
              console.warn("WhatsApp error:", errWhats);
              toast.warning("No se pudo completar el envío directo: " + (errWhats.response?.data?.message || errWhats.message));
            }
          }
        }
      }
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || error.response?.data?.error || "Error al guardar y certificar la receta";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalFooter = (
    <div className="flex items-center justify-between w-full flex-wrap gap-4">
      <div className="flex items-center gap-3">
        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${medicamentos.length > 0 ? 'bg-emerald-500' : 'bg-slate-400'}`} />
          {medicamentos.length} {medicamentos.length === 1 ? 'fármaco prescrito' : 'fármacos prescritos'}
        </span>
        {pacienteSeleccionado && (
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Paciente: <strong className="text-slate-800">{pacienteSeleccionado.nombre} {pacienteSeleccionado.apellidoPaterno}</strong>
          </span>
        )}
      </div>

      <div className="flex items-center gap-4">
        <UI.Btn variant="secondary" onClick={onClose} type="button">
          Cancelar
        </UI.Btn>
        <UI.Btn 
          type="submit" 
          form="recetaForm" 
          disabled={isSubmitting || !medicamentos.length || !pacienteSeleccionado}
          className="px-8 shadow-xl cursor-pointer"
          variant="primary"
        >
          {isSubmitting ? "Emitiendo y Certificando..." : (
            <>
              <DocumentArrowDownIcon className="w-5 h-5" /> Generar y Firmar QR
            </>
          )}
        </UI.Btn>
      </div>
    </div>
  );

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="Nueva Receta Médica Certificada"
      tamano="7xl"
      footer={modalFooter}
    >
      <UI.Grid cols={1} lg={3} gap={8}>
        
        {/* =========================================================
            COLUMNA LATERAL: PACIENTE Y DIAGNÓSTICO
        ========================================================= */}
        <UI.Stack gap={6} className="lg:col-span-1">
          
          {/* Ficha Clínica o Selector de Paciente */}
          <UI.Card className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className={UIClasses.text.sectionHeading}>
                Paciente
              </h3>
              {pacienteSeleccionado && (
                <button
                  type="button"
                  onClick={() => setPacienteSeleccionado(null)}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
                >
                  <XMarkIcon className="w-3.5 h-3.5" /> Cambiar
                </button>
              )}
            </div>

            {pacienteSeleccionado ? (
              /* Ficha Resumen Clínico del Paciente Seleccionado */
              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-md shadow-indigo-200 shrink-0">
                    {pacienteSeleccionado.nombre?.[0] || 'P'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight truncate">
                      {pacienteSeleccionado.nombre} {pacienteSeleccionado.apellidoPaterno} {pacienteSeleccionado.apellidoMaterno || ''}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                      <span>{calcularEdad(pacienteSeleccionado.fechaNacimiento) || 'Edad N/D'}</span>
                      <span>•</span>
                      <span className="capitalize">{pacienteSeleccionado.genero || 'N/E'}</span>
                      {pacienteSeleccionado.telefono && (
                        <>
                          <span>•</span>
                          <span>{pacienteSeleccionado.telefono}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* 🛡️ Alertas Médicas y Alergias en Rojo Destacado */}
                {pacienteSeleccionado.alergias ? (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2 text-xs">
                    <ShieldExclamationIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Alergias Conocidas:</span>
                      <span className="font-medium text-rose-700">{pacienteSeleccionado.alergias}</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100 font-medium">
                    <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
                    Sin alergias registradas en expediente
                  </div>
                )}

                {pacienteSeleccionado.avisosMedicos && (
                  <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-start gap-1.5">
                    <InformationCircleIcon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span><strong>Aviso:</strong> {pacienteSeleccionado.avisosMedicos}</span>
                  </div>
                )}
              </div>
            ) : (
              /* Buscador y lista de selección de pacientes */
              <>
                <div className="relative group">
                  <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                  <input 
                    type="text" 
                    placeholder="Buscar paciente por nombre o CURP..."
                    value={busquedaPaciente}
                    onChange={(e) => setBusquedaPaciente(e.target.value)}
                    className={UIClasses.forms.input + " pl-12 text-xs"}
                  />
                </div>
                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                  {pacientes
                    .filter(p => !busquedaPaciente || `${p.nombre} ${p.apellidoPaterno} ${p.curp || ''}`.toLowerCase().includes(busquedaPaciente.toLowerCase()))
                    .slice(0, 15)
                    .map(p => (
                      <button 
                        key={p._id}
                        type="button"
                        onClick={() => setPacienteSeleccionado(p)}
                        className="w-full text-left p-3 rounded-2xl border border-slate-100 hover:border-indigo-200 bg-slate-50/50 hover:bg-white transition-all flex items-center justify-between group cursor-pointer"
                      >
                        <div className="truncate pr-2">
                          <span className="text-[11px] font-black uppercase text-slate-700 block truncate group-hover:text-indigo-600">
                            {p.nombre} {p.apellidoPaterno}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {calcularEdad(p.fechaNacimiento) || p.telefono || 'Expediente clínico'}
                          </span>
                        </div>
                        <ChevronRightIcon className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    ))}
                </div>
              </>
            )}
          </UI.Card>

          {/* Diagnóstico CIE-11 & Asistentes IA */}
          <UI.Card className="space-y-4">
            <h3 className={UIClasses.text.sectionHeadingSuccess}>
              Diagnóstico Clínico (CIE-11)
            </h3>
            
            {diagnosticoSeleccionado ? (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                <div className="truncate">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">Diagnóstico Seleccionado</span>
                  <span className="text-xs font-black text-emerald-950 uppercase truncate block">
                    {diagnosticoSeleccionado.nombre}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDiagnosticoSeleccionado(null)}
                  className="p-1 text-emerald-600 hover:text-emerald-900 rounded-lg hover:bg-emerald-100 transition-colors"
                  title="Quitar diagnóstico"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <UI.CIE11Search 
                onSelect={(en) => setDiagnosticoSeleccionado(en)}
                placeholder="Código o nombre de enfermedad CIE-11..."
              />
            )}
            
            {/* Botón Sugerencia Gemini AI */}
            <UI.AnimatedBox
              as="button"
              type="button"
              disabled={loadingIA}
              onClick={handleConsultarIA}
              whileHover={UIClasses.motion.hover}
              whileTap={UIClasses.motion.tap}
              className="w-full flex items-center justify-center gap-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white py-3.5 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-lg shadow-indigo-100 hover:shadow-indigo-200 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loadingIA ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <SparklesIcon className="w-4 h-4 text-amber-200" />
              )}
              Sugerencia Gemini AI
            </UI.AnimatedBox>

            {isFallbackRecommendation && (
              <UI.Alert 
                variant="warning"
                title="Modo de Contingencia"
                description="Sugerencia generada en modo de contingencia por límite de cuota IA."
              />
            )}

            {/* Sala de Co-Piloto Ambiental por Voz */}
            <div className="pt-2 border-t border-slate-100">
              <UI.AnimatedBox 
                as="button"
                type="button"
                whileHover={UIClasses.motion.hover}
                whileTap={UIClasses.motion.tap}
                onClick={() => setIsAmbientModalOpen(true)}
                className="w-full flex items-center justify-center gap-3 p-3.5 rounded-2xl border transition-all bg-indigo-50/80 border-indigo-200 text-indigo-700 hover:bg-indigo-100 shadow-xs font-black uppercase tracking-widest text-[11px] cursor-pointer"
              >
                <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                  <SparklesIcon className="w-4 h-4" />
                </div>
                Abrir Sala de Co-Piloto IA
              </UI.AnimatedBox>
            </div>
          </UI.Card>
        </UI.Stack>

        {/* =========================================================
            CUERPO CENTRAL: PRESCRIPCIÓN MÉDICA Y FARMACOLOGÍA
        ========================================================= */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-premium overflow-hidden min-h-[500px] flex flex-col">
            
            {/* Header con botón Añadir Fármaco */}
            <div className="px-6 sm:px-8 py-5 bg-slate-900 flex justify-between items-center flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <h2 className="font-black text-white text-xs uppercase tracking-[0.2em] border-l-4 border-indigo-500 pl-3">
                  Prescripción Médica
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-indigo-200 text-[10px] font-black uppercase tracking-wider">
                  {medicamentos.length} items
                </span>
              </div>

              <button 
                type="button"
                onClick={handleAddMedicamento}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-md shadow-indigo-950/20 cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" /> Añadir Medicamento
              </button>
            </div>

            {/* ⚡ Barra de Plantillas Rápidas (1-Clic) */}
            <div className="p-4 bg-indigo-50/60 border-b border-indigo-100">
              <div className="flex items-center gap-2 mb-2">
                <BoltIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-950">
                  Plantillas Frecuentes (1-Clic para poblar):
                </span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
                {PLANTILLAS_FRECUENTES.map(plantilla => (
                  <button
                    key={plantilla.id}
                    type="button"
                    onClick={() => handleAplicarPlantilla(plantilla)}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-600 hover:text-white border border-indigo-200 text-slate-700 text-xs font-bold transition-all shadow-xs shrink-0 flex items-center gap-1.5 cursor-pointer group"
                    title={`Poblar receta para: ${plantilla.diagnostico}`}
                  >
                    <span>{plantilla.icono}</span>
                    <span className="truncate max-w-[140px] sm:max-w-none">{plantilla.nombre}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Formulario Principal de Medicamentos */}
            <form id="recetaForm" onSubmit={handleSubmit} className="flex-1 p-6 sm:p-8 space-y-6 overflow-y-auto max-h-[55vh] custom-scrollbar bg-slate-50/30">
              
              {/* ⚠️ Banner de Interacciones Medicamentosas en Tiempo Real */}
              {detectarInteraccionesReceta(medicamentos).length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-400 text-amber-950 shadow-md space-y-2.5">
                  <div className="flex items-center gap-2">
                    <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 shrink-0" />
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">
                      Alerta de Interacciones Medicamentosas Detectadas ({detectarInteraccionesReceta(medicamentos).length})
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {detectarInteraccionesReceta(medicamentos).map((inter, iIdx) => (
                      <div key={iIdx} className="p-3 bg-white/95 rounded-xl border border-amber-200 text-xs shadow-xs">
                        <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                          <span className="font-black text-amber-950">
                            {inter.farmacoA} ⚡ {inter.farmacoB}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            inter.gravedad === 'critica' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                            inter.gravedad === 'alta' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                            'bg-blue-100 text-blue-800 border border-blue-300'
                          }`}>
                            {inter.gravedad === 'critica' ? 'Riesgo Crítico' : inter.gravedad === 'alta' ? 'Riesgo Alto' : 'Precaución'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 leading-relaxed font-medium">{inter.mensaje}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!medicamentos.length && (
                <div className="py-12 text-center">
                  <UI.EmptyState 
                    icon={DocumentPlusIcon}
                    title="La receta está vacía"
                    subtitle="Selecciona una plantilla rápida arriba, usa el Asistente IA, o presiona 'Añadir Medicamento'"
                  />
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={handleAddMedicamento}
                      className="px-5 py-2.5 rounded-2xl bg-indigo-600 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all cursor-pointer"
                    >
                      + Añadir Primer Fármaco
                    </button>
                  </div>
                </div>
              )}

              <UI.AnimatePresence>
                {medicamentos.map((med, idx) => {
                  const tieneAlergiaContraindicada = verificarAlertaAlergia(med.nombre, pacienteSeleccionado?.alergias);

                  return (
                    <UI.AnimatedBox 
                      key={idx}
                      animation="entrance"
                      className={`p-6 bg-white rounded-3xl border transition-all space-y-4 relative ${
                        tieneAlergiaContraindicada 
                          ? 'border-rose-400 ring-2 ring-rose-400/20 shadow-lg shadow-rose-100' 
                          : 'border-slate-200/80 shadow-xs hover:border-indigo-200 hover:shadow-md'
                      }`}
                    >
                      {/* Cabecera del medicamento con índice, badges y acciones */}
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-black flex items-center justify-center">
                            #{idx + 1}
                          </span>
                          <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                            {med.nombre ? med.nombre.split(' ')[0] : 'Medicamento'}
                          </span>

                          {/* 🟢 Badge de Disponibilidad en Inventario Real */}
                          {typeof med.stockActual === 'number' && (
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 ${
                              med.disponibleEnFarmacia 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${med.disponibleEnFarmacia ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                              {med.disponibleEnFarmacia ? `En Farmacia: ${med.stockActual} pzas` : 'Sin Stock'}
                            </span>
                          )}

                          {/* 🟣 Badge de Fracción Controlada COFEPRIS */}
                          {med.fraccionControl && med.fraccionControl !== 'libre_venta' && (
                            <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold">
                              {med.fraccionControl === 'antibiotico' ? '🟣 Antibiótico' : '⛔ Controlado'}
                            </span>
                          )}

                          {/* 📍 Botón Localizador Externo si no hay stock o es receta externa */}
                          {!med.disponibleEnFarmacia && med.nombre && (
                            <button
                              type="button"
                              onClick={() => setFarmacoParaLocalizar(med)}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 flex items-center gap-1 transition-colors cursor-pointer"
                              title="Buscar en farmacias externas en México y Google Maps"
                            >
                              <MapPinIcon className="w-3 h-3 text-purple-600" />
                              <span>📍 ¿Dónde comprarlo?</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDuplicateMedicamento(idx)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-slate-100 transition-all cursor-pointer"
                            title="Duplicar este medicamento"
                          >
                            <DocumentDuplicateIcon className="w-4 h-4" />
                          </button>
                          <button 
                            type="button" 
                            onClick={() => handleRemoveMedicamento(idx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-all cursor-pointer"
                            title="Eliminar de la receta"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* 🚨 Alerta de Alergia Específica para este Fármaco */}
                      {tieneAlergiaContraindicada && (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs flex items-center gap-2 font-bold animate-pulse">
                          <ShieldExclamationIcon className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>¡Advertencia! El paciente registra alergia a "{pacienteSeleccionado.alergias}". Verifique antes de emitir.</span>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        {/* Campo Nombre con Búsqueda Inteligente de Inventario y Síntomas */}
                        <div className="md:col-span-2 relative">
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider">
                              Nombre del Fármaco & Presentación *
                            </label>
                            <span className="text-[10px] text-indigo-600 font-semibold">
                              Busca por nombre comercial, genérico o síntoma (ej. "dolor", "acidez")
                            </span>
                          </div>
                          
                          <div className="relative">
                            <input 
                              type="text" 
                              value={med.nombre} 
                              required
                              onFocus={() => {
                                setActiveSuggestIdx(idx);
                                if (med.nombre && med.nombre.length >= 2 && sugerenciasFarmacos.length === 0) {
                                  handleBuscarFarmacos(idx, med.nombre);
                                }
                              }}
                              onChange={(e) => handleBuscarFarmacos(idx, e.target.value)}
                              className={UIClasses.forms.input + " text-xs"}
                              placeholder="Ej. Paracetamol 500mg, Omeprazol, dolor de cabeza, etc."
                            />

                            {buscandoFarmaco && activeSuggestIdx === idx && (
                              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[10px] text-indigo-600 font-bold">
                                <div className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                                Buscando...
                              </div>
                            )}
                          </div>

                          {/* Dropdown de Sugerencias con Inventario en Vivo */}
                          {activeSuggestIdx === idx && med.nombre && (
                            <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-indigo-200 rounded-2xl shadow-2xl max-h-56 overflow-y-auto divide-y divide-slate-100 custom-scrollbar p-1">
                              {buscandoFarmaco && sugerenciasFarmacos.length === 0 && (
                                <div className="p-3 text-center text-xs text-indigo-600 font-medium flex items-center justify-center gap-2">
                                  <div className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                                  Consultando inventario en farmacia y equivalencias IA...
                                </div>
                              )}

                              {!buscandoFarmaco && sugerenciasFarmacos.length === 0 && (
                                <div className="p-3 text-center text-xs text-slate-400">
                                  No hay coincidencias en inventario. Puedes escribir el fármaco libremente.
                                </div>
                              )}

                              {sugerenciasFarmacos.map((sug, sIdx) => {
                                const tieneStock = (sug.stockActual || 0) > 0;
                                const esControlado = sug.fraccionControl && sug.fraccionControl !== 'libre_venta';

                                return (
                                  <button
                                    key={sug._id || sIdx}
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      handleSeleccionarSugerencia(idx, sug);
                                    }}
                                    className="w-full text-left p-2.5 rounded-xl hover:bg-indigo-50 text-xs flex items-center justify-between group cursor-pointer transition-colors"
                                  >
                                    <div className="min-w-0 pr-2">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-black text-slate-800 group-hover:text-indigo-600">
                                          {sug.nombreComercial || sug.nombre || sug.nombreGenerico}
                                        </span>
                                        {sug.nombreGenerico && sug.nombreComercial && (
                                          <span className="text-[10px] text-slate-400 font-medium">
                                            ({sug.nombreGenerico})
                                          </span>
                                        )}
                                        {sug.categoria && (
                                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[9px] font-bold uppercase">
                                            {sug.categoria}
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                                        {sug.presentacion || sug.dosis || 'Presentación clínica'}
                                        {sug.sustanciaActiva && ` • ${sug.sustanciaActiva}`}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                                      {typeof sug.stockActual === 'number' && (
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase flex items-center gap-1 ${
                                          tieneStock 
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                                        }`}>
                                          <span className={`w-1.5 h-1.5 rounded-full ${tieneStock ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                          {tieneStock ? `${sug.stockActual} pzas` : 'Agotado'}
                                        </span>
                                      )}
                                      {esControlado && (
                                        <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-black uppercase">
                                          {sug.fraccionControl === 'antibiotico' ? 'Antibiótico' : 'Controlado'}
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Campo Dosis */}
                        <div>
                          <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider block mb-1">
                            Dosis
                          </label>
                          <input 
                            type="text" 
                            value={med.dosis} 
                            required
                            onChange={(e) => handleMedChange(idx, 'dosis', e.target.value)}
                            className={UIClasses.forms.input + " text-xs"}
                            placeholder="Ej. 1 tableta (500mg), 10ml, 1 ampolleta"
                          />
                        </div>

                        {/* Campo Frecuencia + Chips Rápidos */}
                        <div>
                          <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider block mb-1">
                            Frecuencia
                          </label>
                          <input 
                            type="text" 
                            value={med.frecuencia} 
                            required
                            onChange={(e) => handleMedChange(idx, 'frecuencia', e.target.value)}
                            className={UIClasses.forms.input + " text-xs mb-1.5"}
                            placeholder="Ej. Cada 8 horas"
                          />
                          {/* Chips Rápidos de Frecuencia */}
                          <div className="flex items-center gap-1 flex-wrap">
                            {CHIPS_FRECUENCIA.slice(0, 4).map((chip, cIdx) => (
                              <button
                                key={cIdx}
                                type="button"
                                onClick={() => handleMedChange(idx, 'frecuencia', chip)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                                  med.frecuencia === chip 
                                    ? 'bg-indigo-600 text-white' 
                                    : 'bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-700'
                                }`}
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Campo Duración + Chips Rápidos */}
                        <div className="md:col-span-2">
                          <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider block mb-1">
                            Duración del Tratamiento
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                            <input 
                              type="text" 
                              value={med.duracion} 
                              required
                              onChange={(e) => handleMedChange(idx, 'duracion', e.target.value)}
                              className={UIClasses.forms.input + " text-xs sm:w-1/2"}
                              placeholder="Ej. 5 días, 7 días"
                            />
                            {/* Chips Rápidos de Duración */}
                            <div className="flex items-center gap-1 flex-wrap">
                              {CHIPS_DURACION.map((chip, dIdx) => (
                                <button
                                  key={dIdx}
                                  type="button"
                                  onClick={() => handleMedChange(idx, 'duracion', chip)}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                                    med.duracion === chip 
                                      ? 'bg-indigo-600 text-white' 
                                      : 'bg-slate-100 text-slate-600 hover:bg-indigo-100 hover:text-indigo-700'
                                  }`}
                                >
                                  {chip}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Indicaciones para el Paciente */}
                        <div className="md:col-span-2">
                          <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider block mb-1">
                            Indicaciones / Recomendaciones al Paciente
                          </label>
                          <textarea 
                            value={med.indicaciones || ''}
                            onChange={(e) => handleMedChange(idx, 'indicaciones', e.target.value)}
                            className={UIClasses.forms.input + " h-16 resize-none text-xs"}
                            placeholder="Ej. Tomar junto con alimentos con abundante agua. Suspender en caso de reacción adversa..."
                          />
                        </div>

                      </div>
                    </UI.AnimatedBox>
                  );
                })}
              </UI.AnimatePresence>

              {medicamentos.length > 0 && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={handleAddMedicamento}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 text-xs font-bold transition-all border border-slate-200 flex items-center gap-2 cursor-pointer"
                  >
                    <PlusIcon className="w-4 h-4" /> Añadir Otro Medicamento
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>

      </UI.Grid>

      {/* Modal Conversacional IA (Co-Piloto Ambiental) */}
      <AmbientAIModal 
        isOpen={isAmbientModalOpen} 
        onClose={() => setIsAmbientModalOpen(false)} 
        onConfirm={handleAmbientConfirmation}
        paciente={pacienteSeleccionado}
        onSelectPaciente={(p) => setPacienteSeleccionado(p)}
        pacientesDisponibles={pacientes}
      />

      {/* 📍 Modal Localizador Externo de Medicamentos */}
      <LocalizadorFarmaciasModal
        isOpen={Boolean(farmacoParaLocalizar)}
        onClose={() => setFarmacoParaLocalizar(null)}
        farmaco={farmacoParaLocalizar}
      />
    </UI.ModalGeneral>
  );
}
