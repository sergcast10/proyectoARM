import React from 'react';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { UIClasses } from '../../styles/UIClasses';

/**
 * PageShell
 * Componente estructural para estandarizar las cabeceras y contenedores de las páginas.
 */
export const PageShell = ({ 
  icon: Icon, 
  title, 
  subtitle, 
  actions, 
  searchPlaceholder = "Buscar...", 
  searchValue, 
  onSearchChange,
  children 
}) => {
  return (
    <Motion.div 
      {...UIClasses.motion.page}
      className={UIClasses.layout.pageContainer}
    >
      {/* 🏛️ Encabezado Institucional (Carcasa Superior) */}
      <div className={UIClasses.layout.pageHeader}>
        <div className="flex items-center gap-6">
          {Icon && (
            <div className={UIClasses.buttons.iconLarge}>
              <Icon className={UIClasses.layout.iconLargeInner} />
            </div>
          )}
          <div>
            <h1 className={UIClasses.layout.headerTitle}>
              {title}
            </h1>
            <p className={UIClasses.layout.headerSubtitle}>
              {subtitle}
            </p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {onSearchChange && (
            <div className={UIClasses.layout.searchWrapper}>
              <MagnifyingGlassIcon className={UIClasses.layout.searchIcon + " pointer-events-none"} />
              <input 
                type="text" 
                placeholder={searchPlaceholder}
                value={searchValue ?? ''}
                onChange={onSearchChange}
                className={UIClasses.forms.input + " pl-12"}
              />
            </div>
          )}
          {actions}
        </div>
      </div>

      {/* 📦 Contenedor Principal (Glassmorphism) */}
      <div className={UIClasses.layout.pageContent}>
        {children}
      </div>
    </Motion.div>
  );
};
