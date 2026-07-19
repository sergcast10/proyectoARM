import { PlusIcon, TrashIcon, XMarkIcon, BeakerIcon } from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { listarMedicos } from '../api/medicos';
import { listaPacientes } from '../api/paciente';
import { actualizarReporte, crearReporte } from '../api/reportesLaboratorio';
import { UIClasses } from '../styles/UIClasses';

const CLINICAL_TABS = [
  { id: 'general', label: 'Datos Generales' },
  { id: 'biometriaHematica', label: 'Biometría Hemática' },
  { id: 'quimicaSanguinea', label: 'Química Sanguínea' },
  { id: 'coagulacion', label: 'Coagulación' },
  { id: 'inmunologia', label: 'Inmunología' }
];

const CLINICAL_FIELDS = {
  biometriaHematica: [
    { key: 'eritrocitos', label: 'Eritrocitos', unit: '10^6/μL', ref: '4.50 - 5.90' },
    { key: 'hemoglobina', label: 'Hemoglobina', unit: 'g/dL', ref: '13.0 - 17.5' },
    { key: 'hematocrito', label: 'Hematocrito', unit: '%', ref: '40.0 - 50.0' },
    { key: 'vcm', label: 'VCM', unit: 'fL', ref: '80.0 - 96.0' },
    { key: 'hcm', label: 'HCM', unit: 'pg', ref: '27.0 - 33.0' },
    { key: 'chcm', label: 'CHCM', unit: 'g/dL', ref: '32.0 - 36.0' },
    { key: 'plaquetas', label: 'Plaquetas', unit: '10^3/μL', ref: '150 - 450' },
    { key: 'leucocitos', label: 'Leucocitos', unit: '10^3/μL', ref: '4.50 - 11.00' }
  ],
  quimicaSanguinea: [
    { key: 'glucosa', label: 'Glucosa', unit: 'mg/dL', ref: '70 - 110' },
    { key: 'urea', label: 'Urea', unit: 'mg/dL', ref: '10 - 50' },
    { key: 'creatinina', label: 'Creatinina', unit: 'mg/dL', ref: '0.70 - 1.30' },
    { key: 'acidoUrico', label: 'Ácido Úrico', unit: 'mg/dL', ref: '3.5 - 7.2' },
    { key: 'colesterolTotal', label: 'Colesterol Total', unit: 'mg/dL', ref: '120 - 200' },
    { key: 'trigliceridos', label: 'Triglicéridos', unit: 'mg/dL', ref: '35 - 150' }
  ],
  coagulacion: [
    { key: 'tp', label: 'Tiempo de Protrombina (TP)', unit: 'seg', ref: '11.0 - 13.5' },
    { key: 'ttp', label: 'Tiempo de Tromboplastina Parcial (TTP)', unit: 'seg', ref: '25.0 - 35.0' },
    { key: 'inr', label: 'INR', unit: '', ref: '0.8 - 1.2' },
    { key: 'fibrinogeno', label: 'Fibrinógeno', unit: 'mg/dL', ref: '200 - 400' }
  ],
  inmunologia: [
    { key: 'grupoSanguineo', label: 'Grupo Sanguíneo', unit: '', ref: 'A / B / AB / O' },
    { key: 'rh', label: 'Factor Rh', unit: '', ref: 'Positivo / Negativo' },
    { key: 'pruebaEmbarazo', label: 'Prueba de Embarazo', unit: '', ref: 'Negativo' },
    { key: 'vih', label: 'VIH', unit: '', ref: 'No Reactivo' },
    { key: 'vdrl', label: 'VDRL (Sífilis)', unit: '', ref: 'No Reactivo' },
    { key: 'factorReumatoide', label: 'Factor Reumatoide', unit: 'UI/mL', ref: '< 14.0' },
    { key: 'proteinaCReactiva', label: 'Proteína C Reactiva', unit: 'mg/L', ref: '< 5.0' }
  ]
};

