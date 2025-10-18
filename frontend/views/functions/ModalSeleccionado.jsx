import { AnimatePresence, motion as Motion } from 'framer-motion';
import { alertError, buttonCampoMostrar, divMostrarCampos, input, variantCampoSeleccionado } from '../../public/TailwindsTablas';

export default function ModalSeccionado({
  titulo,
  campos,
  mostrar,
  setMostrar,
  register,
  errors,
  watch,
  selects = {},
  tiposCampo = {} // 🆕 define si es input, select o checkbox
}) {
  return (
    <>
      <div className="flex items-center justify-between mb-2 col-span-2">
        <h3 className="text-lg font-semibold text-blue-700">{titulo}</h3>
        <button type="button" onClick={() => setMostrar(!mostrar)} className={buttonCampoMostrar}>
          {mostrar ? '▾' : '▸'}
        </button>
      </div>

      <AnimatePresence>
        {mostrar && (
          <Motion.div key={titulo} variants={variantCampoSeleccionado} initial="initial" animate="animate" exit="exit" className={divMostrarCampos}>
            <div className="border-t pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {campos.map((campo) => {
                  const tipo = tiposCampo[campo] || 'input';
                  return (
                    <div key={campo} className="flex flex-col">
                      {tipo === 'select' ? (
                        <>
                          <label className="text-sm font-semibold mb-1">{campo}</label>
                          <select {...register(campo)} className={input}>
                            <option value="">Selecciona {campo}</option>
                            {selects[campo]?.map((opcion) => (
                              <option key={opcion} value={opcion}>{opcion}</option>
                            ))}
                          </select>
                        </>
                      ) : tipo === 'checkbox' ? (
                        <label className="flex items-center gap-2">
                          <input type="checkbox" {...register(campo)} className="h-4 w-4" />
                          <span className="text-sm text-gray-700">{campo}</span>
                        </label>
                      ) : (
                        <input {...register(campo)} value={watch(campo) || ''} placeholder={campo} className={input}/>
                      )}
                      {tipo !== 'checkbox' && ( <p className={alertError}>{errors[campo]?.message || '\u00A0'}</p>)}
                    </div>
                  );
                })}
              </div>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </>
  );
}