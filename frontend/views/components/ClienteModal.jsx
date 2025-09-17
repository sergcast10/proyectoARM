import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { clienteSchema } from '../../validators/clienteValidator';
import { crearCliente, actualizarCliente } from '../../api/clientes';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import Swal from 'sweetalert2';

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

  const formVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { delay: 0.2 } }
  };

  const backdropVariants = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 }
  };

  const modalVariants = {
    initial: { scale: 0.9, opacity: 0 },
    animate: { scale: 1, opacity: 1, transition: { duration: 0.3 } },
    exit: { scale: 0.9, opacity: 0 }
  };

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

 

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <Motion.div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50" variants={backdropVariants} initial="initial" animate="animate" exit="exit" onClick={onClose}>
        <Motion.div className="bg-white dark:bg-zinc-900 p-6 rounded-lg w-full max-w-3xl shadow-lg mx-4" variants={modalVariants} onClick={(e) => e.stopPropagation()}>
          <h2 className="text-xl font-bold mb-4">
            {modoEliminar ? 'Eliminar Cliente' : cliente ? 'Editar Cliente' : 'Registrar Cliente'}
          </h2>

  
            <Motion.form onSubmit={handleSubmit(capturarCliente)} className="space-y-4" variants={formVariants} initial="hidden" animate="visible">
              {/* Identidad */}
              <div>
                <label className="block text-sm font-semibold mb-1">Nombre</label>
                <input {...register('nombre')} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Nombre completo"/>
                {errors.nombre && <p className="text-red-500 text-sm mt-1">{errors.nombre.message}</p>}
              </div>

              {/* Contacto */}
              <div>
                <label className="block text-sm font-semibold mb-1">Email</label>
                <input {...register('email')} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="correo@ejemplo.com"
                />
                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Teléfono</label>
                <input {...register('telefono')} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="8671234567"/>
                {errors.telefono && <p className="text-red-500 text-sm mt-1">{errors.telefono.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Dirección</label>
                <input  {...register('direccion')}  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"  placeholder="Calle, número, ciudad..."/>
                {errors.direccion && <p className="text-red-500 text-sm mt-1">{errors.direccion.message}</p>}
              </div>

              {/* Facturación */}
              <div>
                <label className="block text-sm font-semibold mb-1">RFC</label>
                <input  {...register('rfc')}  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"  placeholder="RFC del cliente"/>
                {errors.rfc && <p className="text-red-500 text-sm mt-1">{errors.rfc.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Tipo de pago</label>
                <select  {...register('tipoPago')}  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Selecciona tipo</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Otro">Otro</option>
                </select>
                {errors.tipoPago && <p className="text-red-500 text-sm mt-1">{errors.tipoPago.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Método de envío</label>
                <select {...register('metodoEnvio')} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Selecciona método</option>
                  <option value="avion">Avión</option>
                  <option value="logistica">Logística</option>
                  <option value="correo">Correo</option>
                </select>
                {errors.metodoEnvio && <p className="text-red-500 text-sm mt-1">{errors.metodoEnvio.message}</p>}
              </div>

              <div className="flex items-center gap-2 mt-2">
                <input type="checkbox" {...register('ocultarTicket')} className="h-4 w-4"/>
                <label className="text-sm text-gray-700">Ocultar ticket</label>
                {errors.ocultarTicket && <p className="text-red-500 text-sm mt-1">{errors.ocultarTicket.message}</p>}
              </div>

              {/* Botones */}
              <div className="flex justify-end gap-2 mt-6">
                <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50" disabled={isSubmitting}>
                  {isSubmitting ? 'Guardando...' : cliente ? 'Actualizar' : 'Guardar'}
                </button>
              </div>
            </Motion.form>
 
        </Motion.div>
      </Motion.div>
    </AnimatePresence>
  );
}