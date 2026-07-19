import { listaClientes } from '@/api/clientes';
import { listarMedicos } from '@/api/medicos';
import ModalGeneral from '@/functions/ModalGeneral';
import ModalSeleccionado from '@/functions/ModalSeleccionado';
import ModalTabla from '@/functions/ModalTabla';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { UIClasses } from '../../src/styles/UIClasses';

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

  useEffect(() => {
    if (!mostrar) return;
    if (orden && orden._id) {
      reset({ servicio: orden.servicio || '' });
      if (Array.isArray(orden.grupoServicio) && orden.grupoServicio.length > 0) {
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
            _precioNumerico: precioNum,
            _ivaNumerico: ivaNum,
            _totalNumerico: totalNum
          };
        });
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

  const cerrarModal = () => {
    reset({ servicio: '' });
    setServiciosCapturados([]);
    setFilaEditando(null);
    setFilaTemporal({});
    setMostrarServicioPrincipal(true);
    if (typeof setOrden === 'function') setOrden({});
    setMostrar(false);
  };

  const handleEditarFila = (fila, index) => {
    const datosEditables = {
      ...fila,
      precio: fila._precioNumerico || parseFloat(fila.precio?.toString().replace('$', '') || '0'),
      iva: fila.iva,
      total: fila._totalNumerico || parseFloat(fila.total?.toString().replace('$', '') || '0')
    };
    setFilaEditando(index);
    setFilaTemporal(datosEditables);
  };

  const actualizarCampoFila = (key, value) => {
    setFilaTemporal((prev) => {
      const updated = { ...prev, [key]: value };
      if (key === 'precio' || key === 'iva') {
        const precioActual = key === 'precio' ? parseFloat(value) || 0 : parseFloat(prev.precio || 0);
        const ivaActual = key === 'iva' ? parseFloat(value.toString().replace('%', '')) || 16 : parseFloat(prev.iva?.toString().replace('%', '') || '16');
        updated.total = precioActual + (precioActual * ivaActual) / 100;
      }
      return updated;
    });
  };

  const guardarEdicionFila = () => {
    if (filaEditando === null) return;
    const nuevos = [...serviciosCapturados];
    const filaFormateada = {
      ...filaTemporal,
      precio: `$${parseFloat(filaTemporal.precio || 0).toFixed(2)}`,
      iva: filaTemporal.iva,
      total: `$${parseFloat(filaTemporal.total || 0).toFixed(2)}`,
      _precioNumerico: parseFloat(filaTemporal.precio || 0),
      _ivaNumerico: parseFloat(filaTemporal.iva?.toString().replace('%', '') || '16'),
      _totalNumerico: parseFloat(filaTemporal.total || 0)
    };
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
    setServiciosCapturados((prev) => prev.filter((_, i) => i !== index));
    if (filaEditando === index) {
      setFilaEditando(null);
      setFilaTemporal({});
    }
  };

  const handleAgregarServicio = (nuevo) => {
    let precio = parseFloat(nuevo.precio || 0);
    if (servicios.length > 0 && nuevo.servicio) {
      const servicioEncontrado = servicios.find(
        (s) => s.servicio?.toLowerCase() === nuevo.servicio.toLowerCase() || s.nombre?.toLowerCase() === nuevo.servicio.toLowerCase()
      );
      if (servicioEncontrado) {
        precio = Number(servicioEncontrado.precio || servicioEncontrado.precioUnitario || precio);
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
      _precioNumerico: precio,
      _ivaNumerico: iva,
      _totalNumerico: total
    };
    setServiciosCapturados((prev) => [...prev, registro]);
  };

  const onSubmit = (data) => {
    const DatosOrden = {
      _id: orden?._id || undefined,
      servicio: data.servicio,
      grupoServicio: serviciosCapturados.map((s) => {
        const precio = s._precioNumerico || parseFloat(s.precio?.toString().replace('$', '') || '0');
        const iva = s._ivaNumerico || parseFloat(s.iva?.toString().replace('%', '') || '0');
        const total = s._totalNumerico || parseFloat(s.total?.toString().replace('$', '') || '0');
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
    if (typeof setOrden === 'function') setOrden(DatosOrden);
    if (typeof capturarOrden === 'function') capturarOrden(DatosOrden);
    cerrarModal();
  };

  const columnas = [
    { label: 'Cliente', key: 'cliente', tipo: 'select', opciones: clientes.map((c) => c.nombre), render: (valor) => <span className="font-medium">{valor}</span> },
    { label: 'Médico', key: 'medico', tipo: 'select', opciones: medicos.map((m) => m.nombre), render: (valor) => <span>{valor}</span> },
    { label: 'Precio', key: 'precio', tipo: 'number', render: (valor) => <span className="text-green-600 font-bold">{valor}</span> },
    { label: 'IVA', key: 'iva', tipo: 'select', opciones: ['16%', '8%', '0%'], render: (valor) => <span className="text-blue-600">{valor}</span> },
    { label: 'Total', key: 'total', tipo: 'number', readonly: true, render: (valor) => <span className="text-green-700 font-bold">{valor}</span> }
  ];

  const camposCaptura = [
    { label: 'Cliente', key: 'cliente', tipo: 'select', opciones: clientes.map((c) => c.nombre), required: true },
    { label: 'Médico', key: 'medico', tipo: 'select', opciones: medicos.map((m) => m.nombre), required: true },
    { label: 'Precio', key: 'precio', tipo: 'number', required: true },
    { label: 'IVA', key: 'iva', tipo: 'select', opciones: ['16%', '8%', '0%'], required: true }
  ];

  return (
    <ModalGeneral titulo="Order" mostrar={mostrar} setMostrar={cerrarModal}
      footer={
        <>
          <button type="submit" form="formOrden" className={UIClasses.buttons.primary} disabled={isSubmitting}>
            {isSubmitting ? 'Guardando...' : 'Guardar orden'}
          </button>
        </>
      } 
      useForm={false}
      tamano="7xl"
    >
      <form id="formOrden" onSubmit={handleSubmit(onSubmit)} className="h-full">
        <div className={UIClasses.layout.pageContainer}>
          <ModalSeleccionado titulo="Servicio Principal" campos={['servicio']}  mostrar={mostrarServicioPrincipal} 
            setMostrar={setMostrarServicioPrincipal} register={register} errors={errors} 
            watch={watch} setValue={setValue} tiposCampo={{ servicio: 'text' }}/>
          <div className="space-y-4">
            <ModalTabla titulo="Servicios Capturados" 
              columnas={columnas} datos={serviciosCapturados} modoCaptura={true} 
              camposCaptura={camposCaptura} onAgregar={handleAgregarServicio} filaEditando={filaEditando} 
              filaTemporal={filaTemporal} actualizarCampoFila={actualizarCampoFila} guardarEdicionFila={guardarEdicionFila} 
              cancelarEdicionFila={cancelarEdicionFila} onEliminar={handleEliminarFila} handleEditarFila={handleEditarFila} 
              mostrarAcciones={true}  claveUnica="id" compacto={true}/>
          </div>
        </div>
      </form>
    </ModalGeneral>
  );
}


