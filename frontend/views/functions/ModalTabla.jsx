// components/functions/ModalTabla.jsx
import { CheckIcon, PencilIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { motion as Motion } from 'framer-motion';
import React, { useMemo, useState } from 'react';
import {
  buttonAdd,
  buttonDelete,
  buttonEditarDefault,
  buttonEliminarDefault,
  divButtontd,
  generarVariantes,
  gridModal,
  inputModal,
  selectModal,
  table,
  tbody,
  textoVacio,
  trhead,
  trlist,
  variantList
} from '../../public/TailwindsTablas';

export default React.memo(function ModalTabla({
  columnas = [],
  datos = [],
  acciones = [],
  modoCaptura = false,
  camposCaptura = [],
  onAgregar = () => {},
  filaEditando = null,
  filaTemporal = {},
  actualizarCampoFila = () => {},
  guardarEdicionFila = () => {},
  cancelarEdicionFila = () => {},
  onEliminar = () => {},
  handleEditarFila = () => {},
  formateadores = {},
  claveUnica = "_id",
  mostrarAcciones = true
}) {
  const [nuevo, setNuevo] = useState({});

  // Configuración base para celdas
  const cellClasses = {
    th: 'px-3 py-2 text-xs font-semibold text-gray-700 bg-gray-50 whitespace-nowrap',
    td: 'px-3 py-2 text-sm text-gray-800 whitespace-nowrap border-t'
  };

  // Objeto limpio para reset
  const limpioBase = useMemo(() => 
    camposCaptura.reduce((acc, c) => ({ ...acc, [c.key]: '' }), {}),
    [camposCaptura]
  );

  // Manejo de agregar
  const handleAgregar = () => {
    // Validar que al menos los campos requeridos estén llenos o que haya algún dato
    if (Object.values(nuevo).length === 0) return;
    onAgregar(nuevo);
    setNuevo(limpioBase);
  };

  // Formateador de valores mejorado
  const formatearValor = (columna, fila) => {
    const valor = fila[columna.key];
    
    // 1. Si hay una función 'render' específica en la columna, tiene prioridad máxima
    if (typeof columna.render === 'function') {
      return columna.render(valor, fila);
    }

    // 2. Manejo de valores vacíos
    if (valor == null || valor === '') {
      return <span className="text-gray-400 italic text-xs">Sin dato</span>;
    }
    
    // 3. Formateadores externos
    if (columna.formatter) return columna.formatter(valor);
    if (formateadores[columna.key]) return formateadores[columna.key](valor);
    
    // 4. Formateo por tipo
    if (columna.tipo === 'number') {
      // Si el valor ya viene con '$', no lo volvemos a formatear (evita $NaN)
      if (typeof valor === 'string' && valor.includes('$')) return valor;
      const num = parseFloat(valor);
      return isNaN(num) ? valor : `$${num.toFixed(2)}`;
    }
    
    return valor;
  };

  // Renderizar campo de entrada
  const renderCampo = (campo, valor, onChange, esEdicion = false) => {
    const baseClasses = esEdicion ? 'text-sm' : inputModal;
    
    if (campo.tipo === 'select') {
      return (
        <select 
          value={valor ?? ''} 
          onChange={onChange}
          className={esEdicion ? 'text-sm border rounded px-2 py-1 w-full' : selectModal}
        >
          <option value="">{campo.label}</option>
          {(campo.opciones ?? []).map((op, i) => {
            const valorOp = typeof op === 'object' ? (op.valor ?? op.nombre ?? op.id) : op;
            const texto = typeof op === 'object' ? (op.nombre ?? String(valorOp)) : String(op);
            return <option key={i} value={valorOp}>{texto}</option>;
          })}
        </select>
      );
    }

    return (
      <input
        type={campo.tipo === 'number' ? 'number' : campo.tipo || 'text'}
        value={valor ?? ''}
        onChange={onChange}
        placeholder={campo.label}
        className={baseClasses}
        {...(campo.tipo === 'number' && { min: "0", step: "0.01" })}
      />
    );
  };

  // Renderizar acciones
  const renderAcciones = (fila, index) => {
    if (filaEditando === index) {
      return (
        <div className="flex gap-1 justify-center">
          <button type="button" onClick={guardarEdicionFila} className={buttonAdd} title="Guardar">
            <CheckIcon className="w-4 h-4" />
          </button>
          <button type="button" onClick={cancelarEdicionFila} className={buttonDelete} title="Cancelar">
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>
      );
    }

    if (acciones.length > 0) {
      return acciones.map((accion, i) => {
        const Icono = accion.Icono || (accion.label === 'Editar' ? PencilIcon : TrashIcon);
        return (
          <button 
            type="button"
            key={i}
            onClick={() => accion.onClick(fila, index)}
            className={accion.className || buttonDelete}
            title={accion.label}
          >
            {Icono && <Icono className="w-4 h-4" />}
          </button>
        );
      });
    }

    return (
      <div className="flex gap-1 justify-center">
        <button type="button" onClick={() => handleEditarFila(fila, index)} className={buttonEditarDefault} title="Editar">
          <PencilIcon className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => onEliminar(fila, index)} className={buttonEliminarDefault} title="Eliminar">
          <TrashIcon className="w-4 h-4" />
        </button>
      </div>
    );
  };

  return (
    <Motion.div initial="initial" animate="animate" exit="exit" className="space-y-4">
      {/* Modo captura */}
      {modoCaptura && camposCaptura.length > 0 && (
        <div className={gridModal}>
          {camposCaptura.map((campo, index) => (
            <div key={index}>
              {renderCampo(
                campo,
                nuevo[campo.key],
                (e) => setNuevo({ ...nuevo, [campo.key]: e.target.value })
              )}
            </div>
          ))}
          <button type="button" onClick={handleAgregar} className={buttonAdd} title="Agregar">
            <CheckIcon className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Tabla */}
      <div className={table}>
        <table className="min-w-full">
          <thead className={trhead}>
            <tr>
              {columnas.map((col, index) => (
                <th key={index} className={cellClasses.th}>
                  {col.label}
                </th>
              ))}
              {mostrarAcciones && <th className={cellClasses.th}>Acciones</th>}
            </tr>
          </thead>

          <Motion.tbody className={tbody} variants={variantList}>
            {datos.map((fila, index) => (
              <Motion.tr key={fila[claveUnica] ?? index} className={trlist} {...generarVariantes(index)}>
                {columnas.map((col, i) => (
                  <td key={i} className={cellClasses.td}>
                    {filaEditando === index ? (
                      renderCampo(
                        col,
                        filaTemporal[col.key] ?? fila[col.key] ?? '',
                        (e) => actualizarCampoFila(col.key, 
                          col.tipo === 'number' ? parseFloat(e.target.value) || 0 : e.target.value
                        ),
                        true
                      )
                    ) : (
                      formatearValor(col, fila)
                    )}
                  </td>
                ))}
                
                {mostrarAcciones && (
                  <td className={cellClasses.td}>
                    <div className={divButtontd}>
                      {renderAcciones(fila, index)}
                    </div>
                  </td>
                )}
              </Motion.tr>
            ))}

            {datos.length === 0 && (
              <Motion.tr {...generarVariantes(0)} className={trlist}>
                <Motion.td colSpan={columnas.length + (mostrarAcciones ? 1 : 0)} className={textoVacio} variants={variantList}>
                  No hay datos para mostrar
                </Motion.td>
              </Motion.tr>
            )}
          </Motion.tbody>
        </table>
      </div>
    </Motion.div>
  );
});