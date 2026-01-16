import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import { AnimatePresence, motion as Motion } from 'framer-motion';

// Importa los estilos institucionales
import {
    botonToggleSeccion,
    campoEditor,
    checkboxCampo,
    contenedorAnimado,
    contenedorEditor,
    encabezadoSeccion,
    errorCampo,
    etiquetaCampo,
    etiquetaRadio,
    gridCampos,
    grupoRadio,
    inputCampo,
    radioCampo,
    selectCampo,
    tituloSeccion,
    varianteCampos
} from '../../public/TailwindModalSeleccionado';

export default function ModalSeleccionado({
  setValue,
  titulo,
  campos,
  mostrar,
  setMostrar,
  register,
  errors,
  watch,
  selects = {},         // Opciones para campos tipo select o radio
  tiposCampo = {},      // Define el tipo de cada campo: 'text', 'select', 'checkbox', 'radio'
  onChangeHandlers = {} // Handlers personalizados para cambios
}) {
  return (
    <>
      {/* Encabezado con botón para mostrar/ocultar */}
      <div className={encabezadoSeccion}>
        <h3 className={tituloSeccion}>{titulo}</h3>
        <button type="button" onClick={() => setMostrar(!mostrar)} className={botonToggleSeccion}>
          {mostrar ? '▾' : '▸'}
        </button>
      </div>

      {/* Animación de apertura/cierre */}
      <AnimatePresence>
        {mostrar && (
          <Motion.div
            key={titulo}
            variants={varianteCampos}
            initial="initial"
            animate="animate"
            exit="exit"
            className={contenedorAnimado}
          >
            <div className="border-t pt-4">
              <div className={gridCampos}>
                {campos.map((campo) => {
                  const tipo = tiposCampo[campo] || 'text'; // Default: text
                  const tieneHandler = onChangeHandlers[campo] !== undefined;

                  return (
                    <div key={campo} className="flex flex-col">
                      {/* Campo tipo SELECT */}
                      {tipo === 'select' ? (
                        <>
                          <label className={etiquetaCampo}>{campo}</label>
                          <select
                            multiple={campo === 'paciente'}
                            {...(campo === 'paciente' 
                              ? { value: Array.isArray(watch(campo)) ? watch(campo) : [] } 
                              : { value: watch(campo) || '' }
                            )}
                            onChange={(e) => {
                              const seleccionados =
                                campo === 'paciente'
                                  ? Array.from(e.target.selectedOptions, opt => opt.value)
                                  : e.target.value;

                              if (tieneHandler) {
                                onChangeHandlers[campo](seleccionados);
                              }
                              // Sincronizar con react-hook-form
                              setValue(campo, seleccionados, { shouldValidate: true, shouldDirty: true });
                            }}
                            className={selectCampo}
                          >
                            {campo !== 'paciente' && (
                              <option value="">Selecciona {campo}</option>
                            )}
                            {selects[campo]?.map((opcion, index) => {
                              const valor = typeof opcion === 'object' ? opcion.id : opcion;
                              const clave = typeof opcion === 'object'
                                ? opcion.id || `${campo}-${valor}-${index}`
                                : `${campo}-${valor}-${index}`;
                              return (
                                <option key={clave} value={valor}>
                                  {typeof opcion === 'object' ? opcion.nombre : opcion}
                                </option>
                              );
                            })}
                          </select>
                        </>
                      ) : tipo === 'checkbox' ? (
                        // Campo tipo CHECKBOX
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={!!watch(campo)}
                            onChange={(e) => {
                              const valor = e.target.checked;
                              if (tieneHandler) {
                                onChangeHandlers[campo](valor);
                              }
                              setValue(campo, valor, { shouldValidate: true, shouldDirty: true });
                            }}
                            className={checkboxCampo}
                          />
                          <span className="text-sm text-gray-700">{campo}</span>
                        </label>
                      ) : tipo === 'radio' ? (
                        // Campo tipo RADIO corregido
                        <div>
                          <label className={etiquetaCampo}>{campo}</label>
                          <div className={grupoRadio}>
                            {selects[campo]?.map((opcion, index) => {
                              const valor = typeof opcion === 'object' ? opcion.id : opcion;
                              const clave = typeof opcion === 'object'
                                ? opcion.id || `${campo}-${valor}-${index}`
                                : `${campo}-${valor}-${index}`;
                              return (
                                <label key={clave} className={etiquetaRadio}>
                                  <input
                                    type="radio"
                                    name={campo}
                                    value={valor}
                                    checked={watch(campo) === valor}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      if (tieneHandler) {
                                        onChangeHandlers[campo](val);
                                      }
                                      setValue(campo, val, { shouldValidate: true, shouldDirty: true });
                                    }}
                                    className={radioCampo}
                                  />
                                  {typeof opcion === 'object' ? opcion.nombre : opcion}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ) : tipo === 'editor' ? (
                        // Campo tipo CKEditor
                        <div className={campoEditor}>
                          <label className={etiquetaCampo}>{campo}</label>
                          <div className={contenedorEditor}>
                            <CKEditor
                              editor={ClassicEditor}
                              data={watch(campo) || ''}
                              config={{
                                toolbar: ['bold', 'italic', 'link', 'blockQuote', 'undo', 'redo'],
                                placeholder: `Escribe ${campo}...`
                              }}
                              onChange={(event, editor) => {
                                const data = editor.getData();
                                if (tieneHandler) {
                                  onChangeHandlers[campo](data);
                                }
                                setValue(campo, data);
                              }}
                            />
                          </div>
                          <p className={errorCampo}>{errors[campo]?.message || '\u00A0'}</p>
                        </div>
                      ) : (
                        // Campo tipo INPUT
                        <>
                          <label className={etiquetaCampo}>{campo}</label>
                          <input
                            type={tipo}
                            value={watch(campo) || ''}
                            placeholder={campo}
                            onChange={(e) => {
                              const valor = e.target.value;
                              if (tieneHandler) {
                                onChangeHandlers[campo](valor);
                              }
                              setValue(campo, valor, { shouldValidate: true, shouldDirty: true });
                            }}
                            className={inputCampo}
                          />
                        </>
                      )}

                      {/* Mensaje de error */}
                      {tipo !== 'checkbox' && (
                        <p className={errorCampo}>{errors[campo]?.message || '\u00A0'}</p>
                      )}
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