import React, { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { UIClasses } from '../../styles/UIClasses';

export const FormSection = ({ 
  titulo, 
  campos = [], 
  labels = {}, 
  tiposCampo = {}, 
  selects = {}, 
  initOpen = true 
}) => {
  const { register, formState: { errors } } = useFormContext();
  const [isOpen, setIsOpen] = useState(initOpen);

  return (
    <div className="space-y-4">
      {/* Header Sección */}
      {titulo && (
        <button 
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center justify-between w-full px-4 py-3 bg-slate-50/80 rounded-2xl border border-slate-100 group transition-all hover:bg-slate-100"
        >
          <span className={UIClasses.text.sectionTitle}>
            {titulo}
          </span>
          <ChevronDownIcon className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <Motion.div 
            {...UIClasses.motion.page}
            className={UIClasses.forms.grid}
          >
            {campos.map((campo) => {
              const label = labels[campo] || campo;
              const tipo = tiposCampo[campo] || "text";
              const error = errors[campo]?.message;

              return (
                <div key={campo} className={tipo === 'textarea' ? 'md:col-span-2' : ''}>
                  <label className={UIClasses.forms.label}>
                    {label}
                  </label>
                  
                  {tipo === 'select' ? (
                    <select 
                      {...register(campo)}
                      className={UIClasses.forms.select}
                    >
                      {selects[campo]?.map(opt => (
                        <option key={opt.id || opt} value={opt.id || opt}>
                          {opt.nombre || opt}
                        </option>
                      ))}
                    </select>
                  ) : tipo === 'checkbox' ? (
                    <div className="flex items-center gap-3 p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                      <input 
                        type="checkbox"
                        {...register(campo)}
                        className={UIClasses.forms.checkbox}
                      />
                      <span className={UIClasses.text.label}>Activo / Visible</span>
                    </div>
                  ) : (
                    <input 
                      type={tipo}
                      {...register(campo)}
                      className={UIClasses.forms.input}
                      placeholder={`Capturar ${label.toLowerCase()}...`}
                    />
                  )}
                  {error && (
                    <span className={UIClasses.text.error}>
                       ⚠ {error}
                    </span>
                  )}
                </div>
              );
            })}
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
