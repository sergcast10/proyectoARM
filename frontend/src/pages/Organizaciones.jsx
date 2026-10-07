import { useState, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { organizacionSchema } from '@/validators/OrganizacionValidator';
import { 
  BuildingOffice2Icon, 
  PlusIcon, 
  CheckCircleIcon, 
  XCircleIcon, 
  UserGroupIcon, 
  ShieldCheckIcon,
  PhoneIcon,
  EnvelopeIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';
import { toast } from 'react-toastify';
import { getOrganizaciones, createOrganizacion, toggleEstadoOrganizacion } from '../api/organizaciones';
import { UI } from '@/components/ui/UI';

export default function Organizaciones() {
  const [organizaciones, setOrganizaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(organizacionSchema),
    defaultValues: {
      plan: 'profesional'
    }
  });

  const cargarOrganizaciones = async () => {
    try {
      setLoading(true);
      const res = await getOrganizaciones();
      setOrganizaciones(res.data || []);
    } catch (err) {
      toast.error('Error al cargar la lista de organizaciones');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarOrganizaciones();
  }, []);

  const handleToggleEstado = async (org) => {
    const nuevoEstado = !org.activo;
    try {
      await toggleEstadoOrganizacion(org._id, nuevoEstado);
      toast.success(`Clínica ${nuevoEstado ? 'activada' : 'suspendida'} exitosamente`);
      cargarOrganizaciones();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No se pudo cambiar el estado');
    }
  };

  const onSubmit = async (data) => {
    try {
      setSubmitting(true);
      const payload = {
        nombre: data.nombre,
        slug: data.slug,
        razonSocial: data.razonSocial || data.nombre,
        rfc: data.rfc || 'XAXX010101000',
        telefono: data.telefono,
        email: data.email,
        direccion: data.direccion,
        plan: data.plan,
        adminInicial: {
          nombre: data.adminNombre,
          nickname: data.adminNickname,
          email: data.adminEmail,
          password: data.adminPassword
        }
      };

      await createOrganizacion(payload);
      toast.success('¡Nueva clínica registrada exitosamente con su administrador!');
      reset();
      setModalOpen(false);
      cargarOrganizaciones();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al registrar la organización');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <UI.Shell
      title="Gestión de Clínicas (SaaS)"
      subtitle="Administración multi-inquilino: añade y gestiona clínicas independientes"
      icon={BuildingOffice2Icon}
      actions={
        <UI.Btn
          variant="primary"
          icon={PlusIcon}
          onClick={() => setModalOpen(true)}
        >
          Nueva Clínica
        </UI.Btn>
      }
    >

      {/* Grid de Clínicas */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : organizaciones.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
          <BuildingOffice2Icon className="w-16 h-16 mx-auto text-slate-400 mb-3" />
          <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300">No hay organizaciones registradas</h3>
          <p className="text-sm text-slate-500">Crea la primera clínica haciendo clic en el botón superior.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {organizaciones.map((org) => (
            <Motion.div
              key={org._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white line-clamp-1">{org.nombre}</h3>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-mono">
                      {org.slug}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                      org.activo
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {org.activo ? <CheckCircleIcon className="w-4 h-4" /> : <XCircleIcon className="w-4 h-4" />}
                    {org.activo ? 'Activa' : 'Suspendida'}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-700/60 pt-4">
                  {org.rfc && (
                    <div className="flex items-center gap-2">
                      <ShieldCheckIcon className="w-4 h-4 text-slate-400" />
                      <span>RFC: <strong className="font-mono">{org.rfc}</strong></span>
                    </div>
                  )}
                  {org.email && (
                    <div className="flex items-center gap-2">
                      <EnvelopeIcon className="w-4 h-4 text-slate-400" />
                      <span className="truncate">{org.email}</span>
                    </div>
                  )}
                  {org.telefono && (
                    <div className="flex items-center gap-2">
                      <PhoneIcon className="w-4 h-4 text-slate-400" />
                      <span>{org.telefono}</span>
                    </div>
                  )}
                  {org.direccion && (
                    <div className="flex items-center gap-2">
                      <MapPinIcon className="w-4 h-4 text-slate-400" />
                      <span className="truncate">{org.direccion}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <UserGroupIcon className="w-4 h-4 text-slate-400" />
                    <span>Usuarios registrados: <strong>{org.totalUsuarios || 0}</strong></span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700/60 flex justify-between items-center">
                <span className="text-xs uppercase tracking-wider font-semibold text-indigo-600 dark:text-indigo-400">
                  Plan {org.plan}
                </span>

                <button
                  onClick={() => handleToggleEstado(org)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                    org.activo
                      ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-900/20 dark:hover:bg-rose-900/40'
                      : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:hover:bg-emerald-900/40'
                  }`}
                >
                  {org.activo ? 'Suspender' : 'Activar'}
                </button>
              </div>
            </Motion.div>
          ))}
        </div>
      )}

      {/* Modal Nueva Organización con UI Master */}
      <UI.ModalGeneral
        mostrar={modalOpen}
        onClose={() => setModalOpen(false)}
        titulo="Registrar Nueva Clínica"
        subtitulo="Crea una organización multi-inquilino con su administrador inicial y plan SaaS"
        icon={BuildingOffice2Icon}
        tamano="2xl"
        useForm={true}
        formId="formNuevaOrganizacion"
        onSubmit={handleSubmit(onSubmit)}
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <UI.Btn
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancelar
            </UI.Btn>
            <UI.Btn
              type="submit"
              form="formNuevaOrganizacion"
              variant="primary"
              disabled={submitting}
            >
              {submitting ? 'Creando...' : 'Guardar Clínica'}
            </UI.Btn>
          </div>
        }
      >
        <div className="space-y-5">
          <UI.SectionHeader title="1. Datos de la Clínica" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UI.Input
              label="Nombre Comercial *"
              placeholder="Ej. Centro Médico Santa Fe"
              error={errors.nombre?.message}
              {...register('nombre')}
            />

            <UI.Input
              label="Identificador / Slug *"
              placeholder="ej. santa-fe"
              className="font-mono"
              error={errors.slug?.message}
              {...register('slug')}
            />

            <UI.Input
              label="RFC"
              placeholder="XAXX010101000"
              className="uppercase font-mono"
              error={errors.rfc?.message}
              {...register('rfc')}
            />

            <div className="space-y-1.5 w-full min-w-0">
              <UI.Label variant="small">Plan SaaS</UI.Label>
              <UI.Select
                value={watch('plan')}
                onChange={(e) => setValue('plan', e?.target?.value ?? e, { shouldValidate: true })}
                options={[
                  { value: 'demo', label: 'Demo (Prueba)' },
                  { value: 'basico', label: 'Básico ($499/mes)' },
                  { value: 'profesional', label: 'Profesional ($999/mes)' },
                  { value: 'enterprise', label: 'Enterprise ($1,999/mes)' }
                ]}
              />
            </div>

            <div className="sm:col-span-2">
              <UI.Input
                label="Dirección"
                placeholder="Calle, número, colonia, ciudad"
                error={errors.direccion?.message}
                {...register('direccion')}
              />
            </div>
          </div>

          <UI.SectionHeader title="2. Administrador Inicial de la Clínica" className="pt-2" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UI.Input
              label="Nombre Completo *"
              placeholder="Dr. Juan Pérez"
              error={errors.adminNombre?.message}
              {...register('adminNombre')}
            />

            <UI.Input
              label="Usuario / Nickname *"
              placeholder="admin_santafe"
              error={errors.adminNickname?.message}
              {...register('adminNickname')}
            />

            <UI.Input
              label="Correo Electrónico *"
              type="email"
              placeholder="admin@santafe.com"
              error={errors.adminEmail?.message}
              {...register('adminEmail')}
            />

            <UI.Input
              label="Contraseña Inicial *"
              type="password"
              placeholder="Mínimo 6 caracteres"
              error={errors.adminPassword?.message}
              {...register('adminPassword')}
            />
          </div>
        </div>
      </UI.ModalGeneral>
    </UI.Shell>
  );
}
