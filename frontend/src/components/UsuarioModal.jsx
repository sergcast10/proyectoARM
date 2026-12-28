import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import { ShieldCheckIcon } from '@heroicons/react/24/outline';
import { listaClientes } from '@/api/clientes';
import { listarMedicos } from '@/api/medicos';
import { listaPacientes } from '@/api/paciente';
import { usuarioSchema } from '@/validators/UsuarioValidator';
import { UI } from '@/components/ui/UI';
import { useCreateUser, useUpdateUser, useDeleteUser } from '@/hooks/useUserMutations';
import { useApiError } from '@/hooks/useApiError';

export default function UsuarioModal({ isOpen, onClose, usuario, modoEliminar = false }) {
  const {
    register,
    watch,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(usuarioSchema),
    defaultValues: {
      nombre: '',
      apellido: '',
      nickname: '',
      email: '',
      telefono: '',
      password: '',
      repetirPassword: '',
      rol: 'cliente',
      referenciaId: '',
      activo: true
    }
  });

  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();
  const deleteUserMutation = useDeleteUser();

  const [clientes, setClientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [pacientes, setPacientes] = useState([]);

  // Estados de expansión de acordeones UI.ModalSeleccionado
  const [mostrarDatos, setMostrarDatos] = useState(true);
  const [mostrarSeguridad, setMostrarSeguridad] = useState(true);
  const [mostrarRol, setMostrarRol] = useState(true);

  const rolSeleccionado = watch('rol');

  // Cargar catálogos de vinculación (Clientes, Médicos, Pacientes)
  useEffect(() => {
    async function cargarCatalogos() {
      if (!isOpen) return;
      try {
        const [resClientes, resMedicos, resPacientes] = await Promise.allSettled([
          listaClientes(),
          listarMedicos(),
          listaPacientes()
        ]);

        if (resClientes.status === 'fulfilled') {
          setClientes(resClientes.value?.data || []);
        }
        if (resMedicos.status === 'fulfilled') {
          setMedicos(resMedicos.value?.data || []);
        }
        if (resPacientes.status === 'fulfilled') {
          setPacientes(resPacientes.value?.data || []);
        }
      } catch (err) {
        console.warn('Error cargando catálogos:', err);
      }
    }

    cargarCatalogos();
  }, [isOpen]);

  // Inicializar formulario al abrir
  useEffect(() => {
    if (isOpen) {
      if (usuario) {
        reset({
          nombre: usuario.nombre || '',
          apellido: usuario.apellido || '',
          nickname: usuario.nickname || '',
          email: usuario.email || '',
          telefono: usuario.telefono || '',
          rol: usuario.rol || 'cliente',
          referenciaId: usuario.referenciaId || '',
          password: '',
          repetirPassword: '',
          activo: usuario.activo !== false
        });
      } else {
        reset({
          nombre: '',
          apellido: '',
          nickname: '',
          email: '',
          telefono: '',
          password: '',
          repetirPassword: '',
          rol: 'cliente',
          referenciaId: '',
          activo: true
        });
      }
    }
  }, [isOpen, usuario, reset]);

  const handleMutationError = (err, accion) => {
    const errorMsg = err.response?.data?.message || 
                     (typeof err.response?.data?.error === 'string' ? err.response?.data?.error : null) || 
                     err.message || 
                     `Error al ${accion} usuario`;

    // Vincular al campo específico de React Hook Form para resaltarlo en rojo
    if (/email|correo/i.test(errorMsg)) {
      setError('email', {
        type: 'server',
        message: errorMsg
      });
      setMostrarDatos(true);
    } else if (/nickname|usuario/i.test(errorMsg)) {
      setError('nickname', {
        type: 'server',
        message: errorMsg
      });
      setMostrarSeguridad(true);
    } else if (/password|contrase/i.test(errorMsg)) {
      setError('password', {
        type: 'server',
        message: errorMsg
      });
      setMostrarSeguridad(true);
    }

    Swal.fire({
      icon: 'warning',
      title: 'Atención al guardar',
      text: errorMsg,
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#3b82f6'
    });
  };

  const capturarUsuario = (data) => {
    const usuarioData = { ...data, activo: Boolean(data.activo) };
    
    // Si es un nuevo usuario, la contraseña es obligatoria (mínimo 6 caracteres)
    if (!usuario && (!usuarioData.password || usuarioData.password.trim().length < 6)) {
      setError('password', {
        type: 'manual',
        message: 'La contraseña es obligatoria para nuevos usuarios (mínimo 6 caracteres)'
      });
      setMostrarSeguridad(true);
      Swal.fire({
        icon: 'warning',
        title: 'Contraseña requerida',
        text: 'Para registrar un nuevo usuario es obligatorio asignar una contraseña de al menos 6 caracteres.',
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    if (!usuarioData.password || usuarioData.password.trim() === '') {
      delete usuarioData.password;
      delete usuarioData.repetirPassword;
    }
    if (!usuarioData.referenciaId) {
      usuarioData.referenciaId = null;
    }

    if (usuario && usuario._id) {
      updateUserMutation.mutate({ id: usuario._id, data: usuarioData }, {
        onSuccess: () => {
          toast.success('Usuario actualizado correctamente');
          onClose();
        },
        onError: (err) => handleMutationError(err, 'actualizar')
      });
    } else {
      createUserMutation.mutate(usuarioData, {
        onSuccess: () => {
          toast.success('Usuario registrado exitosamente');
          onClose();
        },
        onError: (err) => handleMutationError(err, 'registrar')
      });
    }
  };

  const eliminarUsuarioBoton = () => {
    Swal.fire({
      title: '¿Estás seguro?',
      text: "Esta acción no se puede deshacer",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        deleteUserMutation.mutate(usuario._id, {
          onSuccess: () => {
            toast.success('Usuario eliminado correctamente');
            onClose();
          },
          onError: (err) => {
            toast.error(err.response?.data?.error || 'Error al eliminar usuario');
          }
        });
      }
    });
  };

  // Opciones de selects dinámicos para referenciaId
  const opcionesReferencia = useMemo(() => {
    if (rolSeleccionado === 'cliente') {
      return clientes.map(c => ({
        id: c._id,
        nombre: `${c.nombreCliente || c.razonSocial || 'Cliente'} ${c.rfc ? `(${c.rfc})` : ''}`
      }));
    }
    if (rolSeleccionado === 'medico') {
      return medicos.map(m => ({
        id: m._id,
        nombre: `Dr. ${m.nombre || ''} ${m.especialidad ? `(${m.especialidad})` : ''} ${m.cedula ? `- Ced: ${m.cedula}` : ''}`.trim()
      }));
    }
    if (rolSeleccionado === 'paciente') {
      return pacientes.map(p => ({
        id: p._id,
        nombre: `${p.nombre || ''} ${p.apellidoPaterno || ''} ${p.apellidoMaterno || ''} ${p.curp ? `(${p.curp})` : ''}`.trim()
      }));
    }
    return [];
  }, [rolSeleccionado, clientes, medicos, pacientes]);

  const camposRol = useMemo(() => {
    const necesitaReferencia = ['cliente', 'medico', 'paciente'].includes(rolSeleccionado);
    return necesitaReferencia 
      ? ['rol', 'referenciaId', 'activo'] 
      : ['rol', 'activo'];
  }, [rolSeleccionado]);

  const labelReferencia = useMemo(() => {
    if (rolSeleccionado === 'cliente') return 'Empresa / Cliente Asociado';
    if (rolSeleccionado === 'medico') return 'Médico / Especialista Asociado';
    if (rolSeleccionado === 'paciente') return 'Paciente / Expediente Asociado';
    return 'Entidad Vinculada';
  }, [rolSeleccionado]);

  if (!isOpen) return null;

  return (
    <UI.ModalGeneral
      titulo={modoEliminar ? 'Eliminar Usuario' : usuario ? 'Editar Usuario' : 'Registrar Nuevo Usuario'}
      subtitulo={usuario ? `Modificando credenciales y permisos de @${usuario.nickname}` : 'Crea una nueva cuenta de acceso para el sistema'}
      mostrar={isOpen}
      onClose={onClose}
      useForm={true}
      formId="formUsuario"
      onSubmit={handleSubmit(capturarUsuario)}
      maxWidth="max-w-4xl"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <UI.Btn type="button" onClick={onClose} variant="secondary">
            Cancelar
          </UI.Btn>
          {modoEliminar ? (
            <UI.Btn type="button" onClick={eliminarUsuarioBoton} variant="danger">
              Confirmar Eliminación
            </UI.Btn>
          ) : (
            <UI.Btn type="submit" form="formUsuario" variant="primary" disabled={isSubmitting}>
              <ShieldCheckIcon className="w-4 h-4 mr-1" />
              {isSubmitting ? 'Guardando...' : usuario ? 'Actualizar Usuario' : 'Registrar Usuario'}
            </UI.Btn>
          )}
        </div>
      }
    >
      <div className="space-y-4 pb-16">
        {/* SECCIÓN 1: DATOS PERSONALES */}
        <UI.ModalSeleccionado
          titulo="1. Datos del Usuario"
          mostrar={mostrarDatos}
          setMostrar={setMostrarDatos}
          campos={['nombre', 'apellido', 'email', 'telefono']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          labels={{
            nombre: 'Nombre(s)',
            apellido: 'Apellido',
            email: 'Correo Electrónico',
            telefono: 'Teléfono Móvil (WhatsApp / 2FA)'
          }}
          placeholders={{
            nombre: 'Ej. Juan Carlos',
            apellido: 'Ej. García López',
            email: 'usuario@saludplus.com.mx',
            telefono: 'Ej. 8671234567 (para códigos 2FA)'
          }}
        />

        {/* SECCIÓN 2: CREDENCIALES DE ACCESO */}
        <UI.ModalSeleccionado
          titulo="2. Credenciales de Seguridad"
          mostrar={mostrarSeguridad}
          setMostrar={setMostrarSeguridad}
          campos={['nickname', 'password', 'repetirPassword']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{
            password: 'password',
            repetirPassword: 'password'
          }}
          labels={{
            nickname: 'Usuario / Nickname',
            password: usuario ? 'Nueva Contraseña (Opcional)' : 'Contraseña *',
            repetirPassword: usuario ? 'Repetir Nueva Contraseña' : 'Repetir Contraseña *'
          }}
          placeholders={{
            nickname: 'ej. dr_garcia',
            password: usuario ? '•••••••• (Dejar en blanco para conservar)' : 'Mínimo 6 caracteres',
            repetirPassword: '••••••••'
          }}
        />

        {/* SECCIÓN 3: ROL Y VINCULACIÓN INSTITUCIONAL */}
        <UI.ModalSeleccionado
          titulo="3. Rol y Vinculación Institucional"
          mostrar={mostrarRol}
          setMostrar={setMostrarRol}
          campos={camposRol}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{
            rol: 'select',
            referenciaId: 'select',
            activo: 'checkbox'
          }}
          labels={{
            rol: 'Rol en la Plataforma',
            referenciaId: labelReferencia,
            activo: 'Cuenta de Usuario Activa'
          }}
          selects={{
            rol: [
              { id: 'cliente', nombre: '🏢 Cliente / Empresa (Portal Corporativo)' },
              { id: 'admin', nombre: '👑 Administrador (Acceso total)' },
              { id: 'medico', nombre: '🩺 Médico / Especialista' },
              { id: 'contador', nombre: '💼 Contador / Facturación' },
              { id: 'paciente', nombre: '👤 Paciente (Portal de Resultados)' }
            ],
            referenciaId: opcionesReferencia
          }}
        />
      </div>
    </UI.ModalGeneral>
  );
}
