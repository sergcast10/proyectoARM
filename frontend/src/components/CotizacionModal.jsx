// components/CotizacionModal.jsx
import { listaClientes } from "@/api/clientes";
import { obtenerConfiguracion } from '@/api/configuracion';
import { actualizarCotizacion, crearCotizacion, listarPacientesPorCliente } from "@/api/cotizaciones";
import { listarMedicos } from '@/api/medicos';
import { filtrarServiciosOrdenados } from '@/api/ordenes';
import ModalGeneral from '@/functions/ModalGeneral';
import ModalSeleccionado from '@/functions/ModalSeleccionado';
import ModalTabla from '@/functions/ModalTabla';
import CustomSelect from '@/components/ui/CustomSelect';
import { PlusCircleIcon, PlusIcon } from '@heroicons/react/24/solid';
import { useEffect, useRef, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { UIClasses } from '../../src/styles/UIClasses';

export default function CotizacionModal({ isOpen, onClose, cotizacion = null }) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: cotizacion || {
      fecha: new Date().toISOString().split('T')[0],
      cliente: '',
      medico: '',
      servicio: '',
      cantidad: 1,
      observaciones: '',
      modoCaptura: 'cantidad',
      paciente: []
    }
  });

  // UI toggles
  const [mostrarCliente, setMostrarCliente] = useState(true);
  const [mostrarMedico, setMostrarMedico] = useState(true);
  const [mostrarServicios, setMostrarServicios] = useState(true);

  // Data states
  const [clientes, setClientes] = useState([]);
  const [pacientesCliente, setPacientesCliente] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [configuracion, setConfiguracion] = useState(null);

  // Table states
  const [serviciosAgregados, setServiciosAgregados] = useState([]);
  const [filaEditando, setFilaEditando] = useState(null);
  const [filaTemporal, setFilaTemporal] = useState({});

  // Watchers
  const clienteId = watch('cliente');
  const medicoId = watch('medico');
  const modoCapturaActual = watch('modoCaptura');
  const servicioId = watch('servicio');
  const pacientesSeleccionados = watch('paciente') || [];
  const cantidad = watch('cantidad');

  // Abort controllers
  const pacientesAbortRef = useRef(null);
  const serviciosAbortRef = useRef(null);
  const estaCargandoEdicion = useRef(false);

  // Efecto para inicializar el formulario al editar
  useEffect(() => {
    if (isOpen && cotizacion && clientes.length > 0 && medicos.length > 0) {
      estaCargandoEdicion.current = true;
      
      const clientIdResolve = clientes.find(c => c.nombre === cotizacion.clientNombre || c.nombre === cotizacion.cliente)?._id;
      const medicoIdResolve = medicos.find(m => m.nombre === cotizacion.medico)?._id;
      
      reset({
        ...cotizacion,
        cliente: clientIdResolve ? String(clientIdResolve) : cotizacion.cliente,
        medico: medicoIdResolve ? String(medicoIdResolve) : cotizacion.medico,
        fecha: cotizacion.fechaCotizacion ? new Date(cotizacion.fechaCotizacion).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      });

      const productosExistentes = cotizacion.productos || cotizacion.servicios || [];
      const serviciosMapeados = productosExistentes.map((p, index) => ({
        id: p._id || `edit-${Date.now()}-${index}`,
        medico: p.medico,
        servicio: p.servicio,
        precioUnitario: p.precioUnitario || p.precio || 0,
        paciente: p.paciente || '',
        cantidad: p.cantidad || 1,
        total: p.total || 0
      }));
      setServiciosAgregados(serviciosMapeados);
      
      setTimeout(() => {
        estaCargandoEdicion.current = false;
      }, 100);
    } else if (isOpen) {
      reset({
        fecha: new Date().toISOString().split('T')[0],
        cliente: '',
        medico: '',
        servicio: '',
        cantidad: 1,
        observaciones: '',
        modoCaptura: 'cantidad',
        paciente: []
      });
      setServiciosAgregados([]);
      estaCargandoEdicion.current = false;
    }
  }, [isOpen, cotizacion, reset, clientes, medicos]);

  // Cargar clientes
  useEffect(() => {
    (async () => {
      try {
        const { data } = await listaClientes();
        setClientes(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error cargando clientes:', error);
        setClientes([]);
      }
    })();
  }, []);

  // Cargar médicos
  useEffect(() => {
    (async () => {
      try {
        const { data } = await listarMedicos();
        setMedicos(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error cargando médicos:', error);
        setMedicos([]);
      }
    })();
  }, []);

  // Actualizar pacientes cuando cambia cliente
  useEffect(() => {
    if (!estaCargandoEdicion.current) {
      setPacientesCliente([]);
      setValue('paciente', []);       
      setValue('servicio', '');       
      setServicios([]);
    }

    if (!clienteId) {
      if (modoCapturaActual === 'cantidad' && !estaCargandoEdicion.current) setValue('cantidad', 1);
      return;
    }

    if (pacientesAbortRef.current) pacientesAbortRef.current.abort();
    const controller = new AbortController();
    pacientesAbortRef.current = controller;

    (async () => {
      try {
        const { data } = await listarPacientesPorCliente(clienteId, {
          signal: controller.signal
        });
        const lista = Array.isArray(data) ? data : [];
        setPacientesCliente(lista);

        if (!estaCargandoEdicion.current) {
          if (modoCapturaActual === 'paciente') {
            setValue('cantidad', lista.length || 1);
          } else {
            setValue('cantidad', 1);
          }
        }
      } catch (error) {
        if (error?.name !== 'AbortError') {
          console.error('Error cargando pacientes:', error);
          setPacientesCliente([]);
        }
      }
    })();

    return () => controller.abort();
  }, [clienteId, modoCapturaActual, setValue]);

  // Cargar configuración al abrir
  useEffect(() => {
    if (isOpen) {
      (async () => {
        try {
          const res = await obtenerConfiguracion();
          setConfiguracion(res.data);
        } catch (error) {
          console.error('Error cargando configuración:', error);
        }
      })();
    }
  }, [isOpen]);

  // Cargar servicios filtrados
  useEffect(() => {
    const medicoEfectivo = (filaEditando !== null && filaTemporal.medico) 
      ? filaTemporal.medico 
      : medicoId;

    if (!clienteId || !medicoEfectivo) {
      if (!estaCargandoEdicion.current) setServicios([]);
      return;
    }

    if (serviciosAbortRef.current) serviciosAbortRef.current.abort();
    const controller = new AbortController();
    serviciosAbortRef.current = controller;

    (async () => {
      try {
        let nombreCliente = clientes.find(c => String(c._id) === String(clienteId))?.nombre;
        let nombreMedico = medicos.find(m => String(m._id) === String(medicoEfectivo))?.nombre || (typeof medicoEfectivo === 'string' ? medicoEfectivo : null);

        if (!nombreCliente && cotizacion && String(cotizacion.cliente) === String(clienteId)) nombreCliente = cotizacion.cliente;
        if (!nombreMedico && cotizacion && cotizacion.medico === medicoEfectivo) nombreMedico = cotizacion.medico;

        if (!nombreCliente || !nombreMedico) {
          console.log('⏳ Esperando datos para filtrar servicios...', { nombreCliente, nombreMedico });
          return;
        }

        const { data } = await filtrarServiciosOrdenados(
          { cliente: nombreCliente, medico: nombreMedico }, 
          { signal: controller.signal }
        );

        setServicios(Array.isArray(data) ? data : []);
      } catch (error) {
        if (error?.name !== 'AbortError') {
          console.error('Error cargando servicios:', error);
          setServicios([]);
        }
      }
    })();

    return () => controller.abort();
  }, [clienteId, medicoId, filaEditando, filaTemporal.medico, clientes, medicos, cotizacion]);

  // Handlers
  const onChangeHandlers = {
    modoCaptura: (valor) => {
      setValue('modoCaptura', valor);
      if (valor === 'paciente') {
        const pacientesSeleccionadosCount = (watch('paciente') || []).length;
        setValue('cantidad', pacientesSeleccionadosCount > 0 ? pacientesSeleccionadosCount : (pacientesCliente.length || 1));
      } else {
        setValue('cantidad', 1);
      }
    },
    paciente: (valoresSeleccionados) => {
      const seleccion = Array.isArray(valoresSeleccionados) ? valoresSeleccionados : [];
      setValue('paciente', seleccion);
      if (modoCapturaActual === 'paciente') {
        setValue('cantidad', seleccion.length || 1);
      }
    },
    cliente: (valor) => {
      setValue('cliente', String(valor || ''));
    },
    medico: (valor) => {
      setValue('medico', String(valor || ''));
    },
    servicio: (valor) => {
      setValue('servicio', String(valor || ''));
    }
  };

  // Agregar servicio a la tabla
  const agregarServicio = () => {
    const servicioId = String(watch('servicio') || '');
    const cantidadVal = parseFloat(watch('cantidad')) || 1;

    if (!medicoId) {
      alert('Selecciona un médico primero');
      return;
    }
    
    if (!servicioId) {
      alert('Selecciona un servicio');
      return;
    }

    const servicioSeleccionado = servicios.find(s => String(s._id) === servicioId);
    const medicoSeleccionado = medicos.find(m => String(m._id) === String(medicoId));

    if (!servicioSeleccionado) {
      alert('Servicio no encontrado');
      return;
    }

    let nuevoServicio = {};

    if (modoCapturaActual === 'paciente') {
      // Modo paciente: crear un servicio por cada paciente seleccionado
      if (pacientesSeleccionados.length === 0) {
        alert('Selecciona al menos un paciente');
        return;
      }

      pacientesSeleccionados.forEach(pacienteId => {
        const pacienteSeleccionado = pacientesCliente.find(p => String(p._id) === String(pacienteId));
        
        if (pacienteSeleccionado) {
          nuevoServicio = {
            id: `${Date.now()}-${pacienteId}`,
            medico: medicoSeleccionado?.nombre || 'Médico no especificado',
            servicio: servicioSeleccionado.nombre,
            precioUnitario: parseFloat((Number(servicioSeleccionado.precio) || 0).toFixed(2)),
            paciente: pacienteSeleccionado.nombre,
            cantidad: 1,
            total: parseFloat((Number(servicioSeleccionado.precio) || 0).toFixed(2))
          };
          setServiciosAgregados(prev => [...prev, nuevoServicio]);
        }
      });
      
      // Limpiar selección de pacientes después de agregar
      setValue('paciente', []);
    } else {
      // Modo cantidad: agregar un solo servicio con la cantidad especificada
      nuevoServicio = {
        id: Date.now(),
        medico: medicoSeleccionado?.nombre || 'Médico no especificado',
        servicio: servicioSeleccionado.nombre,
        precioUnitario: parseFloat((Number(servicioSeleccionado.precio) || 0).toFixed(2)),
        cantidad: cantidadVal,
        total: parseFloat(((Number(servicioSeleccionado.precio) || 0) * cantidadVal).toFixed(2))
      };
      setServiciosAgregados(prev => [...prev, nuevoServicio]);
    }

    // Limpiar campo de servicio después de agregar
    setValue('servicio', '');
    
    // Resetear cantidad a 1 (o al número de pacientes si es modo paciente)
    if (modoCapturaActual === 'paciente') {
      setValue('cantidad', pacientesCliente.length || 1);
    } else {
      setValue('cantidad', 1);
    }
  };

  const eliminarServicio = (index) => {
    setServiciosAgregados(prev => prev.filter((__, i) => i !== index));
  };

  const iniciarEdicion = (index) => {
    const fila = serviciosAgregados[index];
    setFilaEditando(index);
    setFilaTemporal({ ...fila });
  };

  const actualizarCampoFila = (campo, valor) => {
    setFilaTemporal(prev => {
      const nuevo = { ...prev, [campo]: valor };
      
      if (campo === 'servicio') {
        const servObj = servicios.find(s => s.nombre === valor);
        if (servObj) {
          nuevo.precioUnitario = parseFloat(Number(servObj.precio).toFixed(2)) || 0;
        }
      }

      if (campo === 'precioUnitario' || campo === 'cantidad' || campo === 'servicio') {
        const pU = Number(nuevo.precioUnitario) || 0;
        const cant = Number(nuevo.cantidad) || 1;
        nuevo.total = parseFloat((pU * cant).toFixed(2));
      }

      return nuevo;
    });
  };

  const guardarEdicion = () => {
    if (filaEditando !== null) {
      setServiciosAgregados(prev => {
        const copia = [...prev];
        const pU = Number(filaTemporal.precioUnitario) || 0;
        const cant = Number(filaTemporal.cantidad) || 1;
        copia[filaEditando] = { ...filaTemporal, precioUnitario: pU, cantidad: cant, total: parseFloat((pU * cant).toFixed(2)) };
        return copia;
      });
      cancelarEdicion();
    }
  };

  const cancelarEdicion = () => {
    setFilaEditando(null);
    setFilaTemporal({});
  };

  // Totales optimizados con useMemo
  const { subtotal, iva, total } = useMemo(() => {
    const st = serviciosAgregados.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    const iv = st * 0.16;
    return {
      subtotal: st,
      iva: iv,
      total: st + iv
    };
  }, [serviciosAgregados]);

  // Submit
  const onSubmit = async (data) => {
    const nombreCliente = clientes.find(c => String(c._id) === String(data.cliente))?.nombre || data.cliente;
    const nombreMedico = medicos.find(m => String(m._id) === String(data.medico))?.nombre || data.medico;

    const cotizacionFinal = {
      fechaCotizacion: new Date(data.fecha).toISOString(),
      cliente: nombreCliente,
      medico: nombreMedico,
      modoCaptura: data.modoCaptura,
      productos: serviciosAgregados.map(p => ({
        paciente: p.paciente,
        medico: p.medico,
        servicio: p.servicio,
        precioUnitario: p.precioUnitario,
        cantidad: p.cantidad,
        total: p.total
      })),
      subtotales: subtotal,
      ivaPorcentaje: 16,
      iva: iva,
      total: total,
      observaciones: data.observaciones,
      activo: true
    };

    try {
      if (cotizacion?._id) {
        await actualizarCotizacion(cotizacion._id, cotizacionFinal);
        Swal.fire({ icon: 'success', title: 'Actualizado', text: 'Cotización actualizada correctamente' });
      } else {
        await crearCotizacion(cotizacionFinal);
        Swal.fire({ icon: 'success', title: 'Generado', text: 'Cotización generada correctamente' });
      }
      onClose();
    } catch (error) {
      console.error('Error al guardar cotización:', error);
      Swal.fire({ icon: 'error', title: 'Error', text: error.response?.data?.message || 'No se pudo guardar la cotización' });
    }
  };

  // Campos dinámicos Cliente
  const camposCliente = modoCapturaActual === 'paciente'
      ? ['modoCaptura', 'cliente', 'paciente']
      : ['modoCaptura', 'cliente', 'cantidad'];

  // Columnas dinámicas tabla
  const columnasTabla = [
    { 
      key: 'medico', 
      label: 'MÉDICO', 
      tipo: 'select', 
      opciones: medicos.map(m => ({ nombre: m.nombre })) 
    },
    { 
      key: 'servicio', 
      label: 'SERVICIO', 
      tipo: 'select', 
      opciones: servicios.map(s => ({ nombre: s.nombre })) 
    },
    { key: 'precioUnitario', label: 'PRECIO UNITARIO', tipo: 'number' },
    ...(modoCapturaActual === 'paciente'
      ? [{ 
          key: 'paciente', 
          label: 'PACIENTE', 
          tipo: 'select', 
          opciones: pacientesCliente.map(p => ({ nombre: p.nombre })) 
        }]
      : [{ key: 'cantidad', label: 'CANTIDAD', tipo: 'number' }]),
    { key: 'total', label: 'TOTAL', tipo: 'number' }
  ];

  // Footer fjo optimizado
  const footer = (
    <div className="flex flex-col md:flex-row justify-between items-center gap-6 w-full">
      <div className="flex flex-wrap gap-x-8 gap-y-2 items-center">
        <div className="flex flex-col">
          <span className={UIClasses.text.monospaceTiny}>Subtotal</span>
          <span className="text-sm font-bold text-slate-600">${subtotal.toFixed(2)}</span>
        </div>
        <div className="flex flex-col">
          <span className={UIClasses.text.monospaceTiny}>IVA (16%)</span>
          <span className="text-sm font-bold text-slate-600">${iva.toFixed(2)}</span>
        </div>
        <div className="flex flex-col bg-indigo-50 px-4 py-1 rounded-xl border border-indigo-100">
          <span className={UIClasses.text.monospaceTiny + " text-indigo-400"}>Total Cotización</span>
          <span className="text-xl font-black text-indigo-600">${total.toFixed(2)}</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className={UIClasses.buttons.secondary}>
          Cancelar
        </button>
        <button type="submit" form="formCotizacion" className={UIClasses.buttons.primary}>
          {cotizacion ? 'Actualizar Cotización' : 'Generar Cotización'}
        </button>
      </div>
    </div>
  );

  return (
    <ModalGeneral 
      titulo={cotizacion ? 'Editar Cotización' : 'Nueva Cotización'} 
      mostrar={isOpen} 
      onClose={onClose} 
      footer={footer}
      onSubmit={handleSubmit(onSubmit)} 
      formId="formCotizacion" 
      useForm={true}
    >
      <div className={UIClasses.layout.pageContainer}>
        {/* Datos del Cliente */}
        <ModalSeleccionado titulo="Datos del Cliente" campos={camposCliente} mostrar={mostrarCliente} 
          setMostrar={setMostrarCliente} register={register} errors={errors} watch={watch}
          tiposCampo={{ modoCaptura: 'radio', cliente: 'select', paciente: 'select', cantidad: 'number'}}
          selects={{
            modoCaptura: [
              { id: 'cantidad', nombre: 'Por Cantidad' },
              { id: 'paciente', nombre: 'Por Paciente' }
            ],
            cliente: clientes.map(c => ({ id: String(c._id), nombre: c.nombre })),
            paciente: pacientesCliente.map(p => ({ id: String(p._id), nombre: p.nombre }))
          }}
          onChangeHandlers={onChangeHandlers}
        />

        {/* Datos del Médico */}
        <ModalSeleccionado titulo="Datos del Médico" campos={['medico']} mostrar={mostrarMedico}
          setMostrar={setMostrarMedico} register={register} errors={errors} watch={watch}
          tiposCampo={{ medico: 'select' }}
          selects={{
            medico: medicos.map(m => ({ id: String(m._id), nombre: `${m.nombre} - ${m.especialidad}` }))
          }}
          onChangeHandlers={onChangeHandlers}
        />

        {/* Sección para agregar servicio (Optimizada) */}
        <div className={UIClasses.utils.cardWhite}>
          <div className={UIClasses.modals.sectionHeader} onClick={() => setMostrarServicios(!mostrarServicios)}>
            <h3 className={UIClasses.modals.sectionTitle}>Agregar Servicio</h3>
            <div className={UIClasses.modals.selection.toggle}>
              {mostrarServicios ? '▾' : '▸'}
            </div>
          </div>

          {mostrarServicios && (
            <div className="space-y-6 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <CustomSelect
                  label="Servicio"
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
                          <span 
                            key={pacienteId} 
                            className={UIClasses.text.badgeMono + " bg-white border-slate-200 text-slate-600"}
                          >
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

        {/* Tabla de servicios agregados (Optimizada) */}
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
            onEliminar={(fila, index) => eliminarServicio(index)}
            handleEditarFila={(fila, index) => iniciarEdicion(index)}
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
    </ModalGeneral>
  );
}




