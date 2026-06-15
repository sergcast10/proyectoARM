import { UI } from '@/components/ui/UI';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { UIClasses } from '../../src/styles/UIClasses';

export default function ModalSeleccionado({
  setValue, 
  titulo,
  campos = [],
  mostrar,
  setMostrar,
  register,
  errors,
  watch,
  selects = {},
  tiposCampo = {},
  onChangeHandlers = {},
  labels = {},
  readOnlyFields = [],
  placeholders = {}
}) {
  const styles = UIClasses.modals.selection;

  return (
    <div className={styles.container}>
      <div className={styles.header} onClick={() => setMostrar(!mostrar)}>
        <h3 className={styles.title}>{titulo}</h3>
        <button type="button" className={styles.toggle}>
          <Motion.span
            animate={{ rotate: mostrar ? 0 : -90 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="block"
          >
            {mostrar ? '▾' : '▸'}
          </Motion.span>
        </button>
      </div>

      <AnimatePresence>
        {mostrar && (
          <Motion.div
            key={titulo}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-visible"
          >
            <div className="pt-2">
              <div className={styles.grid}>
                {campos.map((campo) => {
                  const tipo = tiposCampo[campo] || 'text';
                  const etiqueta = labels[campo] || campo;

                  const handleFieldChange = (valor, options = {}) => {
                    if (setValue && typeof setValue === 'function') {
                      setValue(campo, valor, { 
                        shouldValidate: true, 
                        shouldDirty: true,
                        ...options 
                      });
                    }
                    if (onChangeHandlers[campo]) {
                      onChangeHandlers[campo](valor);
                    }
                  };

                  return (
                    <div key={campo} className="flex flex-col">
                      <UI.DynamicField campo={campo} tipo={tipo} etiqueta={etiqueta}
                        errors={errors} watch={watch} register={register} 
                        handleFieldChange={handleFieldChange} selects={selects}
                        readOnlyFields={readOnlyFields}
                        placeholders={placeholders}/>
                    </div>
                  );
                })}
              </div>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


