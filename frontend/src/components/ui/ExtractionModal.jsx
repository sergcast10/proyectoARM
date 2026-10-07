import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import {
  ArrowUpTrayIcon,
  CheckIcon,
  DocumentDuplicateIcon,
  DocumentMagnifyingGlassIcon,
  DocumentTextIcon,
  SparklesIcon,
  ArrowPathIcon,
  BeakerIcon
} from '@heroicons/react/24/outline';
import axiosInstance from '@/api/axiosInstance';
import { importarHL7 } from '@/api/resultados';
import { listaPacientes } from '@/api/paciente';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';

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
      const [resPortafolio, resCat] = await Promise.allSettled([
        axiosInstance.get('/resultados/portafolio/resumen'),
        listaPacientes('', '')
      ]);

      const portafolioData = resPortafolio.status === 'fulfilled' ? (resPortafolio.value.data || []) : [];
      const catDataRaw = resCat.status === 'fulfilled' ? (resCat.value.data?.data || resCat.value.data || []) : [];

      const setNombres = new Set();
      const listaCombinada = [];

      // 1. Cargar catálogo maestro de pacientes
      if (Array.isArray(catDataRaw)) {
        catDataRaw.forEach(p => {
          let nombreCompleto = '';
          if (typeof p === 'string') {
            nombreCompleto = p;
          } else if (p) {
            nombreCompleto = p.nombre ? `${p.nombre} ${p.apellido || ''}`.trim() : (p.paciente || '');
          }
          nombreCompleto = nombreCompleto.replace(/\s+undefined$/i, '').trim();
          if (nombreCompleto && !setNombres.has(nombreCompleto.toLowerCase())) {
            setNombres.add(nombreCompleto.toLowerCase());
            listaCombinada.push({ paciente: nombreCompleto });
          }
        });
      }

      // 2. Cargar pacientes del portafolio
      if (Array.isArray(portafolioData)) {
        portafolioData.forEach(p => {
          const pName = (p.paciente || p.nombre || '').replace(/\s+undefined$/i, '').trim();
          if (pName && !setNombres.has(pName.toLowerCase())) {
            setNombres.add(pName.toLowerCase());
            listaCombinada.push({ paciente: pName });
          }
        });
      }

      setPacientes(listaCombinada);
    } catch (error) {
      console.error('Error al cargar lista de pacientes:', error);
      toast.error('Error al cargar lista de pacientes');
    }
  };

  const cargarHistorial = async (pacienteNombre) => {
    try {
      let previos = [];
      if (pacienteNombre) {
        try {
          const response = await axiosInstance.get(`/resultados/historial/${encodeURIComponent(pacienteNombre)}`);
          previos = response.data || [];
        } catch (err) {
          console.warn('Sin historial previo para:', pacienteNombre);
        }
      }

      const plantillasEstandar = [
        {
          _id: 'std_bh',
          folioOrden: 'PLANTILLA-BH',
          titulo: '📋 Biometría Hemática Completa (7 Parámetros)',
          resultados: [
            { codigoPrueba: 'RBC', nombrePrueba: 'Eritrocitos', unidades: 'mill/µL', rangoReferencia: '4.5 - 5.9' },
            { codigoPrueba: 'HGB', nombrePrueba: 'Hemoglobina', unidades: 'g/dL', rangoReferencia: '13.0 - 17.5' },
            { codigoPrueba: 'HCT', nombrePrueba: 'Hematocrito', unidades: '%', rangoReferencia: '40.0 - 50.0' },
            { codigoPrueba: 'VCM', nombrePrueba: 'Volumen Corpuscular Medio (VCM)', unidades: 'fL', rangoReferencia: '80.0 - 96.0' },
            { codigoPrueba: 'HCM', nombrePrueba: 'Hemoglobina Corpuscular Media (HCM)', unidades: 'pg', rangoReferencia: '27.0 - 33.0' },
            { codigoPrueba: 'PLT', nombrePrueba: 'Plaquetas', unidades: '/µL', rangoReferencia: '150,000 - 450,000' },
            { codigoPrueba: 'WBC', nombrePrueba: 'Leucocitos', unidades: '/µL', rangoReferencia: '4,500 - 11,000' }
          ]
        },
        {
          _id: 'std_qs',
          folioOrden: 'PLANTILLA-QS',
          titulo: '🧪 Química Sanguínea (6 Elementos)',
          resultados: [
            { codigoPrueba: 'GLU', nombrePrueba: 'Glucosa', unidades: 'mg/dL', rangoReferencia: '70 - 110' },
            { codigoPrueba: 'UREA', nombrePrueba: 'Urea', unidades: 'mg/dL', rangoReferencia: '10 - 50' },
            { codigoPrueba: 'CREA', nombrePrueba: 'Creatinina', unidades: 'mg/dL', rangoReferencia: '0.70 - 1.30' },
            { codigoPrueba: 'AURIC', nombrePrueba: 'Ácido Úrico', unidades: 'mg/dL', rangoReferencia: '3.5 - 7.2' },
            { codigoPrueba: 'COL', nombrePrueba: 'Colesterol Total', unidades: 'mg/dL', rangoReferencia: '120 - 200' },
            { codigoPrueba: 'TRIG', nombrePrueba: 'Triglicéridos', unidades: 'mg/dL', rangoReferencia: '35 - 150' }
          ]
        },
        {
          _id: 'std_hep',
          folioOrden: 'PLANTILLA-HEP',
          titulo: '🔬 Perfil Hepático Completo',
          resultados: [
            { codigoPrueba: 'TGO', nombrePrueba: 'TGO (AST)', unidades: 'U/L', rangoReferencia: '10 - 40' },
            { codigoPrueba: 'TGP', nombrePrueba: 'TGP (ALT)', unidades: 'U/L', rangoReferencia: '10 - 40' },
            { codigoPrueba: 'BT', nombrePrueba: 'Bilirrubina Total', unidades: 'mg/dL', rangoReferencia: '0.2 - 1.2' },
            { codigoPrueba: 'ALB', nombrePrueba: 'Albúmina', unidades: 'g/dL', rangoReferencia: '3.5 - 5.0' }
          ]
        }
      ];

      const prevFormateados = previos.map(h => ({
        ...h,
        titulo: `📅 Historial (${new Date(h.fecha || h.createdAt).toLocaleDateString('es-MX')}) - ${h.folioOrden || 'Sin Folio'}`
      }));

      const combinados = [...plantillasEstandar, ...prevFormateados];
      setHistorial(combinados);

      if (combinados.length > 0) {
        handleSelectTemplate(combinados[0]);
      }
    } catch (error) {
      console.error('Error al cargar plantillas:', error);
      toast.error('Error al cargar plantillas de laboratorio');
    }
  };

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template);
    const initialValues = {};
    if (template.resultados) {
      template.resultados.forEach((res, index) => {
        initialValues[index] = '';
      });
    }
    setTemplateValues(initialValues);
  };

  const handleTemplateValueChange = (index, value) => {
    setTemplateValues(prev => ({
      ...prev,
      [index]: value
    }));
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

    const newResults = selectedTemplate.resultados.map((res, index) => {
      const val = templateValues[index];
      return {
        ...res,
        valor: val || ''
      };
    }).filter(res => res.valor !== '');

    if (newResults.length === 0) {
      toast.warning('No has ingresado ningún valor');
      return;
    }

    if (onExtractionComplete) {
      onExtractionComplete(newResults);
    }
    resetState();
    onClose();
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
          toast.success(`Se extrajeron ${extractedResults.length} parámetros del archivo HL7`);
        }
      } catch (error) {
        console.error('Error al procesar HL7:', error);
        toast.error('Error al procesar el archivo HL7');
      } finally {
        setExtracting(false);
      }
    };
    reader.readAsText(file);
  };

  // Footer dinámico usando UI.Btn
  const modalFooter = (
    <UI.Flex justify="between" items="center" className="w-full">
      <UI.Btn 
        type="button" 
        onClick={() => {
          resetState();
          onClose();
        }}
        variant="secondary"
      >
        Cancelar
      </UI.Btn>
      
      {activeMode === 'plantilla' ? (
        <UI.Btn 
          type="button"
          disabled={!selectedTemplate}
          onClick={handleConfirmTemplate}
          variant="primary"
          icon={CheckIcon}
        >
          Guardar Nuevos Valores
        </UI.Btn>
      ) : !preview ? (
        <UI.Btn 
          disabled={activeMode !== 'texto' || !text.trim() || extracting}
          onClick={activeMode === 'texto' ? handleExtract : undefined}
          variant="primary"
          icon={DocumentMagnifyingGlassIcon}
        >
          {extracting ? 'Analizando...' : 'Analizar Texto'}
        </UI.Btn>
      ) : (
        <UI.Btn 
          onClick={handleConfirm}
          variant="success"
          icon={CheckIcon}
        >
          Confirmar y Cargar al Reporte
        </UI.Btn>
      )}
    </UI.Flex>
  );

  return (
    <UI.ModalGeneral
      titulo="✨ Extracción Inteligente de Parámetros de Laboratorio"
      mostrar={isOpen}
      onClose={() => {
        resetState();
        onClose();
      }}
      tamano="6xl"
      footer={modalFooter}
    >
      <UI.Stack gap={6}>
        
        {/* Selector de Modo de Extracción */}
        {!preview && (
          <UI.Box variant="bordered" className="!p-2 bg-slate-50/70">
            <UI.Flex gap={2} className="flex-wrap">
              <UI.Btn
                variant={activeMode === 'texto' ? 'primary' : 'secondary'}
                size="sm"
                icon={DocumentMagnifyingGlassIcon}
                onClick={() => setActiveMode('texto')}
              >
                Extraer de Texto
              </UI.Btn>
              <UI.Btn
                variant={activeMode === 'plantilla' ? 'primary' : 'secondary'}
                size="sm"
                icon={DocumentDuplicateIcon}
                onClick={() => setActiveMode('plantilla')}
              >
                Plantilla Clínica
              </UI.Btn>
              <UI.Btn
                variant={activeMode === 'hl7' ? 'primary' : 'secondary'}
                size="sm"
                icon={DocumentTextIcon}
                onClick={() => setActiveMode('hl7')}
              >
                Subir Archivo HL7
              </UI.Btn>
            </UI.Flex>
          </UI.Box>
        )}

        {/* --- 📝 MODO TEXTO LIBRE --- */}
        {!preview && activeMode === 'texto' && (
          <UI.Stack gap={4}>
            <UI.Box variant="info" className="!p-4 bg-indigo-50/60 border-indigo-100">
              <UI.Flex items="start" gap={3}>
                <SparklesIcon className="w-6 h-6 text-indigo-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <p className="text-xs text-indigo-950 leading-relaxed font-medium">
                    Pega aquí el texto bruto de la máquina o de los resultados. El motor buscará automáticamente 
                    parámetros de <strong>Biometría Hemática, Química Sanguínea o Perfil Hepático</strong> y extraerá sus valores.
                  </p>
                  <UI.Btn
                    variant="secondary"
                    size="sm"
                    icon={SparklesIcon}
                    onClick={() => setText("Eritrocitos: 5.20 mill/µL\nHemoglobina: 14.5 g/dL\nHematocrito: 43.5 %\nLeucocitos: 8,200 /µL\nPlaquetas: 250,000 /µL")}
                  >
                    Cargar Ejemplo de Prueba
                  </UI.Btn>
                </div>
              </UI.Flex>
            </UI.Box>

            <div className="space-y-2">
              <UI.Label variant="small">Texto de Resultados del Equipo</UI.Label>
              <textarea
                className={UIClasses.forms.textarea + " min-h-[180px] font-mono text-xs"}
                placeholder="Ej: Eritrocitos: 5.2 mill/µL, Hemoglobina 14.5 g/dL, Hematocrito 43.5%..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
          </UI.Stack>
        )}

        {/* --- 📋 MODO PLANTILLA (PORTAFOLIO) --- */}
        {!preview && activeMode === 'plantilla' && (
          <UI.Stack gap={4}>
            <UI.Grid cols={1} md={2} gap={4}>
              <UI.Select
                label="Paciente"
                placeholder="-- Seleccionar Paciente --"
                value={selectedPaciente}
                onChange={(val) => setSelectedPaciente(val)}
                options={[
                  { value: "", label: "-- Seleccionar Paciente --" },
                  ...pacientes.map(p => {
                    const name = (typeof p === 'string' ? p : p.paciente || p.nombre || '').replace(/\s+undefined$/i, '').trim();
                    return { value: name, label: name };
                  })
                ]}
              />

              {selectedPaciente && (
                <UI.Select
                  label="Plantilla Base / Historial"
                  placeholder="-- Seleccionar Plantilla --"
                  value={selectedTemplate ? selectedTemplate._id : ''}
                  onChange={(val) => {
                    const t = historial.find(h => h._id === val);
                    if (t) handleSelectTemplate(t);
                  }}
                  options={[
                    { value: "", label: "-- Seleccionar Plantilla --" },
                    ...historial.map(h => ({
                      value: h._id,
                      label: h.titulo || `${new Date(h.fecha || h.createdAt || Date.now()).toLocaleDateString('es-MX')} - ${h.folioOrden || 'Sin Folio'}`
                    }))
                  ]}
                />
              )}
            </UI.Grid>

            {selectedTemplate && (
              <UI.Box variant="bordered" className="!p-0 overflow-hidden">
                <UI.Flex justify="between" items="center" className="bg-slate-900 text-white p-3.5">
                  <UI.Flex items="center" gap={2}>
                    <BeakerIcon className="w-5 h-5 text-indigo-400" />
                    <span className="text-xs font-black uppercase tracking-wider">
                      Plantilla: {selectedTemplate.resultados?.length || 0} Parámetros
                    </span>
                  </UI.Flex>
                  <UI.Badge variant="mono" text={`Folio: ${selectedTemplate.folioOrden || 'PLANTILLA'}`} />
                </UI.Flex>

                <div className="max-h-[40vh] overflow-y-auto p-4 divide-y divide-slate-100">
                  {selectedTemplate.resultados?.map((res, index) => (
                    <UI.Flex key={index} justify="between" items="center" gap={4} className="py-3 hover:bg-slate-50/80 px-2 rounded-xl transition-colors">
                      <div className="flex-1 flex flex-col">
                        <span className="text-[10px] font-black text-indigo-600 uppercase tracking-tight">{res.codigoPrueba || 'N/A'}</span>
                        <span className="text-sm font-bold text-slate-800">{res.nombrePrueba || 'Parámetro Innombrado'}</span>
                        <span className="text-[10px] text-slate-400 font-mono">Ref: {res.rangosReferencia || res.rangoReferencia || '-'} {res.unidades}</span>
                      </div>
                      <UI.Flex items="center" gap={2}>
                        <input
                          type="text"
                          className={UIClasses.forms.input + " !py-1.5 !px-3 text-right font-mono font-black text-xs w-28"}
                          placeholder={res.valor || "0.0"}
                          value={templateValues[index] !== undefined ? templateValues[index] : ''}
                          onChange={(e) => handleTemplateValueChange(index, e.target.value)}
                        />
                        <span className="text-xs font-bold text-slate-400 w-12 text-left">{res.unidades || ''}</span>
                      </UI.Flex>
                    </UI.Flex>
                  ))}
                </div>
              </UI.Box>
            )}
          </UI.Stack>
        )}

        {/* --- 📄 MODO HL7 --- */}
        {!preview && activeMode === 'hl7' && (
          <UI.Stack gap={4}>
            <UI.Box variant="info" className="!p-4 bg-emerald-50 border-emerald-100">
              <UI.Flex items="start" gap={3}>
                <DocumentTextIcon className="w-6 h-6 text-emerald-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-emerald-900 font-medium leading-relaxed">
                  Selecciona o arrastra el archivo <strong>.hl7</strong> o <strong>.txt</strong> generado directamente por los equipos automatizados del laboratorio para importar la totalidad de los datos estructurados.
                </p>
              </UI.Flex>
            </UI.Box>

            <UI.Box
              variant="dashed"
              className="p-10 flex flex-col items-center justify-center bg-white hover:bg-emerald-50/50 hover:border-emerald-400 transition-all cursor-pointer group text-center"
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
                <UI.LoadingState text="Decodificando trama HL7..." />
              ) : (
                <>
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <ArrowUpTrayIcon className="w-8 h-8" />
                  </div>
                  <h4 className="font-black text-slate-800 text-base mb-1 uppercase tracking-tight">Buscar Archivo HL7</h4>
                  <p className="text-xs text-slate-400 font-medium">{selectedFileName || 'Haz clic para explorar los archivos de tu computadora'}</p>
                </>
              )}
            </UI.Box>
          </UI.Stack>
        )}

        {/* --- 🔍 VISTA PREVIA DE RESULTADOS DETECTADOS --- */}
        {preview && activeMode !== 'plantilla' && (
          <UI.AnimatedBox animation="slide" className="space-y-4">
            <UI.Flex justify="between" items="center" className="px-1">
              <UI.Flex items="center" gap={2}>
                <SparklesIcon className="w-5 h-5 text-indigo-600" />
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Resultados Detectados ({preview.length} parámetros)
                </h4>
              </UI.Flex>
              <UI.Btn 
                variant="secondary" 
                size="sm"
                icon={ArrowPathIcon}
                onClick={() => setPreview(null)}
              >
                Volver a capturar
              </UI.Btn>
            </UI.Flex>
            
            <UI.Box variant="bordered" className="!p-3 max-h-80 overflow-y-auto space-y-2">
              {preview.map((res, idx) => (
                <UI.Flex key={idx} justify="between" items="center" className="bg-white border border-slate-100 p-3 rounded-2xl shadow-sm hover:border-indigo-100">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-tight">{res.codigoPrueba}</span>
                    <span className="text-xs font-bold text-slate-800">{res.nombrePrueba}</span>
                  </div>
                  <UI.Flex items="center" gap={4}>
                    <div className="flex flex-col items-end">
                      <span className="text-sm font-black text-slate-900 font-mono">{res.valor}</span>
                      <span className="text-[10px] font-bold text-slate-400">{res.unidades}</span>
                    </div>
                    <UI.Badge 
                      variant="gray"
                      text={`Ref: ${res.rangosReferencia || res.rangoReferencia || 'N/A'}`}
                    />
                  </UI.Flex>
                </UI.Flex>
              ))}
            </UI.Box>
          </UI.AnimatedBox>
        )}

      </UI.Stack>
    </UI.ModalGeneral>
  );
}
