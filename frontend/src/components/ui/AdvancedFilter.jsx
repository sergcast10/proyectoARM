// src/components/AdvancedFilter.jsx
import { Listbox, ListboxButton, ListboxOption, ListboxOptions, Transition } from '@headlessui/react';
import { CheckIcon, ChevronUpDownIcon, FunnelIcon, MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Fragment, useEffect, useState } from 'react';
import { UI } from './UI';

/**
 * @typedef {Object} CampoFiltro
 * @property {string} key - Clave del campo en el objeto de datos
 * @property {string} label - Etiqueta visible
 * @property {'text'|'date'|'select'|'number'} type - Tipo de input
 * @property {Array<{value: string, label: string}>} [options] - Opciones para tipo select
 */

/**
 * Componente de filtrado avanzado
 * @param {Object} props
 * @param {CampoFiltro[]} props.campos - Campos disponibles para filtrar
 * @param {function({campo: string, valor: string, tipo: string}): void} props.onFiltrar - Callback al cambiar filtro
 */
export default function AdvancedFilter({ campos, onFiltrar }) {
  const [campoSeleccionado, setCampoSeleccionado] = useState(campos[0]);
  const [valorBusqueda, setValorBusqueda] = useState("");

  // Debounce para evitar filtrado excesivo en texto
  useEffect(() => {
    const handler = setTimeout(() => {
      onFiltrar({
        campo: campoSeleccionado.key,
        valor: valorBusqueda,
        tipo: campoSeleccionado.type
      });
    }, 300);

    return () => clearTimeout(handler);
  }, [campoSeleccionado, valorBusqueda]);

  // Sincronizar campo seleccionado cuando cambian los campos por props (especial para Reportes.jsx)
  useEffect(() => {
    if (campos && campos.length > 0) {
      setCampoSeleccionado(campos[0]);
      setValorBusqueda("");
    }
  }, [campos]);

  const limpiarFiltro = () => {
    setValorBusqueda("");
    onFiltrar({ campo: campoSeleccionado.key, valor: "", tipo: campoSeleccionado.type });
  };

  const handleCampoChange = (nuevoCampo) => {
    setCampoSeleccionado(nuevoCampo);
    setValorBusqueda(""); // Limpiar valor al cambiar campo
  };

  return (
    <div className="relative z-30 font-sans">
      <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200 hover:border-indigo-300 transition-colors duration-300">
        
        {/* Selector de Campo (Headless UI v2) */}
        <div className="relative w-40 shrink-0">
          <Listbox value={campoSeleccionado} onChange={handleCampoChange}>
            <div className="relative">
              <ListboxButton className="relative w-full cursor-pointer rounded-xl bg-slate-50 py-2.5 pl-10 pr-10 text-left hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <FunnelIcon className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                </span>
                <span className="block truncate text-sm font-semibold text-slate-700">{campoSeleccionado.label}</span>
                <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                  <ChevronUpDownIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </span>
              </ListboxButton>
              <Transition
                as={Fragment}
                leave="transition ease-in duration-100"
                leaveFrom="opacity-100"
                leaveTo="opacity-0"
              >
                <ListboxOptions className="absolute mt-1 max-h-60 w-full overflow-auto rounded-xl bg-white py-1 text-base shadow-lg ring-1 ring-black/5 focus:outline-none sm:text-sm z-50">
                  {campos.map((person, personIdx) => (
                    <ListboxOption
                      key={personIdx}
                      className={({ active }) =>
                        `relative cursor-default select-none py-2 pl-10 pr-4 ${
                          active ? 'bg-indigo-50 text-indigo-900' : 'text-slate-900'
                        }`
                      }
                      value={person}
                    >
                      {({ selected }) => (
                        <>
                          <span className={`block truncate ${selected ? 'font-medium' : 'font-normal'}`}>
                            {person.label}
                          </span>
                          {selected ? (
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-indigo-600">
                              <CheckIcon className="h-5 w-5" aria-hidden="true" />
                            </span>
                          ) : null}
                        </>
                      )}
                    </ListboxOption>
                  ))}
                </ListboxOptions>
              </Transition>
            </div>
          </Listbox>
        </div>

        <div className="h-8 w-[1px] bg-slate-200 mx-1"></div>

        {/* Input Dinámico */}
        <div className="relative flex-1 min-w-[240px]">
          
          {campoSeleccionado.type === 'select' ? (
             <Listbox value={valorBusqueda} onChange={setValorBusqueda}>
             <div className="relative">
               <ListboxButton className="relative w-full cursor-pointer rounded-xl bg-transparent py-2.5 pl-3 pr-10 text-left focus:outline-none text-sm text-slate-700 font-medium h-[42px]">
                 <span className="block truncate">
                    {valorBusqueda 
                      ? campoSeleccionado.options?.find(o => o.value === valorBusqueda)?.label 
                      : <span className="text-slate-400 font-normal">Seleccionar opción...</span>}
                 </span>
                 <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                   <ChevronUpDownIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                 </span>
               </ListboxButton>
               <Transition
                 as={Fragment}
                 leave="transition ease-in duration-100"
                 leaveFrom="opacity-100"
                 leaveTo="opacity-0"
               >
                 <ListboxOptions className="absolute mt-1 max-h-60 w-full overflow-auto rounded-xl bg-white py-1 text-base shadow-xl ring-1 ring-black/5 focus:outline-none sm:text-sm z-50 custom-scrollbar">
                   <ListboxOption
                       className={({ active }) =>
                         `relative cursor-default select-none py-2 pl-10 pr-4 ${
                           active ? 'bg-indigo-50 text-indigo-900' : 'text-slate-900'
                         }`
                       }
                       value=""
                     >
                       <span className="font-normal block truncate">Todos</span>
                   </ListboxOption>
                   {campoSeleccionado.options?.map((opt, i) => (
                     <ListboxOption
                       key={i}
                       className={({ active }) =>
                         `relative cursor-default select-none py-2 pl-10 pr-4 ${
                           active ? 'bg-indigo-50 text-indigo-900' : 'text-slate-900'
                         }`
                       }
                       value={opt.value}
                     >
                       {({ selected }) => (
                         <>
                           <span className={`block truncate ${selected ? 'font-medium' : 'font-normal'}`}>
                             {opt.label}
                           </span>
                           {selected ? (
                             <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-indigo-600">
                               <CheckIcon className="h-5 w-5" aria-hidden="true" />
                             </span>
                           ) : null}
                         </>
                       )}
                     </ListboxOption>
                   ))}
                 </ListboxOptions>
               </Transition>
             </div>
           </Listbox>
          ) : campoSeleccionado.type === 'daterange' ? (
             <div className="relative flex items-center h-[42px] px-2 gap-2">
                <UI.Date
                    value={valorBusqueda?.inicio || ''}
                    onChange={(e) => setValorBusqueda(prev => ({ ...prev, inicio: e.target.value }))}
                />
                <span className="text-slate-400">-</span>
                <UI.Date
                    value={valorBusqueda?.fin || ''}
                    onChange={(e) => setValorBusqueda(prev => ({ ...prev, fin: e.target.value }))}
                />
             </div>
          ) : campoSeleccionado.type === 'date' ? (
            <div className="relative flex items-center h-[42px]">
                <UI.Date
                    value={valorBusqueda || ''}
                    onChange={(e) => setValorBusqueda(e.target.value)}
                    className="!w-full border-none shadow-none"
                />
            </div>
          ) : (
            <div className="relative flex items-center">
                <MagnifyingGlassIcon className="absolute left-3 h-5 w-5 text-slate-400" />
                <input
                type="text"
                value={valorBusqueda}
                onChange={(e) => setValorBusqueda(e.target.value)}
                placeholder={`Buscar por ${campoSeleccionado.label.toLowerCase()}...`}
                className="w-full py-2.5 pl-10 pr-8 outline-none text-sm font-medium text-slate-700 bg-transparent placeholder-slate-400"
                />
            </div>
          )}

          {valorBusqueda && (
            <button 
              onClick={limpiarFiltro}
              className="absolute inset-y-0 right-0 pr-2 flex items-center cursor-pointer text-slate-400 hover:text-red-500 transition-colors z-10"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
