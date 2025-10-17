import { useEffect, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { cotizacionValidator } from '../../validators/CotizacionValidator';
import { listarPacientesPorCliente, crearCotizacion, actualizarCotizacion} from '../../api/cotizaciones';
import { listarMedicos } from '../../api/medicos';
import { listaClientes } from '../../api/clientes';
import { useCallback } from 'react';

import {
  buttonAdd, buttonDelete,
  trhead, tbody, thlist, trlist, tdlist, table,
  variantButton,
  VariantModalCompletoInterno, VariantModalCompletoExterno,
  divModalExterno, divModalInterno,
  generarVariantes, variantList, Icon,
  inputBloqueado, select, alertError,
  form
} from '../../public/TailwindsTablas';

import { XMarkIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/solid';

export default function CotizacionModal({ isOpen, onClose, cotizacion }) {
  const {
    
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(cotizacionValidator),
    defaultValues: {
      fechaCotizacion: '',
      cliente: '',
      paciente: '',
      medico: '',
      productos: [],
      subtotales: 0,
      iva: 0,
      total: 0,
      activo: true
    }
  });




  const [medicos, setMedicos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pacientes, setPacientes] = useState([]);

  const [clienteSeleccionado, setClienteSeleccionado] = useState({ id: '', nombre: '' });
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState({ id: '', nombre: '' });
  const [medicoSeleccionado, setMedicoSeleccionado] = useState({ id: '', nombre: '', precios: [] });

  const [clientesCotizacion, setClientesCotizacion] = useState([]);
  const [pacientesCotizacion, setPacientesCotizacion] = useState([]);
  const [medicosCotizacion, setMedicosCotizacion] = useState([]);

  const [serviciosDisponibles, setServiciosDisponibles] = useState([]);
  const [servicioSeleccionado, setServicioSeleccionado] = useState('');
  const [productos, setProductos] = useState([]);

  const [fechaCotizacion, setFechaCotizacion] = useState('');

 

  useEffect(() => {
    if (clienteSeleccionado.id) {
      cargarPacientes(clienteSeleccionado.id);
    } else {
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

const calcularTotales = useCallback(() => {
  const subtotales = productos.reduce((sum, p) => sum + parseFloat(p.total), 0);
  const iva = subtotales * 0.16;
  const total = subtotales + iva;
  return { subtotales, iva, total };
}, [productos]);

useEffect(() => {
  const { subtotales, iva, total } = calcularTotales();
  setValue('subtotales', subtotales);
  setValue('iva', iva);
  setValue('total', total);
  setValue('cliente', clienteSeleccionado.nombre);
  setValue('paciente', pacienteSeleccionado.nombre);
  setValue('medico', medicoSeleccionado.nombre);
  setValue('fechaCotizacion', fechaCotizacion);
}, [productos, clienteSeleccionado, pacienteSeleccionado, medicoSeleccionado, fechaCotizacion, setValue, calcularTotales]);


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

  const agregarCliente = () => {
    if (clienteSeleccionado.id && !clientesCotizacion.some(c => c.id === clienteSeleccionado.id)) {
      setClientesCotizacion([...clientesCotizacion, clienteSeleccionado]);
      setClienteSeleccionado({ id: '', nombre: '' });
    }
  };

  const agregarPaciente = () => {
    if (pacienteSeleccionado.id && !pacientesCotizacion.some(p => p.id === pacienteSeleccionado.id)) {
      setPacientesCotizacion([...pacientesCotizacion, pacienteSeleccionado]);
      setPacienteSeleccionado({ id: '', nombre: '' });
    }
  };

  const agregarMedico = () => {
    if (medicoSeleccionado.id && !medicosCotizacion.some(m => m.id === medicoSeleccionado.id)) {
      setMedicosCotizacion([...medicosCotizacion, medicoSeleccionado]);
      setMedicoSeleccionado({ id: '', nombre: '', precios: [] });
      setServiciosDisponibles([]);
    }
  };

 
const selectCotizaciones = [
  {
    name: 'cliente',
    label: 'Seleccionar Cliente',
    value: clienteSeleccionado.id,
    options: clientes,
    onChange: (e) => {
      const cliente = clientes.find(c => c._id === e.target.value);
      if (cliente) setClienteSeleccionado({ id: cliente._id, nombre: cliente.nombre });
    },
    agregar: agregarCliente
  },
  {
    name: 'paciente',
    label: 'Seleccionar Paciente',
    value: pacienteSeleccionado.id,
    options: pacientes,
    onChange: (e) => {
      const paciente = pacientes.find(p => p._id === e.target.value);
      if (paciente) setPacienteSeleccionado({ id: paciente._id, nombre: paciente.nombre });
    },
    agregar: agregarPaciente
  },
  {
    name: 'medico',
    label: 'Seleccionar Médico',
    value: medicoSeleccionado.id,
    options: medicos,
    onChange: (e) => {
      const medico = medicos.find(m => m._id === e.target.value);
      if (medico) {
        setMedicoSeleccionado({ id: medico._id, nombre: medico.nombre, precios: medico.precios || [] });
        setServiciosDisponibles(medico.precios || []);
      }
    },
    agregar: agregarMedico
  }
];
  const agregarServicio = () => {
    const servicio = serviciosDisponibles.find(s => s.servicio === servicioSeleccionado);
    if (!servicio) return;

    const precioBase = servicio.precio;
    const precioFinal = precioBase * 1.16;

    const nuevoProducto = {
      servicio: servicio.servicio,
      precioUnitario: parseFloat(precioFinal).toFixed(2),
      total: parseFloat(precioFinal).toFixed(2)
    };

    setProductos([...productos, nuevoProducto]);
    setServicioSeleccionado('');
  };

  const eliminarProducto = (index) => {
    const nuevosProductos = [...productos];
    nuevosProductos.splice(index, 1);
    setProductos(nuevosProductos);
  };




  const onSubmit = async (data) => {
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
    <AnimatePresence>
      {isOpen && (
        <Motion.div className={divModalExterno} variants={VariantModalCompletoExterno} initial="hidden" animate="visible" exit="exit">
          <Motion.div className= {divModalInterno}  variants={VariantModalCompletoInterno} initial="hidden" animate="visible" exit="exit">
            <Motion.button type="button" onClick={onClose} className= {buttonDelete} variants={variantButton}>
              <XMarkIcon className={Icon} />
            </Motion.button>
            <h2 className="text-2xl font-bold mb-6">
              {cotizacion ? 'Editar Cotización' : '📝 Nueva Cotización'}
            </h2>
            <Motion.form onSubmit={handleSubmit(onSubmit)} className= {form}>
            {/* Fecha */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Fecha Cotización</label>
              <input type="date" value={fechaCotizacion} readOnly className={inputBloqueado} />
            </div>

            {/* Selección de entidades */}
            <div className= "grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {selectCotizaciones.map(({ name, label, value, options, onChange, agregar }) => (
                <div key={name} className="relative">
                  <label className="block text-sm font-medium mb-1">{label}</label>
                  <select value={value} onChange={onChange} className={select}>
                    <option value="">-- {label} --</option>
                    {options.map(opt => (
                      <option key={opt._id} value={opt._id}>{opt.nombre}</option>
                    ))}
                  </select>
                  {errors[name] && <p className={alertError}>{errors[name].message}</p>}
                  <Motion.button onClick={agregar} className={buttonAdd} variants={variantButton}>
                    <PlusIcon className={Icon} />
                  </Motion.button>
                </div>
              ))}
            </div>
            {/* Listas agregadas */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium mb-1">Clientes en cotización</label>
                <ul className="text-sm">
                  {clientesCotizacion.map((c, i) => (
                    <li key={i} className="flex justify-between items-center">
                      {c.nombre}
                      <Motion.button onClick={() => setClientesCotizacion(clientesCotizacion.filter((_, idx) => idx !== i))} className={buttonDelete}>
                        <TrashIcon className={Icon} />
                        </Motion.button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Pacientes en cotización</label>
                <ul className="text-sm">
                  {pacientesCotizacion.map((p, i) => (
                    <li key={i} className="flex justify-between items-center">
                      {p.nombre}
                      <Motion.button onClick={() => setPacientesCotizacion(pacientesCotizacion.filter((_, idx) => idx !== i))} className={buttonDelete}>
                        <TrashIcon className={Icon} />
                        </Motion.button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Médicos en cotización</label>
                <ul className="text-sm">
                  {medicosCotizacion.map((m, i) => (
                    <li key={i} className="flex justify-between items-center">
                      {m.nombre}
                      <Motion.button onClick={() => setMedicosCotizacion(medicosCotizacion.filter((_, idx) => idx !== i))} className={buttonDelete}>
                        <TrashIcon className={Icon} />
                      </Motion.button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
 
            {/* Servicios disponibles */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-2">Servicios disponibles</h3>
              <div className="flex gap-2 items-center mb-4">
                <select value={servicioSeleccionado} onChange={(e) => setServicioSeleccionado(e.target.value)} className="input flex-1">
                  <option value="">Seleccionar Servicio</option>
                  {serviciosDisponibles.map((s, i) => (
                    <option key={i} value={s.servicio}>{s.servicio} - ${s.precio}</option>
                  ))}
                </select>
                <Motion.button type="button" onClick={agregarServicio} className= {buttonAdd} variants={variantButton}>
                  <PlusIcon className={Icon}/>
                </Motion.button>
              </div>

              {/* Tabla de productos */}
              <table className={table}>
                <thead className={trhead}>
                  <tr>
                    <th className={thlist}>Servicio</th>
                    <th className={thlist}>Precio Unitario</th>
                    <th className={thlist}>Total</th>
                    <th className={thlist}></th>
                  </tr>
                </thead>
                <tbody className= {tbody} variant = {variantList} >
                  {productos.map((paciente, index) => (
                    <tr key={paciente._id} className= {trlist} {...generarVariantes(index)} >
                      <td className={tdlist}>{paciente.servicio}</td>
                      <td className={tdlist}>${paciente.precioUnitario}</td>
                      <td className={tdlist}>${paciente.total}</td>
                      <td className={tdlist}>
                        <Motion.button onClick={() => eliminarProducto(paciente)} className= {buttonDelete}>
                          <TrashIcon className={Icon} />
                        </Motion.button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totales */}
            <div className="text-right mb-6">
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

            {/* Acciones */}
            <div className="flex justify-end gap-2">
              <Motion.button type="submit" className={buttonAdd} variants={variantButton} disabled={isSubmitting}>
                {cotizacion ? 'Actualizar' : 'Guardar'}
              </Motion.button>

            </div>
            </Motion.form>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}