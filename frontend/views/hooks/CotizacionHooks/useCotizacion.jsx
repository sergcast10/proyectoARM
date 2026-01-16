import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { listaClientes } from '../../../api/clientes';
import { actualizarCotizacion, crearCotizacion, listarPacientesPorCliente } from '../../../api/cotizaciones';
import { listarMedicos } from '../../../api/medicos';
import { cotizacionValidator } from '../../../validators/CotizacionValidator';

export const useCotizacion = (isOpen, cotizacion, onClose) => {
  const form = useForm({
    resolver: zodResolver(cotizacionValidator),
    defaultValues: getDefaultValues()
  });

  const [state, setState] = useState(getInitialState());

  const updateState = (updates) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  // Inicializar nueva cotización
  const inicializarNuevaCotizacion = useCallback(() => {
    const hoy = new Date().toISOString().slice(0, 10);
    updateState({
      fechaCotizacion: hoy,
      productos: [],
      clienteSeleccionado: { id: '', nombre: '' },
      medicoSeleccionado: { id: '', nombre: '', precios: [] },
      ivaSeleccionado: 0,
      pacientesSeleccionados: [],
      pacientes: []
    });
  }, []);

  const cargarCotizacionExistente = useCallback(async (clientesData, medicosData) => {
    const cliente = clientesData.find(c => c.nombre === cotizacion.cliente);
    const clienteFinal = {
      id: cliente?._id || '',
      nombre: cliente?.nombre || cotizacion.cliente || ''
    };

    if (clienteFinal.id) {
      try {
        const resPacientes = await listarPacientesPorCliente(clienteFinal.id);
        updateState({ pacientes: resPacientes.data || [] });
      } catch (error) {
        console.error('Error al cargar pacientes:', error);
        updateState({ pacientes: [] });
      }
    }

    const productosCotizacion = Array.isArray(cotizacion.productos) ? cotizacion.productos : [];
    const medicoDeProductos = productosCotizacion.find(p => p?.medico)?.medico;
    const medico = medicosData.find(m => m.nombre === medicoDeProductos) || medicosData?.[0];
    const medicoFinal = {
      id: medico?._id || '',
      nombre: medico?.nombre || medicoDeProductos || 'Selecciona médico',
      precios: medico?.precios || []
    };

    const iva = Number(cotizacion.ivaPorcentaje) || 0;
    const modo = cotizacion.modoCaptura || 'paciente';

    updateState({
      clienteSeleccionado: clienteFinal,
      medicoSeleccionado: medicoFinal,
      ivaSeleccionado: iva,
      productos: productosCotizacion,
      fechaCotizacion: cotizacion.fechaCotizacion?.slice(0, 10) || '',
      modoCaptura: modo
    });

    form.setValue('cliente', clienteFinal.id);
    form.setValue('medico', medicoFinal.id);
    form.setValue('ivaPorcentaje', iva);
    form.setValue('modoCaptura', modo);
  }, [cotizacion, form]);

  useEffect(() => {
    if (!isOpen) return;

    const inicializar = async () => {
      try {
        const [resClientes, resMedicos] = await Promise.all([
          listaClientes(),
          listarMedicos()
        ]);

        updateState({
          clientes: resClientes.data || [],
          medicos: resMedicos.data || []
        });

        if (cotizacion) {
          await cargarCotizacionExistente(resClientes.data, resMedicos.data);
        } else {
          inicializarNuevaCotizacion();
        }
      } catch (error) {
        console.error('❌ Error en inicialización:', error);
        toast.error('Error al cargar datos iniciales');
      }
    };

    inicializar();
  }, [isOpen, cotizacion, cargarCotizacionExistente, inicializarNuevaCotizacion]);

  const cargarPacientesPorCliente = useCallback(async (clienteId) => {
    if (!clienteId) {
      updateState({ pacientes: [], pacientesSeleccionados: [] });
      return;
    }

    try {
      const res = await listarPacientesPorCliente(clienteId);
      updateState({ pacientes: res.data || [] });
    } catch (error) {
      console.error('❌ Error al cargar pacientes:', error);
      toast.error('Error al cargar pacientes del cliente');
      updateState({ pacientes: [] });
    }
  }, []);

  const handleClienteChange = useCallback((nombre) => {
    const cliente = state.clientes.find(c => c.nombre === nombre);
    const nuevoCliente = {
      id: cliente?._id || '',
      nombre: cliente?.nombre || nombre
    };

    updateState({
      clienteSeleccionado: nuevoCliente,
      pacientesSeleccionados: []
    });

    form.setValue('cliente', cliente?._id || '');

    if (cliente?._id) {
      cargarPacientesPorCliente(cliente._id);
    } else {
      updateState({ pacientes: [] });
    }
  }, [state.clientes, form, cargarPacientesPorCliente]);

  const handleMedicoChange = useCallback((nombre) => {
    const medico = state.medicos.find(m => m.nombre === nombre);
    const nuevoMedico = {
      id: medico?._id || '',
      nombre: medico?.nombre || nombre,
      precios: medico?.precios || []
    };

    updateState({ medicoSeleccionado: nuevoMedico });
    form.setValue('medico', medico?._id || '');
  }, [state.medicos, form]);

  const handlePacienteChange = useCallback((pacientes) => {
    updateState({ pacientesSeleccionados: pacientes });
    form.setValue('paciente', pacientes);
  }, [form]);

  const handleIvaChange = useCallback((iva) => {
    const ivaNumero = Number(iva);
    updateState({ ivaSeleccionado: ivaNumero });
    form.setValue('ivaPorcentaje', ivaNumero);
  }, [form]);

  const handleModoCapturaChange = useCallback((modo) => {
    updateState({ modoCaptura: modo });
    form.setValue('modoCaptura', modo);
  }, [form]);

  const calcularTotales = useCallback(() => {
    const subtotales = state.productos.reduce((sum, p) => sum + Number(p?.total || 0), 0);
    const iva = subtotales * ((state.ivaSeleccionado || 0) / 100);
    const total = subtotales + iva;
    return { subtotales, iva, total };
  }, [state.productos, state.ivaSeleccionado]);

  useEffect(() => {
    const { subtotales, iva, total } = calcularTotales();
    const values = {
      fechaCotizacion: state.fechaCotizacion,
      modoCaptura: state.modoCaptura,
      cliente: state.clienteSeleccionado?.id,   // id
      paciente: state.pacientesSeleccionados,
      medico: state.medicoSeleccionado?.id,     // id
      productos: state.productos,
      subtotales,
      ivaPorcentaje: state.ivaSeleccionado,
      iva,
      total
    };

    Object.entries(values).forEach(([key, value]) => {
      form.setValue(key, value);
    });
  }, [state, calcularTotales, form]);

  const onSubmit = async (data) => {
    try {
      if (!data.medico?.trim?.() && typeof data.medico === 'string') {
        const medicoInferido = data.productos?.find(p => p.medico)?.medico;
        if (!medicoInferido) {
          toast.error('Debes seleccionar un médico');
          return;
        }
        data.medico = medicoInferido;
      }

      if (cotizacion) {
        await actualizarCotizacion(cotizacion._id, data);
        toast.success('Cotización actualizada');
      } else {
        await crearCotizacion(data);
        toast.success('Cotización creada');
      }

      cerrarModal();
    } catch (error) {
      toast.error('Error al guardar cotización');
      console.error(error);
    }
  };

  const cerrarModal = () => {
    form.reset(getDefaultValues());
    updateState(getInitialState());
    onClose();
  };

  return {
    form,
    state,
    updateState,
    handleClienteChange,
    handleMedicoChange,
    handlePacienteChange,
    handleIvaChange,
    handleModoCapturaChange,
    calcularTotales,
    onSubmit,
    cerrarModal
  };
};

// ✅ Defaults del formulario (ids en cliente/medico)
const getDefaultValues = () => ({
  fechaCotizacion: '',
  cliente: '',          // id
  medico: '',           // id
  productos: [],
  subtotales: 0,
  iva: 0,
  ivaPorcentaje: 0,
  total: 0,
  modoCaptura: 'paciente',
  activo: true
});

// ✅ Estado inicial de la UI (nombres para mostrar)
const getInitialState = () => ({
  modoCaptura: 'paciente',
  clientes: [],
  medicos: [],
  pacientes: [],
  clienteSeleccionado: { id: '', nombre: '' },
  pacientesSeleccionados: [],
  medicoSeleccionado: { id: '', nombre: '', precios: [] },
  ivaSeleccionado: 0,
  serviciosDisponibles: [],
  servicioSeleccionado: '',
  productos: [],
  fechaCotizacion: '',
  filaEditando: null,
  filaTemporal: {},
  cantidadCapturada: 1,
  serviciosPorFila: []
});