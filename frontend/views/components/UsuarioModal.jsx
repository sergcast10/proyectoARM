import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { actualizarUsuario, crearUsuario, eliminarUsuario } from '../../api/usuarios';
import { buttonAdd } from '../../public/TailwindModalSeleccionado';
import { usuarioSchema } from '../../validators/UsuarioValidator';
import ModalGeneral from '../functions/ModalGeneral';
import ModalSeleccionado from '../functions/ModalSeleccionado';

export default function UsuarioModal({ isOpen, onClose, usuario, modoEliminar = false }) {
  const {
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(usuarioSchema),
    defaultValues: {
      nombre: '',
      apellido: '',
      nickname: '',
      email: '',
      password: '',
      repetirPassword: '',
      rol: 'cliente',
      activo: true
    }
  });

  const capturarUsuario = async (data) => {
    const usuarioData = { ...data, activo: Boolean(data.activo) };

    try {
      if (usuario && usuario._id) {
        await actualizarUsuario(usuario._id, usuarioData);
        Swal.fire({
          icon: 'success',
          title: 'Usuario actualizado',
          text: 'La operación se completó correctamente',
          timer: 2000,
          showConfirmButton: false
        });
        onClose();
      } else {
        await crearUsuario(usuarioData);
        Swal.fire({
          icon: 'success',
          title: 'Usuario registrado',
          text: 'La operación se completó correctamente',
          timer: 2000,
          showConfirmButton: false
        });
        onClose();
      }
    } catch (error) {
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

  useEffect(() => {
    if (isOpen) {
      if (usuario) {
        reset({
          nombre: usuario.nombre || '',
          apellido: usuario.apellido || '',
          nickname: usuario.nickname || '',
          email: usuario.email || '',
          rol: usuario.rol || 'cliente',
          password: '',
          repetirPassword: '',
          activo: usuario.activo ?? true
        });
      } else {
        reset();
      }
    }
  }, [isOpen, usuario, reset]);

  if (!isOpen) return null;

  return (
    <ModalGeneral
      titulo={modoEliminar ? 'Eliminar Usuario' : usuario ? 'Editar Usuario' : 'Registrar Usuario'}
      mostrar={isOpen}
      setMostrar={onClose}
      useForm={true}
      formId="formUsuario"
      onSubmit={handleSubmit(capturarUsuario)}
      footer={
        <div className="flex justify-end gap-2 mt-4">
          {modoEliminar ? (
            <button
              type="button"
              onClick={eliminarUsuarioBoton}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Eliminar
            </button>
          ) : (
            <button
              type="submit"
              form="formUsuario"
              className={buttonAdd}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Guardando...' : usuario ? 'Actualizar' : 'Guardar'}
            </button>
          )}
        </div>
      }
    >
      <ModalSeleccionado
        titulo="Datos del Usuario"
        mostrar={true}
        setMostrar={() => {}}
        campos={[
          'nombre',
          'apellido',
          'nickname',
          'email',
          'password',
          'repetirPassword',
          'rol',
          'activo'
        ]}
        register={register}
        errors={errors}
        watch={watch}
        selects={{
          rol: ['cliente', 'admin']
        }}
        tiposCampo={{
          password: 'password',
          repetirPassword: 'password',
          email: 'email',
          rol: 'select',
          activo: 'checkbox'
        }}
      />
    </ModalGeneral>
  );
}