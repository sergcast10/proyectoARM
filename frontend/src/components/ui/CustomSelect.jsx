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
  // Extraer valor plano
  const rawValue = useMemo(() => {
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return value.target?.value ?? value.value ?? value.id ?? '';
    }
    return value;
  }, [value]);

  // Normalizar opciones (prioridad: value > id > valor > nombre, label > nombre > texto > valor)
  const normalizedOptions = useMemo(() => {
    if (!options) return [];
    return options.map(op => {
      const valorOp = typeof op === 'object' && op !== null ? (op.value ?? op.id ?? op.valor ?? op.nombre) : op;
      const texto = typeof op === 'object' && op !== null ? (op.label ?? op.nombre ?? op.texto ?? String(valorOp)) : String(op);
      return { value: valorOp, label: texto };
    });
  }, [options]);

  const selectedOption = useMemo(() => {
    if (multiple) {
      if (!Array.isArray(rawValue)) return [];
      return normalizedOptions.filter(o => rawValue.includes(o.value) || rawValue.some(v => String(v) === String(o.value)));
    }
    return normalizedOptions.find(o => o.value === rawValue || String(o.value) === String(rawValue)) || null;
  }, [rawValue, normalizedOptions, multiple]);

  const displayValue = useMemo(() => {
    if (multiple) {
      if (!selectedOption || selectedOption.length === 0) return placeholder;
      return selectedOption.map(o => o.label).join(', ');
    }
    return selectedOption ? selectedOption.label : placeholder;
  }, [selectedOption, multiple, placeholder]);

  const isUnselected = !rawValue || (Array.isArray(rawValue) && rawValue.length === 0);

  const handleListboxChange = (newVal) => {
    if (!onChange) return;
    const cleanVal = typeof newVal === 'object' && newVal !== null && !Array.isArray(newVal)
      ? (newVal.target?.value ?? newVal.value ?? newVal.id ?? newVal)
      : newVal;

    const syntheticEvent = {
      target: { value: cleanVal, name: '' },
      currentTarget: { value: cleanVal, name: '' },
      value: cleanVal,
      toString: () => String(cleanVal ?? ''),
      valueOf: () => cleanVal,
      toJSON: () => cleanVal
    };

    // Llamar con el evento sintético (para que e.target.value funcione siempre)
    // y como segundo argumento el valor limpio plano
    onChange(syntheticEvent, cleanVal);
  };

  return (
    <div className={`relative w-full transition-all duration-300 ${className}`}>
      {label && (
        <label className="absolute -top-2.5 left-3.5 px-1.5 bg-white text-[10px] font-black uppercase text-slate-400 group-hover:text-indigo-600 transition-colors font-mono tracking-wider z-10 pointer-events-none rounded-md">
          {label}
        </label>
      )}

      <Listbox value={rawValue} onChange={handleListboxChange} multiple={multiple} disabled={disabled}>
        <div className="relative w-full group">
          <ListboxButton
            className={`
              w-full text-left rounded-2xl border transition-all duration-200 px-4 py-2.5 flex items-center justify-between bg-white focus:outline-none min-h-[46px]
              ${error 
                ? 'border-red-300 focus:ring-4 focus:ring-red-100' 
                : 'border-slate-200 hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-50/50 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'
              }
              ${disabled ? 'bg-slate-50 opacity-75 cursor-not-allowed shadow-none border-slate-100' : ''}
            `}
          >
            <span className={`text-sm font-bold truncate flex-1 min-w-0 ${isUnselected ? 'text-slate-300' : 'text-slate-700'}`}>
              {displayValue}
            </span>
            <span className="pointer-events-none flex items-center pl-2 flex-shrink-0">
              <ChevronUpDownIcon className="h-5 w-5 text-slate-400 group-hover:text-indigo-500 transition-colors" aria-hidden="true" />
            </span>
          </ListboxButton>

          <ListboxOptions 
            transition
            anchor="bottom start"
            className="w-[var(--button-width)] min-w-[18rem] max-w-[36rem] max-h-64 overflow-auto rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-black/5 focus:outline-none z-[9999] border border-slate-100 text-sm font-bold text-slate-700 backdrop-blur-xl [--anchor-gap:6px]"
          >
            {normalizedOptions.length === 0 ? (
              <div className="p-4 text-center text-xs font-black text-slate-400 uppercase tracking-widest">
                No hay opciones disponibles
              </div>
            ) : (
              normalizedOptions.map((opt, i) => (
                <ListboxOption
                  key={i}
                  value={opt.value}
                  className={({ focus }) => `
                    relative cursor-pointer select-none py-2.5 pl-4 pr-10 rounded-xl transition-all
                    ${focus ? 'bg-indigo-600 text-white font-black' : 'text-slate-700 font-bold hover:bg-indigo-50'}
                  `}
                >
                  {({ selected, focus }) => (
                    <>
                      <span className={`block whitespace-normal break-words ${selected ? 'font-black' : ''}`}>
                        {opt.label}
                      </span>
                      {selected && (
                        <span className={`absolute inset-y-0 right-0 flex items-center pr-3 ${focus ? 'text-white' : 'text-indigo-600'}`}>
                          <CheckIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                    </>
                  )}
                </ListboxOption>
              ))
            )}
          </ListboxOptions>
        </div>
      </Listbox>
      {error && <p className="mt-1.5 text-[10px] font-black text-red-500 ml-4 uppercase tracking-tighter">{error}</p>}
    </div>
  );
}
