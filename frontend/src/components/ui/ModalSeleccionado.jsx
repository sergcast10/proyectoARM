import React, { useState } from 'react';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';

const DEFAULT_LABEL_MAP = {
  clienteId: 'Cliente',
  nombre: 'Nombre(s)',
  apellidoPaterno: 'Apellido Paterno',
  apellidoMaterno: 'Apellido Materno',
  genero: 'Género',
  fechaNacimiento: 'Fecha de Nacimiento',
  curp: 'CURP',
  telefono: 'Teléfono',
  email: 'Correo Electrónico',
  direccion: 'Dirección',
  entidadFederativa: 'Estado / Entidad',
  municipio: 'Municipio / Ciudad',
  padreTutor: 'Padre o Tutor',
  tipoSangre: 'Tipo de Sangre',
  alergias: 'Alergias Conocidas',
  avisosMedicos: 'Avisos Médicos / Alertas',
  comentarios: 'Notas / Comentarios',
  ofertas: 'Acepta promociones y ofertas',
  activo: 'Estado Activo',
  tipoPago: 'Forma de Pago',
  codigoPostal: 'Código Postal',
  rfc: 'RFC',
  cfdi: 'Uso de CFDI',
  regimenFiscal: 'Régimen Fiscal',
  metodoEnvio: 'Método de Envío',
  especialidad: 'Especialidad',
  cedula: 'Cédula Profesional'
};

const formatFieldLabel = (key) => {
  if (DEFAULT_LABEL_MAP[key]) return DEFAULT_LABEL_MAP[key];
  const spaced = key.replace(/([A-Z])/g, ' $1');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

export default function ModalSeleccionado({
  setValue, 
  titulo,
  title,
  campos = [],
  mostrar: propMostrar,
  setMostrar: propSetMostrar,
  register,
  errors,
  watch,
  selects = {},
  tiposCampo = {},
  onChangeHandlers = {},
  labels = {},
  readOnlyFields = [],
  placeholders = {},
  children
}) {
  const [internalMostrar, setInternalMostrar] = useState(propMostrar !== undefined ? propMostrar : true);

  // Detectar si el padre controla activamente el estado con un setter real
  const isControlled = propMostrar !== undefined && typeof propSetMostrar === 'function' && propSetMostrar.toString().replace(/\s+/g, '') !== '()=>{}';
  const mostrar = isControlled ? propMostrar : internalMostrar;

  const handleToggle = () => {
    if (isControlled) {
      propSetMostrar(!propMostrar);
    } else {
      setInternalMostrar(prev => !prev);
    }
  };

  const displayTitle = titulo || title;
  const styles = UIClasses.modals.selection;

  return (
    <div className={styles.container}>
      <div 
        className={styles.header} 
        onClick={handleToggle}
      >
        <div className="flex items-center gap-2.5">
          <span className="w-1.5 h-4 rounded-full bg-indigo-500"></span>
          <h3 className={styles.title}>{displayTitle}</h3>
          {campos.length > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-600 font-bold">
              {campos.length} campos
            </span>
          )}
        </div>
        <button type="button" className={styles.toggle} aria-label="Colapsar o expandir sección">
          <Motion.div
            animate={{ rotate: mostrar ? 0 : -90 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDownIcon className="w-4 h-4" />
          </Motion.div>
        </button>
      </div>

      <AnimatePresence>
        {mostrar && (
          <Motion.div
            key={displayTitle}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-visible"
          >
            <div className={styles.grid}>
              {children ? children : campos.map((campo) => {
                const tipo = tiposCampo[campo] || 'text';
                const etiqueta = labels[campo] || formatFieldLabel(campo);

                const handleFieldChange = (valor, options = {}) => {
                  const valorLimpio = (valor && typeof valor === 'object' && ('target' in valor || 'value' in valor))
                    ? (valor.target?.value ?? valor.value)
                    : valor;

                  const opts = typeof options === 'object' && !Array.isArray(options) && options !== null ? options : {};

                  if (setValue && typeof setValue === 'function') {
                    setValue(campo, valorLimpio, { 
                      shouldValidate: true, 
                      shouldDirty: true,
                      ...opts 
                    });
                  }
                  if (onChangeHandlers[campo]) {
                    onChangeHandlers[campo](valorLimpio);
                  }
                };

                return (
                  <div key={campo} className={UIClasses.tables.cellStack}>
                    <UI.DynamicField 
                      campo={campo} 
                      tipo={tipo} 
                      etiqueta={etiqueta}
                      errors={errors} 
                      watch={watch} 
                      register={register} 
                      handleFieldChange={handleFieldChange} 
                      selects={selects}
                      readOnlyFields={readOnlyFields}
                      placeholders={placeholders}
                    />
                  </div>
                );
              })}
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
