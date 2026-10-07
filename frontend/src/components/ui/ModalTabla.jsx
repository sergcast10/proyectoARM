import React, { useState, useMemo } from 'react';
import { 
  PencilIcon, 
  TrashIcon, 
  CheckIcon, 
  XMarkIcon,
  PlusIcon,
  TableCellsIcon
} from '@heroicons/react/24/outline';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';

/**
 * 📊 ModalTabla (Arquitectura UI Unificada)
 * Componente maestro de tabla editable y paginada para modales.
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
  itemsPerPage = 6,
  compacto = false
}) {
  const [nuevo, setNuevo] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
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
    if (typeof formateadores[columna.key] === 'function') return formateadores[columna.key](valor, fila);
    if (valor == null || valor === '') return <span className="text-slate-400 italic text-[11px]">Sin dato</span>;
    if (columna.tipo === 'number') {
      const num = parseFloat(valor);
      return isNaN(num) ? valor : `$${num.toFixed(2)}`;
    }
    return valor;
  };

  const renderCampo = (campo, valor, onChange, esEdicion = false) => {
    if (campo.tipo === 'select') {
      const opts = (campo.opciones || []).map(opt => {
        if (typeof opt === 'object' && opt !== null) {
          return {
            value: opt.value ?? opt.id ?? opt.nombre ?? String(opt),
            label: opt.label ?? opt.nombre ?? String(opt.value ?? opt)
          };
        }
        return { value: opt, label: String(opt) };
      });

      return (
        <UI.Select 
          value={valor || ''} 
          onChange={(val) => {
            const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
            onChange(v);
          }} 
          options={opts}
          placeholder="Seleccionar..."
        />
      );
    }

    return (
      <UI.Input
        type={campo.tipo || 'text'}
        value={valor || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={campo.label || campo.key}
        className="!py-1.5 !px-3 text-xs"
      />
    );
  };

  const totalPages = Math.ceil(datos.length / itemsPerPage);
  const datosPaginados = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return datos.slice(start, start + itemsPerPage);
  }, [datos, currentPage, itemsPerPage]);

  const headers = useMemo(() => {
    const lista = columnas.map(c => c.label || c.key);
    if (mostrarAcciones) lista.push("Acciones");
    return lista;
  }, [columnas, mostrarAcciones]);

  return (
    <UI.Stack gap={4}>
      {/* 📥 Panel de Captura Rápida Opcional */}
      {modoCaptura && (
        <UI.Box variant="highlight" className="!p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <UI.Grid cols={1} md={camposCaptura.length + 1} gap={3} className="items-end">
            {camposCaptura.map((campo) => (
              <div key={campo.key}>
                <UI.Label variant="small">{campo.label || campo.key}</UI.Label>
                {renderCampo(
                  campo, 
                  nuevo[campo.key], 
                  (val) => setNuevo(prev => ({ ...prev, [campo.key]: val }))
                )}
              </div>
            ))}
            <UI.Btn variant="primary" onClick={handleAgregar} size="sm" icon={PlusIcon}>
              Agregar
            </UI.Btn>
          </UI.Grid>
        </UI.Box>
      )}

      {/* 📊 Tabla Maestra UI */}
      <UI.Table
        headers={headers}
        isEmpty={datos.length === 0}
        emptyIcon={TableCellsIcon}
        emptyMessage="No hay elementos agregados en la lista"
        pagination={
          totalPages > 1 ? (
            <UI.Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          ) : null
        }
      >
        {datosPaginados.map((fila, idx) => {
          const id = fila[claveUnica] != null ? fila[claveUnica] : idx;
          const estaEditando = filaEditando === id || filaEditando === idx || (filaEditando !== null && datos[filaEditando] === fila);

          return (
            <UI.Row key={id} index={idx} className={estaEditando ? "bg-amber-50/60 transition-colors" : ""}>
              {columnas.map((col) => (
                <UI.Col key={col.key}>
                  {estaEditando && col.editable !== false ? (
                    renderCampo(
                      col,
                      filaTemporal[col.key],
                      (val) => actualizarCampoFila(col.key, val),
                      true
                    )
                  ) : (
                    <span className={col.tipo === 'number' ? "font-mono font-bold text-slate-800" : "font-medium text-slate-700"}>
                      {formatearValor(col, fila)}
                    </span>
                  )}
                </UI.Col>
              ))}

              {mostrarAcciones && (
                <UI.Col className="text-right">
                  {estaEditando ? (
                    <UI.Flex justify="end" gap={1.5} items="center">
                      <UI.Btn 
                        type="button" 
                        variant="success" 
                        size="sm" 
                        icon={CheckIcon} 
                        onClick={guardarEdicionFila} 
                        title="Guardar cambios"
                      />
                      <UI.Btn 
                        type="button" 
                        variant="secondary" 
                        size="sm" 
                        icon={XMarkIcon} 
                        onClick={cancelarEdicionFila} 
                        title="Cancelar edición"
                      />
                    </UI.Flex>
                  ) : (
                    <UI.Flex justify="end" gap={1.5} items="center">
                      <UI.Btn 
                        type="button" 
                        variant="secondary" 
                        size="sm" 
                        icon={PencilIcon} 
                        onClick={() => handleEditarFila(fila, idx)} 
                        title="Editar fila"
                      />
                      <UI.Btn 
                        type="button" 
                        variant="danger" 
                        size="sm" 
                        icon={TrashIcon} 
                        onClick={() => onEliminar(fila, idx)} 
                        title="Eliminar fila"
                      />
                    </UI.Flex>
                  )}
                </UI.Col>
              )}
            </UI.Row>
          );
        })}
      </UI.Table>
    </UI.Stack>
  );
});
