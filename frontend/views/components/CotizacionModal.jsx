import { useEffect, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { listarPacientesPorCliente, crearCotizacion, actualizarCotizacion} from '../../api/cotizaciones'; // Ajusta según tu estructura
import { listarMedicos } from '../../api/medicos'; // Ajusta según tu estructura
import { listaClientes } from '../../api/clientes'; // Ajusta según tu estructura
export default function CotizacionModal({ isOpen, onClose, cotizacion }) {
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

  const [porcentajeDescuento, setPorcentajeDescuento] = useState(0);
  const [fechaCotizacion, setFechaCotizacion] = useState('');

useEffect(() => {
  if (clienteSeleccionado.id) {
    cargarPacientes(clienteSeleccionado.id);
  } else {
    setPacientes([]); // Limpia si se deselecciona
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

  const agregarServicio = () => {
    const servicio = serviciosDisponibles.find(s => s.servicio === servicioSeleccionado);
    if (!servicio) return;

    const precioBase = servicio.precio;
    const precioDescontado = precioBase * (1 - porcentajeDescuento / 100);
    const precioFinal = precioDescontado * 1.16;

    const nuevoProducto = {
      servicio: servicio.servicio,
      precioUnitario: parseFloat(precioFinal).toFixed(2),
      total: parseFloat(precioFinal).toFixed(2),
      descuento: porcentajeDescuento
    };

    setProductos([...productos, nuevoProducto]);
    setServicioSeleccionado('');
  };

  const editarProducto = (index) => {
    const producto = productos[index];
    const nuevoPrecio = prompt(`Nuevo precio para ${producto.servicio}`, producto.precioUnitario);
    if (nuevoPrecio !== null) 
    {
      const actualizado = [...productos];
      actualizado[index] = {
        ...producto,
        precioUnitario: parseFloat(nuevoPrecio).toFixed(2),
        total: parseFloat(nuevoPrecio).toFixed(2)
      };
      setProductos(actualizado);
    }
  };

  const eliminarProducto = (index) => {
    const nuevosProductos = [...productos];
    nuevosProductos.splice(index, 1);
    setProductos(nuevosProductos);
  };

  const calcularTotales = () => {
    const subtotales = productos.reduce((sum, p) => sum + parseFloat(p.total), 0);
    const iva = subtotales * 0.16;
    const total = subtotales + iva;
    return { subtotales, iva, total };
  };

  const obtenerFechaActual = () => new Date().toISOString().slice(0, 10);

const CapturarCotizacion = async () => {
  const { subtotales, iva, total } = calcularTotales();

  const datos = {
    fechaCotizacion: fechaCotizacion || obtenerFechaActual(),
    cliente: clienteSeleccionado.nombre,
    paciente: pacienteSeleccionado.nombre,
    medico: medicoSeleccionado.nombre,
    productos,
    subtotales,
    iva,
    total,
    activo: true
  };

  try {
    if (cotizacion) {
      await actualizarCotizacion(cotizacion._id, datos);
      toast.success('Cotización actualizada correctamente');
    } else {
      await crearCotizacion(datos);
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
        <Motion.div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Motion.div className="bg-white dark:bg-zinc-900 p-6 rounded-lg w-full max-w-4xl shadow-lg" initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}>
            <h2 className="text-2xl font-bold mb-6">
              {cotizacion ? 'Editar Cotización' : '📝 Nueva Cotización'}
            </h2>

            {/* Fecha */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Fecha Cotización</label>
              <input type="date" value={fechaCotizacion} readOnly className="input bg-gray-100 cursor-not-allowed" />
            </div>

            {/* Selección de entidades */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Cliente */}
              <div>
                <label className="block text-sm font-medium mb-1">Cliente</label>
                <select value={clienteSeleccionado.id} onChange={(e) => {
                  const cliente = clientes.find(c => c._id === e.target.value);
                  if (cliente) setClienteSeleccionado({ id: cliente._id, nombre: cliente.nombre });
                }} className="input">
                  <option value="">Seleccionar Cliente</option>
                  {clientes.map(c => <option key={c._id} value={c._id}>{c.nombre}</option>)}
                </select>
                <button onClick={agregarCliente} className="text-xs text-blue-600 mt-1">Agregar Cliente</button>
              </div>

              {/* Paciente */}
              <div>
                <label className="block text-sm font-medium mb-1">Paciente</label>
                <select value={pacienteSeleccionado.id} onChange={(e) => {
                  const paciente = pacientes.find(p => p._id === e.target.value);
                  if (paciente) setPacienteSeleccionado({ id: paciente._id, nombre: paciente.nombre });
                }} className="input">
                  <option value="">Seleccionar Paciente</option>
                  {pacientes.map(p => <option key={p._id} value={p._id}>{p.nombre}</option>)}
                </select>
                <button onClick={agregarPaciente} className="text-xs text-blue-600 mt-1">Agregar Paciente</button>
              </div>

              {/* Médico */}
              <div>
                <label className="block text-sm font-medium mb-1">Médico</label>
                <select value={medicoSeleccionado.id} onChange={(e) => {
                  const medico = medicos.find(m => m._id === e.target.value);
                  if (medico) 
                  {
                    setMedicoSeleccionado({ id: medico._id, nombre: medico.nombre, precios: medico.precios || [] });
                    setServiciosDisponibles(medico.precios || []);
                  }
                }} className="input">
                  <option value="">Seleccionar Médico</option>
                  {medicos.map(m => <option key={m._id} value={m._id}>{m.nombre}</option>)}
                </select>
                <button onClick={agregarMedico} className="text-xs text-blue-600 mt-1">Agregar Médico</button>
              </div>
            </div>

            {/* Listas agregadas */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium mb-1">Clientes en cotización</label>
                <ul className="text-sm">
                  {clientesCotizacion.map((c, i) => (
                    <li key={i} className="flex justify-between items-center">
                      {c.nombre}
                      <button onClick={() => setClientesCotizacion(clientesCotizacion.filter((_, idx) => idx !== i))} className="text-red-600 text-xs">Eliminar</button>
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
                      <button onClick={() => setPacientesCotizacion(pacientesCotizacion.filter((_, idx) => idx !== i))} className="text-red-600 text-xs">Eliminar</button>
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
                      <button onClick={() => setMedicosCotizacion(medicosCotizacion.filter((_, idx) => idx !== i))} className="text-red-600 text-xs">Eliminar</button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Descuento */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Descuento personalizado (%)</label>
              <input
                type="number"
                value={porcentajeDescuento}
                onChange={(e) => setPorcentajeDescuento(Number(e.target.value))}
                className="input"
                min={0}
                max={100}
              />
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
                <Motion.button
                  type="button"
                  onClick={agregarServicio}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Agregar
                </Motion.button>
              </div>

              {/* Tabla de productos */}
              <table className="w-full text-sm border border-gray-300 rounded overflow-hidden">
                <thead className="bg-gray-100 text-left">
                  <tr>
                    <th className="px-4 py-2">Servicio</th>
                    <th className="px-4 py-2">Precio Unitario</th>
                    <th className="px-4 py-2">Total</th>
                    <th className="px-4 py-2">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.map((p, i) => (
                    <tr key={i} className="border-t">
                      <td className="px-4 py-2">{p.servicio}</td>
                      <td className="px-4 py-2">${p.precioUnitario}</td>
                      <td className="px-4 py-2">${p.total}</td>
                      <td className="px-4 py-2 flex gap-2">
                        <button onClick={() => editarProducto(i)} className="text-blue-600 hover:text-blue-800 text-xs">Editar</button>
                        <button onClick={() => eliminarProducto(i)} className="text-red-600 hover:text-red-800 text-xs">Eliminar</button>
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
              <button onClick={onClose} className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400">Cancelar</button>
              <button onClick={CapturarCotizacion} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                {cotizacion ? 'Actualizar' : 'Guardar'}
              </button>
            </div>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}