// components/CotizacionModal.jsx
import { PlusCircleIcon } from '@heroicons/react/24/solid';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { listaClientes } from "../../api/clientes";
import { actualizarCotizacion, crearCotizacion, listarPacientesPorCliente } from "../../api/cotizaciones";
import { listarMedicos } from '../../api/medicos';
import { filtrarServiciosOrdenados } from '../../api/ordenes';
import ModalGeneral from '../functions/ModalGeneral';
import ModalSeleccionado from '../functions/ModalSeleccionado';
import ModalTabla from '../functions/ModalTabla';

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
      fecha: new Date().toISOString().split('T')[0], // se captura automáticamente (no visible)
      cliente: '',
      medico: '',
      servicio: '',
      cantidad: 1,
      observaciones: '',
      modoCaptura: 'cantidad',
      paciente: [] // importante: array para multiselección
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

  // Table states
  const [serviciosAgregados, setServiciosAgregados] = useState([]);
  const [filaEditando, setFilaEditando] = useState(null);
  const [filaTemporal, setFilaTemporal] = useState({});

  // Watchers
  const clienteId = watch('cliente');
  const medicoId = watch('medico');
  const modoCapturaActual = watch('modoCaptura');

  // Abort controllers para evitar carreras
  const pacientesAbortRef = useRef(null);
  const serviciosAbortRef = useRef(null);
  const estaCargandoEdicion = useRef(false);

  // Efecto para inicializar el formulario al editar
  useEffect(() => {
    if (isOpen && cotizacion && clientes.length > 0 && medicos.length > 0) {
      estaCargandoEdicion.current = true;
      
      // Intentar resolver IDs si vienen nombres (para posicionar los selects)
      const clientIdResolve = clientes.find(c => c.nombre === cotizacion.clientNombre || c.nombre === cotizacion.cliente)?._id;
      const medicoIdResolve = medicos.find(m => m.nombre === cotizacion.medico)?._id;
      
      // 1. Resetear campos principales
      reset({
        ...cotizacion,
        cliente: clientIdResolve ? String(clientIdResolve) : cotizacion.cliente,
        medico: medicoIdResolve ? String(medicoIdResolve) : cotizacion.medico,
        fecha: cotizacion.fechaCotizacion ? new Date(cotizacion.fechaCotizacion).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      });

      // 2. Cargar servicios de la tabla (mapear del backend 'productos' o 'servicios')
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
      
      // Desactivar flag después de un breve delay para permitir que los efectos se disparen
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
  }, [isOpen, cotizacion, reset]);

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

  // Actualizar pacientes cuando cambia cliente, con limpieza defensiva
  useEffect(() => {
    // Solo limpiar dependencias si el cambio es provocado por el usuario (no por carga de edición)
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

    // Cancelar llamadas previas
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

        // Ajustar cantidad automáticamente solo si NO estamos cargando una edición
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

  // Cargar servicios filtrados según cliente + médico (SOPORTA FILTRADO EN TABLA)
  useEffect(() => {
    // Determinar el médico a usar: el de la fila que se está editando o el global del formulario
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
      try 
      {
        // 1. Intentar buscar nombres en los catálogos cargados
        let nombreCliente = clientes.find(c => String(c._id) === String(clienteId))?.nombre;
        
        // El medicoEfectivo puede ser un ID (si viene del watch) o un nombre (si viene de la tabla)
        let nombreMedico = medicos.find(m => String(m._id) === String(medicoEfectivo))?.nombre || (typeof medicoEfectivo === 'string' ? medicoEfectivo : null);

        // 2. Fallbacks de emergencia para edición
        if (!nombreCliente && cotizacion && String(cotizacion.cliente) === String(clienteId)) nombreCliente = cotizacion.cliente;
        if (!nombreMedico && cotizacion && cotizacion.medico === medicoEfectivo) nombreMedico = cotizacion.medico;

        if (!nombreCliente || !nombreMedico) {
          console.log('⏳ Esperando datos para filtrar servicios...', { nombreCliente, nombreMedico });
          return;
        }

        console.log('🔍 Filtrando servicios para:', { nombreCliente, nombreMedico });

        const { data } = await filtrarServiciosOrdenados(
          { cliente: nombreCliente, medico: nombreMedico }, 
          { signal: controller.signal }
        );

        setServicios(Array.isArray(data) ? data : []);
      }
      
      catch (error) 
      {
        if (error?.name !== 'AbortError') 
        {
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
      if (valor === 'paciente') 
      {
        const pacientesSeleccionados = (watch('paciente') || []).length;
        setValue('cantidad', pacientesSeleccionados > 0 ? pacientesSeleccionados : (pacientesCliente.length || 1));
      } 

      else 
      {
        setValue('cantidad', 1);
      }
    },
    // Este handler debe recibir array si tu componente soporta multiselección
    paciente: (valoresSeleccionados) => {
      const seleccion = Array.isArray(valoresSeleccionados) ? valoresSeleccionados : [];
      setValue('paciente', seleccion);
      if (modoCapturaActual === 'paciente') 
      {
        setValue('cantidad', seleccion.length || 1);
      }
    },
    cliente: (valor) => {
      // Normaliza ID y resetea dependencias
      setValue('cliente', String(valor || ''));
    },
    medico: (valor) => {
      setValue('medico', String(valor || ''));
    },
    servicio: (valor) => {
      setValue('servicio', String(valor || ''));
    }
  };

  // Agregar servicio
  const agregarServicio = () => {
    const servicioId = String(watch('servicio') || '');
    const cantidad = parseFloat(watch('cantidad')) || 1;
    const pacientesSeleccionados = watch('paciente') || [];

    if (!medicoId) 
    {
      alert('Selecciona un médico primero');
      return;
    }
    
    if (!servicioId) 
    {
      alert('Selecciona un servicio');
      return;
    }

    const servicioSeleccionado = servicios.find(s => String(s._id) === servicioId);
    const medicoSeleccionado = medicos.find(m => String(m._id) === String(medicoId));

    if (!servicioSeleccionado) 
    {
      alert('Servicio no encontrado');
      return;
    }

    const nuevoServicio =
      modoCapturaActual === 'paciente'
        ? {
            id: Date.now(),
            medico: medicoSeleccionado?.nombre || 'Médico no especificado',
            servicio: servicioSeleccionado.nombre,
            precioUnitario: Number(servicioSeleccionado.precio) || 0,
            paciente: pacientesSeleccionados.join(', '),
            cantidad: pacientesSeleccionados.length || 1,
            total: parseFloat(((Number(servicioSeleccionado.precio) || 0) * (pacientesSeleccionados.length || 1)).toFixed(2))
          }
        : {
            id: Date.now(),
            medico: medicoSeleccionado?.nombre || 'Médico no especificado',
            servicio: servicioSeleccionado.nombre,
            precioUnitario: parseFloat((Number(servicioSeleccionado.precio) || 0).toFixed(2)),
            cantidad,
            total: parseFloat(((Number(servicioSeleccionado.precio) || 0) * cantidad).toFixed(2))
          };

    setServiciosAgregados(prev => [...prev, nuevoServicio]);
    setValue('servicio', '');
  };

  const eliminarServicio = (index) => {
    setServiciosAgregados(prev => prev.filter((_, i) => i !== index));
  };

  const iniciarEdicion = (index) => {
    const fila = serviciosAgregados[index];
    setFilaEditando(index);
    setFilaTemporal({ ...fila });
  };

  const actualizarCampoFila = (campo, valor) => {
    setFilaTemporal(prev => {
      const nuevo = { ...prev, [campo]: valor };
      
      // 1. Si cambia el servicio, actualizar precio unitario automáticamente
      if (campo === 'servicio') {
        const servObj = servicios.find(s => s.nombre === valor);
        if (servObj) {
          nuevo.precioUnitario = parseFloat(Number(servObj.precio).toFixed(2)) || 0;
        }
      }

      // 2. Si cambia el precio o la cantidad, o el servicio (que cambió el precio), recalcular total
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

  // Totales
  const subtotal = serviciosAgregados.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
  const iva = subtotal * 0.16;
  const total = subtotal + iva;

  // Submit
  const onSubmit = async (data) => {
    // Buscar nombres para guardar en el backend (que espera strings descriptivos)
    const nombreCliente = clientes.find(c => String(c._id) === String(data.cliente))?.nombre || data.cliente;
    const nombreMedico = medicos.find(m => String(m._id) === String(data.medico))?.nombre || data.medico;

    // Estructura final mapeada al esquema de Mongoose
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

  // Footer
  const footer = (
    <div className="flex justify-end space-x-3 p-4 border-t bg-gray-50">
      <div className="flex-1 text-right space-y-1">
        <div className="flex justify-between"><span>Subtotal:</span><span className="font-semibold">${subtotal.toFixed(2)}</span></div>
        <div className="flex justify-between"><span>IVA (16%):</span><span className="font-semibold">${iva.toFixed(2)}</span></div>
        <div className="flex justify-between text-lg border-t pt-2">
          <span className="font-bold">Total:</span>
          <span className="font-bold text-blue-600">${total.toFixed(2)}</span>
        </div>
      </div>
      <div className="flex items-center space-x-3">
        <button type="submit" form="formCotizacion" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Generar Cotización</button>
      </div>
    </div>
  );

  return (
    <ModalGeneral titulo={cotizacion ? 'Editar Cotización' : 'Nueva Cotización'} mostrar={isOpen} onClose={onClose} footer={footer}
      onSubmit={handleSubmit(onSubmit)} formId="formCotizacion" useForm={true}>
      <div className="space-y-6 p-4">
        {/* Datos del Cliente */}
        <ModalSeleccionado titulo="Datos del Cliente" campos={camposCliente} mostrar={mostrarCliente} setMostrar={setMostrarCliente} register={register}
          errors={errors} watch={watch}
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
        <ModalSeleccionado
          titulo="Datos del Médico"
          campos={['medico']}
          mostrar={mostrarMedico}
          setMostrar={setMostrarMedico}
          register={register}
          errors={errors}
          watch={watch}
          tiposCampo={{ medico: 'select' }}
          selects={{
            medico: medicos.map(m => ({ id: String(m._id), nombre: `${m.nombre} - ${m.especialidad}` }))
          }}
          onChangeHandlers={onChangeHandlers}
        />

        {/* Agregar Servicio */}
        <ModalSeleccionado
          titulo="Agregar Servicio"
          campos={['servicio']}
          mostrar={mostrarServicios}
          setMostrar={setMostrarServicios}
          register={register}
          errors={errors}
          watch={watch}
          tiposCampo={{ servicio: 'select' }}
          selects={{
            servicio: servicios.map(s => ({ id: String(s._id), nombre: `${s.nombre} - $${Number(s.precio).toFixed(2)}` }))
          }}
          onChangeHandlers={onChangeHandlers}
        >
          <div className="mt-4">
            <button
              type="button"
              onClick={agregarServicio}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              <PlusCircleIcon className="w-5 h-5" />
              Agregar Servicio
            </button>
            <p className="mt-1 text-sm text-gray-500">
              {modoCapturaActual === 'paciente'
                ? 'La cantidad se ajusta según pacientes seleccionados'
                : 'Ingresa la cantidad de servicios requeridos'}
            </p>
          </div>
        </ModalSeleccionado>

        {/* Tabla de servicios agregados */}
        <div className="border rounded-lg overflow-hidden">
          <div className="bg-gray-50 p-4 border-b">
            <h3 className="text-lg font-semibold text-gray-800">
              Servicios Agregados ({serviciosAgregados.length})
            </h3>
          </div>

          <ModalTabla columnas={columnasTabla} datos={serviciosAgregados} filaEditando={filaEditando}
            filaTemporal={filaTemporal} actualizarCampoFila={actualizarCampoFila} guardarEdicionFila={guardarEdicion}
            cancelarEdicionFila={cancelarEdicion} onEliminar={(fila, index) => eliminarServicio(index)}
            handleEditarFila={(fila, index) => iniciarEdicion(index)}
            formateadores={{
              precioUnitario: valor => `$${Number(valor).toFixed(2)}`,
              total: valor => `$${Number(valor).toFixed(2)}`
            }}
          />
        </div>
      </div>
    </ModalGeneral>
  );
}