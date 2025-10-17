import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { clienteSchema } from '../../validators/ClienteValidator';
import { crearCliente, actualizarCliente } from '../../api/clientes';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import Swal from 'sweetalert2';
import { useState } from 'react';
import { toast } from 'react-hot-toast';
 
 
import {
  input,
  select,
  buttonAdd,
  buttonDelete,
  alertError,
  variantButton,
  formVariants,
  form,
  VariantModalCompletoInterno,
  VariantModalCompletoExterno,
  divModalExterno,
  divModalInterno,
  trhead,tbody ,trlist,tdlist,table, thlist,generarVariantes, variantList,
  Icon
} from '../../public/TailwindsTablas';

import { TrashIcon, PencilSquareIcon,XMarkIcon,CheckIcon, PlusIcon } from '@heroicons/react/24/solid';
export default function ClienteModal({ isOpen, onClose, cliente, modoEliminar = false }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(clienteSchema),
    defaultValues: {
      abreviatura: '',
      nombre: '',
      clausura: '',
      email: '',
      telefono: '',
      direccion: '',
      tipoPago: '',
      rfc: '',
      background: '',
      ocultarTicket: false,
      metodoEnvio: ''
    }
  });

const [serviciosCliente, setServiciosCliente] = useState([]);
const [servicioNuevo, setServicioNuevo] = useState({
  servicio_id: '',
  nombre: '',
  precio: 0,
  medico: '',
});
  
  useEffect(() => {
    if (isOpen) {
      if (cliente) {
        reset({
          ...cliente,
          ocultarTicket: cliente.ocultarTicket || false,
          metodoEnvio: cliente.metodoEnvio || ''
        });
      } else {
        reset({
          abreviatura: '',
          nombre: '',
          clausura: '',
          email: '',
          telefono: '',
          direccion: '',
          tipoPago: '',
          rfc: '',
          background: '',
          ocutarlTicket: false,
          metodoEnvio: ''
        });
      }
    }
  }, [isOpen, cliente, reset]);



  const capturarCliente = async (data) => {
    const clienteData = { 
      ...data, 
      ocultarTicket: Boolean(data.ocultarTicket),
      metodoEnvio: data.metodoEnvio || ''
    };

    console.log('Datos enviados:', clienteData);
    
    try {
      if (cliente) {
        await actualizarCliente(cliente._id, clienteData);
        Swal.fire('Actualizado', 'Cliente actualizado correctamente', 'success');
        onClose();
      } else {  
        await crearCliente(clienteData);
        Swal.fire('Registrado', 'Cliente creado correctamente', 'success');
        onClose();
      }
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
  setServicioNuevo({
    servicio_id: '',
    nombre: '',
    precio: 0,
    medico: ''
  });
};

const eliminarServicio = (index) => {
  const actualizados = [...serviciosCliente];
  actualizados.splice(index, 1);
  setServiciosCliente(actualizados);
};


const editarServicio = (index) => {
  const servicio = serviciosCliente[index];
  const nuevoPrecio = prompt(`Nuevo precio para ${servicio.nombre}`, servicio.precio);
  const nuevoDescuento = prompt(`Nuevo descuento (%)`, servicio.descuento);

  if (nuevoPrecio !== null && nuevoDescuento !== null) {
    const actualizados = [...serviciosCliente];
    actualizados[index] = {
      ...servicio,
      precio: parseFloat(nuevoPrecio),
    };
    setServiciosCliente(actualizados);
  }
};

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <Motion.div className={divModalExterno} variants={VariantModalCompletoExterno} initial="initial" animate="animate" exit="exit" onClick={onClose}>

        <Motion.div className= {divModalInterno} variants={VariantModalCompletoInterno} onClick={(e) => e.stopPropagation()}>
          <Motion.button type="button" onClick={onClose} className={buttonDelete} whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
               <XMarkIcon className="h-5 w-5 text-white" />
            </Motion.button>
          <h2 className="text-xl font-bold mb-4">
            {modoEliminar ? 'Eliminar Cliente' : cliente ? 'Editar Cliente' : 'Registrar Cliente'}
          </h2>
            <Motion.form onSubmit={handleSubmit(capturarCliente)} className={form} variants={formVariants} initial="hidden" animate="visible">
              {/* Campos principales */}
              {[
                { name: 'nombre', placeholder: 'Nombre completo' },
                { name: 'email', placeholder: 'correo@ejemplo.com' },
                { name: 'telefono', placeholder: '8671234567' },
                { name: 'direccion', placeholder: 'Calle, número, ciudad...' },
                { name: 'rfc', placeholder: 'RFC del cliente' }
              ].map(({ name, placeholder }) => (
                <div key={name}>
                  <input {...register(name)} placeholder={placeholder} className={input} />
                  {errors[name] && <p className={alertError}>{errors[name].message}</p>}
                </div>
              ))}

              {/* Selects */}
              <div>
                <label className="block text-sm font-semibold mb-1">Tipo de pago</label>
                <select {...register('tipoPago')} className={select}>
                  <option value="">Selecciona tipo</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Otro">Otro</option>
                </select>
                {errors.tipoPago && <p className={alertError}>{errors.tipoPago.message}</p>}
              </div>
            
              <div>
                <label className="block text-sm font-semibold mb-1">Método de envío</label>
                <select {...register('metodoEnvio')} className={select}>
                  <option value="">Selecciona método</option>
                  <option value="avion">Avión</option>
                  <option value="logistica">Logística</option>
                  <option value="correo">Correo</option>
                </select>
                {errors.metodoEnvio && <p className={alertError}>{errors.metodoEnvio.message}</p>}
              </div>
            
              {/* Checkbox */}
              <div className="col-span-2 flex items-center gap-2 mt-2">
                <input type="checkbox" {...register('ocultarTicket')} className="h-4 w-4" />
                <label className="text-sm text-gray-700">Ocultar ticket</label>
                {errors.ocultarTicket && <p className={alertError}>{errors.ocultarTicket.message}</p>}
              </div>
            
              {/* Servicios */}
              <div className="border-t my-4 col-span-2">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <input type="text" placeholder="Nombre del servicio" value={servicioNuevo.nombre} onChange={(e) => setServicioNuevo({ ...servicioNuevo, nombre: e.target.value })} className={input}/>
                  <input type="number" placeholder="Precio" value={servicioNuevo.precio} onChange={(e) => setServicioNuevo({ ...servicioNuevo, precio: parseFloat(e.target.value) })} className={input}/>
                  <input type="text" placeholder="Entidad (opcional)" value={servicioNuevo.entidad} onChange={(e) => setServicioNuevo({ ...servicioNuevo, entidad: e.target.value })} className={input}/>
                  <Motion.button type="button" onClick={agregarServicioCliente} className={buttonAdd}  variants={variantButton}>
                     <PlusIcon className={Icon} />
                  </Motion.button>
                </div>
              </div>
            
              {/* Tabla */}
              <table className= {table}>
                <thead className= {trhead}>
                  <tr>
                    <th className={thlist}>Servicio</th>
                    <th className={thlist}>Precio</th>
                    <th className={thlist}>Medico que aplica</th>
                    <th className={thlist}>Acciones</th>
                  </tr>
                </thead>
                <tbody className= {tbody} variant = {variantList} >
                  {serviciosCliente.map((s, index) => (
                    <tr key={s._id}  {...generarVariantes(index)} className={trlist}>
                      <td className={tdlist}>{s.nombre}</td>
                      <td className={tdlist}>${s.precio.toFixed(2)}</td>
                      <td className={tdlist}>{s.entidad || '—'}</td>
                      <td className={tdlist}>
                        <button onClick={() => editarServicio(s)} className={buttonAdd}>Editar</button>
                        <button onClick={() => eliminarServicio(s)} className={buttonDelete}>Eliminar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
                
              {/* Botones */}
              <div className="col-span-2 flex justify-end gap-2 mt-6">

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