import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { listaClientes } from '../../api/clientes';
import { listarMedicos } from '../../api/medicos';
import { buttonAdd, scrollModal } from '../../public/TailwindsTablas';
import ModalGeneral from '../functions/ModalGeneral';
import ModalSeleccionado from '../functions/ModalSeleccionado';
import ModalTabla from '../functions/ModalTabla';

export default function OrdenModal({
  mostrar, 
  setMostrar, 
  orden, 
  setOrden, 
  capturarOrden, 
  servicios = []
}) {
  const { 
    register, 
    handleSubmit, 
    reset, 
    watch, 
    setValue, 
    formState: { isSubmitting, errors }
  } = useForm({
    defaultValues: orden || { servicio: '' }
  });

  const [clientes, setClientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [serviciosCapturados, setServiciosCapturados] = useState([]);
  const [filaEditando, setFilaEditando] = useState(null);
  const [filaTemporal, setFilaTemporal] = useState({});
  const [mostrarServicioPrincipal, setMostrarServicioPrincipal] = useState(true);

  // Cargar clientes y médicos al abrir
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [resClientes, resMedicos] = await Promise.all([
          listaClientes(),
          listarMedicos()
        ]);
        setClientes(resClientes.data || []);
        setMedicos(resMedicos.data || []);
      } catch (error) {
        console.error('❌ Error al cargar datos:', error);
      }
    };
    if (mostrar) cargarDatos();
  }, [mostrar]);

  // Carga/limpieza de orden - VERSIÓN CORREGIDA
  useEffect(() => {
    if (!mostrar) return;
    
    console.log('📥 Orden recibida:', orden);
    
    if (orden && orden._id) {
      reset({
        servicio: orden.servicio || ''
      });
      
      if (Array.isArray(orden.grupoServicio) && orden.grupoServicio.length > 0) {
        console.log('📋 GrupoServicio original:', orden.grupoServicio);
        
        // Formatear datos para la tabla - MANTENER FORMATO PARA VISUALIZACIÓN
        const serviciosParaTabla = orden.grupoServicio.map((s, index) => {
          const precioNum = Number(s.precio || 0);
          const ivaNum = Number(s.iva || 16);
          const totalNum = Number(s.total || 0);

          return {
            id: s._id || `temp-${index}`,
            cliente: s.cliente || 'Sin cliente',
            medico: s.medico || 'Sin médico',
            paciente: s.paciente || '',
            precio: `$${precioNum.toFixed(2)}`,
            iva: `${ivaNum}%`,
            total: `$${totalNum.toFixed(2)}`,
            // GUARDAR LOS VALORES NUMÉRICOS PARA EDICIÓN
            _precioNumerico: precioNum,
            _ivaNumerico: ivaNum,
            _totalNumerico: totalNum
          };
        });
        
        console.log('🎨 Servicios para tabla:', serviciosParaTabla);
        setServiciosCapturados(serviciosParaTabla);
      } else {
        setServiciosCapturados([]);
      }
    } else {
      reset({ servicio: '' });
      setServiciosCapturados([]);
      setFilaEditando(null);
      setFilaTemporal({});
      setMostrarServicioPrincipal(true);
    }
  }, [mostrar, orden, reset]);

  // Cerrar modal + limpiar todo
  const cerrarModal = () => {
    reset({ servicio: '' });
    setServiciosCapturados([]);
    setFilaEditando(null);
    setFilaTemporal({});
    setMostrarServicioPrincipal(true);
    if (typeof setOrden === 'function') setOrden({});
    setMostrar(false);
  };

  // Editar fila - VERSIÓN CORREGIDA
  const handleEditarFila = (fila, index) => {
    console.log('✏️ Editando fila:', fila, 'índice:', index);
    
    // Usar los valores numéricos guardados para edición
    const datosEditables = {
      ...fila,
      precio: fila._precioNumerico || parseFloat(fila.precio?.toString().replace('$', '') || '0'),
      iva: fila.iva, // Mantener el formato para el select
      total: fila._totalNumerico || parseFloat(fila.total?.toString().replace('$', '') || '0')
    };
    
    console.log('🎯 Datos para edición:', datosEditables);
    
    setFilaEditando(index);
    setFilaTemporal(datosEditables);
  };

  // Actualizar campo en edición - VERSIÓN CORREGIDA
  const actualizarCampoFila = (key, value) => {
    setFilaTemporal((prev) => {
      const updated = { ...prev, [key]: value };
      
      console.log('🔄 Actualizando campo:', key, value);
      
      // Recalcular total si cambia precio o IVA
      if (key === 'precio' || key === 'iva') {
        const precioActual = key === 'precio' 
          ? parseFloat(value) || 0
          : parseFloat(prev.precio || 0);
        
        const ivaActual = key === 'iva'
          ? parseFloat(value.toString().replace('%', '')) || 16
          : parseFloat(prev.iva?.toString().replace('%', '') || '16');
        
        const total = precioActual + (precioActual * ivaActual) / 100;
        updated.total = total;
        
        console.log('💰 Recalculando total:', { precioActual, ivaActual, total });
      }
      
      return updated;
    });
  };

  // Guardar edición - VERSIÓN CORREGIDA
  const guardarEdicionFila = () => {
    if (filaEditando === null) return;
    
    console.log('💾 Guardando edición:', filaTemporal);
    
    const nuevos = [...serviciosCapturados];
    
    // Formatear los datos para guardar en la tabla y preservar valores numéricos
    const filaFormateada = {
      ...filaTemporal,
      precio: `$${parseFloat(filaTemporal.precio || 0).toFixed(2)}`,
      iva: filaTemporal.iva,
      total: `$${parseFloat(filaTemporal.total || 0).toFixed(2)}`,
      // Preservar valores numéricos para futuras ediciones
      _precioNumerico: parseFloat(filaTemporal.precio || 0),
      _ivaNumerico: parseFloat(filaTemporal.iva?.toString().replace('%', '') || '16'),
      _totalNumerico: parseFloat(filaTemporal.total || 0)
    };
    
    console.log('📦 Fila formateada para guardar:', filaFormateada);
    
    nuevos[filaEditando] = filaFormateada;
    setServiciosCapturados(nuevos);
    setFilaEditando(null);
    setFilaTemporal({});
  };

  const cancelarEdicionFila = () => {
    setFilaEditando(null);
    setFilaTemporal({});
  };

  const handleEliminarFila = (index) => {
    console.log('🗑️ Eliminando fila:', index);
    setServiciosCapturados((prev) => prev.filter((_, i) => i !== index));
    if (filaEditando === index) {
      setFilaEditando(null);
      setFilaTemporal({});
    }
  };

  const handleAgregarServicio = (nuevo) => {
    console.log('➕ Agregando nuevo servicio:', nuevo);
    
    let precio = parseFloat(nuevo.precio || 0);

    if (servicios.length > 0 && nuevo.servicio) {
      const servicioEncontrado = servicios.find(
        (s) =>
          s.servicio?.toLowerCase() === nuevo.servicio.toLowerCase() ||
          s.nombre?.toLowerCase() === nuevo.servicio.toLowerCase()
      );
      if (servicioEncontrado) {
        precio = Number(
          servicioEncontrado.precio || servicioEncontrado.precioUnitario || precio
        );
      }
    }

    const ivaRaw = nuevo.iva?.toString().replace('%', '') || '16';
    const iva = parseFloat(ivaRaw);
    const total = precio + (precio * iva) / 100;

    const registro = {
      id: `new-${Date.now()}`,
      cliente: nuevo.cliente || '',
      medico: nuevo.medico || '',
      paciente: nuevo.paciente || '',
      precio: `$${precio.toFixed(2)}`,
      iva: `${iva}%`,
      total: `$${total.toFixed(2)}`,
      // Guardar valores numéricos para edición
      _precioNumerico: precio,
      _ivaNumerico: iva,
      _totalNumerico: total
    };

    console.log('📝 Registro formateado:', registro);
    
    setServiciosCapturados((prev) => [...prev, registro]);
  };

  const onSubmit = (data) => {
    console.log('✅ Enviando datos finales...');
    
    // Convertir datos formateados de vuelta a números para enviar al backend
    const DatosOrden = {
      _id: orden?._id || undefined,
      servicio: data.servicio,
      grupoServicio: serviciosCapturados.map((s) => {
        // Usar los valores numéricos guardados si existen
        const precio = s._precioNumerico || parseFloat(s.precio?.toString().replace('$', '') || '0');
        const iva = s._ivaNumerico || parseFloat(s.iva?.toString().replace('%', '') || '0');
        const total = s._totalNumerico || parseFloat(s.total?.toString().replace('$', '') || '0');
        
        // Evitar enviar IDs temporales (que empiecen con 'temp-' o 'new-') al backend
        const idEsTemporal = String(s.id).startsWith('temp-') || String(s.id).startsWith('new-');
        
        return {
          _id: idEsTemporal ? undefined : s.id,
          cliente: s.cliente,
          medico: s.medico,
          paciente: s.paciente || '',
          precio,
          iva,
          total
        };
      })
    };
    
    console.log('📦 Orden final para enviar:', DatosOrden);
    
    if (typeof setOrden === 'function') setOrden(DatosOrden);
    if (typeof capturarOrden === 'function') capturarOrden(DatosOrden);
    cerrarModal();
  };

  // Columnas para la tabla - CONFIGURACIÓN MEJORADA
  const columnas = [
    { 
      label: 'Cliente', 
      key: 'cliente', 
      tipo: 'select', 
      opciones: clientes.map((c) => c.nombre), 
      render: (valor) => <span className="font-medium">{valor}</span>
    },
    { 
      label: 'Médico', 
      key: 'medico', 
      tipo: 'select', 
      opciones: medicos.map((m) => m.nombre), 
      render: (valor) => <span>{valor}</span>
    },
    { 
      label: 'Precio', 
      key: 'precio', 
      tipo: 'number',
      render: (valor) => <span className="text-green-600 font-bold">{valor}</span>
    },
    { 
      label: 'IVA', 
      key: 'iva', 
      tipo: 'select', 
      opciones: ['16%', '8%', '0%'],
      render: (valor) => <span className="text-blue-600">{valor}</span>
    },
    { 
      label: 'Total', 
      key: 'total', 
      tipo: 'number',
      readonly: true,
      render: (valor) => <span className="text-green-700 font-bold">{valor}</span>
    }
  ];

  // Campos para captura
  const camposCaptura = [
    { 
      label: 'Cliente', 
      key: 'cliente', 
      tipo: 'select', 
      opciones: clientes.map((c) => c.nombre), 
      required: true
    },
    { 
      label: 'Médico', 
      key: 'medico', 
      tipo: 'select', 
      opciones: medicos.map((m) => m.nombre), 
      required: true
    },
    { 
      label: 'Precio', 
      key: 'precio', 
      tipo: 'number', 
      required: true
    },
    { 
      label: 'IVA', 
      key: 'iva', 
      tipo: 'select', 
      opciones: ['16%', '8%', '0%'], 
      required: true
    }
  ];

  console.log('🔍 Estado actual para ModalTabla:', {
    serviciosCapturados,
    filaEditando,
    filaTemporal,
    columnasConfig: columnas
  });

  return (
    <ModalGeneral 
      titulo="🧾 Registrar Orden" 
      mostrar={mostrar} 
      setMostrar={cerrarModal}
      footer={
        <div className="flex space-x-2">
          <button type="submit" form="formOrden" className={buttonAdd} disabled={isSubmitting}>
            {isSubmitting ? 'Guardando...' : 'Guardar orden'}
          </button>
        </div>
      } 
      useForm={false}
    >
      <form id="formOrden" onSubmit={handleSubmit(onSubmit)} className="h-full">
        <div className={scrollModal}>
          <ModalSeleccionado 
            titulo="Servicio Principal" 
            campos={['servicio']} 
            mostrar={mostrarServicioPrincipal} 
            setMostrar={setMostrarServicioPrincipal}
            register={register} 
            errors={errors} 
            watch={watch} 
            setValue={setValue} 
            tiposCampo={{ servicio: 'text' }}
          />

          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded p-3">
              <h4 className="font-bold text-blue-800">Información del Estado:</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span>Clientes: {clientes.length}</span>
                <span>Médicos: {medicos.length}</span>
                <span>Servicios capturados: {serviciosCapturados.length}</span>
              </div>
            </div>

            {/* ModalTabla para mostrar y gestionar servicios */}
            <ModalTabla 
              titulo="Servicios Capturados" 
              columnas={columnas} 
              datos={serviciosCapturados} 
              modoCaptura={true} 
              camposCaptura={camposCaptura} 
              onAgregar={handleAgregarServicio}  
              filaEditando={filaEditando} 
              filaTemporal={filaTemporal} 
              actualizarCampoFila={actualizarCampoFila} 
              guardarEdicionFila={guardarEdicionFila} 
              cancelarEdicionFila={cancelarEdicionFila}  
              onEliminar={handleEliminarFila}
              handleEditarFila={handleEditarFila} 
              mostrarAcciones={true} 
              claveUnica="id"
            />
          </div>
        </div>
      </form>
    </ModalGeneral>
  );
}