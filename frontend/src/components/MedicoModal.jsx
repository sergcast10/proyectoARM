import { actualizarMedico, crearMedico } from '@/api/medicos';
import { medicoValidator } from '@/validators/MedicoValidator';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { UIClasses } from '../../src/styles/UIClasses';

import ModalGeneral from '@/functions/ModalGeneral';
import ModalSeleccionado from '@/functions/ModalSeleccionado';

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
      apellidoPaterno: '',
      apellidoMaterno: '',
      curp: '',
      rfc: '',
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
          apellidoPaterno: medico.apellidoPaterno || '',
          apellidoMaterno: medico.apellidoMaterno || '',
          curp: medico.curp || '',
          rfc: medico.rfc || '',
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
          apellidoPaterno: '',
          apellidoMaterno: '',
          curp: '',
          rfc: '',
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
        <>
          <button type="button" onClick={cerrarModal} className={UIClasses.buttons.secondary}>
            Cancelar
          </button>
          <button type="submit" form="formMedico" className={UIClasses.buttons.primary} disabled={isSubmitting}>
            {isSubmitting ? 'Guardando...' : medico ? 'Actualizar Médico' : 'Registrar Médico'}
          </button>
        </>
      }
    >
      <div className={UIClasses.layout.pageContainer}>
        <ModalSeleccionado
          titulo="Perfil Profesional"
          mostrar={mostrarProfesional}
          setMostrar={setMostrarProfesional}
          campos={['nombre', 'apellidoPaterno', 'apellidoMaterno', 'curp', 'rfc', 'especialidad', 'cedulaProfesional']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          placeholders={{ cedulaProfesional: 'Ej. 12345678' }}
        />

        <ModalSeleccionado
          titulo="Contacto y Administración"
          mostrar={mostrarContacto}
          setMostrar={setMostrarContacto}
          campos={['telefono', 'email', 'direccionConsultorio', 'calle', 'numeroExterior', 'numeroInterior', 'colonia', 'codigoPostal', 'claveEntidadFederativa', 'porcentajeComision']}
          register={register}
          errors={errors}
          watch={watch}
          setValue={setValue}
          tiposCampo={{ porcentajeComision: 'number', direccionConsultorio: 'textarea' }}
          labels={{ 
            direccionConsultorio: 'Consultorio / Hospital',
            claveEntidadFederativa: 'Clave Entidad (INEGI)',
            numeroExterior: 'Núm. Ext',
            numeroInterior: 'Núm. Int'
          }}
          placeholders={{ 
            direccionConsultorio: 'Ej: Hospital de Especialidades, San José, Consultorio 204',
            calle: 'Ej: Av. Insurgentes',
            codigoPostal: 'Ej. 06000',
            claveEntidadFederativa: 'Ej. 09 (CDMX)',
            porcentajeComision: '% de comisión por estudios'
          }}
        />
      </div>
    </ModalGeneral>
  );
}


