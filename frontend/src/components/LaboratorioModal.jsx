import React from 'react';
import { UI } from '@/components/ui/UI';
import { 
  BeakerIcon, 
  PlusIcon, 
  TrashIcon, 
  SparklesIcon, 
  TagIcon, 
  AdjustmentsHorizontalIcon,
  ShieldCheckIcon,
  UserIcon,
  PhoneIcon,
  BuildingOfficeIcon,
  ClipboardDocumentCheckIcon,
  CheckCircleIcon,
  PaperAirplaneIcon,
  PencilSquareIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import { useLaboratorioModal } from '@/hooks/useLaboratorioModal';
import { AREAS_LABORATORIO, TIPOS_MUESTRA, PLANTILLAS_MAESTRAS } from '@/utils/plantillasLaboratorio';

export default function LaboratorioModal({ isOpen, onClose, estudio = null, onSaveAndDispatch = null }) {
  const {
    formData,
    errores,
    ordenes,
    ordenSeleccionadaId,
    estudiosDeLaOrden,
    estudioActivoIndex,
    clientes,
    pacientesFiltrados,
    clienteSeleccionadoId,
    cargandoOrdenes,
    loading,
    modoEdicionAvanzada,
    setModoEdicionAvanzada,
    handleSeleccionarOrden,
    handleSeleccionarPaciente,
    handleCambiarClienteEmpresa,
    handleCambiarSubEstudio,
    handleAplicarPlantillaManual,
    handleChange,
    handleAgregarParametro,
    handleEliminarParametro,
    handleParametroChange,
    handleSubmit
  } = useLaboratorioModal({ isOpen, onClose, estudio, onSaveAndDispatch });

  if (!isOpen) return null;

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo={estudio ? '🧪 Editar Ficha Técnica de Análisis' : '🧪 Nueva Ficha Técnica de Análisis'}
      subtitulo="Configuración clínica de analitos vinculada directamente a la Orden de Laboratorio"
      tamano="4xl"
      className="!my-auto"
      footer={
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 w-full">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <ShieldCheckIcon className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Ficha clínica vinculada a la orden de trabajo para analizadores LIS</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <UI.Btn variant="secondary" onClick={onClose} size="sm" className="!text-xs">
              Cancelar
            </UI.Btn>
            <UI.Btn
              variant="secondary"
              onClick={(e) => handleSubmit(e, true)}
              disabled={loading}
              size="sm"
              className="!text-xs font-bold px-3 !bg-emerald-50 !text-emerald-700 !border-emerald-300 hover:!bg-emerald-100 flex items-center gap-1.5 shadow-xs"
              title="Guardar ficha técnica y abrir inmediatamente el panel de envío al analizador"
            >
              <PaperAirplaneIcon className="w-3.5 h-3.5 text-emerald-600" />
              {loading ? 'Guardando...' : 'Guardar y Despachar 🚀'}
            </UI.Btn>
            <UI.Btn
              variant="primary"
              onClick={(e) => handleSubmit(e, false)}
              disabled={loading}
              size="sm"
              className="!text-xs font-bold px-4"
            >
              {loading ? 'Guardando...' : (estudio ? 'Actualizar Ficha Técnica' : 'Guardar Ficha')}
            </UI.Btn>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        
        {/* 📋 SECCIÓN 1: Selección de Orden de Laboratorio Creada */}
        <div className="p-4 bg-gradient-to-br from-indigo-50/80 via-blue-50/40 to-slate-50 border border-indigo-200/90 rounded-2xl flex flex-col gap-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-black text-indigo-950 uppercase tracking-wider">
              <ClipboardDocumentCheckIcon className="w-4.5 h-4.5 text-indigo-600" />
              <span>1. Seleccionar Orden de Laboratorio Creada <span className="text-rose-500">*</span></span>
            </div>
            <span className="text-[11px] font-bold text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200 shadow-2xs">
              {ordenes.length} órdenes registradas
            </span>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Orden de Trabajo / Paciente:
            </label>
            <select
              value={ordenSeleccionadaId}
              onChange={handleSeleccionarOrden}
              disabled={cargandoOrdenes || !!estudio}
              className={`w-full text-xs p-3 bg-white border ${errores.pacienteNombre ? 'border-rose-400 ring-2 ring-rose-200' : 'border-indigo-300'} rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-bold text-slate-800 cursor-pointer shadow-xs`}
            >
              <option value="">-- Elige una orden creada para cargar paciente y estudios --</option>
              {ordenes.map((ord) => {
                const folio = ord.folio || 'S/F';
                const pac = ord.paciente?.nombre || ord.cliente || 'Público General';
                const estudiosTxt = Array.isArray(ord.grupoServicio) && ord.grupoServicio.length > 0
                  ? ord.grupoServicio.map(s => s.estudio || s.servicio || s.codigo).join(', ')
                  : (ord.servicio || 'Laboratorio');

                return (
                  <option key={ord._id} value={ord._id}>
                    📋 Folio: {folio} — 👤 Paciente: {pac} — 🔬 ({estudiosTxt})
                  </option>
                );
              })}
            </select>
            {errores.pacienteNombre && (
              <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errores.pacienteNombre}</p>
            )}
          </div>

          {/* 👥 Asignación de Paciente, Empresa y Contacto WhatsApp */}
          <div className="p-3.5 bg-white/95 border border-indigo-100 rounded-2xl flex flex-col gap-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-indigo-600" />
                Asignación de Paciente y Empresa Corporativa
              </span>
              {formData.folioOrden && (
                <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200 font-mono flex items-center gap-1">
                  <TagIcon className="w-3 h-3 text-indigo-500" />
                  Folio: {formData.folioOrden}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* 1. Empresa / Cliente Corporativo */}
              <div className="sm:col-span-4">
                <label className="text-xs font-bold text-slate-700 block mb-1 flex items-center gap-1">
                  <BuildingOfficeIcon className="w-3.5 h-3.5 text-slate-500" />
                  Empresa / Cliente Corporativo:
                </label>
                <select
                  value={clienteSeleccionadoId}
                  onChange={handleCambiarClienteEmpresa}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium text-slate-800 cursor-pointer"
                >
                  <option value="">🏢 -- Todas las Empresas (Sin Filtro) --</option>
                  {clientes.map(cl => (
                    <option key={cl._id} value={cl._id}>
                      🏢 {cl.nombre} {cl.rfc ? `(${cl.rfc})` : ''}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  {clienteSeleccionadoId 
                    ? `Filtrando pacientes vinculados (${pacientesFiltrados.length})` 
                    : 'Muestra todos los pacientes registrados'}
                </span>
              </div>

              {/* 2. Selector de Paciente Registrado */}
              <div className="sm:col-span-5">
                <label className="text-xs font-bold text-slate-700 block mb-1 flex items-center gap-1">
                  <UserIcon className="w-3.5 h-3.5 text-indigo-600" />
                  Paciente Registrado <span className="text-rose-500">*</span>:
                </label>
                <select
                  value={formData.pacienteId || ''}
                  onChange={handleSeleccionarPaciente}
                  className={`w-full text-xs p-2.5 bg-white border ${errores.pacienteNombre ? 'border-rose-400 ring-2 ring-rose-200' : 'border-slate-300'} rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-bold text-slate-800 cursor-pointer`}
                >
                  <option value="">-- Seleccionar Paciente ({pacientesFiltrados.length} disponibles) --</option>
                  {pacientesFiltrados.map(pac => {
                    const nom = [pac.nombre, pac.apellidoPaterno, pac.apellidoMaterno].filter(Boolean).join(' ');
                    const extra = pac.curp || pac.telefono || 'Sin CURP';
                    return (
                      <option key={pac._id} value={pac._id}>
                        👤 {nom} — [{extra}]
                      </option>
                    );
                  })}
                </select>
                {errores.pacienteNombre && (
                  <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errores.pacienteNombre}</p>
                )}
              </div>

              {/* 3. Teléfono / WhatsApp */}
              <div className="sm:col-span-3">
                <label className="text-xs font-bold text-slate-700 block mb-1 flex items-center gap-1">
                  <PhoneIcon className="w-3.5 h-3.5 text-emerald-600" />
                  Teléfono / WhatsApp:
                </label>
                <input
                  type="text"
                  name="pacienteTelefono"
                  placeholder="Ej: 5512345678"
                  value={formData.pacienteTelefono}
                  onChange={handleChange}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono font-medium text-slate-800"
                />
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Para envío automático de resultados
                </span>
              </div>
            </div>

            {/* Fila secundaria si desean editar o afinar el nombre manualmente */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
              <div className="sm:col-span-12">
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  Nombre a mostrar en el Informe de Resultados:
                </label>
                <input
                  type="text"
                  name="pacienteNombre"
                  placeholder="Nombre completo del paciente"
                  value={formData.pacienteNombre}
                  onChange={handleChange}
                  className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none font-bold text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Selector de Estudio si la orden tiene múltiples análisis */}
          {estudiosDeLaOrden.length > 1 && (
            <div className="pt-2 border-t border-indigo-100/70">
              <span className="text-[11px] font-bold text-indigo-900 block mb-1.5">
                Esta orden contiene {estudiosDeLaOrden.length} estudios. Selecciona cuál configurar:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {estudiosDeLaOrden.map((est, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleCambiarSubEstudio(idx)}
                    className={`text-xs px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      estudioActivoIndex === idx
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50'
                    }`}
                  >
                    <span>🔬 {est.estudio || est.servicio || `Estudio #${idx+1}`}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        
        {/* 🔬 SECCIÓN 2: Datos del Estudio y Analizador */}
        <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-2xl flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <TagIcon className="w-4 h-4 text-indigo-600" />
              <span>2. Datos del Estudio Clínico (Autocompletado de la Orden)</span>
            </div>
            <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline">
              Equipos LIS / Analizadores Automatizados
            </span>
          </div>

          {/* ⚡ Selector Rápido de Plantilla LIS */}
          <div className="bg-gradient-to-r from-indigo-50/90 via-sky-50/60 to-slate-50 border border-indigo-200/90 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/10 flex items-center justify-center shrink-0">
                <SparklesIcon className="w-4.5 h-4.5 text-indigo-600" />
              </div>
              <div>
                <span className="text-xs font-black text-indigo-950 block">
                  ⚡ Plantilla de Estudio Predefinida (Autocompletado LIS)
                </span>
                <span className="text-[11px] text-indigo-700/90 block">
                  Selecciona para autollenar Código LIS, Área, Muestra y todos los Analitos con sus rangos:
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={PLANTILLAS_MAESTRAS[formData.codigoEstudio] ? formData.codigoEstudio : ''}
                onChange={(e) => handleAplicarPlantillaManual(e.target.value)}
                className="text-xs font-bold text-slate-800 bg-white border border-indigo-300 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-xs cursor-pointer min-w-[260px]"
              >
                <option value="" disabled>-- Elegir Plantilla Clínica --</option>
                <option value="EGO">🟡 Examen General de Orina (EGO - 12 analitos)</option>
                <option value="BH">🩸 Biometría Hemática Completa (BH - 15 analitos)</option>
                <option value="QS6">🧪 Química Sanguínea (QS6 - 7 analitos)</option>
                <option value="GLU">🍬 Glucosa Sérica (GLU)</option>
                <option value="COL">💧 Perfil Lipídico Completo (COL - 6 analitos)</option>
                <option value="PFH">🧬 Pruebas de Función Hepática (PFH - 11 analitos)</option>
                <option value="TP">⏱️ Tiempos de Coagulación (TP / TTPa)</option>
                <option value="TSH">🦋 Perfil Tiroideo (TSH / T3 / T4)</option>
                <option value="HBA1C">🩸 Hemoglobina Glicosilada (HbA1c)</option>
                <option value="ELEC">⚡ Electrolitos Séricos (ELEC - 6 analitos)</option>
                <option value="CREA">🩺 Perfil Renal / Creatinina (4 analitos)</option>
                <option value="HCG">👶 Prueba de Embarazo (Beta hCG)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Código LIS / Analizador <span className="text-rose-500">*</span>
                </label>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                  Clave ASTM/HL7
                </span>
              </div>
              <input
                type="text"
                name="codigoEstudio"
                placeholder="Ej: EGO, BH, GLU, QS6"
                value={formData.codigoEstudio}
                onChange={handleChange}
                className="w-full uppercase font-mono font-bold text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-500 font-medium block mt-1">
                Clave corta que reconoce el analizador físico (ej: EGO, BH, QS6).
              </span>
              {errores.codigoEstudio && (
                <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errores.codigoEstudio}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Nombre del Análisis Clínico <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="nombreAnalisis"
                placeholder="Ej: Examen General de Orina (EGO)"
                value={formData.nombreAnalisis}
                onChange={handleChange}
                className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-bold text-slate-800"
              />
              <span className="text-[10px] text-slate-500 font-medium block mt-1">
                Nombre médico formal que aparecerá en el reporte de resultados del paciente.
              </span>
              {errores.nombreAnalisis && (
                <p className="text-[11px] text-rose-600 mt-1 font-semibold">{errores.nombreAnalisis}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Área de Laboratorio:
              </label>
              <select
                name="area"
                value={formData.area}
                onChange={handleChange}
                className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium cursor-pointer"
              >
                {AREAS_LABORATORIO.map(area => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Tipo de Muestra Biológica:
              </label>
              <select
                name="tipoMuestra"
                value={formData.tipoMuestra}
                onChange={handleChange}
                className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium cursor-pointer"
              >
                {TIPOS_MUESTRA.map(tm => (
                  <option key={tm} value={tm}>{tm}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 🧪 SECCIÓN 3: Parámetros / Analitos a Medir */}
        <div className="p-4 bg-white border border-slate-200/80 rounded-2xl flex flex-col gap-3 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <AdjustmentsHorizontalIcon className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                3. Analitos y Valores de Referencia
              </span>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {formData.parametros.length} parámetros LIS
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModoEdicionAvanzada(prev => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer shadow-2xs ${
                  modoEdicionAvanzada
                    ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                }`}
                title={modoEdicionAvanzada ? 'Ocultar campos editables y volver a la vista compacta' : 'Modificar valores de referencia o unidades'}
              >
                {modoEdicionAvanzada ? (
                  <>
                    <EyeIcon className="w-3.5 h-3.5" />
                    <span>Modo Resumen Rápido</span>
                  </>
                ) : (
                  <>
                    <PencilSquareIcon className="w-3.5 h-3.5" />
                    <span>✏️ Editar / Calibrar Rangos</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleAgregarParametro();
                  setModoEdicionAvanzada(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold transition-all shadow-2xs"
              >
                <PlusIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span>+ Agregar Analito</span>
              </button>
            </div>
          </div>

          {/* VISTA 1: Modo Resumen Rápido de Analitos (Por Defecto) */}
          {!modoEdicionAvanzada && (
            <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
                  Perfil clínico precargado listo para transmisión a analizadores:
                </span>
                <span className="text-[10px] text-slate-400">
                  Usa «✏️ Editar / Calibrar Rangos» si deseas ajustar un valor
                </span>
              </div>

              {formData.parametros.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400">
                  No hay analitos configurados. Selecciona una plantilla arriba o agrega uno nuevo.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto custom-scrollbar p-1">
                  {formData.parametros.map((param, index) => {
                    const rangoStr = param.valorReferenciaTexto 
                      || (param.valorReferenciaMin !== '' && param.valorReferenciaMax !== '' 
                          ? `${param.valorReferenciaMin} - ${param.valorReferenciaMax}` 
                          : 'Normal');
                    return (
                      <div 
                        key={index}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-lg shadow-2xs text-[11px]"
                      >
                        <span className="font-bold text-slate-800">{param.nombre || `Analito #${index+1}`}</span>
                        {param.unidad && (
                          <span className="text-slate-500 font-mono text-[10px]">({param.unidad})</span>
                        )}
                        <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-mono font-bold text-[10px] border border-emerald-100">
                          {rangoStr}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* VISTA 2: Modo Edición Detallada (Inputs editables) */}
          {modoEdicionAvanzada && (
            <div>
              <p className="text-xs text-slate-500 mb-2">
                Edita los valores de referencia o agrega nuevos analitos que serán medidos por el analizador:
              </p>

              {formData.parametros.length === 0 ? (
                <div className="p-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                  <BeakerIcon className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-600">No hay analitos configurados para este estudio</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Haz clic en «+ Agregar Analito» o selecciona una orden arriba.</p>
                </div>
              ) : (
                <div className="max-h-56 overflow-y-auto custom-scrollbar space-y-2 pr-1">
                  {formData.parametros.map((param, index) => (
                    <div 
                      key={index}
                      className="p-2.5 bg-slate-50/70 border border-slate-200/80 rounded-xl grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition-colors"
                    >
                      <div className="col-span-12 sm:col-span-4">
                        <input
                          type="text"
                          placeholder="Analito (ej. Glucosa Sérica)"
                          value={param.nombre}
                          onChange={(e) => handleParametroChange(index, 'nombre', e.target.value)}
                          className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none font-bold text-slate-700"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="text"
                          placeholder="Unidad (mg/dL)"
                          value={param.unidad}
                          onChange={(e) => handleParametroChange(index, 'unidad', e.target.value)}
                          className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono text-slate-600 text-center"
                        />
                      </div>

                      <div className="col-span-3 sm:col-span-2">
                        <input
                          type="number"
                          step="any"
                          placeholder="Mínimo (70)"
                          value={param.valorReferenciaMin ?? ''}
                          onChange={(e) => handleParametroChange(index, 'valorReferenciaMin', e.target.value)}
                          className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none text-center"
                        />
                      </div>

                      <div className="col-span-3 sm:col-span-2">
                        <input
                          type="number"
                          step="any"
                          placeholder="Máximo (100)"
                          value={param.valorReferenciaMax ?? ''}
                          onChange={(e) => handleParametroChange(index, 'valorReferenciaMax', e.target.value)}
                          className="w-full text-xs p-1.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none text-center"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleEliminarParametro(index)}
                          title="Eliminar analito"
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

      </form>
    </UI.ModalGeneral>
  );
}
