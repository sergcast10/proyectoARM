import React, { useState } from 'react';
import { useFormContext, Controller } from 'react-hook-form';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { UIClasses } from '../../styles/UIClasses';
import { UI } from '../ui/UI';

export const FormSection = ({ 
  titulo, 
  campos = [], 
  labels = {}, 
  tiposCampo = {}, 
  selects = {}, 
  initOpen = true 
}) => {
  const { register, control, formState: { errors } } = useFormContext();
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

      <UI.AnimatePresence>
        {isOpen && (
          <UI.AnimatedBox 
            animation="entrance"
            className={UIClasses.forms.grid}
          >
            {campos.map((campo) => {
              const label = labels[campo] || campo;
              const tipo = tiposCampo[campo] || "text";
              const error = errors[campo]?.message;

              return (
                <div key={campo} className={tipo === 'textarea' ? 'md:col-span-2' : ''}>
                  {tipo === 'select' ? (
                    <Controller
                      name={campo}
                      control={control}
                      render={({ field }) => (
                        <UI.Select
                          label={label}
                          value={field.value}
                          onChange={field.onChange}
                          options={selects[campo]?.map(opt => ({
                            value: typeof opt === 'object' ? (opt.id ?? opt.value ?? opt.valor ?? opt.nombre) : opt,
                            label: typeof opt === 'object' ? (opt.nombre ?? opt.label ?? opt.texto ?? String(opt)) : String(opt)
                          }))}
                          error={error}
                        />
                      )}
                    />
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
          </UI.AnimatedBox>
        )}
      </UI.AnimatePresence>
    </div>
  );
};
