import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Swal from 'sweetalert2';
import {
  PlusIcon,
  PencilSquareIcon,
  TrashIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XMarkIcon,
  SparklesIcon,
  EyeIcon,
  EyeSlashIcon,
  ComputerDesktopIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import {
  ICONS_MAP,
  GRADIENTS_MAP,
  getServiciosKiosco,
  guardarServiciosKiosco,
  restaurarServiciosDefault,
  getIconComponent
} from '@/utils/kioscoConfig';

const kioscoModuloSchema = z.object({
  titulo: z.string().trim().min(1, 'El título del módulo es obligatorio'),
  subtitulo: z.string().optional().default(''),
  servicio: z.string().optional().default(''),
  prioridad: z.enum(['normal', 'preferencial', 'alta']),
  consultorio: z.string().trim().min(1, 'El consultorio o lugar físico es obligatorio'),
  iconoNombre: z.string().min(1),
  gradient: z.string().min(1),
  badge: z.string().optional().default(''),
  activo: z.boolean().default(true)
});

const extractSelectVal = (val) =>
  typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;

export default function ConfigurarKioscoModal({ isOpen, onClose }) {
  const styles = UIClasses.configurarKioscoModal;
  const [servicios, setServicios] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(kioscoModuloSchema),
    defaultValues: {
      titulo: '',
      subtitulo: '',
      servicio: '',
      prioridad: 'normal',
      consultorio: 'Consultorio 1',
      iconoNombre: 'CameraIcon',
      gradient: 'from-purple-600 to-indigo-800',
      badge: '',
      activo: true
    }
  });

  const form = watch();

  useEffect(() => {
    if (isOpen) {
      setServicios(getServiciosKiosco());
      setIsFormOpen(false);
      setEditingId(null);
    }
  }, [isOpen]);

  const handleOpenNewForm = () => {
    setEditingId(null);
    reset({
      titulo: 'Rayos X e Imagen',
      subtitulo: 'Radiografías, ultrasonidos y tomografías diagnósticas',
      servicio: 'Rayos X',
      prioridad: 'normal',
      consultorio: 'Consultorio 1',
      iconoNombre: 'CameraIcon',
      gradient: 'from-purple-600 to-indigo-800',
      badge: 'Gabinete de Imagen',
      activo: true
    });
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (item) => {
    setEditingId(item.id);
    reset({
      titulo: item.titulo || '',
      subtitulo: item.subtitulo || '',
      servicio: item.servicio || item.titulo || '',
      prioridad: item.prioridad || 'normal',
      consultorio: item.consultorio || 'Consultorio 1',
      iconoNombre: item.iconoNombre || 'UserIcon',
      gradient: item.gradient || 'from-blue-600 to-indigo-600',
      badge: item.badge || '',
      activo: item.activo !== false
    });
    setIsFormOpen(true);
  };

  const onSaveForm = (data) => {
    let updated = [];
    if (editingId) {
      updated = servicios.map(s => s.id === editingId ? { ...s, ...data } : s);
    } else {
      const newId = data.titulo.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Date.now().toString().slice(-4);
      const newServicio = {
        id: newId,
        ...data
      };
      updated = [...servicios, newServicio];
    }

    setServicios(updated);
    guardarServiciosKiosco(updated);
    setIsFormOpen(false);
    setEditingId(null);

    Swal.fire({
      icon: 'success',
      title: editingId ? 'Módulo Actualizado' : 'Módulo Agregado',
      text: 'El Kiosco táctil se ha actualizado en tiempo real.',
      timer: 1800,
      showConfirmButton: false
    });
  };

  const handleToggleActivo = (id) => {
    const updated = servicios.map(s => s.id === id ? { ...s, activo: !s.activo } : s);
    setServicios(updated);
    guardarServiciosKiosco(updated);
  };

  const handleDelete = (id, titulo) => {
    Swal.fire({
      title: `¿Eliminar "${titulo}"?`,
      text: 'Este botón desaparecerá de la pantalla del Kiosco.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444'
    }).then((res) => {
      if (res.isConfirmed) {
        const updated = servicios.filter(s => s.id !== id);
        setServicios(updated);
        guardarServiciosKiosco(updated);
        Swal.fire('Eliminado', 'El módulo ha sido removido del Kiosco.', 'success');
      }
    });
  };

  const handleResetDefaults = () => {
    Swal.fire({
      title: '¿Restaurar Módulos por Defecto?',
      text: 'Se restablecerán los 5 servicios originales de atención.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, restaurar',
      cancelButtonText: 'Cancelar'
    }).then((res) => {
      if (res.isConfirmed) {
        const def = restaurarServiciosDefault();
        setServicios(def);
        setIsFormOpen(false);
        Swal.fire('Restaurado', 'Módulos restaurados a la configuración inicial.', 'success');
      }
    });
  };

  const activosCount = servicios.filter(s => s.activo !== false).length;

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="Configuración de Módulos de Tickets (Kiosco)"
      tamano="4xl"
      footer={
        <UI.Flex justify="end" className="w-full">
          <UI.Btn variant="primary" onClick={onClose}>
            Cerrar Configuración
          </UI.Btn>
        </UI.Flex>
      }
    >
      <UI.Stack gap={6}>
        
        {/* Barra Superior con Estado y Acciones */}
        <UI.Box variant="bordered" className="!p-4 bg-slate-50/70">
          <div className={styles.statusBar}>
            <UI.Flex items="center" gap={3}>
              <span className={styles.statusIndicatorPulse} />
              <div className="flex flex-col">
                <span className={styles.statusTitle}>
                  {activosCount} de {servicios.length} Módulos Activos en Pantalla
                </span>
                <span className={styles.statusSubtitle}>
                  Sincronizado en vivo con Kiosco Táctil
                </span>
              </div>
            </UI.Flex>

            <UI.Flex items="center" gap={2}>
              <UI.Btn
                variant="secondary"
                size="sm"
                icon={ArrowPathIcon}
                onClick={handleResetDefaults}
                title="Restaurar módulos iniciales"
              >
                Por Defecto
              </UI.Btn>

              {!isFormOpen && (
                <UI.Btn
                  variant="primary"
                  size="sm"
                  icon={PlusIcon}
                  onClick={handleOpenNewForm}
                >
                  + Nuevo Módulo (Ej. Rayos X)
                </UI.Btn>
              )}
            </UI.Flex>
          </div>
        </UI.Box>

        {/* Formulario de Creación / Edición con UI.AnimatePresence */}
        <UI.AnimatePresence>
          {isFormOpen && (
            <UI.AnimatedBox
              animation="slide"
              className={styles.formContainer}
            >
              <form onSubmit={handleSubmit(onSaveForm)} noValidate className="space-y-6">
                <UI.Flex justify="between" items="center" className="border-b border-indigo-100 pb-3">
                  <UI.Flex items="center" gap={2}>
                    <SparklesIcon className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-sm font-black text-indigo-900 uppercase tracking-tight">
                      {editingId ? 'Editar Módulo de Atención' : 'Crear Nuevo Módulo de Atención'}
                    </h3>
                  </UI.Flex>
                  <UI.Btn
                    variant="secondary"
                    size="sm"
                    icon={XMarkIcon}
                    onClick={() => setIsFormOpen(false)}
                    title="Cerrar formulario"
                  />
                </UI.Flex>

                <UI.Grid cols={1} md={2} gap={4}>
                  <UI.Input
                    label="Título del Módulo"
                    placeholder="Ej. Rayos X e Imagenología"
                    required
                    error={errors.titulo?.message}
                    {...register('titulo')}
                  />

                  <UI.Input
                    label="Subtítulo / Descripción"
                    placeholder="Ej. Radiografías, ultrasonidos y tomografías"
                    {...register('subtitulo')}
                  />

                  <UI.Input
                    label="Nombre del Servicio / Destino"
                    placeholder="Ej. Rayos X (Para pantalla TV y cola)"
                    {...register('servicio')}
                  />

                  <UI.Input
                    label="Consultorio / Lugar Físico de Atención"
                    placeholder="Ej. Consultorio 5, Módulo A, Urgencias"
                    required
                    error={errors.consultorio?.message}
                    {...register('consultorio')}
                  />

                  <UI.Input
                    label="Etiqueta / Badge"
                    placeholder="Ej. Gabinete de Imagen"
                    {...register('badge')}
                  />

                  {/* Selector de Prioridad con UI.Select */}
                  <UI.Select
                    label="Nivel de Prioridad"
                    value={form.prioridad}
                    onChange={(val) => setValue('prioridad', extractSelectVal(val), { shouldValidate: true })}
                    options={[
                      { value: 'normal', label: '🟢 Normal (Fila estándar)' },
                      { value: 'preferencial', label: '🟡 Preferencial (Adultos mayores / Embarazo)' },
                      { value: 'alta', label: '🔴 Alta / Urgencia (Triage)' }
                    ]}
                  />

                  {/* Selector de Ícono con UI.Select */}
                  <UI.Select
                    label="Ícono Ilustrativo"
                    value={form.iconoNombre}
                    onChange={(val) => setValue('iconoNombre', extractSelectVal(val), { shouldValidate: true })}
                    options={Object.entries(ICONS_MAP).map(([key, item]) => ({
                      value: key,
                      label: item.label
                    }))}
                  />

                  {/* Paleta de Color / Gradiente */}
                  <div className="md:col-span-2 space-y-2">
                    <UI.Label variant="small">Color de la Tarjeta Táctil</UI.Label>
                    <div className={styles.colorGrid}>
                      {GRADIENTS_MAP.map((grad) => {
                        const isSelected = form.gradient === grad.value;
                        return (
                          <button
                            key={grad.id}
                            type="button"
                            onClick={() => setValue('gradient', grad.value, { shouldValidate: true })}
                            className={`${styles.colorButtonBase} ${isSelected ? styles.colorButtonActive : styles.colorButtonInactive}`}
                          >
                            <div className={`w-5 h-5 rounded-lg bg-gradient-to-br ${grad.value} shadow-sm shrink-0`} />
                            <span className="truncate">{grad.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </UI.Grid>

                {/* Vista Previa en Vivo */}
                <UI.Box variant="bordered" className="!p-4 bg-white/80 border-indigo-100">
                  <UI.Label variant="small" className="mb-3 block text-indigo-600">
                    Vista Previa del Botón en Kiosco:
                  </UI.Label>
                  <div className={`${styles.previewCard} bg-gradient-to-br ${form.gradient}`}>
                    <UI.Flex justify="between" items="start" className="mb-3">
                      <div className={styles.previewIconWrapper}>
                        {React.createElement(getIconComponent(form.iconoNombre), { className: 'w-6 h-6' })}
                      </div>
                      {form.badge && (
                        <UI.Badge variant="gray" className={styles.previewBadge}>
                          {form.badge}
                        </UI.Badge>
                      )}
                    </UI.Flex>
                    <h4 className={styles.previewTitle}>{form.titulo || 'Nombre del Módulo'}</h4>
                    <p className={styles.previewSubtitle}>{form.subtitulo || 'Descripción del servicio'}</p>
                  </div>
                </UI.Box>

                <UI.Flex justify="end" gap={2} className="pt-2 border-t border-indigo-100">
                  <UI.Btn variant="secondary" onClick={() => setIsFormOpen(false)}>
                    Cancelar
                  </UI.Btn>
                  <UI.Btn type="submit" variant="primary" icon={CheckCircleIcon}>
                    {editingId ? 'Guardar Cambios' : 'Crear Módulo'}
                  </UI.Btn>
                </UI.Flex>
              </form>
            </UI.AnimatedBox>
          )}
        </UI.AnimatePresence>

        {/* Listado de Módulos Actuales con UI.Grid y UI.Card */}
        {servicios.length === 0 ? (
          <UI.EmptyState
            icon={ComputerDesktopIcon}
            title="Sin módulos configurados"
            subtitle="Presiona '+ Nuevo Módulo' para agregar el primer servicio de atención al Kiosco."
          />
        ) : (
          <UI.Grid cols={1} md={2} gap={4}>
            {servicios.map((item) => {
              const Icon = getIconComponent(item.iconoNombre);
              const isActivo = item.activo !== false;

              return (
                <div
                  key={item.id}
                  className={isActivo ? styles.moduleCardActive : styles.moduleCardInactive}
                >
                  <div>
                    <UI.Flex justify="between" items="start" className="mb-3">
                      <div className={`${styles.moduleIconBox} bg-gradient-to-br ${item.gradient}`}>
                        <Icon className="w-6 h-6" />
                      </div>

                      <UI.Flex items="center" gap={1.5}>
                        <UI.Btn
                          variant={isActivo ? 'success' : 'secondary'}
                          size="sm"
                          icon={isActivo ? EyeIcon : EyeSlashIcon}
                          onClick={() => handleToggleActivo(item.id)}
                          title={isActivo ? 'Módulo Activo en Kiosco (Clic para ocultar)' : 'Módulo Oculto (Clic para activar)'}
                        />

                        <UI.Btn
                          variant="secondary"
                          size="sm"
                          icon={PencilSquareIcon}
                          onClick={() => handleOpenEditForm(item)}
                          title="Editar"
                        />

                        <UI.Btn
                          variant="danger"
                          size="sm"
                          icon={TrashIcon}
                          onClick={() => handleDelete(item.id, item.titulo)}
                          title="Eliminar"
                        />
                      </UI.Flex>
                    </UI.Flex>

                    <div className="space-y-1">
                      <UI.Flex items="center" gap={2}>
                        <h4 className={styles.moduleTitle}>
                          {item.titulo}
                        </h4>
                        {!isActivo ? (
                          <UI.Badge text="Oculto" variant="gray" />
                        ) : item.badge ? (
                          <UI.Badge text={item.badge} variant="info" />
                        ) : null}
                      </UI.Flex>
                      <p className={styles.moduleSubtitle}>
                        {item.subtitulo}
                      </p>
                    </div>
                  </div>

                  <div className={styles.moduleFooter}>
                    <div className="flex flex-col gap-0.5">
                      <span className={styles.moduleServiceLabel}>
                        Servicio: <span className={styles.moduleServiceName}>{item.servicio || item.titulo}</span>
                      </span>
                      <span className="text-[11px] font-bold text-indigo-600">
                        📍 Destino: <span className="font-black text-slate-800">{item.consultorio || 'Consultorio 1'}</span>
                      </span>
                    </div>
                    <UI.Badge
                      text={item.prioridad}
                      variant={
                        item.prioridad === 'alta' ? 'danger' :
                        item.prioridad === 'preferencial' ? 'warning' : 'info'
                      }
                    />
                  </div>
                </div>
              );
            })}
          </UI.Grid>
        )}

      </UI.Stack>
    </UI.ModalGeneral>
  );
}
