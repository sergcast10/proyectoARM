import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { listaClientes } from '../../api/clientes';
import { actualizarPaciente, crearPaciente } from '../../api/paciente';
import { buttonAdd } from '../../public/TailwindsTablas';
import { pacienteSchema } from '../../validators/PacienteValidator';
import ModalGeneral from '../functions/ModalGeneral';
import ModalSeccionado from '../functions/ModalSeleccionado';

export default function PacienteModal({ isOpen,onClose, paciente }) {
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(pacienteSchema),
    defaultValues: {
      nombre: '',
      apellido: '',
      genero: '',
      fechaNacimiento: '',
      curp: '',
      telefono: '',
      direccion: '',
      email: '',
      padreTutor: '',
      tipoSangre: 'N/A',
      alergias: '',
      avisosMedicos: '',
      comentarios: '',
      ofertas: false,
      clienteId: ''
    }
  });

  const [clientes, setClientes] = useState([]);
  
  // Toggles de secciones
  const [mostrarIdentidad, setMostrarIdentidad] = useState(true);
  const [mostrarContacto, setMostrarContacto] = useState(false);
  const [mostrarMedico, setMostrarMedico] = useState(false);
  const [mostrarHistorial, setMostrarHistorial] = useState(false);
  const [mostrarExtras, setMostrarExtras] = useState(false);

  // Cálculo de edad dinámica
  const fechaNac = watch('fechaNacimiento');
  const calcularEdad = (fecha) => {
    if (!fecha) return null;
    const nacimiento = new Date(fecha);
    const hoy = new Date();
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad >= 0 ? `${edad} años` : null;
  };
  const edadActual = calcularEdad(fechaNac);

  const cerrarModal = () => {
    reset({
      clienteId: '',
      nombre: '',
      apellido: '',
      curp: '',
      telefono: '',
      direccion: '',
      email: '',
      padreTutor: '',
      genero: '',
      fechaNacimiento: '',
      tipoSangre: 'N/A',
      alergias: '',
      avisosMedicos: '',
      comentarios: '',
      ofertas: false
    });
     onClose();
  };

  const capturarPaciente = async (data) => {
    const clienteObj = clientes.find((c) => c._id === data.clienteId);
    if (!clienteObj) {
      Swal.fire({
        icon: 'error',
        title: 'Cliente inválido',
        text: 'Debes seleccionar un cliente válido'
      });
      return;
    }

    let fechaNacimientoValida;
    try {
      const fecha = new Date(data.fechaNacimiento);
      if (isNaN(fecha.getTime())) throw new Error('Fecha inválida');
      fechaNacimientoValida = fecha.toISOString();
    } catch (e) {
      Swal.fire({
        icon: 'error',
        title: 'Fecha inválida',
        text: 'La fecha de nacimiento no tiene un formato válido'
      });
      console.error(e);
      return;
    }

    const { clienteId, ...rest } = data;
    const pacienteData = {
      ...rest,
      clienteId,
      fechaNacimiento: fechaNacimientoValida,
      comentarios:
        typeof data.comentarios === 'string'
          ? data.comentarios.replace(/<[^>]+>/g, '')
          : '',
      ofertas: Boolean(data.ofertas)
    };

    try {
      if (paciente && paciente._id) {
        await actualizarPaciente(paciente._id, pacienteData);
        Swal.fire('Actualizado', 'Paciente actualizado correctamente', 'success');
      } else {
        await crearPaciente(pacienteData);
        Swal.fire('Registrado', 'Paciente creado correctamente', 'success');
      }
      cerrarModal();
    } catch (error) {
      const mensaje =
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Ocurrió un problema inesperado';
      Swal.fire({ icon: 'error', title: 'Error al guardar', text: mensaje });
      console.error('Error al guardar paciente:', error);
    }
  };

  const cargarClientes = async () => {
    try {
      const res = await listaClientes();
      setClientes(res.data || []);
    } catch (error) {
      console.error('Error al cargar clientes:', error.message);
    }
  };

  useEffect(() => {
    if (isOpen) {
      cargarClientes();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && paciente && clientes.length > 0) {
      Object.entries(paciente).forEach(([key, value]) => {
        if (key === 'fechaNacimiento') {
          const fecha = new Date(value).toISOString().split('T')[0];
          setValue(key, fecha);
        } else if (key === 'cliente') {
          const clienteId = value?.id || value;
          const existe = clientes.some((c) => c._id === clienteId);
          if (existe) setValue('clienteId', clienteId);
        } else {
          setValue(key, value);
        }
      });
    }
  }, [isOpen, paciente, clientes, setValue]);

  if (!isOpen) return null;

  return (
    <ModalGeneral 
      titulo={paciente ? 'Editar Paciente' : 'Registrar Paciente'} 
      mostrar={isOpen} 
      onClose={cerrarModal}
      useForm={true}
      formId="formPaciente"
      onSubmit={handleSubmit(capturarPaciente)}
      footer={
        <div className="flex justify-end gap-3 mt-4">
          <button type="button" onClick={cerrarModal} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">
            Cancelar
          </button>
          <button type="submit" form="formPaciente" className={buttonAdd} disabled={isSubmitting}>
            {isSubmitting ? 'Guardando...' : paciente ? 'Actualizar Paciente' : 'Registrar Paciente'}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* 🆔 Identidad */}
        <ModalSeccionado
          titulo="Identidad y Registro"
          mostrar={mostrarIdentidad}
          setMostrar={setMostrarIdentidad}
          campos={['clienteId', 'nombre', 'apellido', 'genero', 'fechaNacimiento', 'curp']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{
            clienteId: 'select',
            genero: 'select',
            fechaNacimiento: 'date'
          }}
          selects={{
            clienteId: clientes.map((c) => ({ id: c._id, nombre: c.nombre })),
            genero: ['Masculino', 'Femenino', 'Otro']
          }}
        />
        
        {edadActual && (
          <div className="px-4 -mt-2 mb-4">
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
              Edad calculada: {edadActual}
            </span>
          </div>
        )}

        {/* 📞 Contacto */}
        <ModalSeccionado
          titulo="Información de Contacto"
          mostrar={mostrarContacto}
          setMostrar={setMostrarContacto}
          campos={['telefono', 'email', 'direccion', 'padreTutor']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
        />

        {/* 🩺 Perfil Médico */}
        <ModalSeccionado
          titulo="Perfil Médico y Alertas"
          mostrar={mostrarMedico}
          setMostrar={setMostrarMedico}
          campos={['tipoSangre', 'alergias', 'avisosMedicos']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{
            tipoSangre: 'select',
            avisosMedicos: 'text'
          }}
          selects={{
            tipoSangre: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'N/A']
          }}
        />

        {/* 📜 Historial Clínica (Expansión futura) */}
        <div className="border rounded-xl overflow-hidden bg-white border-gray-200">
          <button
            type="button"
            onClick={() => setMostrarHistorial(!mostrarHistorial)}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
          >
            <span className="font-semibold text-gray-700 flex items-center gap-2">
              📅 Historial del Paciente
              <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded uppercase tracking-wider">Próximamente</span>
            </span>
            <span className="text-gray-400">{mostrarHistorial ? '▾' : '▸'}</span>
          </button>
          
          {mostrarHistorial && (
            <div className="p-8 text-center border-t border-gray-100 bg-gray-50/50">
              <div className="bg-white inline-flex p-3 rounded-full shadow-sm mb-3">
                <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-sm text-gray-500 font-medium">Línea de tiempo en desarrollo</p>
              <p className="text-xs text-gray-400 mt-1">Aquí podrás ver todas las cotizaciones y estudios realizados.</p>
            </div>
          )}
        </div>

        {/* 📝 Otros */}
        <ModalSeccionado
          titulo="Notas Adicionales"
          mostrar={mostrarExtras}
          setMostrar={setMostrarExtras}
          campos={['comentarios', 'ofertas']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{
            comentarios: 'editor',
            ofertas: 'checkbox'
          }}
          onChangeHandlers={{
            comentarios: (valor) => setValue('comentarios', valor)
          }}
        />
      </div>
    </ModalGeneral>
  );
}