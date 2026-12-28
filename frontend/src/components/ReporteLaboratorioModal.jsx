import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { listarMedicos } from '../api/medicos';
import { listaPacientes } from '../api/paciente';
import { actualizarReporte, crearReporte } from '../api/reportesLaboratorio';
import { UIClasses } from '../styles/UIClasses';
import { UI } from './ui/UI';

const muestraReporteSchema = z.object({
  tipoMuestra: z.string().trim().min(1, 'Indique el tipo de muestra'),
  codigoBarras: z.string().optional().default(''),
  estado: z.enum(['pendiente', 'recolectada', 'procesada', 'rechazada']).default('recolectada'),
  observaciones: z.string().optional().default('')
});

const reporteLaboratorioSchema = z.object({
  pacienteId: z.string().trim().min(1, 'Seleccione el paciente'),
  medicoSolicitante: z.string().trim().min(1, 'Seleccione el médico solicitante'),
  estado: z.string().default('pendiente'),
  muestras: z.array(muestraReporteSchema).default([]),
  observacionesGenerales: z.string().optional().default(''),
  biometriaHematica: z.record(z.string(), z.any()).default({}),
  quimicaSanguinea: z.record(z.string(), z.any()).default({}),
  coagulacion: z.record(z.string(), z.any()).default({}),
  inmunologia: z.record(z.string(), z.any()).default({}),
  examenOrina: z.record(z.string(), z.any()).default({})
});

