import { useEffect, useState } from 'react';
import {
  buttonAdd, buttonDelete, divButtontd,
  table, tbody, tdlist, thlist,
  trhead, trlist
} from '../../public/TailwindsTablas';

export default function ModalTabla({
  columnas = [],
  datos = [],
  acciones = [],
  modoCaptura = false,
  camposCaptura = [],
  onAgregar = () => {},
  onEliminar = () => {},
  onEditarFila = () => {} // ✅ nueva prop para guardar edición
}) {
  const [nuevo, setNuevo] = useState({});
  const [editando, setEditando] = useState(null); // índice de fila en edición
  const [filaEditada, setFilaEditada] = useState({}); // datos temporales

  useEffect(() => {
    setNuevo({});
  }, [datos]);

  const limpiarCampos = () => {
    const limpio = {};
    camposCaptura.forEach(c => limpio[c.key] = '');
    setNuevo(limpio);
  };

  const handleAgregar = () => {
    if (Object.values(nuevo).some(v => v === '' || v === undefined)) {
      console.warn('⚠️ Campos incompletos al agregar:', nuevo);
      return;
    }
    onAgregar(nuevo);
    limpiarCampos();
  };

  const iniciarEdicion = (fila, index) => {
    setEditando(index);
    setFilaEditada({ ...fila });
  };

  const guardarEdicion = () => {
    onEditarFila(filaEditada, editando);
    setEditando(null);
    setFilaEditada({});
  };

  const cancelarEdicion = () => {
    setEditando(null);
    setFilaEditada({});
  };

  const actualizarCampo = (key, valor) => {
    setFilaEditada(prev => ({ ...prev, [key]: valor }));
  };

  return (
    <div className="space-y-4">
      {modoCaptura && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {camposCaptura.map((campo, index) => (
            <div key={index}>
              {campo.tipo === 'select' ? (
                <select
                  value={nuevo[campo.key] || ''}
                  onChange={(e) => setNuevo({ ...nuevo, [campo.key]: e.target.value })}
                  className="border rounded px-3 py-2 w-full"
                >
                  <option value="">{campo.label}</option>
                  {campo.opciones.map((op, i) => (
                    <option key={i} value={op}>{op}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={campo.tipo || 'text'}
                  placeholder={campo.label}
                  value={nuevo[campo.key] || ''}
                  onChange={(e) => setNuevo({ ...nuevo, [campo.key]: e.target.value })}
                  className="border rounded px-3 py-2 w-full"
                />
              )}
            </div>
          ))}
          <button type="button" onClick={handleAgregar} className={buttonAdd}>
            Agregar
          </button>
        </div>
      )}

      <div className={table}>
        <table className="min-w-full">
          <thead className={trhead}>
            <tr>
              {columnas.map((col, index) => (
                <th key={index} className={thlist}>{col.label}</th>
              ))}
              {acciones.length > 0 && <th className={thlist}>Acciones</th>}
            </tr>
          </thead>
          <tbody className={tbody}>
            {datos.map((fila, index) => (
              <tr key={index} className={trlist}>
                {columnas.map((col, i) => (
                  <td key={i} className={tdlist}>
                    {editando === index ? (
                      col.tipo === 'select' ? (
                        <select
                          value={filaEditada[col.key] || ''}
                          onChange={(e) => actualizarCampo(col.key, e.target.value)}
                          className="border rounded px-2 py-1 w-full"
                        >
                          <option value="">--</option>
                          {col.opciones?.map((op, j) => (
                            <option key={j} value={op}>{op}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={col.tipo || 'text'}
                          value={filaEditada[col.key] || ''}
                          onChange={(e) => actualizarCampo(col.key, e.target.value)}
                          className="border rounded px-2 py-1 w-full"
                        />
                      )
                    ) : (
                      fila[col.key]
                    )}
                  </td>
                ))}
                {acciones.length > 0 && (
                  <td className={tdlist}>
                    <div className={divButtontd}>
                      {editando === index ? (
                        <>
                          <button type="button" onClick={guardarEdicion} className={buttonAdd}>Guardar</button>
                          <button type="button" onClick={cancelarEdicion} className={buttonDelete}>Cancelar</button>
                        </>
                      ) : (
                        acciones.map((accion, i) => (
                          <button
                            type="button"
                            key={i}
                            onClick={() =>
                              accion.label === 'Editar'
                                ? iniciarEdicion(fila, index)
                                : accion.onClick
                                  ? accion.onClick(fila, index)
                                  : onEliminar(fila, index)
                            }
                            className={accion.className || buttonDelete}
                          >
                            {accion.label}
                          </button>
                        ))
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}