// ClienteModal.jsx
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import Swal from 'sweetalert2';
import { actualizarCliente, crearCliente } from '../../api/clientes';
import {
  buttonAdd,
  buttonDelete,
  divModalExterno, divModalInterno,
  formVariants,
  generarVariantes,
  Icon,
  input,
  scroll,
  table,
  tbody,
  tdlist,
  thlist,
  trhead,
  trlist,
  variantButton,
  variantList,
  VariantModalCompletoExterno,
  VariantModalCompletoInterno
} from '../../public/TailwindsTablas';
import { clienteSchema } from '../../validators/ClienteValidator';
import ModalSeccionado from '../functions/ModalSeleccionado';

export default function ClienteModal({ isOpen, onClose, cliente, modoEliminar = false }) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(clienteSchema),
    defaultValues: {
      nombre: '', email: '', telefono: '',
      calle: '', colonia: '', ciudad: '', pais: '', codigoPostal: '',
      tipoPago: '', rfc: '', cuentaBancaria: '', cfdi: '', ticket: '',
      ocultarTicket: false, metodoEnvio: '', activo: true
    }
  });
  const [mostrarPersonales, setMostrarPersonales] = useState(null);
  const [mostrarDomicilio, setMostrarDomicilio] = useState(true);
  const [mostrarEmpresariales, setMostrarEmpresariales] = useState(true);
  const [mostrarPago, setMostrarPago] = useState(true);
  const [serviciosCliente, setServiciosCliente] = useState([]);
  const [servicioNuevo, setServicioNuevo] = useState({servicio_id: '', nombre: '', precio: 0, entidad: ''});


  useEffect(() => {
    if (isOpen) {
      if (cliente) {
        reset({
          ...cliente,
          ocultarTicket: cliente.ocultarTicket || false,
          activo: cliente.activo ?? true,
          metodoEnvio: cliente.metodoEnvio || ''
        });
        setServiciosCliente(cliente.servicios || []);
      } else {
        reset();
        setServiciosCliente([]);
      }
    }
  }, [isOpen, cliente, reset]);

  const capturarCliente = async (data) => {
    const clienteData = {
      ...data,
      ocultarTicket: Boolean(data.ocultarTicket),
      servicios: serviciosCliente,
      activo: Boolean(data.activo),
      metodoEnvio: data.metodoEnvio || ''
    };

    try {
      if (cliente) {
        await actualizarCliente(cliente._id, clienteData);
        Swal.fire('Actualizado', 'Cliente actualizado correctamente', 'success');
      } else {
        await crearCliente(clienteData);
        Swal.fire('Registrado', 'Cliente creado correctamente', 'success');
      }
      onClose();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: error.response?.data?.message || 'Ocurrió un problema inesperado'
      });
      console.error('Error al guardar cliente:', error);
    }
  };

  const agregarServicioCliente = () => {
    if (!servicioNuevo.nombre || servicioNuevo.precio <= 0) {
      toast.error('Completa nombre y precio');
      return;
    }
    setServiciosCliente([...serviciosCliente, servicioNuevo]);
    setServicioNuevo({ servicio_id: '', nombre: '', precio: 0, entidad: '' });
  };

  const eliminarServicio = (index) => {
    const actualizados = [...serviciosCliente];
    actualizados.splice(index, 1);
    setServiciosCliente(actualizados);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <Motion.div className={divModalExterno} variants={VariantModalCompletoExterno} initial="initial" animate="animate" exit="exit" onClick={onClose}>
        <Motion.div className={divModalInterno} variants={VariantModalCompletoInterno} onClick={(e) => e.stopPropagation()}>
          <Motion.button type="button" onClick={onClose} className={buttonDelete} whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
            <XMarkIcon className="h-5 w-5 text-white" />
          </Motion.button>
          <h2 className="text-xl font-bold mb-4">
            {modoEliminar ? 'Eliminar Cliente' : cliente ? 'Editar Cliente' : 'Registrar Cliente'}
          </h2>

          <Motion.form onSubmit={handleSubmit(capturarCliente)} className="space-y-6" variants={formVariants} initial="hidden" animate="visible">
            <div className={scroll}>
              
                {/* 🧍 Datos personales */}
                <ModalSeccionado titulo="Datos personales" campos={[
                    'Nombre', 'Telefono', 'CuentasBancarias', 'correo'
                  ]} mostrar={mostrarPersonales} setMostrar={setMostrarPersonales} register={register} errors={errors} watch={watch}/>

                {/* 🏠 Domicilio */}
                <Motion.div key="datos Domicilio" variants={variantList} initial="hidden" animate="visible" className="overflow-hidden"> 
                      <ModalSeccionado titulo="Datos Domiciliares" campos=
                      {['calle', 'colonia', 'ciudad', 'pais', 'codigoPostal']}
                       mostrar={mostrarDomicilio} setMostrar={setMostrarDomicilio} register={register} errors={errors} watch={watch}/>
                  </Motion.div>

                {/* 🏢 Datos empresariales */}
                
                  <Motion.div key="datos Empresariales" variants={variantList} initial="hidden" animate="visible" className="overflow-hidden"> 
                      <ModalSeccionado titulo="Datos Empresariales" campos=
                      {['rfc', 'cfdi', 'calle']}
                       mostrar={mostrarEmpresariales} setMostrar={setMostrarEmpresariales} register={register} errors={errors} watch={watch}/>
                  </Motion.div>
 
              
                     {/* 💳 Pago */}
                    <ModalSeccionado titulo="Datos de Pago"
                      campos={['tipoPago', 'metodoEnvio', 'cuentaBancaria', 'ocultarTicket', 'activo']}
                      mostrar={mostrarPago} setMostrar={setMostrarPago} register={register} errors={errors} watch={watch}
                      selects={{
                        tipoPago: ['Efectivo', 'Transferencia', 'Tarjeta', 'Otro'],
                        metodoEnvio: ['avion', 'logistica', 'correo']
                      }}
                      tiposCampo={{
                        tipoPago: 'select',
                        metodoEnvio: 'select',
                        cuentaBancaria: 'input',
                        ocultarTicket: 'checkbox',
                        activo: 'checkbox'
                      }}/>

            {/* 📦 Servicios */}
            <div className="border-t pt-4 space-y-4">
              <h3 className="text-lg font-semibold text-blue-700 mb-2">Servicios</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <input type="text" placeholder="ID del servicio" value={servicioNuevo.servicio_id} onChange={(e) => setServicioNuevo({ ...servicioNuevo, servicio_id: e.target.value })} className={input} />
                <input type="text" placeholder="Nombre del servicio" value={servicioNuevo.nombreServicio} onChange={(e) => setServicioNuevo({ ...servicioNuevo, nombreServicio: e.target.value })} className={input} />
                <input type="number" placeholder="Precio" value={servicioNuevo.precio} onChange={(e) => setServicioNuevo({ ...servicioNuevo, precio: parseFloat(e.target.value) })} className={input} />
                <input type="text" placeholder="Entidad (opcional)" value={servicioNuevo.entidad} onChange={(e) => setServicioNuevo({ ...servicioNuevo, entidad: e.target.value })} className={input} />
                <Motion.button type="button" onClick={agregarServicioCliente} className={buttonAdd} variants={variantButton}>
                  <PlusIcon className={Icon} />
                </Motion.button>
              </div>
              
              <table className={table}>
                <thead className={trhead}>
                  <tr>
                    <th className={thlist}>Servicio</th>
                    <th className={thlist}>Precio</th>
                    <th className={thlist}>Entidad</th>
                    <th className={thlist}>Acciones</th>
                  </tr>
                </thead>
                <tbody className={tbody} variant={variantList}>
                  {serviciosCliente.map((s, index) => (
                    <tr key={index} {...generarVariantes(index)} className={trlist}>
                      <td className={tdlist}>{s.nombreServicio}</td>
                      <td className={tdlist}>${s.precio.toFixed(2)}</td>
                      <td className={tdlist}>{s.entidad || '—'}</td>
                      <td className={tdlist}>
                        <button onClick={() => eliminarServicio(index)} className={buttonDelete}>Eliminar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
             </div>
            {/* ✅ Botón de guardar */}
            <div className="flex justify-end mt-6">
              <Motion.button type="submit" className={buttonAdd} disabled={isSubmitting} whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
                {isSubmitting ? 'Guardando...' : cliente ? 'Actualizar' : 'Guardar'}
              </Motion.button>
            </div>
              
          </Motion.form>
          
        </Motion.div>
        
      </Motion.div>
    </AnimatePresence>
  );
}