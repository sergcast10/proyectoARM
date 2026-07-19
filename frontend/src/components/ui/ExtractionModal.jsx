import axiosInstance from '@/api/axiosInstance';
import { importarHL7 } from '@/api/resultados';
import ModalGeneral from '@/functions/ModalGeneral';
import { ArrowUpTrayIcon, CheckIcon, DocumentDuplicateIcon, DocumentMagnifyingGlassIcon, DocumentTextIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { UIClasses } from '../../../src/styles/UIClasses';

export default function ExtractionModal({ isOpen, onClose, onExtractionComplete }) {
  const [text, setText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [preview, setPreview] = useState(null);
  
  // Modos: 'texto' | 'plantilla' | 'hl7'
  const [activeMode, setActiveMode] = useState('texto');
  
  // Estado para plantillas
  const [pacientes, setPacientes] = useState([]);
  const [selectedPaciente, setSelectedPaciente] = useState('');
  const [historial, setHistorial] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [templateValues, setTemplateValues] = useState({});

  // Estado para HL7
  const fileInputRef = useRef(null);
  const [selectedFileName, setSelectedFileName] = useState('');

  useEffect(() => {
    if (isOpen && activeMode === 'plantilla' && pacientes.length === 0) {
      cargarPacientes();
    }
  }, [isOpen, activeMode]);

  useEffect(() => {
    if (selectedPaciente) {
      cargarHistorial(selectedPaciente);
    } else {
      setHistorial([]);
      setSelectedTemplate(null);
    }
  }, [selectedPaciente]);

  const cargarPacientes = async () => {
    try {
      const response = await axiosInstance.get('/resultados/portafolio/resumen');
      setPacientes(response.data);
    } catch (error) {
      toast.error('Error al cargar pacientes del portafolio');
    }
  };

  const cargarHistorial = async (pacienteNombre) => {
    try {
      const response = await axiosInstance.get(`/resultados/historial/${encodeURIComponent(pacienteNombre)}`);
      setHistorial(response.data);
      // Seleccionar automáticamente el reporte más reciente si existe
      if (response.data.length > 0) {
        handleSelectTemplate(response.data[0]);
      } else {
        setSelectedTemplate(null);
      }
    } catch (error) {
      toast.error('Error al cargar el historial del paciente');
    }
  };

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template);
    
    // Inicializar los valores en vacío para cada parámetro del template
    const initialValues = {};
    if (template.resultados) {
      template.resultados.forEach((res, index) => {
        initialValues[index] = '';
      });
    }
    setTemplateValues(initialValues);
  };

  const handleTemplateValueChange = (index, value) => {
    setTemplateValues({
      ...templateValues,
      [index]: value
    });
  };

  const handleExtract = async () => {
    if (!text.trim()) return;

    setExtracting(true);
    try {
      const response = await axiosInstance.post('/import/resultados/extraer', { texto: text });
      setPreview(response.data.resultados);
      if (response.data.resultados.length === 0) {
        toast.warning('No se detectaron parámetros conocidos en el texto');
      } else {
        toast.success(`Se detectaron ${response.data.resultados.length} parámetros`);
      }
    } catch (error) {
      console.error('Error extracting:', error);
      toast.error('Error al procesar el texto');
    } finally {
      setExtracting(false);
    }
  };

  const handleConfirm = () => {
    if (onExtractionComplete) {
      onExtractionComplete(preview);
    }
    onClose();
    resetState();
  };

  const handleConfirmTemplate = () => {
    if (!selectedTemplate) return;

    // Convertir el template llenado al formato de `preview`
    const newResults = selectedTemplate.resultados.map((res, index) => {
      const val = templateValues[index];
      // Si el usuario no llenó el valor, se omite o se manda el parámetro sin valor. 
      // Aquí decidimos enviarlo con el valor que haya escrito, incluso si es vacío, para que mantenga la estructura.
      // O podemos filtrarlo si solo queremos enviar los llenos. Lo enviaremos tal cual.
      return {
        ...res,
        valor: val || ''
      };
    }).filter(res => res.valor !== ''); // Filtrar los que dejó vacíos para no guardar basura

    if (newResults.length === 0) {
      toast.warning('No has ingresado ningún valor');
      return;
    }

    if (onExtractionComplete) {
      onExtractionComplete(newResults);
    }
    onClose();
    resetState();
  };

  const resetState = () => {
    setText('');
    setPreview(null);
    setActiveMode('texto');
    setSelectedPaciente('');
    setHistorial([]);
    setSelectedTemplate(null);
    setTemplateValues({});
    setSelectedFileName('');
  };

  const handleHL7Upload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setExtracting(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const hl7Content = e.target.result;
      try {
        const response = await importarHL7(hl7Content);
        // Assuming importarHL7 returns { data: { message, resultados } } or similar structure
        // Let's standardise the preview to array of objects
        
        let extractedResults = [];
        if (response.data && response.data.resultados) {
          extractedResults = response.data.resultados;
        } else if (response.data && Array.isArray(response.data)) {
          extractedResults = response.data;
        }

        setPreview(extractedResults);
        
        if (extractedResults.length === 0) {
          toast.warning('El archivo HL7 no contiene resultados o no se pudo interpretar');
        } else {
          toast.success(`Se detectaron ${extractedResults.length} parámetros`);
        }
      } catch (error) {
        console.error('Error importando HL7:', error);
        toast.error('Error al procesar el archivo HL7');
        setSelectedFileName('');
      } finally {
        setExtracting(false);
      }
    };
    reader.onerror = () => {
      toast.error('Error al leer el archivo');
      setExtracting(false);
      setSelectedFileName('');
    };
    reader.readAsText(file);
  };

  return (
    <ModalGeneral
      titulo="✨ Captura Rápida de Laboratorio"
      mostrar={isOpen}
      onClose={() => {
        resetState();
        onClose();
      }}
    >
      <div className="space-y-6 py-2">
        {/* Toggle Mode */}
        {!preview && (
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              className={`flex-1 py-2 text-[10px] uppercase tracking-wider font-bold rounded-lg transition-all ${activeMode === 'texto' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => setActiveMode('texto')}
            >
              Extraer de Texto
            </button>
            <button
              className={`flex-1 py-2 text-[10px] uppercase tracking-wider font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${activeMode === 'plantilla' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => setActiveMode('plantilla')}
            >
              <DocumentDuplicateIcon className="w-4 h-4 hidden sm:block" />
              Plantilla
            </button>
            <button
              className={`flex-1 py-2 text-[10px] uppercase tracking-wider font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${activeMode === 'hl7' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500 hover:text-slate-700'}`}
              onClick={() => setActiveMode('hl7')}
            >
              <DocumentTextIcon className="w-4 h-4 hidden sm:block" />
              Subir HL7
            </button>
          </div>
        )}

        {/* --- MODO TEXTO LIBRE --- */}
        {!preview && activeMode === 'texto' && (
          <div className="space-y-4">
             <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl flex items-start gap-3">
                <SparklesIcon className="w-6 h-6 text-indigo-500 mt-1 flex-shrink-0" />
                <p className="text-xs text-indigo-700 font-medium leading-relaxed">
                   Pega aquí el texto bruto de la máquina o de los resultados. El motor buscará automáticamente 
                   parámetros de <strong>Biometría Hemática</strong> (Eritrocitos, Hb, Hct, etc.) y extraerá sus valores.
                </p>
             </div>

            <textarea
              className="w-full h-48 p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm font-mono placeholder:text-slate-300"
              placeholder="Ej: Eritrocitos: 5.2 mill/µL, Hemoglobina 14.5 g/dL..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
        )}

        {/* --- MODO PLANTILLA (PORTAFOLIO) --- */}
        {!preview && activeMode === 'plantilla' && (
          <div className="space-y-4 min-h-[50vh]">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Paciente</label>
                <select 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  value={selectedPaciente}
                  onChange={(e) => setSelectedPaciente(e.target.value)}
                >
                  <option value="">-- Seleccionar Paciente --</option>
                  {pacientes.map(p => (
                    <option key={p.paciente || Math.random()} value={p.paciente}>{p.paciente}</option>
                  ))}
                </select>
              </div>

              {selectedPaciente && (
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Plantilla Base (Estudio Previos)</label>
                  <select 
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    value={selectedTemplate ? selectedTemplate._id : ''}
                    onChange={(e) => {
                      const t = historial.find(h => h._id === e.target.value);
                      if (t) handleSelectTemplate(t);
                    }}
                  >
                    {historial.map(h => (
                      <option key={h._id} value={h._id}>
                        {new Date(h.createdAt).toLocaleDateString()} - {h.folioOrden} ({h.resultados?.length || 0} parámetros)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {selectedTemplate && (
              <div className="bg-white border text-left border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="bg-indigo-50 p-3 border-b border-indigo-100 flex justify-between items-center">
                  <span className="text-xs font-bold text-indigo-800">Cargando plantilla de {selectedTemplate.resultados?.length || 0} parámetros</span>
                  <span className="text-[10px] font-bold text-indigo-500 font-mono">Folio Ref: {selectedTemplate.folioOrden}</span>
                </div>
                <div className="max-h-[35vh] overflow-y-auto p-4 space-y-3 custom-scrollbar">
                  {selectedTemplate.resultados?.map((res, index) => (
                    <div key={index} className="flex items-center justify-between gap-4 p-2 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-100">
                      <div className="flex-1 flex flex-col">
                        <span className="text-[10px] font-black text-indigo-600 uppercase tracking-tighter">{res.codigoPrueba || 'N/A'}</span>
                        <span className="text-sm font-bold text-slate-700">{res.nombrePrueba || 'Parámetro Innombrado'}</span>
                        <span className="text-[10px] text-slate-400">Ref: {res.rangosReferencia || res.rangoReferencia || '-'} {res.unidades}</span>
                      </div>
                      <div className="w-32 flex flex-col items-end gap-1">
                        <div className="flex items-center gap-2">
                          <input 
                            type="text" 
                            className="w-24 p-2 text-right font-mono font-black border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none placeholder:text-slate-300"
                            placeholder={res.valor || "0.0"}
                            value={templateValues[index] !== undefined ? templateValues[index] : ''}
                            onChange={(e) => handleTemplateValueChange(index, e.target.value)}
                          />
                          <span className="text-xs font-bold text-slate-400 w-8">{res.unidades || ''}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- MODO HL7 --- */}
        {!preview && activeMode === 'hl7' && (
          <div className="space-y-4">
             <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex items-start gap-3">
                <DocumentTextIcon className="w-6 h-6 text-emerald-500 mt-1 flex-shrink-0" />
                <p className="text-xs text-emerald-700 font-medium leading-relaxed">
                   Selecciona o arrastra el archivo <strong>.hl7</strong> o <strong>.txt</strong> generado directamente por los equipos automatizados del laboratorio para importar la totalidad de los datos estructurados.
                </p>
             </div>

             <div className="border-2 border-dashed border-emerald-200 rounded-3xl p-10 flex flex-col items-center justify-center bg-white hover:bg-emerald-50 hover:border-emerald-400 transition-all cursor-pointer group"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
             >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".hl7,.txt,.xml" 
                  onChange={handleHL7Upload}
                />
                
                {extracting ? (
                  <div className="flex flex-col items-center space-y-4">
                    <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
                    <p className="text-sm font-bold text-emerald-700 uppercase tracking-widest">Leyendo formato...</p>
                  </div>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <ArrowUpTrayIcon className="w-8 h-8" />
                    </div>
                    <p className="font-black text-slate-700 text-lg mb-1 uppercase tracking-tighter">Buscar Archivo HL7</p>
                    <p className="text-xs text-slate-400 font-medium">{selectedFileName || 'Haz clic para explorar los archivos de tu computadora'}</p>
                  </>
                )}
             </div>
          </div>
        )}

        {/* Preview Phase (only for free text and hl7) */}
        {preview && activeMode !== 'plantilla' && (
          <Motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between mb-2">
                <h4 className={UIClasses.text.popupHeader}>
                    Resultados Detectados ({preview.length})
                </h4>
                <button 
                  type="button"
                    onClick={() => setPreview(null)}
                    className="text-[10px] font-bold text-indigo-600 hover:underline"
                >
                    Volver a pegar texto
                </button>
            </div>
            
            <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-2 custom-scrollbar text-left">
              {preview.map((res, idx) => (
                <div key={idx} className="bg-white border border-slate-200 p-3 rounded-xl flex items-center justify-between shadow-sm">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-tighter">{res.codigoPrueba}</span>
                    <span className={UIClasses.text.formTitle}>{res.nombrePrueba}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-end">
                      <span className="text-sm font-black text-slate-900">{res.valor}</span>
                      <span className={UIClasses.text.infoText}>{res.unidades}</span>
                    </div>
                    <div className="bg-slate-50 px-2 py-1 rounded-md border border-slate-100 flex flex-col items-center">
                        <span className="text-[8px] text-slate-400 font-black uppercase">Ref</span>
                        <span className="text-[10px] font-bold text-slate-600">{res.rangosReferencia || res.rangoReferencia}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Motion.div>
        )}

        {/* Footer */}
        <div className="flex gap-3 justify-end pt-5 border-t border-slate-50">
          <button 
            type="button" 
            onClick={() => {
              resetState();
              onClose();
            }}
            className={UIClasses.buttons.secondary}
          >
            Cancelar
          </button>
          
          {activeMode === 'plantilla' ? (
            <button 
              type="button"
              disabled={!selectedTemplate}
              onClick={handleConfirmTemplate}
              className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg transition-all ${
                !selectedTemplate ? 'bg-slate-100 text-slate-400' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200'
              }`}
            >
              <CheckIcon className="w-4 h-4" />
              Guardar Nuevos Valores
            </button>
          ) : !preview ? (
            <button 
              disabled={activeMode !== 'texto' || !text.trim() || extracting}
              onClick={activeMode === 'texto' ? handleExtract : undefined}
              className={`
                px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg transition-all flex items-center gap-2
                ${activeMode !== 'texto' || !text.trim() || extracting ? 'bg-slate-100 text-slate-400 hidden' : 'bg-indigo-600 text-white hover:bg-indigo-700'}
              `}
            >
              {extracting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Analizando...
                </>
              ) : (
                <>
                  <DocumentMagnifyingGlassIcon className="w-4 h-4" />
                  Analizar Texto
                </>
              )}
            </button>
          ) : (
            <button 
              onClick={handleConfirm}
              className="px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-100 flex items-center gap-2"
            >
              <CheckIcon className="w-4 h-4" />
              Confirmar y Cargar
            </button>
          )}
        </div>
      </div>
    </ModalGeneral>
  );
}



