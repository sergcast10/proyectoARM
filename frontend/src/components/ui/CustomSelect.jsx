import { UIClasses } from '@/styles/UIClasses';
import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import { CheckIcon, ChevronUpDownIcon } from '@heroicons/react/24/solid';
import { useMemo } from 'react';

export default function CustomSelect({ 
  value, 
  onChange, 
  options = [], 
  label, 
  placeholder = "Seleccionar...",
  error,
  multiple = false,
  disabled = false,
  className = ""
}) {
  // Normalizar opciones
  const normalizedOptions = useMemo(() => {
    if (!options) return [];
    return options.map(op => {
      // Prioridad: value > id > valor > nombre
      const valorOp = typeof op === 'object' ? (op.value ?? op.id ?? op.valor ?? op.nombre) : op;
      // Prioridad etiqueta: label > nombre > texto > valor
      const texto = typeof op === 'object' ? (op.label ?? op.nombre ?? op.texto ?? String(valorOp)) : String(op);
      return { value: valorOp, label: texto };
    });
  }, [options]);

  const selectedOption = useMemo(() => {
    if (multiple) {
        if (!Array.isArray(value)) return [];
        return normalizedOptions.filter(o => value.includes(o.value));
    }
    return normalizedOptions.find(o => o.value === value) || null;
  }, [value, normalizedOptions, multiple]);

  const displayValue = useMemo(() => {
      if (multiple) 
      {
          if (!selectedOption || selectedOption.length === 0) return placeholder;
          return selectedOption.map(o => o.label).join(', ');
      }
      return selectedOption ? selectedOption.label : placeholder;
  }, [selectedOption, multiple, placeholder]);

  const styles = UIClasses.forms.customSelect;

  return (
    <div className={`${styles.wrapper} ${className}`}>
      <Listbox value={value} onChange={onChange} multiple={multiple} disabled={disabled}>
        {/* Usamos el render prop para state, aunque con v2 no es estrictamente necesario para anchor */}
        <div className="relative">
            <fieldset 
                className={`
                    ${styles.fieldset}
                    ${error ? styles.fieldsetError : styles.fieldsetNormal}
                    ${disabled ? styles.fieldsetDisabled : ''}
                `}
            >
                <legend className={styles.legend}>
                    {label}
                </legend>
                <ListboxButton className={styles.button}>
                    <span className={(!value || (Array.isArray(value) && value.length === 0)) ? styles.buttonTextUnselected : styles.buttonTextSelected}>
                        {displayValue}
                    </span>
                    <span className={styles.iconWrapper}>
                        <ChevronUpDownIcon className={styles.icon} aria-hidden="true" />
                    </span>
                </ListboxButton>
            </fieldset>

            <ListboxOptions anchor="bottom start" transition className={styles.optionsWrapper}>
                {normalizedOptions.length === 0 ? (
                    <div className={styles.optionEmpty}>No hay opciones disponibles</div>
                ) : (
                    normalizedOptions.map((opt, i) => (
                    <ListboxOption key={i} className={styles.optionItem} value={opt.value}>
                        {({ selected }) => (
                        <>
                            <span className={selected ? styles.optionTextSelected : styles.optionTextNormal}>
                                {opt.label}
                            </span>
                            {selected ? (
                            <span className={styles.checkIconWrapper}>
                                <CheckIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            ) : null}
                        </>
                        )}
                    </ListboxOption>
                    ))
                )}
            </ListboxOptions>
        </div>
      </Listbox>
      {error && <p className={styles.errorText}>{error}</p>}
    </div>
  );
}
