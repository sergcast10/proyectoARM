import React, { useEffect, useState } from 'react';
import { 
  SparklesIcon, 
  DocumentPlusIcon, 
  TrashIcon, 
  DocumentArrowDownIcon,
  ChevronRightIcon,
  MagnifyingGlassIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { toast } from 'react-toastify';
import { buscarEnfermedades } from '../api/cie11';
import { listaPacientes } from '../api/paciente';
import { listarMedicos } from '../api/medicos';
import { crearReceta, descargarRecetaPDF, obtenerRecomendacionIA, procesarAudioAmbientalIA } from '../api/recetas';
import { ModalShell } from './ui/ModalShell';
import { UIClasses } from '../styles/UIClasses';
import AmbientAIModal from './AmbientAIModal';
import { UI } from '@/components/ui/UI';

export default function RecetaModal({ isOpen, onClose, onSuccess }) {
  const [pacientes, setPacientes] = useState([]);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);
  const [busquedaPaciente, setBusquedaPaciente] = useState('');
  
  const [diagnosticoSeleccionado, setDiagnosticoSeleccionado] = useState(null);

  const [medicamentos, setMedicamentos] = useState([]);
  const [loadingIA, setLoadingIA] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Estado del nuevo Modal Conversacional IA
  const [isAmbientModalOpen, setIsAmbientModalOpen] = useState(false);

  const [medicosList, setMedicosList] = useState([]);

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


  const [isFallbackRecommendation, setIsFallbackRecommendation] = useState(false);
  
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
          toast.success("¡IA ha generado una recomendación!");
        }
        
        const nuevoMed = {
          nombre: rec.farmacoSugerido,
          dosis: rec.dosisSugerida,
          frecuencia: "Ver justificación",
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

  const handleAddMedicamento = () => {
    setMedicamentos([...medicamentos, { nombre: '', dosis: '', frecuencia: '', duracion: '', indicaciones: '' }]);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pacienteSeleccionado || medicamentos.length === 0) {
      return toast.error("Datos incompletos para generar la receta");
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
        diagnostico: diagnosticoSeleccionado?.nombre
      };

      const res = await crearReceta(payload);
      toast.success("Receta guardada con éxito");
      
      onSuccess?.();
      onClose();
    } catch (error) {
      toast.error("Error al guardar la receta");
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalFooter = (
    <div className="flex items-center gap-6">
      <div className="flex flex-col items-end opacity-60">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Estado de Emisión</span>
          <span className={`text-[11px] font-black ${isSubmitting ? 'text-indigo-600' : 'text-emerald-600'} uppercase tracking-tight`}>
            {isSubmitting ? 'Firmando Receta...' : 'Documento Válido'}
          </span>
      </div>
      <UI.Btn 
        type="submit" form="recetaForm" 
        disabled={isSubmitting || !medicamentos.length}
        className="px-12 shadow-2xl"
        variant="primary"
      >
        {isSubmitting ? "Emitiendo..." : (
          <>
            <DocumentArrowDownIcon className="w-5 h-5" /> Generar y QR
          </>
        )}
      </UI.Btn>
    </div>
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Nueva Receta Médica"
      subtitle="Generación asistida con diagnóstico oficial CIE-11 e IA."
      icon={() => <span className="text-2xl">🩺</span>}
      maxWidth="max-w-7xl"
      footer={modalFooter}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Selección Lateral */}
        <div className="lg:col-span-1 space-y-6">
          <div className={UIClasses.utils.cardWhite + " space-y-4"}>
            <h3 className={UIClasses.text.sectionHeading}>
              Paciente
            </h3>
            <div className="relative group">
              <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              <input 
                type="text" placeholder="Filtrar por nombre..."
                value={busquedaPaciente}
                onChange={(e) => setBusquedaPaciente(e.target.value)}
                className={UIClasses.forms.input + " pl-12 text-xs"}
              />
            </div>
            <div className="max-h-52 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
              {pacientes.filter(p => !busquedaPaciente || p.nombre.toLowerCase().includes(busquedaPaciente.toLowerCase())).map(p => (
                <button 
                  key={p._id}
                  onClick={() => setPacienteSeleccionado(p)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between ${pacienteSeleccionado?._id === p._id ? 'border-indigo-600 bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'border-slate-50 hover:border-indigo-100 bg-slate-50/50 hover:bg-white'}`}
                >
                  <span className={`text-[11px] font-black uppercase truncate ${pacienteSeleccionado?._id === p._id ? 'text-white' : 'text-slate-600'}`}>
                    {p.nombre} {p.apellidoPaterno}
                  </span>
                  <ChevronRightIcon className={`w-4 h-4 ${pacienteSeleccionado?._id === p._id ? 'text-white' : 'opacity-30'}`} />
                </button>
              ))}
            </div>
          </div>

          <div className={UIClasses.utils.cardWhite + " space-y-4"}>
            <h3 className={UIClasses.text.sectionHeadingSuccess}>
              Diagnóstico (CIE-11)
            </h3>
            <UI.CIE11Search 
              onSelect={(en) => setDiagnosticoSeleccionado(en)}
              placeholder="Código o nombre de enfermedad..."
            />
            
            <UI.AnimatedBox
              as="button"
              disabled={loadingIA}
              onClick={handleConsultarIA}
              whileHover={UIClasses.motion.hover}
              whileTap={UIClasses.motion.tap}
              className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-indigo-100 hover:shadow-indigo-200 transition-all disabled:opacity-50"
            >
              {loadingIA ? (
                <div className="w-5 h-5 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <SparklesIcon className="w-5 h-5" />
              )}
              Sugerencia Gemini AI
            </UI.AnimatedBox>

            {/* Banner de Contingencia en RecetaModal */}
            {isFallbackRecommendation && (
              <UI.AnimatedBox 
                animation="card"
                className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3"
              >
                <div className="bg-amber-500 text-white p-1.5 rounded-lg shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                  </svg>
                </div>
                <p className="text-[10px] text-amber-900 font-bold leading-tight">
                  Sugerencia generada en modo de contingencia por límite de cuota IA.
                </p>
              </UI.AnimatedBox>
            )}

            {/* Nuevo Botón de Lanzamiento de Sala Co-Piloto */}
            <div className="pt-2 border-t border-slate-100">
              <UI.AnimatedBox 
                as="button"
                whileHover={UIClasses.motion.hover}
                whileTap={UIClasses.motion.tap}
                onClick={() => setIsAmbientModalOpen(true)}
                className="w-full flex items-center justify-center gap-3 p-4 rounded-2xl border transition-all bg-indigo-50 border-indigo-100 text-indigo-700 hover:bg-indigo-100 shadow-sm font-black uppercase tracking-widest text-[11px]"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                  <SparklesIcon className="w-4 h-4" />
                </div>
                Abrir Sala de Co-Piloto IA
              </UI.AnimatedBox>
            </div>
          </div>
        </div>

        {/* Cuerpo Central */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-premium overflow-hidden min-h-[500px] flex flex-col">
            <div className="px-8 py-6 bg-slate-900 flex justify-between items-center">
              <h2 className="font-black text-white text-xs uppercase tracking-[0.2em] border-l-4 border-indigo-500 pl-4">Prescripción Médica</h2>
              <button 
                onClick={handleAddMedicamento}
                className="flex items-center gap-2 bg-white/10 text-white px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-white/20 transition-all border border-white/10"
              >
                <PlusIcon className="w-4 h-4" /> Añadir Medicamento
              </button>
            </div>

            <form id="recetaForm" onSubmit={handleSubmit} className="flex-1 p-10 space-y-8 overflow-y-auto max-h-[55vh] custom-scrollbar bg-slate-50/30">
              {!medicamentos.length && (
                <div className="flex flex-col items-center justify-center py-20 opacity-20 grayscale">
                  <DocumentPlusIcon className="w-24 h-24 text-slate-400" />
                  <p className="font-black uppercase tracking-[0.3em] text-sm mt-8">La receta está vacía</p>
                  <p className="text-[10px] font-bold text-slate-400">Agregue fármacos manualmente o use la IA.</p>
                </div>
              )}

              <UI.AnimatePresence>
                {medicamentos.map((med, idx) => (
                  <UI.AnimatedBox 
                    key={idx}
                    animation="entrance"
                    className="p-8 bg-white rounded-[2rem] border border-slate-100 space-y-6 relative group hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-50/50 transition-all"
                  >
                    <button 
                      type="button" onClick={() => handleRemoveMedicamento(idx)}
                      className={UIClasses.buttons.actionDanger + " absolute top-6 right-6"}
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="md:col-span-2">
                        <label className={UIClasses.forms.label}>Nombre del Fármaco</label>
                        <input 
                          type="text" value={med.nombre} required
                          onChange={(e) => handleMedChange(idx, 'nombre', e.target.value)}
                          className={UIClasses.forms.input}
                          placeholder="Ejem: Paracetamol 500mg"
                        />
                      </div>
                      <div>
                        <label className={UIClasses.forms.label}>Dosis</label>
                        <input 
                          type="text" value={med.dosis} required
                          onChange={(e) => handleMedChange(idx, 'dosis', e.target.value)}
                          className={UIClasses.forms.input}
                          placeholder="Ej. 500mg"
                        />
                      </div>
                      <div>
                        <label className={UIClasses.forms.label}>Frecuencia</label>
                        <input 
                          type="text" value={med.frecuencia} required
                          onChange={(e) => handleMedChange(idx, 'frecuencia', e.target.value)}
                          className={UIClasses.forms.input}
                          placeholder="Ej. cada 8 hrs"
                        />
                      </div>
                      <div>
                        <label className={UIClasses.forms.label}>Duración</label>
                        <input 
                          type="text" value={med.duracion} required
                          onChange={(e) => handleMedChange(idx, 'duracion', e.target.value)}
                          className={UIClasses.forms.input}
                          placeholder="Ej. 7 días"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className={UIClasses.forms.label}>Instrucciones</label>
                        <textarea 
                          value={med.indicaciones}
                          onChange={(e) => handleMedChange(idx, 'indicaciones', e.target.value)}
                          className={UIClasses.forms.input + " h-24 resize-none"}
                          placeholder="Instrucciones adicionales para el paciente..."
                        />
                      </div>
                    </div>
                  </UI.AnimatedBox>
                ))}
              </UI.AnimatePresence>
            </form>
          </div>
        </div>
      </div>

      <AmbientAIModal 
        isOpen={isAmbientModalOpen} 
        onClose={() => setIsAmbientModalOpen(false)} 
        onConfirm={handleAmbientConfirmation}
        paciente={pacienteSeleccionado}
      />
    </ModalShell>
  );
}
