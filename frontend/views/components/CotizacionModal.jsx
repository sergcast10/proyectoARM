import { PlusIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { listaClientes } from '../../api/clientes';
import { actualizarCotizacion, crearCotizacion, listarPacientesPorCliente } from '../../api/cotizaciones';
import { listarMedicos } from '../../api/medicos';
import { filtrarServiciosOrdenados } from '../../api/ordenes';
import { buttonAdd, buttonDelete, scrollTabla } from '../../public/TailwindsTablas';
import { cotizacionValidator } from '../../validators/CotizacionValidator';
import ModalGeneral from '../functions/ModalGeneral';
import ModalTabla from '../functions/ModalTabla';


export default function CotizacionModal({ isOpen, onClose, cotizacion
 }) {
  const { handleSubmit,setValue, formState: {errors, isSubmitting }} = useForm({
    resolver: zodResolver(cotizacionValidator),
    defaultValues: {
      fechaCotizacion: '',
      cliente: '',
      paciente: '',
      medico: '',
      productos: [],
      subtotales: 0,
      iva: 0,
      ivaPorcentaje: 0,
      total: 0
    }
  });

  const [medicos, setMedicos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pacientes, setPacientes] = useState([]);

  const [clienteSeleccionado, setClienteSeleccionado] = useState({ id: '', nombre: '' });
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState({ id: '', nombre: '' });
  const [medicoSeleccionado, setMedicoSeleccionado] = useState({ id: '', nombre: '', precios: [] });

 
  const [ivaSeleccionado, setIvaSeleccionado] = useState(0);

  const [serviciosDisponibles, setServiciosDisponibles] = useState([]);
  const [servicioSeleccionado, setServicioSeleccionado] = useState('');
  const [productos, setProductos] = useState([]);

  const [fechaCotizacion, setFechaCotizacion] = useState('');

  const [modoEdicion, setModoEdicion] = useState(false);
  const [indiceEditado, setIndiceEditado] = useState(null);

  useEffect(() => {
    if (clienteSeleccionado.id) 
    {
      cargarPacientes(clienteSeleccionado.id);
    } 
    else 
    {
      setPacientes([]);
    }
  }, [clienteSeleccionado.id]);

  useEffect(() => {
    if (!isOpen) return;

    const inicializar = async () => {
      await cargarMedicos();
      await cargarClientes();

      if (cotizacion) {
        setFechaCotizacion(cotizacion.fechaCotizacion?.slice(0, 10) || '');

        const cliente = clientes.find(c => c.nombre === cotizacion.cliente);
        const paciente = pacientes.find(p => p.nombre === cotizacion.paciente);
        const medico = medicos.find(m => m.nombre === cotizacion.medico);

        const clienteFinal = {
          id: cliente?._id || '',
          nombre: cotizacion.cliente || ''
        };

        setClienteSeleccionado(clienteFinal);
        setPacienteSeleccionado({
          id: paciente?._id || '',
          nombre: cotizacion.paciente || ''
        });
        setMedicoSeleccionado({
          id: medico?._id || '',
          nombre: cotizacion.medico || '',
          precios: medico?.precios || []
        });

        setProductos(cotizacion.productos || []);
        setServicioSeleccionado('');
        setServiciosDisponibles(medico?.precios || []);

        if (clienteFinal.id) {
          await cargarPacientes(clienteFinal.id);
        }
      } else {
        const hoy = new Date().toISOString().slice(0, 10);
        setFechaCotizacion(hoy);
      }
    };

    inicializar();
  }, [isOpen, cotizacion, clientes, pacientes, medicos]);

  
  useEffect(() => {
    if (!clienteSeleccionado.nombre || !medicoSeleccionado.nombre || ivaSeleccionado === '') {
      setServiciosDisponibles([]);
      return;
    }
     const obtenerServicios = async () => {
      try {
        const res = await filtrarServiciosOrdenados({
          cliente: clienteSeleccionado.nombre,
          medico: medicoSeleccionado.nombre,
          iva: ivaSeleccionado
        });
        setServiciosDisponibles(res.data);
      } catch (error) {
        console.error('Error al filtrar servicios:', error);
      }
    };

    obtenerServicios();
  }, [clienteSeleccionado.nombre, medicoSeleccionado.nombre, ivaSeleccionado]);

  
const calcularTotales = useCallback(() => {
  const subtotales = productos.reduce((sum, p) => sum + Number(p.total || 0), 0);
  const ivaPorcentaje = Number(ivaSeleccionado || 0);
  const iva = subtotales * (ivaPorcentaje / 100);
  const total = subtotales + iva;
  return { subtotales, iva, ivaPorcentaje, total };
}, [productos, ivaSeleccionado]);

useEffect(() => {
  console.log('🧪 Errores de validación:', errors);
}, [errors]);

useEffect(() => {
  const { subtotales, iva, ivaPorcentaje, total } = calcularTotales();
  setValue('fechaCotizacion', new Date(fechaCotizacion));
  setValue('cliente', clienteSeleccionado.nombre);
  setValue('paciente', pacienteSeleccionado.nombre);
  setValue('medico', medicoSeleccionado.nombre);
  setValue('productos', productos);
  setValue('subtotales', subtotales);
  setValue('ivaPorcentaje',Number(ivaPorcentaje)); // ✅ ahora sí existe
  setValue('iva', iva); // ✅ monto real
  setValue('total', total);
}, [fechaCotizacion, clienteSeleccionado, pacienteSeleccionado, medicoSeleccionado, productos, ivaSeleccionado, setValue, calcularTotales]);

useEffect(() => {
  const { subtotales, iva, total } = calcularTotales();
  console.log('🧪 IVA seleccionado:', ivaSeleccionado);
  setValue('ivaPorcentaje', Number(ivaSeleccionado));
  setValue('iva', iva);
  setValue('subtotales', subtotales);
  setValue('total', total);
}, [productos, ivaSeleccionado, setValue, calcularTotales]);
  const cargarClientes = async () => {
    const res = await listaClientes();
    setClientes(res.data);
  };

  const cargarPacientes = async (clienteId) => {
    const res = await listarPacientesPorCliente(clienteId);
    setPacientes(res.data);
  };

  const cargarMedicos = async () => {
    const res = await listarMedicos();
    setMedicos(res.data);
  };

  const agregarServicio = () => {
  const servicio = serviciosDisponibles.find(s => s.servicio === servicioSeleccionado);
  if (!servicio) return;

  const precioBase = Number(servicio.precio);
  const ivaPorcentaje = Number(servicio.iva || ivaSeleccionado || 0);
  const precioFinal = precioBase * (1 + ivaPorcentaje / 100);

  const nuevoItem = {
    cliente: clienteSeleccionado.nombre,
    paciente: pacienteSeleccionado.nombre,
    medico: medicoSeleccionado.nombre,
    servicio: servicio.servicio,
    precioUnitario: precioFinal,
    total: precioFinal,
    iva: ivaPorcentaje
  };

  const nuevos = [...productos];
  if (modoEdicion && indiceEditado !== null) {
    nuevos.splice(indiceEditado, 0, nuevoItem); // inserta en la posición original
  } else {
    nuevos.push(nuevoItem);
  }

  setProductos(nuevos);
  setModoEdicion(false);
  setIndiceEditado(null);
  setServicioSeleccionado('');
  };


  const onSubmit = async (data) => {
    console.log('📤 Enviando cotización:', data);
    try {
      if (cotizacion) {
        await actualizarCotizacion(cotizacion._id, data);
        toast.success('Cotización actualizada correctamente');
      } else {
        await crearCotizacion(data);
        toast.success('Cotización creada correctamente');
      }
      onClose();
    } catch (error) {
      toast.error('Error al guardar cotización');
      console.error(error);
    }
  };

  return (
    <ModalGeneral titulo={cotizacion ? 'Editar Cotización' : '📝 Nueva Cotización'} mostrar={isOpen} setMostrar={onClose} footer={
        <button type="submit" form="formCotizacion" className={buttonAdd} disabled={isSubmitting}>
          {cotizacion ? 'Actualizar' : 'Guardar'}
        </button>}>
      <form id="formCotizacion" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Fecha */}
        <div>
          <label className="block text-sm font-medium mb-1">Fecha Cotización</label>
          <input type="date" value={fechaCotizacion} readOnly className="w-full border rounded px-3 py-2 bg-gray-100"/>
        </div>
    
        {/* Selección de entidades */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Cliente */}
          <div className="flex gap-2 items-center">
            <select value={clienteSeleccionado.id} onChange={(e) => {
                const cliente = clientes.find(c => c._id === e.target.value);
                if (cliente) setClienteSeleccionado({ id: cliente._id, nombre: cliente.nombre });}} className="w-full border rounded px-3 py-2">
              <option value="">-- Seleccionar Cliente --</option>
              {clientes.map(opt => (
                <option key={opt._id} value={opt._id}>{opt.nombre}</option>
              ))}
            </select>
          </div>
            
          {/* Paciente */}
          <div className="flex gap-2 items-center">
 
            <select value={pacienteSeleccionado.id} onChange={(e) => {
                const paciente = pacientes.find(p => p._id === e.target.value);
                if (paciente) setPacienteSeleccionado({ id: paciente._id, nombre: paciente.nombre });
              }} className="w-full border rounded px-3 py-2">
              <option value="">-- Seleccionar Paciente --</option>
              {pacientes.map(opt => (
                <option key={opt._id} value={opt._id}>{opt.nombre}</option>
              ))}
            </select>
          </div>
            
          {/* Médico */}
          <div className="flex gap-2 items-center">
 
            <select value={medicoSeleccionado.id}
              onChange={(e) => {
                const medico = medicos.find(m => m._id === e.target.value);
                if (medico) {
                  setMedicoSeleccionado({ id: medico._id, nombre: medico.nombre, precios: medico.precios || [] });
                  setServiciosDisponibles(medico.precios || []);
                }}} className="w-full border rounded px-3 py-2">
              <option value="">-- Seleccionar Médico --</option>
              {medicos.map(opt => (
                <option key={opt._id} value={opt._id}>{opt.nombre}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 items-center">
            <select value={ivaSeleccionado} onChange={(e) => setIvaSeleccionado(Number(e.target.value))} className="border rounded px-3 py-2">
              <option value="">-- Seleccionar IVA --</option>
              <option value="8">8%</option>
              <option value="16">16%</option>
              <option value="0">0%</option>
            </select>
            </div>
        </div>
          <h3 className="text-lg font-semibold mb-2">Servicios disponibles</h3>
          <div className="flex gap-2 items-center mb-4">
            <select value={servicioSeleccionado} onChange={(e) => setServicioSeleccionado(e.target.value)} className="flex-1 border rounded px-3 py-2">
              <option value="">Seleccionar Servicio</option>
              {serviciosDisponibles.map((s, i) => (
                <option key={i} value={s.servicio}>
                  {s.servicio} - ${s.precio}
                </option>
              ))}
            </select>
            <button type="button" onClick={agregarServicio} className={buttonAdd}>
              <PlusIcon className="w-4 h-4" />
            </button>
          </div>
        {/* Listas agregadas */}
 
        <div className={scrollTabla}>
          <ModalTabla
          columnas={[
            { label: 'Cliente', key: 'cliente' },
            { label: 'Paciente', key: 'paciente' },
            { label: 'Médico', key: 'medico' },
            { label: 'Servicio', key: 'servicio' },
            { label: 'Precio Unitario', key: 'precioUnitario' },
            { label: 'Total', key: 'total' }
          ]}
          datos={productos}
          acciones={[
            {
              label: 'Editar',
              className: 'text-blue-600 hover:underline px-2',
              onClick: (fila, i) => {
                setModoEdicion(true);
                setIndiceEditado(i);
                setServicioSeleccionado(fila.servicio);
              
                const cliente = clientes.find(c => c.nombre === fila.cliente);
                const paciente = pacientes.find(p => p.nombre === fila.paciente);
                const medico = medicos.find(m => m.nombre === fila.medico);
              
                setClienteSeleccionado({ id: cliente?._id || '', nombre: fila.cliente });
                setPacienteSeleccionado({ id: paciente?._id || '', nombre: fila.paciente });
                setMedicoSeleccionado({ id: medico?._id || '', nombre: fila.medico, precios: medico?.precios || [] });
              
                if (cliente?._id) cargarPacientes(cliente._id);
                if (cliente?.nombre && medico?.nombre && ivaSeleccionado !== '') {
                  filtrarServiciosOrdenados({
                    cliente: cliente.nombre,
                    medico: medico.nombre,
                    iva: ivaSeleccionado
                  }).then(res => setServiciosDisponibles(res.data));
                }
              
                const nuevos = [...productos];
                nuevos.splice(i, 1); // elimina el item editado
                setProductos(nuevos);
              }},
              {
                label: 'Eliminar',
                className: buttonDelete,
                onClick: (_, i) => {
                  const nuevos = [...productos];
                  nuevos.splice(i, 1);
                  setProductos(nuevos);
                }
              }
            ]}
          />
        </div>
       
        {/* Totales */}
        <div className="text-right">
          {(() => {
            const { subtotales, iva, total } = calcularTotales();
            return (
              <>
                <p className="text-sm">Subtotal: <strong>${subtotales.toFixed(2)}</strong></p>
                <p className="text-sm">IVA (16%): <strong>${iva.toFixed(2)}</strong></p>
                <p className="text-lg font-bold">Total: ${total.toFixed(2)}</p>
              </>
            );
          })()}
        </div>
      </form>
    </ModalGeneral>
      );
}