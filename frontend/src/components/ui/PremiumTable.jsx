import React from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { UIClasses } from '../../styles/UIClasses';

/**
 * PremiumTable
 * Envoltura sofisticada para listados de datos con diseño de cristal, 
 * efectos de hover y estados integrados de carga/vacío.
 */
export const PremiumTable = ({ 
  headers = [], 
  children, 
  loading = false, 
  isEmpty = false, 
  emptyMessage = "No se encontraron registros en el sistema.",
  emptyIcon: EmptyIcon,
  pagination = null 
}) => {
  return (
    <div className="space-y-6">
      <div className={UIClasses.tables.wrapper}>
        <div className="overflow-x-auto custom-scrollbar">
          <table className={UIClasses.tables.table}>
            <thead className={UIClasses.tables.thead}>
              <tr>
                {headers.map((header, i) => (
                  <th key={i} className={UIClasses.tables.th}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white">
              <AnimatePresence mode="popLayout">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={`skeleton-${i}`} className={UIClasses.tables.skeletonRow}>
                      {headers.map((_, j) => (
                        <td key={j} className={UIClasses.tables.skeletonCell}>
                          <div className={UIClasses.tables.skeletonBar}></div>
                        </td>
                      ))}
                    </tr>
                  ))
                ) : isEmpty ? (
                  <tr>
                    <td colSpan={headers.length}>
                      <div className={UIClasses.tables.emptyStateWrapper}>
                        {EmptyIcon && <EmptyIcon className={UIClasses.tables.emptyStateIcon} />}
                        <p className={UIClasses.tables.emptyStateText}>{emptyMessage}</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  children
                )}
              </AnimatePresence>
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
  );
};

// Sub-componente para filas estandarizadas
export const TableRow = ({ children, index = 0 }) => (
  <Motion.tr 
    {...UIClasses.motion.stagger(index)}
    className={UIClasses.tables.row}
  >
    {children}
  </Motion.tr>
);

// Sub-componente para celdas estandarizadas
export const TableCell = ({ children, className = "" }) => (
  <td className={`${UIClasses.tables.cell} ${className}`}>
    {children}
  </td>
);
