import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { 
  KeyIcon, 
  DocumentCheckIcon, 
  ShieldCheckIcon, 
  ExclamationTriangleIcon,
  LockClosedIcon,
  ArrowUpTrayIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import { vincularEFirmaMedico } from '@/api/medicos';

const eFirmaSchema = z.object({
  fileCer: z.any().refine((file) => file instanceof File, 'Debe seleccionar el certificado público (.cer)'),
  fileKey: z.any().refine((file) => file instanceof File, 'Debe seleccionar la clave privada (.key)'),
  password: z.string().min(1, 'Ingrese la contraseña de su clave privada del SAT')
});

export default function EFirmaModal({ isOpen, onClose, medicoId, medicoNombre, estadoEFirma, onVinculadoSuccess }) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(eFirmaSchema),
    defaultValues: {
      fileCer: null,
      fileKey: null,
      password: ''
    }
  });

  const fileCer = watch('fileCer');
  const fileKey = watch('fileKey');

  if (!isOpen) return null;

  const onSubmit = async (data) => {
    try {
      const formData = new FormData();
      formData.append('cer', data.fileCer);
      formData.append('key', data.fileKey);
      formData.append('password', data.password);

      const res = await vincularEFirmaMedico(medicoId, formData);
      toast.success('🔒 e.firma del SAT vinculada y validada correctamente');
      if (onVinculadoSuccess) onVinculadoSuccess(res.data.data);
      reset();
      onClose();
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.response?.data?.error || 'Error al validar la e.firma del SAT';
      toast.error(errorMsg);
    }
  };

  const isLinked = estadoEFirma?.eFirmaVinculada;

  return (
    <UI.ModalGeneral
      titulo="Vincular e.firma (SAT) del Médico"
      mostrar={isOpen}
      onClose={onClose}
      tamano="2xl"
    >
      <div className="space-y-6">
        {/* Banner de Estado */}
        <div className={isLinked ? UIClasses.efirma.cardActive : UIClasses.efirma.cardPending}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isLinked ? (
                <ShieldCheckIcon className="w-8 h-8 text-emerald-600" />
              ) : (
                <ExclamationTriangleIcon className="w-8 h-8 text-amber-600 animate-bounce" />
              )}
              <div>
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                  {isLinked ? 'e.firma SAT Vinculada y Operativa' : 'e.firma Pendiente de Vinculación'}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isLinked 
                    ? `Médico: ${medicoNombre || 'Asignado'} — Habilitado para expedir firma legal` 
                    : 'Requisito legal para firmar expedientes y recetas médicas con validez legal (DGIS/SAT)'}
                </p>
              </div>
            </div>
            <span className={isLinked ? UIClasses.efirma.badgeLinked : UIClasses.efirma.badgeUnlinked}>
              {isLinked ? '✅ Habilitado' : '🔒 Bloqueado'}
            </span>
          </div>

          {isLinked && (
            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-emerald-200/60 text-xs">
              <div>
                <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-widest block">RFC Certificado</span>
                <span className={UIClasses.efirma.rfcText}>{estadoEFirma.eFirmaRFC || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-widest block">No. Serie Certificado</span>
                <span className={UIClasses.efirma.certText}>{estadoEFirma.eFirmaNumeroCertificado || 'N/A'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Formulario de Carga .cer y .key */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Campo Certificado .cer */}
            <div className={UIClasses.efirma.fileUploadArea}>
              <DocumentCheckIcon className="w-8 h-8 text-indigo-600 mx-auto group-hover:scale-110 transition-transform" />
              <label className="block text-xs font-bold text-slate-700 cursor-pointer">
                1. Certificado Público (.cer)
                <input 
                  type="file" 
                  accept=".cer"
                  className="hidden" 
                  onChange={(e) => setValue('fileCer', e.target.files?.[0] || null, { shouldValidate: true })}
                />
              </label>
              <p className="text-[10px] text-slate-400 font-mono truncate">
                {fileCer ? `✓ ${fileCer.name}` : 'Haga clic para examinar .cer'}
              </p>
              {errors.fileCer && <p className={UIClasses.forms.error}>{errors.fileCer.message}</p>}
            </div>

            {/* Campo Clave Privada .key */}
            <div className={UIClasses.efirma.fileUploadArea}>
              <KeyIcon className="w-8 h-8 text-purple-600 mx-auto group-hover:scale-110 transition-transform" />
              <label className="block text-xs font-bold text-slate-700 cursor-pointer">
                2. Clave Privada (.key)
                <input 
                  type="file" 
                  accept=".key"
                  className="hidden" 
                  onChange={(e) => setValue('fileKey', e.target.files?.[0] || null, { shouldValidate: true })}
                />
              </label>
              <p className="text-[10px] text-slate-400 font-mono truncate">
                {fileKey ? `✓ ${fileKey.name}` : 'Haga clic para examinar .key'}
              </p>
              {errors.fileKey && <p className={UIClasses.forms.error}>{errors.fileKey.message}</p>}
            </div>
          </div>

          {/* Campo Contraseña Clave Privada */}
          <div>
            <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
              3. Contraseña de la e.firma (Clave Privada)
            </label>
            <div className="relative">
              <input
                type="password"
                placeholder="Ingrese su clave privada del SAT..."
                className={`w-full px-4 py-3 bg-white border rounded-2xl text-sm font-medium focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all pr-10 ${errors.password ? 'border-rose-400' : 'border-slate-200'}`}
                {...register('password')}
              />
              <LockClosedIcon className="w-5 h-5 text-slate-400 absolute right-3 top-3.5" />
            </div>
            {errors.password && <p className={UIClasses.forms.error}>{errors.password.message}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <UI.Btn variant="secondary" onClick={onClose} type="button">
              Cancelar
            </UI.Btn>
            <UI.Btn 
              variant="primary" 
              type="submit" 
              icon={ArrowUpTrayIcon}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Validando e.firma con SAT...' : 'Vincular e.firma'}
            </UI.Btn>
          </div>
        </form>
      </div>
    </UI.ModalGeneral>
  );
}
