import React, { useState, useEffect, useMemo, useRef, createContext, useContext } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { 
  ViewColumnsIcon, 
  EyeIcon, 
  EyeSlashIcon, 
  ChevronDownIcon, 
  MagnifyingGlassIcon, 
  XMarkIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { UIClasses } from '../../styles/UIClasses';

/**
 * Contexto global de la tabla para sincronizar encabezados y celdas visibles
 */
export const TableContext = createContext({
  visibleIndices: [],
  headers: [],
  hiddenColumns: [],
  toggleColumn: () => {},
  showAllColumns: () => {},
  isColumnVisible: () => true,
});

export const useTable = () => useContext(TableContext);

/**
 * Extrae una etiqueta legible de un encabezado (string u objeto)
 */
const getHeaderLabel = (header, index) => {
  if (typeof header === 'string') return header.trim();
  if (header && typeof header === 'object') {
    if (typeof header.title === 'string' && header.title) return header.title.trim();
    if (typeof header.label === 'string' && header.label) return header.label.trim();
    if (typeof header.name === 'string' && header.name) return header.name.trim();
  }
  return `Columna ${index + 1}`;
};

/**
 * Extrae recursivamente el texto legible de los hijos de un nodo React
 */
const getNodeText = (node) => {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join(' ');
  if (node.props && node.props.children) {
    return getNodeText(node.props.children);
  }
  return '';
};

/**
 * PremiumTable
 * Envoltura sofisticada para listados de datos con:
 * - Selector interactivo para Ocultar / Mostrar columnas con persistencia en localStorage.
 * - Filtro de búsqueda rápida en vivo en la tabla.
 * - Soporte para filtros y tipos de datos personalizados vía `filterSlot`.
 * - Diseño de cristal, efectos de hover y estados integrados de carga y vacío.
 */
export const PremiumTable = ({ 
  headers = [], 
  children, 
  loading = false, 
  isEmpty = false, 
  emptyMessage = "No se encontraron registros en el sistema.",
  emptyText,
  emptyIcon: EmptyIcon,
  pagination = null,
  tableId,
  tableTitle,
  allowColumnToggle = true,
  showQuickFilter = false,
  quickFilterPlaceholder = "Filtrar datos en tabla...",
  filterSlot = null,
  toolbar = null,
  className = "",
  tableClassName = ""
}) => {
  const resolvedEmptyMessage = emptyText || emptyMessage;
  // 🔑 Clave única de persistencia para esta tabla
  const storageKey = useMemo(() => {
    if (tableId) return `viasalud_table_hidden_cols_${tableId}`;
    if (!headers || headers.length === 0) return 'viasalud_table_hidden_cols_default';
    const key = headers.map((h, i) => getHeaderLabel(h, i)).join('__');
    return `viasalud_table_hidden_cols_${key.replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 60)}`;
  }, [tableId, headers]);

  // 👁️ Columnas ocultas almacenadas en localStorage
  const [hiddenColumns, setHiddenColumns] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sincronizar si cambia de tabla
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setHiddenColumns(saved ? JSON.parse(saved) : []);
    } catch {
      setHiddenColumns([]);
    }
  }, [storageKey]);

  // Guardar cambios en localStorage
  const persistHiddenColumns = (newHidden) => {
    setHiddenColumns(newHidden);
    try {
      if (newHidden.length === 0) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, JSON.stringify(newHidden));
      }
    } catch (e) {
      console.warn("No se pudo guardar la configuración de columnas:", e);
    }
  };

  // Alternar columna individual
  const toggleColumn = (colTitle) => {
    let updated;
    if (hiddenColumns.includes(colTitle)) {
      updated = hiddenColumns.filter(title => title !== colTitle);
    } else {
      // Evitar que el usuario oculte absolutamente todas las columnas (debe quedar al menos 1)
      if (headers.length - hiddenColumns.length <= 1) return;
      updated = [...hiddenColumns, colTitle];
    }
    persistHiddenColumns(updated);
  };

  // Mostrar todas las columnas
  const showAllColumns = () => {
    persistHiddenColumns([]);
  };

  // Índices de columnas que están visibles
  const visibleIndices = useMemo(() => {
    if (!headers || headers.length === 0) return [];
    const indices = [];
    headers.forEach((h, idx) => {
      const label = getHeaderLabel(h, idx);
      if (!hiddenColumns.includes(label)) {
        indices.push(idx);
      }
    });
    // Fallback: si por error se ocultan todas, mostrar todas
    if (indices.length === 0) {
      return headers.map((_, i) => i);
    }
    return indices;
  }, [headers, hiddenColumns]);

  // Estado del menú desplegable de columnas
  const [isColumnMenuOpen, setIsColumnMenuOpen] = useState(false);
  const columnMenuRef = useRef(null);

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (columnMenuRef.current && !columnMenuRef.current.contains(event.target)) {
        setIsColumnMenuOpen(false);
      }
    };
    if (isColumnMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isColumnMenuOpen]);

  // 🔍 Filtro de búsqueda rápida en vivo en la tabla
  const [quickSearch, setQuickSearch] = useState('');

  // Filtrado reactivo de filas si se utiliza búsqueda rápida
  const filteredChildren = useMemo(() => {
    if (!quickSearch.trim() || !children) return children;
    const term = quickSearch.trim().toLowerCase();

    const childArray = React.Children.toArray(children);
    return childArray.filter(child => {
      const text = getNodeText(child).toLowerCase();
      return text.includes(term);
    });
  }, [children, quickSearch]);

  const hasNoFilteredResults = quickSearch.trim() && React.Children.count(filteredChildren) === 0;

  // Determinar si debemos mostrar la barra superior de herramientas
  const showToolbar = allowColumnToggle || showQuickFilter || filterSlot || toolbar || tableTitle;

  return (
    <TableContext.Provider value={{ 
      visibleIndices, 
      headers, 
      hiddenColumns, 
      toggleColumn, 
      showAllColumns,
      isColumnVisible: (idx) => visibleIndices.includes(idx)
    }}>
      <div className={`space-y-4 ${className}`.trim()}>
        <div className={UIClasses.tables.wrapper}>
          {/* 🛠️ Barra de Herramientas de la Tabla: Filtro rápido, Filtros de datos y Selector de Columnas */}
          {showToolbar && headers && headers.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-slate-50/80 border-b border-slate-200/70">
              <div className="flex flex-wrap items-center gap-3">
                {tableTitle ? (
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                    {tableTitle}
                  </span>
                ) : (!showQuickFilter && !filterSlot && !toolbar) ? (
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                    <span>Registros del Sistema</span>
                  </div>
                ) : null}

                {/* Buscador Rápido Interno */}
                {showQuickFilter && (
                  <div className="relative">
                    <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={quickSearch}
                      onChange={(e) => setQuickSearch(e.target.value)}
                      placeholder={quickFilterPlaceholder}
                      className="pl-9 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700 w-48 sm:w-60 transition-all shadow-2xs"
                    />
                    {quickSearch && (
                      <button
                        type="button"
                        onClick={() => setQuickSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                        title="Limpiar filtro"
                      >
                        <XMarkIcon className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                {/* Filtros personalizados inyectados desde la página */}
                {filterSlot}
                {toolbar}
              </div>

              {/* Botón y Popover de Selección de Columnas */}
              {allowColumnToggle && (
                <div className="relative ml-auto" ref={columnMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsColumnMenuOpen(prev => !prev)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                      hiddenColumns.length > 0
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 shadow-2xs'
                    }`}
                    title="Configurar qué columnas mostrar u ocultar en esta tabla"
                  >
                    <ViewColumnsIcon className="w-4 h-4 text-indigo-600" />
                    <span>Columnas</span>
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      hiddenColumns.length > 0 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {visibleIndices.length}/{headers.length}
                    </span>
                    <ChevronDownIcon className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isColumnMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown flotante con microanimaciones Framer Motion */}
                  <AnimatePresence>
                    {isColumnMenuOpen && (
                      <Motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 z-50 ring-1 ring-black/5"
                      >
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                          <div>
                            <p className="text-xs font-black text-slate-800 uppercase tracking-wider">Columnas Visibles</p>
                            <p className="text-[10px] text-slate-400">Marca las columnas que deseas ver</p>
                          </div>
                          {hiddenColumns.length > 0 && (
                            <button
                              type="button"
                              onClick={showAllColumns}
                              className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1"
                            >
                              <ArrowPathIcon className="w-3 h-3" />
                              Todas
                            </button>
                          )}
                        </div>

                        <div className="max-h-64 overflow-y-auto custom-scrollbar space-y-1 py-1">
                          {headers.map((header, idx) => {
                            const label = getHeaderLabel(header, idx);
                            const isVisible = !hiddenColumns.includes(label);
                            const isOnlyOne = isVisible && visibleIndices.length === 1;

                            return (
                              <label
                                key={`col-opt-${idx}-${label}`}
                                className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                                  isVisible 
                                    ? 'text-slate-800 hover:bg-slate-50' 
                                    : 'text-slate-400 hover:bg-slate-50 opacity-60'
                                } ${isOnlyOne ? 'cursor-not-allowed opacity-50' : ''}`}
                                title={isOnlyOne ? 'Debe haber al menos una columna visible' : ''}
                              >
                                <div className="flex items-center gap-2.5 truncate pr-2">
                                  <input
                                    type="checkbox"
                                    checked={isVisible}
                                    disabled={isOnlyOne}
                                    onChange={() => toggleColumn(label)}
                                    className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded cursor-pointer accent-indigo-600"
                                  />
                                  <span className="truncate">{label}</span>
                                </div>
                                {isVisible ? (
                                  <EyeIcon className="w-4 h-4 text-indigo-500 shrink-0" />
                                ) : (
                                  <EyeSlashIcon className="w-4 h-4 text-slate-300 shrink-0" />
                                )}
                              </label>
                            );
                          })}
                        </div>

                        <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                          <span>{visibleIndices.length} de {headers.length} visibles</span>
                          {hiddenColumns.length > 0 && (
                            <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                              {hiddenColumns.length} oculta{hiddenColumns.length > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}

          {/* 📊 Tabla y Encabezados */}
          <div className="overflow-x-auto custom-scrollbar">
            <table className={`${UIClasses.tables.table} ${tableClassName}`.trim()}>
              {headers && headers.length > 0 && (
                <thead className={UIClasses.tables.thead}>
                  <tr>
                    {headers.map((header, i) => {
                      // Omitir si la columna está oculta
                      if (!visibleIndices.includes(i)) return null;

                      let title = header;
                      let align = 'left';
                      let extraClass = '';
                      let headerStyle = {};

                      if (typeof header === 'object' && header !== null) {
                        title = header.title || header.label || '';
                        align = header.align || 'left';
                        extraClass = header.className || '';
                        if (header.width) headerStyle.width = header.width;
                        if (header.minWidth) headerStyle.minWidth = header.minWidth;
                      } else if (typeof header === 'string') {
                        const hTrim = header.trim().toLowerCase();
                        if (hTrim === 'acciones' || hTrim === 'acción' || hTrim === 'opciones') {
                          align = 'right';
                        }
                      }
                      
                      const thClass = `${
                        align === 'right' 
                          ? UIClasses.tables.thRight 
                          : align === 'center' 
                          ? UIClasses.tables.thCenter 
                          : UIClasses.tables.th
                      } ${extraClass}`.trim();

                      return (
                        <th 
                          key={`th-${i}-${typeof title === 'string' ? title : i}`} 
                          className={thClass}
                          style={Object.keys(headerStyle).length > 0 ? headerStyle : undefined}
                        >
                          {title}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
              )}

              <tbody className="bg-white divide-y divide-slate-100">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={`skeleton-${i}`} className={UIClasses.tables.skeletonRow}>
                      {(visibleIndices.length > 0 ? visibleIndices : Array.from({ length: 4 })).map((_, j) => (
                        <td key={`skeleton-cell-${i}-${j}`} className={UIClasses.tables.skeletonCell}>
                          <div className={UIClasses.tables.skeletonBar}></div>
                        </td>
                      ))}
                    </tr>
                  ))
                ) : isEmpty ? (
                  <tr key="table-empty-state">
                    <td colSpan={Math.max(1, visibleIndices.length)}>
                      <div className={UIClasses.tables.emptyStateWrapper}>
                        {EmptyIcon && <EmptyIcon className={UIClasses.tables.emptyStateIcon} />}
                        <p className={UIClasses.tables.emptyStateText}>{resolvedEmptyMessage}</p>
                      </div>
                    </td>
                  </tr>
                ) : hasNoFilteredResults ? (
                  <tr key="table-no-filter-match">
                    <td colSpan={Math.max(1, visibleIndices.length)}>
                      <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                        <MagnifyingGlassIcon className="w-10 h-10 mb-2 opacity-30 text-indigo-500" />
                        <p className="text-xs font-bold text-slate-600">No se encontraron resultados para "{quickSearch}"</p>
                        <button
                          type="button"
                          onClick={() => setQuickSearch('')}
                          className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                        >
                          Limpiar búsqueda rápida
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredChildren
                )}
              </tbody>
            </table>
          </div>
        </div>
        
        {/* Paginación */}
        {pagination && (
          <div className="pt-2">
            {pagination}
          </div>
        )}
      </div>
    </TableContext.Provider>
  );
};

/**
 * Sub-componente para filas estandarizadas con animación limpia de tabla
 * Se sincroniza automáticamente con las columnas visibles en TableContext
 */
export const TableRow = ({ children, index = 0, className = "", ...props }) => {
  const tableContext = useContext(TableContext);
  const visibleIndices = tableContext?.visibleIndices;
  const headers = tableContext?.headers;

  const childArray = React.Children.toArray(children);

  // Filtrar celdas hijas si hay columnas ocultadas y el número de hijos corresponde a las columnas
  const renderedChildren = useMemo(() => {
    if (!visibleIndices || visibleIndices.length === 0 || childArray.length <= 1) {
      return children;
    }
    
    // Si la fila tiene celdas equivalentes a los headers, filtramos 1:1
    if (headers && headers.length > 0 && childArray.length === headers.length) {
      return childArray.filter((_, idx) => visibleIndices.includes(idx));
    }

    // Si tiene una sola celda con colSpan (ej: subtotales, detalles expandibles)
    if (childArray.length === 1 && React.isValidElement(childArray[0]) && childArray[0].props.colSpan) {
      return React.cloneElement(childArray[0], {
        colSpan: visibleIndices.length
      });
    }

    // Fallback proporcional si la cantidad coincide
    return childArray.filter((_, idx) => visibleIndices.includes(idx));
  }, [children, visibleIndices, headers, childArray]);

  return (
    <Motion.tr 
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
      className={`${UIClasses.tables.row} ${className}`}
      {...props}
    >
      {renderedChildren}
    </Motion.tr>
  );
};

/**
 * Sub-componente para celdas estandarizadas
 */
export const TableCell = ({ children, className = "", align = "left", ...props }) => {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <td 
      className={`${UIClasses.tables.cell || 'px-6 py-4 text-slate-600 font-medium align-middle'} ${alignClass} ${className}`}
      {...props}
    >
      {children}
    </td>
  );
};
