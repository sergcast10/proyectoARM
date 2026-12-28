// components/CotizacionModal.jsx
import CustomSelect from '@/components/ui/CustomSelect';
import { UI } from '@/components/ui/UI';
import ModalTabla from '@/components/ui/ModalTabla';
import ClienteModal from '@/components/ClienteModal';
import PacienteModal from '@/components/PacienteModal';
import { useCotizacionModal } from '@/hooks/useCotizacionModal';
import { UIClasses } from '@/styles/UIClasses';
import { PlusCircleIcon, PlusIcon } from '@heroicons/react/24/solid';
import { UserPlusIcon, BuildingOfficeIcon, LockClosedIcon, CheckBadgeIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { cambiarValidacionCotizacion } from '@/api/cotizaciones';

export default function CotizacionModal({ isOpen, onClose, cotizacion = null }) {
  // Detección de estado de bloqueo (validada o facturada)
  const estaBloqueada = Boolean(cotizacion?.validada || cotizacion?.facturada);

  // UI section toggles
  const [mostrarCliente, setMostrarCliente] = useState(true);
  const [mostrarMedico, setMostrarMedico] = useState(true);
  const [mostrarServicios, setMostrarServicios] = useState(true);

  // Estados para modales emergentes de captura rápida de Cliente y Paciente
  const [isNuevoClienteModalOpen, setIsNuevoClienteModalOpen] = useState(false);
  const [isNuevoPacienteModalOpen, setIsNuevoPacienteModalOpen] = useState(false);

  // Hook principal de lógica de cotización
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    errors,
    clientes,
    pacientesCliente,
    medicos,
    servicios,
    serviciosAgregados,
    filaEditando,
    filaTemporal,
    medicoId,
    modoCapturaActual,
    servicioId,
    pacientesSeleccionados,
    cantidad,
    ivaPorcentaje,
    filtrarPorIva,
    setFiltrarPorIva,
    subtotal,
    iva,
    total,
    onChangeHandlers,
    agregarServicio,
    eliminarServicio,
    iniciarEdicion,
    actualizarCampoFila,
    guardarEdicion,
    cancelarEdicion,
    recargarClientes,
    recargarPacientes,
    onSubmit
  } = useCotizacionModal({ isOpen, onClose, cotizacion });

  // Campos dinámicos Cliente
  const camposCliente = modoCapturaActual === 'paciente'
    ? ['modoCaptura', 'cliente', 'paciente']
    : ['modoCaptura', 'cliente', 'cantidad'];

  // Columnas dinámicas tabla
  const columnasTabla = [
    { key: 'medico', label: 'MÉDICO', tipo: 'select', opciones: medicos.map(m => ({ nombre: m.nombre })) },
    { key: 'servicio', label: 'SERVICIO', tipo: 'select', opciones: servicios.map(s => ({ nombre: s.nombre })) },
    { key: 'precioUnitario', label: 'PRECIO UNITARIO', tipo: 'number' },
    ...(modoCapturaActual === 'paciente'
      ? [{ key: 'paciente', label: 'PACIENTE', tipo: 'select', opciones: pacientesCliente.map(p => ({ nombre: p.nombre })) }]
      : [{ key: 'cantidad', label: 'CANTIDAD', tipo: 'number' }]),
    { key: 'total', label: 'TOTAL', tipo: 'number' }
  ];

  // Footer fijo
  const footer = (
    <div className="flex flex-col md:flex-row justify-between items-center gap-6 w-full">
      <div className="flex flex-wrap gap-x-8 gap-y-2 items-center">
        <div className="flex flex-col">
          <span className={UIClasses.text.monospaceTiny}>Subtotal</span>
          <span className="text-sm font-bold text-slate-600">${subtotal.toFixed(2)}</span>
        </div>
        <div className="flex flex-col">
          <span className={UIClasses.text.monospaceTiny}>IVA ({ivaPorcentaje}%)</span>
          <span className="text-sm font-bold text-slate-600">${iva.toFixed(2)}</span>
        </div>
        <div className="flex flex-col bg-indigo-50 px-4 py-1 rounded-xl border border-indigo-100">
          <span className={UIClasses.text.monospaceTiny + " text-indigo-400"}>Total Cotización</span>
          <span className="text-xl font-black text-indigo-600">${total.toFixed(2)}</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <UI.Btn type="button" onClick={onClose} variant="secondary">
          {estaBloqueada ? 'Cerrar' : 'Cancelar'}
        </UI.Btn>

        {!estaBloqueada && cotizacion?._id && (
          <UI.Btn 
            type="button" 
            variant="success"
            className="flex items-center gap-1.5"
            onClick={async () => {
              const confirm = await Swal.fire({
                title: '¿Validar cotización?',
                html: `¿Deseas <b>validar y proteger</b> esta cotización?<br><br><span class="text-xs text-slate-500">Una vez validada, quedará <b>bloqueada contra modificaciones</b> para proceder a facturación o contratación formal.</span>`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#4f46e5',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Sí, validar y proteger',
                cancelButtonText: 'Cancelar'
              });

              if (confirm.isConfirmed) {
                try {
                  await cambiarValidacionCotizacion(cotizacion._id, true);
                  toast.success('Cotización validada con éxito. Ya no podrá modificarse.');
                  onClose();
                } catch (e) {
                  toast.error(e.response?.data?.message || 'Error al validar cotización');
                }
              }
            }}
            title="Validar y bloquear modificaciones"
          >
            <CheckBadgeIcon className="w-4 h-4" />
            Validar Cotización
          </UI.Btn>
        )}

        {estaBloqueada ? (
          <UI.Btn type="button" disabled variant="secondary" className="opacity-70 cursor-not-allowed flex items-center gap-1.5 bg-slate-100 text-slate-500 border border-slate-300">
            <LockClosedIcon className="w-4 h-4 text-amber-600" />
            Cotización Validada (Protegida)
          </UI.Btn>
        ) : (
          <UI.Btn type="submit" form="formCotizacion" variant="primary">
            {cotizacion ? 'Actualizar Cotización' : 'Generar Cotización'}
          </UI.Btn>
        )}
      </div>
    </div>
  );

  return (
    <UI.ModalGeneral 
      titulo={estaBloqueada ? 'Ver Cotización (Validada / Bloqueada)' : (cotizacion ? 'Editar Cotización' : 'Nueva Cotización')} 
      mostrar={isOpen} 
      onClose={onClose} 
      footer={footer}
      onSubmit={estaBloqueada ? (e) => e?.preventDefault?.() : handleSubmit(onSubmit)} 
      formId="formCotizacion" 
      useForm={!estaBloqueada}
    >
      <div className={UIClasses.layout.pageContainer}>
        {/* Banner de bloqueo si está validada o facturada */}
        {estaBloqueada && (
          <div className="flex items-center gap-3.5 p-4 bg-gradient-to-r from-amber-50 to-amber-100/60 border border-amber-300 rounded-2xl text-amber-900 shadow-sm">
            <div className="p-2.5 bg-white rounded-xl text-amber-700 shadow-sm border border-amber-200 shrink-0">
              <LockClosedIcon className="w-6 h-6 text-amber-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">
                  Cotización {cotizacion?.facturada ? 'Facturada' : 'Validada Oficialmente'}
                </h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-200 text-amber-800">
                  Bloqueada contra cambios
                </span>
              </div>
              <p className="text-xs text-amber-800/90 mt-0.5">
                Esta cotización ya fue validada para su procesamiento fiscal o contractual. No puede ser modificada.
              </p>
            </div>
            {cotizacion?.fechaValidacion && (
              <div className="text-right shrink-0">
                <span className="text-[10px] font-bold text-amber-700 block uppercase">Validada el:</span>
                <span className="text-xs font-mono font-black text-amber-900 bg-white/90 px-2 py-0.5 rounded-lg border border-amber-200">
                  {new Date(cotizacion.fechaValidacion).toLocaleDateString('es-MX')}
                </span>
              </div>
            )}
          </div>
        )}
        {/* Barra de creación rápida: Cliente / Paciente sin salir */}
        {!estaBloqueada && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-indigo-50/70 via-slate-50 to-emerald-50/70 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
              <div>
                <p className="text-xs font-bold text-slate-800 tracking-tight">Captura Rápida Directa</p>
                <p className="text-[11px] text-slate-500">Registra un nuevo cliente o paciente sin salir de esta cotización</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsNuevoClienteModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-white hover:bg-indigo-50 active:scale-95 rounded-xl border border-indigo-200 transition-all shadow-sm"
                title="Dar de alta un nuevo cliente fiscal o comercial"
              >
                <BuildingOfficeIcon className="w-4 h-4 text-indigo-600" />
                + Nuevo Cliente
              </button>
              <button
                type="button"
                onClick={() => setIsNuevoPacienteModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-700 bg-white hover:bg-emerald-50 active:scale-95 rounded-xl border border-emerald-200 transition-all shadow-sm"
                title="Dar de alta un nuevo paciente / expediente"
              >
                <UserPlusIcon className="w-4 h-4 text-emerald-600" />
                + Nuevo Paciente
              </button>
            </div>
          </div>
        )}

        {/* Datos del Cliente */}
        <UI.ModalSeleccionado 
          titulo="Datos del Cliente" 
          campos={camposCliente} 
          mostrar={mostrarCliente} 
          setMostrar={setMostrarCliente} 
          register={register} 
          setValue={setValue}
          errors={errors} 
          watch={watch}
          readOnlyFields={estaBloqueada ? camposCliente : []}
          tiposCampo={{ modoCaptura: 'radio', cliente: 'select', paciente: 'select', cantidad: 'number'}}
          labels={{ modoCaptura: 'Modo Captura', cliente: 'Cliente (Opcional)', paciente: 'Seleccionar Paciente(s)', cantidad: 'Cantidad' }}
          selects={{
            modoCaptura: [
              { id: 'cantidad', nombre: 'Por Cantidad' },
              { id: 'paciente', nombre: 'Por Paciente' }
            ],
            cliente: [{ id: '', nombre: 'Sin Cliente (Público General)' }, ...clientes.map(c => ({ id: String(c._id), nombre: c.nombre }))],
            paciente: pacientesCliente.map(p => ({ id: String(p._id), nombre: p.nombre }))
          }}
          onChangeHandlers={onChangeHandlers}
        />

        {/* Datos del Médico */}
        <UI.ModalSeleccionado 
          titulo="Datos del Médico" 
          campos={['medico']} 
          mostrar={mostrarMedico}
          setMostrar={setMostrarMedico} 
          register={register} 
          setValue={setValue}
          errors={errors} 
          watch={watch}
          readOnlyFields={estaBloqueada ? ['medico'] : []}
          tiposCampo={{ medico: 'select' }}
          labels={{ medico: 'Médico' }}
          selects={{
            medico: medicos.map(m => ({ id: String(m._id), nombre: `${m.nombre} - ${m.especialidad}` }))
          }}
          onChangeHandlers={onChangeHandlers}
        />

        {/* Sección para agregar servicio (Solo si no está validada/bloqueada) */}
        {!estaBloqueada && (
          <div className={UIClasses.utils.cardWhite}>
            <div className={UIClasses.modals.sectionHeader} onClick={() => setMostrarServicios(!mostrarServicios)}>
              <h3 className={UIClasses.modals.sectionTitle}>Agregar Servicio</h3>
              <div className={UIClasses.modals.selection.toggle}>
                {mostrarServicios ? '▾' : '▸'}
              </div>
            </div>

            {mostrarServicios && (
              <div className="space-y-6 mt-4">
                {/* Selector de IVA y Filtro */}
                <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">Tasa de IVA para Cotización</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-700">
                          {ivaPorcentaje}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {filtrarPorIva 
                          ? 'Mostrando únicamente servicios registrados con esta tasa de IVA.' 
                          : 'Catálogo completo habilitado (aplica el IVA seleccionado a los cálculos).'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {/* Botón switch para activar/desactivar filtro de catálogo */}
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-sm text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={filtrarPorIva} 
                        onChange={(e) => setFiltrarPorIva(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                      />
                      <span>Filtrar servicios por este IVA</span>
                    </label>

                    {/* Selector de tasas */}
                    <div className="inline-flex p-1 bg-slate-200/70 rounded-xl gap-1">
                      {[
                        { valor: 16, label: '16%' },
                        { valor: 8, label: '8%' },
                        { valor: 7, label: '7%' },
                        { valor: 0, label: '0%' }
                      ].map(tasa => {
                        const activo = Number(ivaPorcentaje) === tasa.valor;
                        return (
                          <button
                            key={tasa.valor}
                            type="button"
                            onClick={() => onChangeHandlers.ivaPorcentaje(tasa.valor)}
                            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                              activo
                                ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/50'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                            }`}
                            title={`Seleccionar IVA ${tasa.valor}%`}
                          >
                            {tasa.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <CustomSelect
                    label={filtrarPorIva ? `Servicio (Filtrado con IVA ${ivaPorcentaje}%)` : 'Servicio (Catálogo general)'}
                    value={watch('servicio') || ''}
                    onChange={onChangeHandlers.servicio}
                    options={servicios.map(s => ({ value: s._id, label: `${s.nombre} — $${Number(s.precio).toFixed(2)}` }))}
                    error={errors.servicio?.message}
                  />

                  {modoCapturaActual === 'paciente' && pacientesSeleccionados.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <label className={UIClasses.forms.label}>
                        Pacientes seleccionados ({pacientesSeleccionados.length})
                      </label>
                      <div className="flex flex-wrap gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-100 max-h-32 overflow-y-auto">
                        {pacientesSeleccionados.map(pacienteId => {
                          const paciente = pacientesCliente.find(p => String(p._id) === String(pacienteId));
                          return paciente ? (
                            <span key={pacienteId} className={UIClasses.text.badgeMono + " bg-white border-slate-200 text-slate-600"}>
                              {paciente.nombre}
                            </span>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {servicioId && (
                  <div className={UIClasses.utils.highlightCard + " !mb-0"}>
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="text-sm font-black text-indigo-600 uppercase">
                          {servicios.find(s => String(s._id) === servicioId)?.nombre}
                        </span>
                        <p className="text-xs text-slate-500 font-medium">
                          Precio: ${Number(servicios.find(s => String(s._id) === servicioId)?.precio || 0).toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={UIClasses.text.description}>
                          {modoCapturaActual === 'cantidad' ? `Cantidad: ${cantidad}` : `${pacientesSeleccionados.length} paciente(s)`}
                        </p>
                        <p className={UIClasses.text.title}>
                          Total: ${(
                            (Number(servicios.find(s => String(s._id) === servicioId)?.precio || 0) * 
                            (modoCapturaActual === 'paciente' ? pacientesSeleccionados.length : cantidad))
                          ).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={agregarServicio}
                    disabled={!servicioId || !medicoId}
                    className={UIClasses.buttons.primary}
                  >
                    <PlusIcon className="w-5 h-5 mr-2" />
                    Agregar a la tabla
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tabla de servicios agregados */}
        <div className={UIClasses.utils.cardWhite + " !p-0 overflow-hidden"}>
          <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
            <h3 className={UIClasses.modals.sectionTitle}>
              Servicios Agregados ({serviciosAgregados.length})
            </h3>
          </div>

          <ModalTabla 
            columnas={columnasTabla} 
            datos={serviciosAgregados} 
            filaEditando={filaEditando}
            filaTemporal={filaTemporal} 
            actualizarCampoFila={actualizarCampoFila} 
            guardarEdicionFila={guardarEdicion}
            cancelarEdicionFila={cancelarEdicion} 
            onEliminar={eliminarServicio}
            handleEditarFila={iniciarEdicion}
            mostrarAcciones={!estaBloqueada}
            formateadores={{
              precioUnitario: valor => `$${Number(valor).toFixed(2)}`,
              total: valor => `$${Number(valor).toFixed(2)}`
            }}
          />

          {serviciosAgregados.length === 0 && (
            <div className={UIClasses.utils.flexCol + " items-center justify-center py-12 text-center"}>
              <PlusCircleIcon className="w-12 h-12 text-slate-200 mb-2" />
              <p className={UIClasses.text.sectionTitle}>Sin servicios</p>
              <p className={UIClasses.text.monoTinyMuted}>Usa el formulario superior para añadir conceptos</p>
            </div>
          )}
        </div>
      </div>

      {/* Modales emergentes para captura rápida de Cliente y Paciente */}
      {isNuevoClienteModalOpen && (
        <ClienteModal
          isOpen={isNuevoClienteModalOpen}
          onClose={() => setIsNuevoClienteModalOpen(false)}
          onGuardadoExitoso={async (nuevoCliente) => {
            if (nuevoCliente?._id) {
              await recargarClientes(nuevoCliente._id);
              toast.success(`Cliente "${nuevoCliente.nombre}" registrado y seleccionado`);
            } else {
              await recargarClientes();
            }
            setIsNuevoClienteModalOpen(false);
          }}
        />
      )}

      {isNuevoPacienteModalOpen && (
        <PacienteModal
          isOpen={isNuevoPacienteModalOpen}
          onClose={() => setIsNuevoPacienteModalOpen(false)}
          onGuardadoExitoso={async (nuevoPaciente) => {
            if (nuevoPaciente?._id) {
              await recargarPacientes(nuevoPaciente._id);
              const nombreCompleto = `${nuevoPaciente.nombre} ${nuevoPaciente.apellidoPaterno || ''}`.trim();
              toast.success(`Paciente "${nombreCompleto}" registrado y seleccionado`);
            } else {
              await recargarPacientes();
            }
            setIsNuevoPacienteModalOpen(false);
          }}
        />
      )}
    </UI.ModalGeneral>
  );
}
