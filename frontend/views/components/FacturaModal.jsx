import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { facturaValidator } from '../../validators/FacturaValidator';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { crearFactura } from '@/api/facturas';
import {
  VariantModalCompletoInterno,
  VariantModalCompletoExterno,
  divModalInterno,
  divModalExterno,
  input,
  alertError,
  buttonAdd
} from '../../public/TailwindsTablas';

export default function FacturaModal({ isOpen, onClose }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(facturaValidator),
    defaultValues: {
      clienteNumero: '',
      rfc: '',
      descripcionServicio: '',
      regimenFiscal: '',
      direccionFiscal: '',
      serie: '',
      folio: '',
      lugarExpedicion: '',
      fechaEmision: '',
      fechaCertificacion: '',
      noCertificado: '',
      noCertificadoSAT: '',
    },
  });

  const capturarFactura = async (data) => {
    const payload = {
      ...data,
      fechaEmision: new Date(data.fechaEmision).toISOString(),
      fechaCertificacion: new Date(data.fechaCertificacion).toISOString(),
    };

    try {
      console.log('Datos enviados:', payload);
      await crearFactura(payload);
      reset();
      onClose?.();
    } catch (error) {
      console.error('Error al guardar factura:', error?.message || error);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <Motion.div className={divModalExterno} variants={VariantModalCompletoExterno} initial="hidden" animate="visible" exit="exit">
          <Motion.div className={divModalInterno} variants={VariantModalCompletoInterno} initial="hidden" animate="visible" exit="exit">
            <h2 className="text-xl font-bold mb-4">🧾 Crear nueva factura</h2>

            <Motion.form onSubmit={handleSubmit(capturarFactura)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { name: 'clienteNumero', placeholder: 'Número de cliente' },
                { name: 'rfc', placeholder: 'RFC' },
                { name: 'descripcionServicio', placeholder: 'Descripción del servicio' },
                { name: 'regimenFiscal', placeholder: 'Régimen fiscal' },
                { name: 'direccionFiscal', placeholder: 'Dirección fiscal' },
                { name: 'serie', placeholder: 'Serie' },
                { name: 'folio', placeholder: 'Folio' },
                { name: 'lugarExpedicion', placeholder: 'Lugar de expedición' },
                { name: 'fechaEmision', type: 'date' },
                { name: 'fechaCertificacion', type: 'date' },
                { name: 'noCertificado', placeholder: 'No. Certificado' },
                { name: 'noCertificadoSAT', placeholder: 'No. Certificado SAT' },
              ].map(({ name, placeholder, type = 'text' }) => (
                <div key={name}>
                  <input {...register(name)} placeholder={placeholder} type={type} className={input}/>
                  {errors[name] && (<p className={alertError}>{errors[name].message}</p>)}
                </div>
              ))}

              <div className="flex justify-end mt-4 col-span-2 space-x-2">
                <button type="button" onClick={onClose} className="px-4 py-2 border rounded">
                  Cancelar
                </button>
                <button type="submit" className={buttonAdd} disabled={isSubmitting}>
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="4" fill="none" />
                      </svg>
                      Guardando...
                    </span>
                  ) : ('Guardar')}
                </button>
              </div>
            </Motion.form>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}