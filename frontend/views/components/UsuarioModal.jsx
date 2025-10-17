import { useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { usuarioSchema } from '../../validators/UsuarioValidator';
import { crearUsuario, actualizarUsuario, eliminarUsuario } from '../../api/usuarios';
import Swal from 'sweetalert2';
import {
  VariantModalCompletoInterno,
  VariantModalCompletoExterno,
  formVariants,
  input,
  select,
  alertError,
  buttonAdd,
  iconClose,
  variantButton,
  Icon,
  form,
 
  divModalExterno,
  divModalInterno
} from '../../public/TailwindsTablas';
import {XMarkIcon} from '@heroicons/react/24/solid';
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
    <Motion.div className={divModalExterno} variants={VariantModalCompletoExterno} initial="initial" animate="animate" exit="exit">
      <Motion.div className={divModalInterno} variants={VariantModalCompletoInterno} initial="initial" animate="animate" exit="exit">
          <Motion.button onClick={cancelar} className= {buttonAdd} variants={variantButton}>
            <XMarkIcon className={iconClose} />
          </Motion.button>
          <h2 className="text-xl font-semibold">{modoEliminar ? 'Eliminar Usuario' : usuario ? 'Editar Usuario' : 'Agregar Usuario'}</h2>      
        <Motion.form onSubmit={handleSubmit(capturarUsuario)} className= {form} variants={formVariants} initial="hidden" animate="visible">
          {[
            { name: 'nombre', placeholder: 'Nombre completo' },
            { name: 'nickname', placeholder: 'Nombre de usuario' },
            { name: 'password', placeholder: 'Contraseña', type: 'password' },
            { name: 'repetirPassword', placeholder: 'Repetir contraseña', type: 'password' },
            { name: 'email', placeholder: 'Correo electrónico', type: 'email' }
          ].map(({ name, placeholder, type = 'text' }) => (
            <div key={name}>
              <input {...register(name)} placeholder={placeholder} type={type} className={input} />
              {errors[name] && <p className={alertError}>{errors[name].message}</p>}
            </div>
          ))}

          {/* Rol */}
          <div className="col-span-2">
            <label className="block text-sm font-semibold mb-1">Rol</label>
            <select {...register('rol')} className={select}>
              <option value="">Selecciona rol</option>
              <option value="cliente">👤 Cliente</option>
              <option value="admin">🛠️ Admin</option>
            </select>
            {errors.rol && <p className={alertError}>{errors.rol.message}</p>}
          </div>
        
          {/* Activo */}
          <div className="col-span-2 flex items-center gap-2 mt-2">
            <input type="checkbox" {...register('activo')} className="h-4 w-4" />
            <label className="text-sm text-gray-700">Activo</label>
            {errors.activo && <p className={alertError}>{errors.activo.message}</p>}
          </div>
        
          {/* Botones */}
          <div className="col-span-2 flex justify-end gap-2 mt-4">
        
        
            {modoEliminar ? (
              <Motion.button type="button" onClick={eliminarUsuarioBoton} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700" whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
                Eliminar
              </Motion.button>
            ) : (
              <Motion.button type="submit" className= {buttonAdd} disabled={isSubmitting} variants={variantButton} whileHover="whileHover" whileTap="whileTap" >
                {isSubmitting ? 'Guardando...' : usuario ? 'Actualizar' : 'Guardar'}
              </Motion.button>
            )}
          </div>
        </Motion.form>
      </Motion.div>
    </Motion.div>
    </AnimatePresence>
  );
};