const getEmptyReporteValues = () => ({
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

const evaluarRangoReferencia = (valorStr, rangoStr) => {
  if (!valorStr || !rangoStr) return { esAnormal: false, flag: '' };
  const numVal = parseFloat(valorStr);
  if (isNaN(numVal)) return { esAnormal: false, flag: '' };

  if (rangoStr.includes('-')) {
    const parts = rangoStr.split('-').map(p => parseFloat(p.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      if (numVal < parts[0]) return { esAnormal: true, flag: 'LOW' };
      if (numVal > parts[1]) return { esAnormal: true, flag: 'HIGH' };
    }
  } else if (rangoStr.startsWith('<')) {
    const maxVal = parseFloat(rangoStr.replace('<', '').trim());
    if (!isNaN(maxVal) && numVal > maxVal) return { esAnormal: true, flag: 'HIGH' };
  } else if (rangoStr.startsWith('>')) {
    const minVal = parseFloat(rangoStr.replace('>', '').trim());
    if (!isNaN(minVal) && numVal < minVal) return { esAnormal: true, flag: 'LOW' };
  }
  return { esAnormal: false, flag: '' };
};

export default function ReporteLaboratorioModal({ isOpen, onClose, reporte = null }) {
  const [pacientes, setPacientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [activeClinicalTab, setActiveClinicalTab] = useState('general');

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(reporteLaboratorioSchema),
    defaultValues: getEmptyReporteValues()
  });

  const watched = watch();
  const formData = {
    ...watched,
    muestras: Array.isArray(watched.muestras) ? watched.muestras : []
  };

  useEffect(() => {
    if (isOpen) {
      cargarDependencias();
      setActiveClinicalTab('general');
      if (reporte) {
        reset({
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
        reset(getEmptyReporteValues());
      }
    }
  }, [isOpen, reporte, reset]);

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
    const current = getValues('muestras') || [];
    setValue('muestras', [
      ...current,
      { tipoMuestra: '', codigoBarras: '', estado: 'recolectada', observaciones: '' }
    ]);
  };

  const handleMuestraChange = (index, field, value) => {
    const list = [...(getValues('muestras') || [])];
    list[index] = { ...list[index], [field]: value };
    setValue('muestras', list, { shouldValidate: Boolean(errors.muestras) });
  };

  const handleMuestraRemove = (index) => {
    const list = [...(getValues('muestras') || [])];
    list.splice(index, 1);
    setValue('muestras', list, { shouldValidate: true });
  };

  const handleClinicalValueChange = (section, key, field, value) => {
    const prevSection = getValues(section);
    const sectionData = prevSection ? { ...prevSection } : {};
    const itemData = sectionData[key] ? { ...sectionData[key] } : { valor: '', unidad: '', rangoReferencia: '', esAnormal: false, fuente: 'Manual' };
    
    itemData[field] = value;
    
    const valStr = field === 'valor' ? value : (itemData.valor || '');
    const refStr = field === 'rangoReferencia' ? value : (itemData.rangoReferencia || CLINICAL_FIELDS[section]?.find(f => f.key === key)?.ref || '');

    const evalRes = evaluarRangoReferencia(valStr, refStr);
    itemData.esAnormal = evalRes.esAnormal;
    itemData.flag = evalRes.flag;

    sectionData[key] = itemData;
    setValue(section, sectionData);
  };

  const onValidSubmit = async (validData) => {
    try {
      if (reporte) {
        await actualizarReporte(reporte._id, validData);
        toast.success('Reporte actualizado correctamente');
      } else {
        await crearReporte(validData);
        toast.success('Reporte creado correctamente');
      }
      onClose();
    } catch (error) {
      console.error(error);
      toast.error('Ocurrió un error al guardar el reporte');
    }
  };

  const onInvalidSubmit = (fieldErrors) => {
    if (fieldErrors.pacienteId || fieldErrors.medicoSolicitante || fieldErrors.muestras) {
      setActiveClinicalTab('general');
      toast.warning(
        fieldErrors.pacienteId?.message ||
        fieldErrors.medicoSolicitante?.message ||
        'Revise los datos obligatorios de paciente, médico y muestras'
      );
    }
  };

  const opcionesPacientes = pacientes.map(p => ({
    id: p._id,
    nombre: `${p.nombre} ${p.apellido || p.apellidoPaterno || ''}`.trim()
  }));

  const opcionesMedicos = medicos.map(m => ({
    id: m._id,
    nombre: `${m.nombre} - ${m.especialidad || 'General'}`.trim()
  }));

  return (
    <UI.ModalGeneral
      titulo={reporte ? 'Editar Reporte Clínico' : 'Nuevo Reporte Clínico'}
      mostrar={isOpen}
      onClose={onClose}
      useForm={true}
      formId="reporteForm"
      onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)}
      tamano="5xl"
      footer={
        <div className="flex justify-end gap-3 w-full">
          <UI.Btn variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </UI.Btn>
          <UI.Btn variant="primary" type="submit" form="reporteForm" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando...' : (reporte ? 'Guardar Cambios' : 'Ingresar Reporte')}
          </UI.Btn>
        </div>
      }
    >
      {/* 🧭 Navegación por Pestañas Clínicas */}
      <div className="px-2 pb-4 border-b border-slate-100 flex gap-2 overflow-x-auto scrollbar-hide">
        {CLINICAL_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveClinicalTab(tab.id)}
            className={`pb-2.5 px-3 text-xs font-bold uppercase tracking-wider transition-all relative whitespace-nowrap ${
              activeClinicalTab === tab.id 
                ? 'text-indigo-600 font-extrabold' 
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {tab.label}
            {activeClinicalTab === tab.id && (
              <Motion.div 
                layoutId="activeTabUnderline" 
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" 
              />
            )}
          </button>
        ))}
      </div>

      {/* 📋 Contenido del Formulario */}
      <div className="py-4">
        {loadingConfig ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-bold text-indigo-600 mt-4 uppercase tracking-widest animate-pulse">Cargando catálogos...</p>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* --- TAB DATOS GENERALES --- */}
            {activeClinicalTab === 'general' && (
              <UI.AnimatedBox animation="slide" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <UI.Select 
                      label="Paciente"
                      value={formData.pacienteId}
                      onChange={(e) => setValue('pacienteId', e?.target?.value ?? e, { shouldValidate: true })}
                      options={opcionesPacientes}
                      placeholder="-- Seleccionar Paciente --"
                    />
                    {errors.pacienteId && <p className={UIClasses.forms.error}>{errors.pacienteId.message}</p>}
                  </div>
                  
                  <div>
                    <UI.Select 
                      label="Médico Solicitante (Sólo Activos)"
                      value={formData.medicoSolicitante}
                      onChange={(e) => setValue('medicoSolicitante', e?.target?.value ?? e, { shouldValidate: true })}
                      options={opcionesMedicos}
                      placeholder="-- Seleccionar Médico --"
                    />
                    {errors.medicoSolicitante && <p className={UIClasses.forms.error}>{errors.medicoSolicitante.message}</p>}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wide">Trazabilidad de Muestras Registradas</h3>
                    <UI.Btn variant="secondary" onClick={handleMuestraAdd} size="sm" icon={PlusIcon}>
                      Agregar Tubo
                    </UI.Btn>
                  </div>

                  <div className="space-y-3">
                    {formData.muestras.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                        No hay muestras registradas aún.
                      </p>
                    ) : (
                      formData.muestras.map((muestra, idx) => (
                        <div key={idx} className="flex flex-col md:flex-row gap-3 items-center bg-slate-50/60 p-3.5 rounded-2xl border border-slate-200/80">
                          <div className="w-full md:w-1/4">
                            <input 
                              type="text" placeholder="Ej. Sangre, Orina"
                              value={muestra.tipoMuestra}
                              onChange={(e) => handleMuestraChange(idx, 'tipoMuestra', e.target.value)}
                              className={UIClasses.inputs.text + " w-full"}
                            />
                            {errors.muestras?.[idx]?.tipoMuestra && (
                              <p className={UIClasses.forms.error}>{errors.muestras[idx].tipoMuestra.message}</p>
                            )}
                          </div>
                          <input 
                            type="text" placeholder="Código de Barras" 
                            value={muestra.codigoBarras}
                            onChange={(e) => handleMuestraChange(idx, 'codigoBarras', e.target.value)}
                            className={UIClasses.inputs.text + " w-full md:w-1/4 font-mono text-sm"}
                          />
                          <UI.Select 
                            value={muestra.estado}
                            onChange={(e) => handleMuestraChange(idx, 'estado', e?.target?.value ?? e)}
                            options={[
                              { id: 'pendiente', nombre: 'Pendiente' },
                              { id: 'recolectada', nombre: 'Recolectada' },
                              { id: 'procesada', nombre: 'Procesada' },
                              { id: 'rechazada', nombre: 'Rechazada' }
                            ]}
                            className="w-full md:w-1/4"
                          />
                          <UI.Btn variant="danger" size="sm" onClick={() => handleMuestraRemove(idx)} className="p-2">
                            <TrashIcon className="w-4 h-4" />
                          </UI.Btn>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100">
                  <UI.Label className="mb-2">Interpretación Médica y Conclusión</UI.Label>
                  <textarea 
                    {...register('observacionesGenerales')}
                    placeholder="Escribe la interpretación clínica de los resultados aquí..."
                    className={UIClasses.inputs.textarea + " w-full h-32 focus:ring-indigo-500"}
                  />
                </div>
              </UI.AnimatedBox>
            )}

            {/* --- TABS CLÍNICOS DINÁMICOS --- */}
            {activeClinicalTab !== 'general' && (
              <UI.AnimatedBox key={activeClinicalTab} animation="slide" className="space-y-6">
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
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider border ${
                              item.flag === 'HIGH' ? 'bg-red-100 text-red-700 border-red-200' :
                              item.flag === 'LOW' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                              'bg-red-100 text-red-600 border-red-200'
                            }`}>
                              {item.flag === 'HIGH' ? '▲ ALTO' : item.flag === 'LOW' ? '▼ BAJO' : 'Fuera de Rango'}
                            </span>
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
              </UI.AnimatedBox>
            )}
          </div>
        )}
      </div>
    </UI.ModalGeneral>
  );
}
