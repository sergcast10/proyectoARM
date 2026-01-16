import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { actualizarMedico, crearMedico } from '../../api/medicos';
import { buttonAdd } from '../../public/TailwindsTablas';
import { medicoValidator } from '../../validators/MedicoValidator';

import ModalGeneral from '../functions/ModalGeneral';
import ModalSeccionado from '../functions/ModalSeleccionado';

export default function MedicoModal({ isOpen, onClose, medico }) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(medicoValidator),
    defaultValues: {
      nombre: '',
      especialidad: '',
      cedulaProfesional: '',
      telefono: '',
      email: '',
      direccionConsultorio: '',
      porcentajeComision: 0
    }
  });

  const [mostrarProfesional, setMostrarProfesional] = useState(true);
  const [mostrarContacto, setMostrarContacto] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (medico) {
        reset({
          nombre: medico.nombre || '',
          especialidad: medico.especialidad || '',
          cedulaProfesional: medico.cedulaProfesional || '',
          telefono: medico.telefono || '',
          email: medico.email || '',
          direccionConsultorio: medico.direccionConsultorio || '',
          porcentajeComision: medico.porcentajeComision || 0
        });
      } else {
        reset({
          nombre: '',
          especialidad: '',
          cedulaProfesional: '',
          telefono: '',
          email: '',
          direccionConsultorio: '',
          porcentajeComision: 0
        });
      }
    }
  }, [isOpen, medico, reset]);

  const capturarMedico = async (data) => {
    try {
      if (medico?._id) {
        await actualizarMedico(medico._id, data);
        Swal.fire('Actualizado', 'Médico actualizado correctamente', 'success');
      } else {
        await crearMedico(data);
        Swal.fire('Registrado', 'Médico registrado correctamente', 'success');
      }
      cerrarModal();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error al guardar',
        text: error.response?.data?.message || error.message || 'Ocurrió un problema inesperado'
      });
    }
  };

  const cerrarModal = () => {
    reset();
    setMostrarProfesional(true);
    setMostrarContacto(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <ModalGeneral 
      titulo={medico ? 'Editar Médico' : 'Registrar Médico'} 
      mostrar={isOpen} 
      onClose={cerrarModal}
      useForm={true}
      formId="formMedico"
      onSubmit={handleSubmit(capturarMedico)}
      footer={
        <div className="flex justify-end gap-3 mt-4">
          <button type="button" onClick={cerrarModal} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition">
            Cancelar
          </button>
          <button type="submit" form="formMedico" className={buttonAdd} disabled={isSubmitting}>
            {isSubmitting ? 'Guardando...' : medico ? 'Actualizar Médico' : 'Registrar Médico'}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* 🏥 Perfil Profesional */}
        <ModalSeccionado
          titulo="Perfil Profesional"
          mostrar={mostrarProfesional}
          setMostrar={setMostrarProfesional}
          campos={['nombre', 'especialidad', 'cedulaProfesional']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          placeholders={{
            cedulaProfesional: 'Ej. 12345678'
          }}
        />

        {/* 📞 Contacto y Administración */}
        <ModalSeccionado
          titulo="Contacto y Administración"
          mostrar={mostrarContacto}
          setMostrar={setMostrarContacto}
          campos={['telefono', 'email', 'direccionConsultorio', 'porcentajeComision']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{
            porcentajeComision: 'number'
          }}
          placeholders={{
            porcentajeComision: '% de comisión por estudios'
          }}
        />
      </div>
    </ModalGeneral>
  );
}