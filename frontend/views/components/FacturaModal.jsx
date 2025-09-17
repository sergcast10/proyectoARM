import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { facturaValidator } from '../../validators/facturaValidator';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { crearFactura } from '../../api/facturas';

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
      fechaEmision: '',         // formato input date: YYYY-MM-DD
      fechaCertificacion: '',   // formato input date: YYYY-MM-DD
      noCertificado: '',
      noCertificadoSAT: '',
      // Nota: Removidos totalServicios, totalImpuestos, totalFactura (no existen en el modelo)
    },
  });

  const capturarFactura = async (data) => {
    // Normaliza fechas a Date para que Mongoose las acepte
  const payload = {
    ...data,
    fechaEmision: new Date(data.fechaEmision).toISOString(),
    fechaCertificacion: new Date(data.fechaCertificacion).toISOString()
  };

    try 
    {
      console.log('Datos enviados:', payload);
      await crearFactura(payload);
      reset();
      onClose?.();

    } 
    
    catch (error) 
    {
      console.error('Error al guardar factura:', error?.message || error);
    }
  };
 
 
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50">
          <Motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3 }} className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl p-6 w-full max-w-3xl border border-gray-300 dark:border-gray-700">
            <h2 className="text-xl font-bold mb-4">🧾 Crear nueva factura</h2>

            <form onSubmit={handleSubmit(capturarFactura)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <input {...register('clienteNumero')} placeholder="Número de cliente" className="w-full border p-2" />
                {errors.clienteNumero && <p className="text-red-500 text-sm">{errors.clienteNumero.message}</p>}
              </div>

              <div>
                <input {...register('rfc')} placeholder="RFC" className="w-full border p-2" />
                {errors.rfc && <p className="text-red-500 text-sm">{errors.rfc.message}</p>}
              </div>

              <div>
                <input {...register('descripcionServicio')} placeholder="Descripción del servicio" className="w-full border p-2" />
                {errors.descripcionServicio && <p className="text-red-500 text-sm">{errors.descripcionServicio.message}</p>}
              </div>

              <div>
                <input {...register('regimenFiscal')} placeholder="Régimen fiscal" className="w-full border p-2" />
                {errors.regimenFiscal && <p className="text-red-500 text-sm">{errors.regimenFiscal.message}</p>}
              </div>

              <div>
                <input {...register('direccionFiscal')} placeholder="Dirección fiscal" className="w-full border p-2" />
                {errors.direccionFiscal && <p className="text-red-500 text-sm">{errors.direccionFiscal.message}</p>}
              </div>

              <div>
                <input {...register('serie')} placeholder="Serie" className="w-full border p-2" />
                {errors.serie && <p className="text-red-500 text-sm">{errors.serie.message}</p>}
              </div>

              <div>
                <input {...register('folio')} placeholder="Folio" className="w-full border p-2" />
                {errors.folio && <p className="text-red-500 text-sm">{errors.folio.message}</p>}
              </div>

              <div>
                <input {...register('lugarExpedicion')} placeholder="Lugar de expedición" className="w-full border p-2" />
                {errors.lugarExpedicion && <p className="text-red-500 text-sm">{errors.lugarExpedicion.message}</p>}
              </div>

              <div>
                <input type="date" {...register('fechaEmision')} className="w-full border p-2" />
                {errors.fechaEmision && <p className="text-red-500 text-sm">{errors.fechaEmision.message}</p>}
              </div>

              <div>
                <input type="date" {...register('fechaCertificacion')} className="w-full border p-2" />
                {errors.fechaCertificacion && <p className="text-red-500 text-sm">{errors.fechaCertificacion.message}</p>}
              </div>

              <div>
                <input {...register('noCertificado')} placeholder="No. Certificado" className="w-full border p-2" />
                {errors.noCertificado && <p className="text-red-500 text-sm">{errors.noCertificado.message}</p>}
              </div>

              <div>
                <input {...register('noCertificadoSAT')} placeholder="No. Certificado SAT" className="w-full border p-2" />
                {errors.noCertificadoSAT && <p className="text-red-500 text-sm">{errors.noCertificadoSAT.message}</p>}
              </div>

              <div className="flex justify-end mt-4 col-span-2 space-x-2">
                <button type="button" onClick={onClose} className="px-4 py-2 border rounded">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded" disabled={isSubmitting}>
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
            </form>
          </Motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}