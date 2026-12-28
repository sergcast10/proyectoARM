import { useState, useEffect, useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Swal from 'sweetalert2';
import { listaClientes } from "@/api/clientes";
import { listarMedicos } from '@/api/medicos';
import { listaPacientes } from '@/api/paciente';
import { listarPacientesPorCliente, crearCotizacion, actualizarCotizacion } from "@/api/cotizaciones";
import { filtrarServiciosOrdenados } from '@/api/ordenes';

const cotizacionFormSchema = z.object({
  fecha: z.string().min(1, 'La fecha de cotización es obligatoria'),
  cliente: z.string().optional().nullable().default(''),
  medico: z.string().optional().nullable().default(''),
  servicio: z.string().optional().nullable().default(''),
  cantidad: z.union([z.number(), z.string()]).optional().default(1),
  observaciones: z.string().optional().nullable().default(''),
  modoCaptura: z.enum(['cantidad', 'paciente']).default('cantidad'),
  paciente: z.array(z.string()).optional().default([]),
  ivaPorcentaje: z.union([z.number(), z.string()]).default(16)
});

export function useCotizacionModal({ isOpen, onClose, cotizacion = null }) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(cotizacionFormSchema),
    defaultValues: {
      fecha: new Date().toISOString().split('T')[0],
      cliente: '',
      medico: '',
      servicio: '',
      cantidad: 1,
      observaciones: '',
      modoCaptura: 'cantidad',
      paciente: [],
      ivaPorcentaje: 16
    }
  });

  // Data states
  const [clientes, setClientes] = useState([]);
  const [pacientesCliente, setPacientesCliente] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [filtrarPorIva, setFiltrarPorIva] = useState(false);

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
  const ivaPorcentaje = watch('ivaPorcentaje') !== undefined ? Number(watch('ivaPorcentaje')) : 16;

  // Abort controllers
  const pacientesAbortRef = useRef(null);
  const serviciosAbortRef = useRef(null);
  const estaCargandoEdicion = useRef(false);

  // Efecto para inicializar el formulario al abrir o editar
  useEffect(() => {
    if (isOpen && cotizacion && clientes.length > 0 && medicos.length > 0) {
      estaCargandoEdicion.current = true;
      
      const clientIdResolve = clientes.find(c => c.nombre === cotizacion.clientNombre || c.nombre === cotizacion.cliente)?._id;
      const medicoIdResolve = medicos.find(m => m.nombre === cotizacion.medico)?._id;
      
      reset({
        fecha: cotizacion.fechaCotizacion ? new Date(cotizacion.fechaCotizacion).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        cliente: clientIdResolve ? String(clientIdResolve) : (cotizacion.cliente || ''),
        medico: medicoIdResolve ? String(medicoIdResolve) : (cotizacion.medico || ''),
        servicio: '',
        cantidad: 1,
        observaciones: cotizacion.observaciones || '',
        modoCaptura: cotizacion.modoCaptura === 'paciente' ? 'paciente' : 'cantidad',
        paciente: [],
        ivaPorcentaje: cotizacion.ivaPorcentaje !== undefined ? Number(cotizacion.ivaPorcentaje) : 16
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
        paciente: [],
        ivaPorcentaje: 16
      });
      setServiciosAgregados([]);
      estaCargandoEdicion.current = false;
    }
  }, [isOpen, cotizacion, reset, clientes, medicos]);

  // Recargar clientes y opcionalmente autoseleccionar el nuevo
  const recargarClientes = async (nuevoClienteId = null) => {
    try {
      const { data } = await listaClientes();
      const lista = Array.isArray(data) ? data : [];
      setClientes(lista);
      if (nuevoClienteId) {
        setValue('cliente', String(nuevoClienteId));
      }
      return lista;
    } catch (error) {
      console.error('Error recargando clientes:', error);
      return [];
    }
  };

  // Recargar pacientes y opcionalmente autoseleccionar el nuevo
  const recargarPacientes = async (nuevoPacienteId = null) => {
    try {
      let lista = [];
      const idClienteActual = watch('cliente');
      if (idClienteActual && String(idClienteActual).trim() !== '') {
        const { data } = await listarPacientesPorCliente(idClienteActual);
        lista = Array.isArray(data) ? data : [];
      } else {
        const { data } = await listaPacientes();
        lista = Array.isArray(data) ? data : [];
      }
      setPacientesCliente(lista);

      if (nuevoPacienteId) {
        const idStr = String(nuevoPacienteId);
        const actual = watch('paciente') || [];
        const nuevoArr = Array.isArray(actual) 
          ? (actual.includes(idStr) ? actual : [...actual, idStr]) 
          : [idStr];
        setValue('paciente', nuevoArr);
        if (watch('modoCaptura') === 'paciente') {
          setValue('cantidad', nuevoArr.length);
        }
      }
      return lista;
    } catch (error) {
      console.error('Error recargando pacientes:', error);
      return [];
    }
  };

  // Cargar clientes
  useEffect(() => {
    recargarClientes();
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

  // Cargar pacientes (con cliente específico o todos los pacientes generales)
  useEffect(() => {
    if (pacientesAbortRef.current) pacientesAbortRef.current.abort();
    const controller = new AbortController();
    pacientesAbortRef.current = controller;

    (async () => {
      try {
        let lista = [];
        if (clienteId && String(clienteId).trim() !== '') {
          const { data } = await listarPacientesPorCliente(clienteId, { signal: controller.signal });
          lista = Array.isArray(data) ? data : [];
        } else {
          // Si no hay cliente seleccionado, cargar todos los pacientes del catálogo
          const { data } = await listaPacientes();
          lista = Array.isArray(data) ? data : [];
        }

        setPacientesCliente(lista);

        if (!estaCargandoEdicion.current) {
          if (modoCapturaActual === 'paciente') {
            const seleccionados = watch('paciente') || [];
            setValue('cantidad', seleccionados.length > 0 ? seleccionados.length : (lista.length || 1));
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
  }, [clienteId, modoCapturaActual, setValue, isOpen]);

  // Cargar servicios filtrados por médico y opcionalmente por cliente
  useEffect(() => {
    const medicoEfectivo = (filaEditando !== null && filaTemporal.medico) 
      ? filaTemporal.medico 
      : medicoId;

    if (!medicoEfectivo) {
      if (!estaCargandoEdicion.current) setServicios([]);
      return;
    }

    if (serviciosAbortRef.current) serviciosAbortRef.current.abort();
    const controller = new AbortController();
    serviciosAbortRef.current = controller;

    (async () => {
      try {
        let nombreCliente = clientes.find(c => String(c._id) === String(clienteId))?.nombre || '';
        let nombreMedico = medicos.find(m => String(m._id) === String(medicoEfectivo))?.nombre || (typeof medicoEfectivo === 'string' ? medicoEfectivo : null);

        if (!nombreCliente && cotizacion && String(cotizacion.cliente) === String(clienteId)) nombreCliente = cotizacion.cliente;
        if (!nombreMedico && cotizacion && cotizacion.medico === medicoEfectivo) nombreMedico = cotizacion.medico;

        if (!nombreMedico) return;

        const { data } = await filtrarServiciosOrdenados(
          { 
            cliente: nombreCliente, 
            medico: nombreMedico, 
            ...(filtrarPorIva ? { iva: ivaPorcentaje } : {}) 
          }, 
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
  }, [clienteId, medicoId, filaEditando, filaTemporal.medico, clientes, medicos, cotizacion, ivaPorcentaje, filtrarPorIva]);

  const extraerValorPrimitivo = (val) => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'object') {
      if (Array.isArray(val)) return val;
      return val.target?.value ?? val.value ?? val.id ?? '';
    }
    return String(val);
  };

  // Handlers de cambio de campos
  const onChangeHandlers = {
    modoCaptura: (valor) => {
      const v = extraerValorPrimitivo(valor);
      setValue('modoCaptura', v);
      if (v === 'paciente') {
        const pacientesSeleccionadosCount = (watch('paciente') || []).length;
        setValue('cantidad', pacientesSeleccionadosCount > 0 ? pacientesSeleccionadosCount : (pacientesCliente.length || 1));
      } else {
        setValue('cantidad', 1);
      }
    },
    paciente: (valoresSeleccionados) => {
      const seleccion = Array.isArray(valoresSeleccionados) 
        ? valoresSeleccionados.map(extraerValorPrimitivo) 
        : (valoresSeleccionados ? [extraerValorPrimitivo(valoresSeleccionados)] : []);
      setValue('paciente', seleccion);
      if (modoCapturaActual === 'paciente') {
        setValue('cantidad', seleccion.length || 1);
      }
    },
    cliente: (valor) => {
      const v = extraerValorPrimitivo(valor);
      setValue('cliente', v);
    },
    medico: (valor) => {
      const v = extraerValorPrimitivo(valor);
      setValue('medico', v);
    },
    servicio: (valor) => {
      const v = extraerValorPrimitivo(valor);
      setValue('servicio', v);
    },
    ivaPorcentaje: (valor) => {
      const v = Number(extraerValorPrimitivo(valor)) || 0;
      setValue('ivaPorcentaje', v);
      setValue('servicio', ''); // Resetear servicio seleccionado al cambiar de IVA
    }
  };

  // Agregar servicio a la tabla (con consolidación inteligente por paciente y por cantidad)
  const agregarServicio = () => {
    const sId = String(watch('servicio') || '');
    const cantidadVal = parseFloat(watch('cantidad')) || 1;

    if (!medicoId) return Swal.fire({ icon: 'warning', title: 'Atención', text: 'Selecciona un médico primero' });
    if (!sId) return Swal.fire({ icon: 'warning', title: 'Atención', text: 'Selecciona un servicio' });

    const servicioSeleccionado = servicios.find(s => String(s._id) === sId);
    const medicoSeleccionado = medicos.find(m => String(m._id) === String(medicoId));

    if (!servicioSeleccionado) return Swal.fire({ icon: 'error', title: 'Error', text: 'Servicio no encontrado' });

    const nombreMedico = medicoSeleccionado?.nombre || 'Médico no especificado';
    const nombreServicioNuevo = servicioSeleccionado.nombre;
    const precioNuevo = parseFloat((Number(servicioSeleccionado.precio) || 0).toFixed(2));

    if (modoCapturaActual === 'paciente') {
      if (pacientesSeleccionados.length === 0) {
        return Swal.fire({ icon: 'warning', title: 'Atención', text: 'Selecciona al menos un paciente' });
      }

      setServiciosAgregados(prev => {
        let copia = [...prev];

        pacientesSeleccionados.forEach(pacienteId => {
          const pacienteSeleccionado = pacientesCliente.find(p => String(p._id) === String(pacienteId));
          if (!pacienteSeleccionado) return;

          const nombrePaciente = pacienteSeleccionado.nombre;

          // Buscar si ya existe una fila para este paciente en la cotización
          const indiceExistente = copia.findIndex(item => item.paciente === nombrePaciente);

          if (indiceExistente !== -1) {
            // ✅ El paciente ya existe: EXTENDER la fila agregando el nuevo servicio y sumando los montos
            const filaExistente = copia[indiceExistente];
            const serviciosPrevios = (filaExistente.servicio || '').split(', ').map(s => s.trim());
            
            let serviciosActualizadosStr = '';
            if (serviciosPrevios.includes(nombreServicioNuevo)) {
              serviciosActualizadosStr = `${filaExistente.servicio} (+1 ${nombreServicioNuevo})`;
            } else {
              serviciosActualizadosStr = `${filaExistente.servicio}, ${nombreServicioNuevo}`;
            }

            const nuevoTotal = parseFloat(((Number(filaExistente.total) || 0) + precioNuevo).toFixed(2));

            copia[indiceExistente] = {
              ...filaExistente,
              medico: filaExistente.medico === nombreMedico ? filaExistente.medico : `${filaExistente.medico} / ${nombreMedico}`,
              servicio: serviciosActualizadosStr,
              precioUnitario: nuevoTotal,
              cantidad: 1,
              total: nuevoTotal
            };
          } else {
            // ✅ No existe: agregar nueva fila para este paciente
            copia.push({
              id: `${Date.now()}-${pacienteId}`,
              medico: nombreMedico,
              servicio: nombreServicioNuevo,
              precioUnitario: precioNuevo,
              paciente: nombrePaciente,
              cantidad: 1,
              total: precioNuevo
            });
          }
        });

        return copia;
      });

      setValue('paciente', []);
    } else {
      // ✅ Modo por Cantidad: Consolidar si ya existe el mismo concepto
      setServiciosAgregados(prev => {
        const indiceExistente = prev.findIndex(item => 
          item.servicio === nombreServicioNuevo && 
          item.medico === nombreMedico && 
          !item.paciente
        );

        if (indiceExistente !== -1) {
          const copia = [...prev];
          const exist = copia[indiceExistente];
          const cantTotal = (Number(exist.cantidad) || 0) + cantidadVal;
          copia[indiceExistente] = {
            ...exist,
            cantidad: cantTotal,
            total: parseFloat(((Number(exist.precioUnitario) || 0) * cantTotal).toFixed(2))
          };
          return copia;
        }

        const nuevoServicio = {
          id: Date.now(),
          medico: nombreMedico,
          servicio: nombreServicioNuevo,
          precioUnitario: precioNuevo,
          cantidad: cantidadVal,
          total: parseFloat((precioNuevo * cantidadVal).toFixed(2))
        };
        return [...prev, nuevoServicio];
      });
    }

    setValue('servicio', '');
    setValue('cantidad', modoCapturaActual === 'paciente' ? (pacientesCliente.length || 1) : 1);
  };

  // Acciones en la tabla
  const eliminarServicio = (item, index) => {
    const idx = typeof item === 'number' 
      ? item 
      : (index !== undefined ? index : serviciosAgregados.findIndex(s => (s.id && s.id === item?.id) || s === item));
    if (idx !== -1) {
      setServiciosAgregados(prev => prev.filter((__, i) => i !== idx));
      if (filaEditando === idx) cancelarEdicion();
    }
  };

  const iniciarEdicion = (item, index) => {
    const idx = typeof item === 'number' 
      ? item 
      : (index !== undefined ? index : serviciosAgregados.findIndex(s => (s.id && s.id === item?.id) || s === item));
    if (idx !== -1 && serviciosAgregados[idx]) {
      setFilaEditando(idx);
      setFilaTemporal({ ...serviciosAgregados[idx] });
    }
  };

  const actualizarCampoFila = (campo, valor) => {
    setFilaTemporal(prev => {
      const nuevo = { ...prev, [campo]: valor };
      if (campo === 'servicio') {
        const servObj = servicios.find(s => s.nombre === valor);
        if (servObj) nuevo.precioUnitario = parseFloat(Number(servObj.precio).toFixed(2)) || 0;
      }
      if (['precioUnitario', 'cantidad', 'servicio'].includes(campo)) {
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

  // Totales
  const { subtotal, iva, total } = useMemo(() => {
    const st = serviciosAgregados.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    const tasa = Number(ivaPorcentaje) >= 0 ? Number(ivaPorcentaje) / 100 : 0.16;
    const iv = parseFloat((st * tasa).toFixed(2));
    const tot = parseFloat((st + iv).toFixed(2));
    return { subtotal: st, iva: iv, total: tot };
  }, [serviciosAgregados, ivaPorcentaje]);

  // Submit
  const onSubmit = async (data) => {
    let nombreCliente = clientes.find(c => String(c._id) === String(data.cliente))?.nombre || data.cliente;
    if (!nombreCliente || String(nombreCliente).trim() === '') {
      nombreCliente = serviciosAgregados[0]?.paciente || 'Público General';
    }
    const nombreMedico = medicos.find(m => String(m._id) === String(data.medico))?.nombre || data.medico || 'Médico General';

    const cotizacionFinal = {
      fechaCotizacion: new Date(data.fecha || Date.now()).toISOString(),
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
      ivaPorcentaje: Number(ivaPorcentaje),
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

  return {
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
    clienteId,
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
  };
}
