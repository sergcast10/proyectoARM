// 📁 frontend/src/utils/kioscoConfig.js
import {
  UserIcon,
  BeakerIcon,
  HeartIcon,
  UserGroupIcon,
  CameraIcon,
  SparklesIcon,
  EyeIcon,
  DocumentTextIcon,
  BuildingOffice2Icon,
  ShieldCheckIcon,
  ClipboardDocumentCheckIcon,
  BoltIcon
} from '@heroicons/react/24/outline';

export const ICONS_MAP = {
  UserIcon: { label: 'Usuario / Médico', icon: UserIcon },
  BeakerIcon: { label: 'Matraz / Laboratorio', icon: BeakerIcon },
  HeartIcon: { label: 'Corazón / Preferencial', icon: HeartIcon },
  UserGroupIcon: { label: 'Grupo / Urgencias', icon: UserGroupIcon },
  CameraIcon: { label: 'Rayos X / Imagen', icon: CameraIcon },
  SparklesIcon: { label: 'Especialidad / IA', icon: SparklesIcon },
  EyeIcon: { label: 'Oftalmología / Visión', icon: EyeIcon },
  DocumentTextIcon: { label: 'Documento / Caja', icon: DocumentTextIcon },
  BuildingOffice2Icon: { label: 'Edificio / Admisión', icon: BuildingOffice2Icon },
  ShieldCheckIcon: { label: 'Escudo / Seguro', icon: ShieldCheckIcon },
  ClipboardDocumentCheckIcon: { label: 'Checkup / Evaluación', icon: ClipboardDocumentCheckIcon },
  BoltIcon: { label: 'Rápido / Triage', icon: BoltIcon }
};

export const GRADIENTS_MAP = [
  { id: 'blue', label: 'Azul Institucional', value: 'from-blue-600 to-indigo-600', preview: 'bg-blue-600' },
  { id: 'cyan', label: 'Cyan / Laboratorio', value: 'from-blue-700 to-sky-600', preview: 'bg-sky-600' },
  { id: 'purple', label: 'Púrpura / Rayos X', value: 'from-purple-600 to-indigo-800', preview: 'bg-purple-600' },
  { id: 'amber', label: 'Ámbar / Preferencial', value: 'from-amber-500 to-orange-600', preview: 'bg-amber-500' },
  { id: 'red', label: 'Rojo / Urgencias', value: 'from-red-600 to-rose-700', preview: 'bg-red-600' },
  { id: 'emerald', label: 'Esmeralda / Preventiva', value: 'from-emerald-600 to-teal-700', preview: 'bg-emerald-600' },
  { id: 'pink', label: 'Rosa / Maternidad', value: 'from-pink-600 to-rose-600', preview: 'bg-pink-600' },
  { id: 'slate', label: 'Grafito / Caja', value: 'from-slate-800 to-slate-900', preview: 'bg-slate-800' }
];

export const SERVICIOS_DEFAULT = [
  {
    id: 'consulta',
    titulo: 'Consulta General',
    subtitulo: 'Atención médica general y valoración inicial',
    iconoNombre: 'UserIcon',
    servicio: 'Consulta General',
    prioridad: 'normal',
    consultorio: 'Consultorio 5',
    gradient: 'from-blue-600 to-indigo-600',
    badge: 'Atención General',
    activo: true
  },
  {
    id: 'laboratorio',
    titulo: 'Laboratorio Clínico',
    subtitulo: 'Toma de muestras de sangre, orina y análisis clínicos',
    iconoNombre: 'BeakerIcon',
    servicio: 'Laboratorio',
    prioridad: 'normal',
    consultorio: 'Módulo Toma de Muestras',
    gradient: 'from-blue-700 to-sky-600',
    badge: 'Toma de Muestras',
    activo: true
  },
  {
    id: 'rayos-x',
    titulo: 'Rayos X e Imagen',
    subtitulo: 'Radiografías, ultrasonidos y tomografías diagnósticas',
    iconoNombre: 'CameraIcon',
    servicio: 'Rayos X',
    prioridad: 'normal',
    consultorio: 'Gabinete de Imagenología',
    gradient: 'from-purple-600 to-indigo-800',
    badge: 'Gabinete de Imagen',
    activo: true
  },
  {
    id: 'preferencial',
    titulo: 'Atención Preferencial',
    subtitulo: 'Adultos mayores, mujeres embarazadas y movilidad reducida',
    iconoNombre: 'HeartIcon',
    servicio: 'Consulta General',
    prioridad: 'preferencial',
    consultorio: 'Consultorio 1',
    gradient: 'from-amber-500 to-orange-600',
    badge: 'Prioridad 🟡',
    activo: true
  },
  {
    id: 'urgencias',
    titulo: 'Urgencias / Triage',
    subtitulo: 'Valoración médica inmediata por malestar agudo',
    iconoNombre: 'UserGroupIcon',
    servicio: 'Urgencias',
    prioridad: 'alta',
    consultorio: 'Módulo de Triage',
    gradient: 'from-red-600 to-rose-700',
    badge: 'Urgencia 🔴',
    activo: true
  }
];

const STORAGE_KEY = 'labsys_kiosco_servicios_v2';

export const getServiciosKiosco = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return SERVICIOS_DEFAULT;
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Asegurar que cada servicio tenga asignado su consultorio
      return parsed.map((item) => ({
        ...item,
        consultorio: item.consultorio || (item.id === 'consulta' ? 'Consultorio 5' : (item.id === 'urgencias' ? 'Módulo de Triage' : 'Consultorio 1'))
      }));
    }
    return SERVICIOS_DEFAULT;
  } catch (err) {
    console.error('Error al leer configuración del kiosco:', err);
    return SERVICIOS_DEFAULT;
  }
};

export const guardarServiciosKiosco = (servicios) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(servicios));
    window.dispatchEvent(new CustomEvent('kiosco:config_updated', { detail: servicios }));
  } catch (err) {
    console.error('Error al guardar configuración del kiosco:', err);
  }
};

export const restaurarServiciosDefault = () => {
  guardarServiciosKiosco(SERVICIOS_DEFAULT);
  return SERVICIOS_DEFAULT;
};

export const getIconComponent = (iconoNombre) => {
  return ICONS_MAP[iconoNombre]?.icon || UserIcon;
};
