import { XMarkIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { actualizarMedico, crearMedico } from '../../api/medicos';
import {
  Icon,
  VariantModalCompletoExterno,
  VariantModalCompletoInterno,
  alertError,
  buttonAdd,
  buttonDelete,
  divModalExterno,
  divModalInterno,
  formVariants,
  input,
  variantButton
} from '../../public/TailwindsTablas';
import { medicoValidator } from '../../validators/MedicoValidator';
export default function MedicoModal({ isOpen, onClose, medico }) {
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(medicoValidator),
    defaultValues: { precios: [] },
  });

  const capturarMedico = async (data) => {
    const preciosActualizados = watch('precios') || [];
    const payload = { ...data, precios: preciosActualizados };

    try 
    {
      if (medico?._id) 
      {
        const id = typeof medico._id === 'object' ? medico._id.toString() : medico._id;
        await actualizarMedico(id, payload);
      } 
      else 
      {
        console.log('Payload enviado:', payload);
        await crearMedico(payload);
      }
      alert('Médico guardado exitosamente');
      reset();
      onClose?.();
    } 
    catch (error) 
    {
      console.error('Error al guardar médico:', error?.message || error);
    }
  };

  useEffect(() => {
    if (medico) 
    {
      reset({ ...medico, precios: Array.isArray(medico.precios) ? medico.precios : [] });
    } 
    else 
    {
      reset({ precios: [] });
    }
  }, [medico, reset]);

  return (
    <AnimatePresence>
      {isOpen && (
        <Motion.div className={divModalExterno} variants={VariantModalCompletoExterno} initial="hidden" animate="visible" exit="exit">
          <Motion.div className={divModalInterno} variants={VariantModalCompletoInterno} initial="hidden" animate="visible" exit="exit">
              <Motion.button onClick={onClose} className= {buttonDelete} variants={variantButton}>
                <XMarkIcon className={Icon} />
              </Motion.button>
            <h2 className="text-xl font-bold mb-4 text-center">
              {medico ? 'Editar Médico' : 'Registrar Médico'}
            </h2>

            <Motion.form onSubmit={handleSubmit(capturarMedico)} className="grid grid-cols-1 md:grid-cols-2 gap-4" variants={formVariants} initial="hidden" animate="visible">
              {[
                { name: 'nombre', placeholder: 'Nombre' },
                { name: 'especialidad', placeholder: 'Especialidad' },
                { name: 'telefono', placeholder: 'Teléfono' },
                { name: 'email', placeholder: 'Email' },
              ].map(({ name, placeholder }) => (
                <div key={name}>
                  <input {...register(name)} placeholder={placeholder} className={input}/>
                  {errors[name] && (<p className= {alertError}>{errors[name].message}</p>)}
                </div>
              ))}

              <div className="col-span-2 flex justify-end gap-2 mt-4">

                <Motion.button type="submit" className={buttonAdd} disabled={isSubmitting} whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="4" fill="none" />
                      </svg>
                      Guardando...
                    </span>
                  ) : ('Guardar')}
                </Motion.button>
              </div>
            </Motion.form>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}