export default function ReporteLaboratorioModal({ isOpen, onClose, reporte = null }) {
  const [pacientes, setPacientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeClinicalTab, setActiveClinicalTab] = useState('general');

  const [formData, setFormData] = useState({
    pacienteId: '',
    medicoSolicitante: '',
    estado: 'pendiente',
    muestras: [],
    observacionesGenerales: '',
    biometriaHematica: {},
    quimicaSanguinea: {},
    coagulacion: {},
    inmunologia: {},
    examenOrina: {}
  });

  useEffect(() => {
    if (isOpen) {
      cargarDependencias();
      setActiveClinicalTab('general');
      if (reporte) {
        setFormData({
          pacienteId: reporte.paciente?._id || '',
          medicoSolicitante: reporte.medicoSolicitante?._id || '',
          estado: reporte.estado || 'pendiente',
          muestras: reporte.muestras ? [...reporte.muestras] : [],
          observacionesGenerales: reporte.observacionesGenerales || '',
          biometriaHematica: reporte.biometriaHematica || {},
          quimicaSanguinea: reporte.quimicaSanguinea || {},
          coagulacion: reporte.coagulacion || {},
          inmunologia: reporte.inmunologia || {},
          examenOrina: reporte.examenOrina || {}
        });
      } else {
        setFormData({
          pacienteId: '',
          medicoSolicitante: '',
          estado: 'pendiente',
          muestras: [],
          observacionesGenerales: '',
          biometriaHematica: {},
          quimicaSanguinea: {},
          coagulacion: {},
          inmunologia: {},
          examenOrina: {}
        });
      }
    }
  }, [isOpen, reporte]);

  const cargarDependencias = async () => {
    setLoadingConfig(true);
    try {
      const [pRes, mRes] = await Promise.all([
        listaPacientes('', ''),
        listarMedicos('', '')
      ]);
      
      const resPacientes = pRes.data?.data || pRes.data || [];
      const resMedicos = mRes.data?.data || mRes.data || [];
      
      setPacientes(Array.isArray(resPacientes) ? resPacientes : []);
      setMedicos(Array.isArray(resMedicos) ? resMedicos.filter(m => m.activo !== false) : []);
    } catch (error) {
      console.error(error);
      toast.error('Error al cargar médicos o pacientes');
    } finally {
      setLoadingConfig(false);
    }
  };

  const handleMuestraAdd = () => {
    setFormData(prev => ({
      ...prev,
      muestras: [...prev.muestras, { tipoMuestra: '', codigoBarras: '', estado: 'recolectada', observaciones: '' }]
    }));
  };

  const handleMuestraChange = (index, field, value) => {
    const list = [...formData.muestras];
    list[index][field] = value;
    setFormData({ ...formData, muestras: list });
  };

  const handleMuestraRemove = (index) => {
    const list = [...formData.muestras];
    list.splice(index, 1);
    setFormData({ ...formData, muestras: list });
  };

  const handleClinicalValueChange = (section, key, field, value) => {
    setFormData(prev => {
      const sectionData = prev[section] ? { ...prev[section] } : {};
      const itemData = sectionData[key] ? { ...sectionData[key] } : { valor: '', unidad: '', rangoReferencia: '', esAnormal: false, fuente: 'Manual' };
      
      itemData[field] = value;
      
      if (field === 'valor') {
        const valNum = parseFloat(value);
        if (!isNaN(valNum)) {
          const fieldConfig = CLINICAL_FIELDS[section]?.find(f => f.key === key);
          if (fieldConfig && fieldConfig.ref) {
            const parts = fieldConfig.ref.split(' - ').map(Number);
            if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
              itemData.esAnormal = valNum < parts[0] || valNum > parts[1];
            }
          }
        }
      }
      
      sectionData[key] = itemData;
      return {
        ...prev,
        [section]: sectionData
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.pacienteId || !formData.medicoSolicitante) {
      return toast.warning('Seleccione el Paciente y el Médico Solicitante');
    }

    setIsSubmitting(true);
    try {
      if (reporte) {
        await actualizarReporte(reporte._id, formData);
        toast.success('Reporte actualizado correctamente');
      } else {
        await crearReporte(formData);
        toast.success('Reporte creado correctamente');
      }
      onClose();
    } catch (error) {
      console.error(error);
      toast.error('Ocurrió un error al guardar el reporte');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <Motion.div 
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl shadow-xl w-full max-w-4xl flex flex-col max-h-[90vh] overflow-hidden"
        >
          {/* Header */}
          <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
            <div>
              <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                <BeakerIcon className="w-6 h-6 text-indigo-600" />
                {reporte ? 'Editar Reporte Clínico' : 'Nuevo Reporte Clínico'}
              </h2>
              <p className="text-sm text-slate-500 font-medium mt-1">Vincula pacientes, doctores, ingresa muestras y edita parámetros clínicos.</p>
            </div>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Clinical Tabs */}
          <div className="px-6 pt-4 border-b border-slate-100 bg-slate-50/30 flex gap-2 overflow-x-auto scrollbar-hide">
            {CLINICAL_TABS.map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveClinicalTab(tab.id)}
                className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider transition-all relative whitespace-nowrap ${
                  activeClinicalTab === tab.id 
                    ? 'text-indigo-600 font-extrabold' 
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {tab.label}
                {activeClinicalTab === tab.id && (
                  <Motion.div 
                    layoutId="activeTabUnderline" 
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600" 
                  />
                )}
              </button>
            ))}
          </div>

          {/* Content Area */}
          <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
            {loadingConfig ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm font-bold text-indigo-600 mt-4 uppercase tracking-widest animate-pulse">Cargando catálogos...</p>
              </div>
            ) : (
              <form id="reporteForm" onSubmit={handleSubmit} className="space-y-6">
                
                {/* --- TAB DATOS GENERALES --- */}
                {activeClinicalTab === 'general' && (
                  <Motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={UIClasses.text.label}>Paciente</label>
                        <select 
                          required
                          value={formData.pacienteId}
                          onChange={(e) => setFormData({...formData, pacienteId: e.target.value})}
                          className={UIClasses.inputs.text}
                        >
                          <option value="">-- Seleccionar Paciente --</option>
                          {pacientes.map(p => (
                            <option key={p._id} value={p._id}>{p.nombre} {p.apellido || p.apellidoPaterno || ''}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={UIClasses.text.label}>Médico Solicitante (Sólo Activos)</label>
                        <select 
                          required
                          value={formData.medicoSolicitante}
                          onChange={(e) => setFormData({...formData, medicoSolicitante: e.target.value})}
                          className={UIClasses.inputs.text}
                        >
                          <option value="">-- Seleccionar Médico --</option>
                          {medicos.map(m => (
                            <option key={m._id} value={m._id}>{m.nombre} - {m.especialidad}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-slate-800">Trazabilidad de Muestras Registradas</h3>
                        <button type="button" onClick={handleMuestraAdd} className={UIClasses.buttons.secondary + " py-1.5 px-3 text-xs"}>
                          <PlusIcon className="w-4 h-4 mr-1" /> Agregar Tubo
                        </button>
                      </div>

                      <div className="space-y-3">
                        {formData.muestras.length === 0 ? (
                          <p className="text-sm text-slate-400 text-center py-4 bg-slate-50 border border-dashed rounded-lg">No hay muestras registradas aún.</p>
                        ) : (
                          formData.muestras.map((muestra, idx) => (
                            <div key={idx} className="flex flex-col md:flex-row gap-3 items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                              <input 
                                type="text" placeholder="Ej. Sangre, Orina" required
                                value={muestra.tipoMuestra}
                                onChange={(e) => handleMuestraChange(idx, 'tipoMuestra', e.target.value)}
                                className={UIClasses.inputs.text + " w-full md:w-1/4"}
                              />
                              <input 
                                type="text" placeholder="Código de Barras" 
                                value={muestra.codigoBarras}
                                onChange={(e) => handleMuestraChange(idx, 'codigoBarras', e.target.value)}
                                className={UIClasses.inputs.text + " w-full md:w-1/4 font-mono text-sm"}
                              />
                              <select 
                                value={muestra.estado}
                                onChange={(e) => handleMuestraChange(idx, 'estado', e.target.value)}
                                className={UIClasses.inputs.text + " w-full md:w-1/4"}
                              >
                                <option value="pendiente">Pendiente</option>
                                <option value="recolectada">Recolectada</option>
                                <option value="procesada">Procesada</option>
                                <option value="rechazada">Rechazada</option>
                              </select>
                              <button type="button" onClick={() => handleMuestraRemove(idx)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg">
                                <TrashIcon className="w-5 h-5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100">
                      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        Interpretación Médica y Conclusión
                      </h3>
                      <textarea 
                        value={formData.observacionesGenerales || ''}
                        onChange={(e) => setFormData({...formData, observacionesGenerales: e.target.value})}
                        placeholder="Escribe la interpretación clínica de los resultados aquí (ej. Biometría dentro de rangos normales, se sugiere seguimiento)..."
                        className={UIClasses.inputs.text + " w-full h-32 p-4 text-sm resize-none focus:ring-indigo-500"}
                      />
                    </div>
                  </Motion.div>
                )}

                {/* --- TABS CLÍNICOS DINÁMICOS --- */}
                {activeClinicalTab !== 'general' && (
                  <Motion.div 
                    key={activeClinicalTab}
                    initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                    className="space-y-6"
                  >
                    <div className="bg-indigo-50/50 border border-indigo-100/80 p-4 rounded-2xl flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-black text-indigo-950 uppercase text-xs tracking-wider">
                          Edición de Parámetros Clínicos
                        </h3>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                          Ingresa los valores. Si exceden los rangos sugeridos se marcarán como "Fuera de Rango" automáticamente.
                        </p>
                      </div>
                      <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full font-black uppercase font-mono">
                        {CLINICAL_TABS.find(t => t.id === activeClinicalTab)?.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {CLINICAL_FIELDS[activeClinicalTab]?.map(field => {
                        const sectionData = formData[activeClinicalTab] || {};
                        const item = sectionData[field.key] || { valor: '', unidad: field.unit, rangoReferencia: field.ref, esAnormal: false, fuente: 'Manual' };
                        
                        return (
                          <div 
                            key={field.key} 
                            className={`p-4 rounded-2xl border transition-all relative overflow-hidden flex flex-col gap-3 ${
                              item.esAnormal 
                                ? 'bg-red-50/30 border-red-200/60 shadow-sm' 
                                : 'bg-slate-50 border-slate-200/60 hover:border-slate-300 shadow-sm'
                            }`}
                          >
                            {item.esAnormal && (
                              <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 animate-pulse"></div>
                            )}
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="text-[9px] font-black text-slate-400 font-mono uppercase tracking-widest">{field.key.toUpperCase()}</span>
                                <h4 className="text-sm font-black text-slate-700">{field.label}</h4>
                              </div>
                              {item.esAnormal && (
                                <span className="text-[9px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-black uppercase tracking-wide">Fuera de Rango</span>
                              )}
                            </div>
                            
                            <div className="grid grid-cols-3 gap-2 items-end">
                              <div className="col-span-1">
                                <label className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Valor</label>
                                <input 
                                  type="text" 
                                  value={item.valor}
                                  onChange={(e) => handleClinicalValueChange(activeClinicalTab, field.key, 'valor', e.target.value)}
                                  className={UIClasses.inputs.text + " font-mono font-black text-center text-sm focus:ring-indigo-500 focus:border-indigo-500 " + (item.esAnormal ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : '')}
                                  placeholder="0.0"
                                />
                              </div>
                              <div className="col-span-1">
                                <label className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Unidad</label>
                                <input 
                                  type="text" 
                                  value={item.unidad}
                                  onChange={(e) => handleClinicalValueChange(activeClinicalTab, field.key, 'unidad', e.target.value)}
                                  className={UIClasses.inputs.text + " font-mono text-center text-xs text-slate-500 bg-white/70"}
                                />
                              </div>
                              <div className="col-span-1">
                                <label className="text-[9px] text-slate-400 font-black uppercase tracking-wider">Rango Ref</label>
                                <input 
                                  type="text" 
                                  value={item.rangoReferencia}
                                  onChange={(e) => handleClinicalValueChange(activeClinicalTab, field.key, 'rangoReferencia', e.target.value)}
                                  className={UIClasses.inputs.text + " font-mono text-center text-[9px] text-slate-500 bg-white/70"}
                                />
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-2 mt-1">
                              <input 
                                type="checkbox"
                                id={`anormal-${field.key}`}
                                checked={item.esAnormal}
                                onChange={(e) => handleClinicalValueChange(activeClinicalTab, field.key, 'esAnormal', e.target.checked)}
                                className="rounded text-red-600 focus:ring-red-500 border-slate-300 w-4 h-4 cursor-pointer"
                              />
                              <label htmlFor={`anormal-${field.key}`} className="text-xs font-bold text-slate-500 cursor-pointer select-none">
                                Marcar como fuera de rango
                              </label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Motion.div>
                )}

              </form>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-100 p-6 flex justify-end gap-3 bg-slate-50/50">
            <button type="button" onClick={onClose} className={UIClasses.buttons.secondary}>Cancelar</button>
            <button type="submit" form="reporteForm" disabled={isSubmitting} className={UIClasses.buttons.primary}>
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Guardando...</span>
                </div>
              ) : (
                reporte ? 'Guardar Cambios' : 'Ingresar Reporte'
              )}
            </button>
          </div>
        </Motion.div>
      </div>
    </AnimatePresence>
  );
}
