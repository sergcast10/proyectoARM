import { UI } from '@/components/ui/UI';
import { CheckIcon, PencilIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { motion as Motion } from 'framer-motion';
import React, { useMemo, useState } from 'react';
import { UIClasses } from '../../src/styles/UIClasses';

/**
 * ModalTabla (Refactorizada) - Ahora utiliza 100% el objeto Maestro UI
 * Elimina dependencias de componentes aislados para mayor limpieza.
 */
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
  mostrarAcciones = true,
  compacto = false
}) {
  const [nuevo, setNuevo] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;
  const styles = UIClasses.tables;

  const limpioBase = useMemo(() => 
    camposCaptura.reduce((acc, c) => ({ ...acc, [c.key]: '' }), {}),
    [camposCaptura]
  );

  const handleAgregar = () => {
    if (Object.values(nuevo).length === 0) return;
    onAgregar(nuevo);
    setNuevo(limpioBase);
  };

  const formatearValor = (columna, fila) => {
    const valor = fila[columna.key];
    if (typeof columna.render === 'function') return columna.render(valor, fila);
    if (valor == null || valor === '') return <span className="text-slate-400 italic text-[10px]">Sin dato</span>;
    if (columna.tipo === 'number') {
      const num = parseFloat(valor);
      return isNaN(num) ? valor : `$${num.toFixed(2)}`;
    }
    return valor;
  };

  const renderCampo = (campo, valor, onChange, esEdicion = false) => {
    if (campo.tipo === 'select') {
      return (
        <UI.Select 
          value={valor ?? ''}
          onChange={(e) => onChange({ target: { value: e.target.value } })}
          options={campo.opciones}
          label={esEdicion ? '' : campo.label}
          className={esEdicion ? 'min-w-[120px]' : ''}
        />
      );
    }
    if (campo.tipo === 'date' || campo.tipo === 'datetime-local') {
      return (
        <UI.Date
          type={campo.tipo}
          value={valor ?? ''}
          onChange={onChange}
          label={esEdicion ? '' : campo.label}
          className={esEdicion ? "min-w-[120px]" : ""}
        />
      );
    }
    return (
      <UI.Input
        type={campo.tipo || 'text'}
        label={esEdicion ? '' : campo.label}
        value={valor ?? ''}
        onChange={onChange}
        placeholder={campo.label}
        className={esEdicion ? 'min-w-[100px]' : ''}
      />
    );
  };

  const renderAcciones = (fila, index) => {
    if (filaEditando === index) {
      return (
        <div className="flex gap-1 justify-center">
          <UI.Btn onClick={guardarEdicionFila} variant="success" icon={CheckIcon} title="Guardar" size="sm" />
          <UI.Btn onClick={cancelarEdicionFila} variant="danger" icon={XMarkIcon} title="Cancelar" size="sm" />
        </div>
      );
    }

    if (acciones && acciones.length > 0) {
      return acciones.map((accion, i) => {
        const Icono = accion.Icono || (accion.label === 'Editar' ? PencilIcon : TrashIcon);
        const isDisabled = typeof accion.deshabilitado === 'function' ? accion.deshabilitado(fila) : accion.deshabilitado;
        
        let variant = 'danger';
        if (accion.className?.includes('emerald')) variant = 'success';
        else if (accion.className?.includes('indigo') || accion.className?.includes('blue')) variant = 'primary';
        else if (accion.className?.includes('slate') || accion.className?.includes('gray')) variant = 'secondary';
        
        return (
          <UI.Btn 
            key={`${fila[claveUnica]}-acc-${i}`}
            onClick={() => !isDisabled && accion.onClick(fila, index)}
            variant={variant}
            disabled={isDisabled}
            icon={Icono}
            size="sm"
          />
        );
      });
    }

    return (
      <div className="flex gap-1 justify-center">
        <UI.Btn onClick={() => handleEditarFila(fila, index)} variant="secondary" icon={PencilIcon} size="sm" />
        <UI.Btn onClick={() => onEliminar(fila, index)} variant="danger" icon={TrashIcon} size="sm" />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {modoCaptura && camposCaptura.length > 0 && (
        <UI.Box variant="outline" padding="p-4" className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          {camposCaptura.map((campo, index) => (
            <div key={index}>
              {renderCampo(campo, nuevo[campo.key], (e) => setNuevo({ ...nuevo, [campo.key]: e.target.value }))}
            </div>
          ))}
          <UI.Btn onClick={handleAgregar} icon={CheckIcon}>Agregar</UI.Btn>
        </UI.Box>
      )}

      <div className={styles.wrapper}>
        <table className={styles.table}>
          <thead className={styles.thead}>
            <tr>
              {columnas.map((col, index) => <th key={index} className={styles.th}>{col.label}</th>)}
              {mostrarAcciones && <th className={styles.th + " text-center"}>Acciones</th>}
            </tr>
          </thead>
          <tbody className="bg-white">
            {(() => {
              const start = (currentPage - 1) * itemsPerPage;
              const currentData = datos.slice(start, start + itemsPerPage);
              if (currentData.length === 0) {
                return (
                  <tr className={styles.row}>
                    <td colSpan={columnas.length + (mostrarAcciones ? 1 : 0)} className={styles.empty}>No hay datos</td>
                  </tr>
                );
              }
              return currentData.map((fila, index) => {
                const actualIndex = start + index;
                return (
                  <Motion.tr key={fila[claveUnica] ?? actualIndex} className={styles.row}>
                    {columnas.map((col, i) => (
                      <td key={i} className={styles.cell}>
                        {filaEditando === actualIndex ? renderCampo(col, filaTemporal[col.key] ?? fila[col.key] ?? '', (e) => actualizarCampoFila(col.key, e && e.target ? e.target.value : e), true) : formatearValor(col, fila)}
                      </td>
                    ))}
                    {mostrarAcciones && <td className={styles.cell}><div className={styles.actions}>{renderAcciones(fila, actualIndex)}</div></td>}
                  </Motion.tr>
                );
              });
            })()}
          </tbody>
        </table>
      </div>
      
      {datos.length > itemsPerPage && (
        <UI.Pagination currentPage={currentPage} totalPages={Math.ceil(datos.length / itemsPerPage)} onPageChange={setCurrentPage} />
      )}
    </div>
  );
});
