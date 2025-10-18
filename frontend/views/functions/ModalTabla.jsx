import { useState } from 'react';
import {
  buttonAdd, buttonDelete, divButtontd,
  table,
  tbody,
  tdlist, thlist,
  trhead,
  trlist
} from '../../public/TailwindsTablas';

export default function ModalTabla({
  columnas = [],
  datos = [],
  acciones = [],
  modoCaptura = false,
  camposCaptura = [],
  onAgregar = () => {},
  onEliminar = () => {}
}) {
  const [nuevo, setNuevo] = useState({});

  return (
    <div className="space-y-4">
      {modoCaptura && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {camposCaptura.map((campo, index) => (
            <div key={index}>
              {campo.tipo === 'select' ? (
                <select value={nuevo[campo.key] || ''} onChange={(e) => setNuevo({ ...nuevo, [campo.key]: e.target.value })} className="border rounded px-3 py-2 w-full">
                  <option value="">{campo.label}</option>
                  {campo.opciones.map((op, i) => (
                    <option key={i} value={op}>{op}</option>
                  ))}
                </select>
              ) : (
                <input type={campo.tipo || 'text'} placeholder={campo.label} value={nuevo[campo.key] || ''} onChange={(e) => setNuevo({ ...nuevo, [campo.key]: e.target.value })} className="border rounded px-3 py-2 w-full"/>
              )}
            </div>
          ))}
          <button type="button" onClick={() => { onAgregar(nuevo); setNuevo({});}} className={buttonAdd}>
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
              <tr key={index} className={trlist}>{columnas.map((col, i) => (
                  <td key={i} className={tdlist}>{fila[col.key]}</td>
                ))}
                {acciones.length > 0 && (
                  <td className={tdlist}>
                    <div className={divButtontd}>
                      {acciones.map((accion, i) => (
                        <button type="button" key={i} onClick={() => accion.onClick ? accion.onClick(fila, index) : onEliminar(fila, index)} className={accion.className || buttonDelete}>
                          {accion.label}
                        </button>
                      ))}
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