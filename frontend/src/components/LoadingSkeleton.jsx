import React from 'react';

/**
 * Simple skeleton placeholder used while la tabla de usuarios está cargando.
 * Recibe `rows` (número de filas a mostrar) y genera bloques de altura
 * fija con la clase `animate-pulse` de Tailwind para simular contenido.
 */
export default function LoadingSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-10 bg-slate-200 rounded animate-pulse"
        />
      ))}
    </div>
  );
}
