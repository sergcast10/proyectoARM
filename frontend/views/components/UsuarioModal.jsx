import { useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { usuarioSchema } from '../../validators/UsuarioValidator';
import { crearUsuario, actualizarUsuario, eliminarUsuario } from '../../api/usuarios';
import Swal from 'sweetalert2';
export default function UsuarioModal ({ isOpen, onClose, usuario,modoEliminar = false }) {
const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
  resolver: zodResolver(usuarioSchema),
  defaultValues: {
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    repetirPassword: '',
    rol: 'cliente',
    activo: true
  }
});

  const backdropVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 }
  };

  const modalVariants = {
    hidden: { scale: 0.8, opacity: 0, y: -30 },
    visible: {
      scale: 1, opacity: 1, y: 0,
      transition: { type: 'spring', stiffness: 300, damping: 25 }
    },
    exit: { scale: 0.8, opacity: 0, y: -30 }
  };

  const formVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { delay: 0.2 } }
  };

 
  const capturarUsuario = async (data) => {
    const usuarioData = {
      ...data,
      activo: Boolean(data.activo)
    };

    try
    {
      if (usuario && usuario._id)
      {
        await actualizarUsuario(usuario._id, usuarioData);
       Swal.fire({
        icon: 'success',
        title: usuario ? 'Usuario actualizado' : 'Usuario registrado',
        text: 'La operación se completó correctamente',
        timer: 2000,
        showConfirmButton: false
        });
        onClose();
      }

      else
      {
        Swal.fire({
          icon: 'success',
          title: usuario ? 'Usuario actualizado' : 'Usuario registrado',
          text: 'La operación se completó correctamente',
          timer: 2000,
          showConfirmButton: false
          });
        await crearUsuario(usuarioData);
        onClose();
      }
    } 
    catch (error)
    {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: error.response?.data || 'Ocurrió un problema inesperado'
      });
    }
 
  };

    const eliminarUsuarioBoton = async () => {
      const confirmar = await Swal.fire({
        title: '¿Eliminar usuario?',
        text: 'Esta acción no se puede deshacer',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar'
      });
    
      if (!confirmar.isConfirmed) return;
    
      try {
        await eliminarUsuario(usuario._id);
        Swal.fire('Eliminado', 'Usuario eliminado correctamente', 'success');
        onClose();
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Error al eliminar',
          text: error.response?.data || 'Ocurrió un problema inesperado'
        });
      }
    };

    const cancelar = async () => {
    const confirmar = await Swal.fire(
      {
        title: '¿Cancelar edición?',
        text: 'Se perderán los cambios no guardados',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, cancelar',
        cancelButtonText: 'Volver'
      });
    
      if (confirmar.isConfirmed) {
        reset();
        onClose();
      }
    };

    useEffect(() => {
      if (isOpen) {
        if (usuario) {
          reset({
            nombre: usuario.nombre || '',
            nickname: usuario.nickname || '',
            email: usuario.email || '',
            rol: usuario.rol || 'cliente',
            password: '',
            repetirPassword: '',
            activo: usuario.activo ?? true
          });
        } else {
          reset(); // limpia el formulario si no hay usuario
        }
      }
    }, [isOpen, usuario, reset]);


  if (!isOpen) return null;

  return (
     <AnimatePresence>
      <Motion.div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50"
        variants={backdropVariants} initial="hidden" animate="visible" exit="exit">
        <Motion.div className="bg-white dark:bg-zinc-900 p-6 rounded-lg w-full max-w-xl shadow-lg"
          variants={modalVariants} initial="hidden" animate="visible" exit="exit">
          <h2 className="text-xl font-bold mb-4">
            {modoEliminar ? 'Eliminar usuario' : usuario ? 'Editar Usuario' : 'Registrar Usuario'}
          </h2>
        <Motion.form onSubmit={handleSubmit(capturarUsuario)} className="space-y-4"
            variants={formVariants} initial="hidden" animate="visible">
          <input {...register('nombre')}  placeholder="Nombre completo" className="w-full border p-2 mb-2" required/>
          {errors.nombre && <p className="text-red-600 text-sm">{errors.nombre.message}</p>}
          <input {...register('nickname')} placeholder="Nombre de usuario" className="w-full border p-2 mb-2" required/>
          {errors.nickname && <p className="text-red-600 text-sm">{errors.nickname.message}</p>}
          <input {...register('password')} placeholder="Contraseña" className="w-full border p-2 mb-2" required/>
          {errors.password && <p className="text-red-600 text-sm">{errors.password.message}</p>}
          <input{...register('repetirPassword')} placeholder="Repetir contraseña" className="w-full border p-2 mb-2" required/>
          {errors.repetirPassword && <p className="text-red-600 text-sm">{errors.repetirPassword.message}</p>}
          <input {...register('email')} placeholder="Correo electrónico" className="w-full border p-2 mb-2" required/>
          {errors.email && <p className="text-red-600 text-sm">{errors.email.message}</p>}
          <label className="block mb-1 font-medium">Rol</label>
          <select {...register('rol')} className="w-full border border-gray-300 rounded-md px-4 py-2 mb-4">
            <option value="cliente">👤 Cliente</option>
            <option value="admin">🛠️ Admin</option>
          </select>
          {errors.rol && <p className="text-red-600 text-sm">{errors.rol.message}</p>}
          <label className="flex items-center space-x-2">
            <input type="checkbox" {...register('activo')} className="h-4 w-4"/>
            <span className="text-sm">Activo</span>
          </label>
          {errors.activo && <p className="text-red-600 text-sm">{errors.activo.message}</p>}
          <div className="col-span-2 flex justify-end gap-2 mt-4">
             <button type="button" onClick={cancelar} className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400">
                Cancelar
              </button>
            {modoEliminar ? (
                <button type="button" onClick={eliminarUsuarioBoton} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">
                  Eliminar
                </button>
              ) : (
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700" disabled={isSubmitting}>
                  {isSubmitting ? 'Guardando...' : usuario ? 'Actualizar' : 'Guardar'}
                </button>
              )}
          </div>
        </Motion.form>
      </Motion.div>
    </Motion.div>
    </AnimatePresence>
  );
};

