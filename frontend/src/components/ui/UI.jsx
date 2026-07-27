import { useEffect, useState } from 'react';
import CustomDateInput from '@/components/ui/CustomDateInput';
import CustomSelect from '@/components/ui/CustomSelect';
import { PageShell } from '@/components/ui/PageShell';
import { PremiumTable, TableRow, TableCell } from '@/components/ui/PremiumTable';
import TablePagination from '@/components/ui/TablePagination';
import { ModalShell } from '@/components/ui/ModalShell';
import ImportModal from '@/components/ui/ImportModal';
import { UIClasses } from '@/styles/UIClasses';
import { AnimatePresence, motion } from 'framer-motion';
import { buscarEnfermedades } from '@/api/cie11';
import { MagnifyingGlassIcon, SparklesIcon, CalendarIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

/**
 * 🎨 UI Master Component (Arquitectura Unificada)
 * Centraliza todos los bloques de interfaz para permitir importaciones de una sola línea.
 * Basado en el modelo de ModalSeleccionado: Data-Driven y minimalista.
 */
export const UI = {
  
  // 🏛️ CARCASA: Contenedor estructural de página
  Shell: PageShell,

  // 📥 IMPORTACIÓN: Modal genérico de importación de Excel/CSV
  Import: ImportModal,

  // 📊 TABLA PREMIUM: Sistema de listado avanzado
  Table: PremiumTable,
  Row: TableRow,
  Col: TableCell,

  // 🔢 PAGINACIÓN: Control de navegación de listas
  Pagination: TablePagination,

  // 🔲 MODAL BASE: Estructura de ventanas emergentes
  Modal: ModalShell,

  // 🔘 BUTTON: Botón con variantes y micro-animaciones
  Btn: ({ 
    children, variant = 'primary', icon: Icon, onClick, disabled = false, 
    type = 'button', className = '', title = '', size = 'md', ...props 
  }) => {
    const baseClass = UIClasses.buttons[variant] || UIClasses.buttons.primary;
    const sizeClasses = {
      sm: 'px-3 py-1.5 text-[10px]',
      md: '',
      lg: 'px-6 py-3 text-sm'
    };
    const iconSize = size === 'sm' ? "w-3.5 h-3.5" : "w-5 h-5";

    return (
      <motion.button
        type={type} onClick={!disabled ? onClick : undefined}
        className={`${baseClass} ${sizeClasses[size] || ''} flex items-center justify-center gap-2 ${className} ${disabled ? 'opacity-50 cursor-not-allowed grayscale' : ''}`}
        whileHover={!disabled ? UIClasses.motion.hover : {}}
        whileTap={!disabled ? UIClasses.motion.tap : {}}
        disabled={disabled} title={title} {...props}
      >
        {Icon && <Icon className={iconSize} />}
        {children}
      </motion.button>
    );
  },

  // 🏷️ BADGE: Etiquetas de estado
  Badge: ({ children, text, variant = 'info', className = '', ...props }) => {
    const baseClass = UIClasses.text.badge || 'px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border';
    const variants = {
      info: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      success: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      warning: 'bg-amber-50 text-amber-600 border-amber-100',
      danger: 'bg-red-50 text-red-600 border-red-100',
      gray: 'bg-slate-50 text-slate-500 border-slate-100',
      mono: UIClasses.text.badgeMono || 'bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black font-mono px-3 py-1'
    };
    return (
      <span className={`${baseClass} ${variants[variant] || variants.info} ${className}`} {...props}>
        {children || text}
      </span>
    );
  },

  // 📐 LAYOUTS: Helpers de rejilla y flex
  Grid: ({ children, cols = 1, md = 2, lg = 3, gap = 6, className = '', ...props }) => (
    <div className={`grid grid-cols-${cols} md:grid-cols-${md} lg:grid-cols-${lg} gap-${gap} ${className}`} {...props}>
      {children}
    </div>
  ),

  Flex: ({ children, col = false, gap = 2, items = 'center', justify = 'start', className = '', ...props }) => (
    <div className={`flex ${col ? 'flex-col' : 'flex-row'} gap-${gap} items-${items} justify-${justify} ${className}`} {...props}>
      {children}
    </div>
  ),

  // 🔍 CIE-11 SEARCH: Buscador médico avanzado
  CIE11Search: ({ onSelect, placeholder = "Código o nombre de enfermedad...", className = "" }) => {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
      const delay = setTimeout(async () => {
        if (query.length > 2) {
          setLoading(true);
          try {
            const res = await buscarEnfermedades(query);
            setResults(res.data?.data || []);
          } catch (error) { console.error("Search Error:", error); }
          finally { setLoading(false); }
        } else { setResults([]); }
      }, 500);
      return () => clearTimeout(delay);
    }, [query]);

    return (
      <div className={`space-y-4 ${className}`}>
        <div className="relative group">
          <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
          <input 
            type="text" placeholder={placeholder} value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={UIClasses.forms.input + " pl-12 text-xs"}
          />
          {loading && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
        </div>
        <AnimatePresence>
          {results.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="max-h-52 overflow-y-auto space-y-2 pr-2 custom-scrollbar"
            >
              {results.map((en) => (
                <button 
                  key={en.idEnfermedad}
                  onClick={() => { onSelect(en); setQuery(en.nombre); setResults([]); }}
                  className="w-full text-left p-4 rounded-2xl border border-slate-50 hover:border-emerald-100 bg-slate-50/50 hover:bg-white transition-all group"
                >
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors w-fit mb-1">{en.idEnfermedad}</span>
                    <span className="text-[11px] font-black uppercase truncate text-slate-600 group-hover:text-slate-900">{en.nombre}</span>
                  </div>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  },

  // 📝 INPUTS & FORMS
  Input: ({ 
    label, value, onChange, type = 'text', placeholder = '', id, name, 
    className = '', required = false, error = '', disabled = false, 
    iconLeft, iconRight, ...props 
  }) => {
    const inputId = id || name || label?.toLowerCase().replace(/\s+/g, '-');
    let inputClass = UIClasses.forms.input;
    if (disabled) inputClass += ` ${UIClasses.forms.inputDisabled}`;
    if (error) inputClass += ` ${UIClasses.forms.inputError}`;
    if (iconLeft) inputClass += ` pl-12`;
    if (iconRight) inputClass += ` pr-12`;

    return (
      <div className={`space-y-1.5 w-full ${className}`}>
        {label && <UI.Label htmlFor={inputId} required={required} variant="small" className="ml-1">{label}</UI.Label>}
        <div className="relative flex-1">
          {iconLeft && <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">{iconLeft}</div>}
          <input 
            id={inputId} name={name} type={type} value={value} onChange={onChange}
            placeholder={placeholder} required={required} disabled={disabled}
            className={inputClass} {...props} 
          />
          {iconRight && <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">{iconRight}</div>}
        </div>
        {error && <p className={UIClasses.forms.error}>{error}</p>}
      </div>
    );
  },

  // 📅 DATE: Integración de selector de fecha premium
  Date: ({ label, value, onChange, type = 'date', error = '', className = '' }) => (
    <div className={`space-y-1.5 w-full ${className}`}>
      {label && <UI.Label variant="small" className="ml-1">{label}</UI.Label>}
      <div className="relative">
        <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input 
          type={type} value={value} onChange={onChange}
          className={UIClasses.forms.input + " pl-12"}
        />
      </div>
      {error && <p className={UIClasses.forms.error}>{error}</p>}
    </div>
  ),

  // 🔽 SELECT: Selector genérico de una sola línea
  Select: ({ label, value, onChange, options = [], className = '' }) => (
    <div className={`space-y-1.5 w-full ${className}`}>
      {label && <UI.Label variant="small" className="ml-1">{label}</UI.Label>}
      <div className="relative">
        <select 
          value={value} onChange={onChange}
          className={UIClasses.forms.input + " appearance-none pr-10"}
        >
          <option value="">Seleccionar...</option>
          {options.map((opt, i) => (
            <option key={i} value={typeof opt === 'object' ? opt.id : opt}>
              {typeof opt === 'object' ? opt.nombre || opt.label : opt}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      </div>
    </div>
  ),

  Label: ({ children, text, htmlFor, required = false, variant = 'normal', className = '', ...props }) => {
    let baseClass = UIClasses.forms.label;
    if (variant === 'small') baseClass = UIClasses.forms.labelSmall;
    else if (variant === 'table') baseClass = UIClasses.text.tableId;
    return (
      <label htmlFor={htmlFor} className={`${baseClass} ${className}`} {...props}>
        {children || text}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
    );
  },

  Box: ({ children, variant = 'card', padding = 'p-6', className = '', title, subtitle, ...props }) => {
    let baseClass = UIClasses.utils[variant === 'card' ? 'cardWhite' : variant === 'highlight' ? 'highlightCard' : 'cardDefault'];
    return (
      <div className={`${baseClass} ${padding} ${className}`} {...props}>
        {(title || subtitle) && (
          <div className="mb-4">
            {title && <h3 className={UIClasses.text.formTitle}>{title}</h3>}
            {subtitle && <p className={UIClasses.text.formDescription}>{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    );
  },

  // 🧭 TAB NAVIGATION
  NavTabs: ({ active, onChange, tabs = [] }) => (
    <div className="flex flex-wrap gap-2 mb-6">
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-all duration-300 ${
              isActive 
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' 
                : 'bg-white text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-100 hover:border-indigo-100'
            }`}
          >
            {Icon && <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'opacity-70'}`} />}
            {tab.label}
          </button>
        );
      })}
    </div>
  ),

  // 🧩 TABLE HELPERS
  TD_TitleDesc: ({ icon: Icon, title, desc }) => (
    <TableCell>
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100/50 hidden sm:flex">
            <Icon className="w-5 h-5 text-slate-400" />
          </div>
        )}
        <div className="flex flex-col">
          <span className="text-sm font-bold text-slate-700 block line-clamp-1">{title}</span>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{desc}</span>
        </div>
      </div>
    </TableCell>
  ),

  TD_Badge: ({ label, variant }) => (
    <TableCell>
      <UI.Badge text={label} variant={variant} />
    </TableCell>
  ),

  TD_Actions: ({ actions = [] }) => (
    <TableCell className="text-right">
      <div className="flex items-center justify-end gap-1">
        {actions.map((action, i) => (
          <button
            key={i}
            onClick={action.onClick}
            title={action.title}
            className={`p-2 rounded-xl transition-all duration-200 ${
              action.variant === 'actionDanger' 
                ? 'text-red-400 hover:bg-red-50 hover:text-red-600 active:bg-red-100' 
                : 'text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 active:bg-indigo-100'
            }`}
          >
            {action.icon ? <action.icon className="w-5 h-5" /> : <span className="text-xs font-bold px-1">{action.label}</span>}
          </button>
        ))}
      </div>
    </TableCell>
  ),

  DynamicField: ({ campo, tipo, etiqueta, errors, watch, register, handleFieldChange, selects, readOnlyFields = [], placeholders = {} }) => {
    if (tipo === 'select') return <CustomSelect label={etiqueta} value={watch?.(campo) || ''} onChange={handleFieldChange} options={selects[campo]} error={errors[campo]?.message} />;
    if (tipo === 'checkbox') return <label className={UIClasses.forms.checkboxContainer}><input type="checkbox" checked={!!watch?.(campo)} onChange={(e) => handleFieldChange(e.target.checked)} className={UIClasses.forms.checkbox} /><span className={UIClasses.forms.checkboxLabel}>{etiqueta}</span></label>;
    if (tipo === 'editor' || tipo === 'textarea') return <div className="col-span-full"><UI.Label variant="small">{etiqueta}</UI.Label><textarea className={UIClasses.forms.textarea} placeholder={placeholders[campo] || `Escribe ${etiqueta.toLowerCase()}...`} value={watch?.(campo) || ''} onChange={(e) => handleFieldChange(e.target.value)} /></div>;
    if (tipo === 'date' || tipo === 'datetime-local') return <CustomDateInput label={etiqueta} type={tipo} value={watch?.(campo) || ''} onChange={(e) => handleFieldChange(e.target.value)} error={errors[campo]?.message} />;
    return <UI.Input label={etiqueta} type={tipo} placeholder={placeholders[campo] || `Ingresar ${etiqueta.toLowerCase()}...`} error={errors[campo]?.message} disabled={readOnlyFields.includes(campo)} {...register(campo)} />;
  },

  // 🎬 ANIMATED BOX & MOTION PRIMITIVES
  AnimatedBox: ({ 
    children, 
    animation = 'entrance', 
    className = '', 
    delay = 0, 
    initial, 
    animate, 
    exit, 
    transition, 
    whileHover, 
    whileTap, 
    as = 'div',
    ...props 
  }) => {
    const Component = motion[as] || motion.div;
    const presets = {
      entrance: UIClasses.motion.entrance || UIClasses.motion.page,
      page: UIClasses.motion.page,
      modal: UIClasses.motion.modal,
      card: UIClasses.motion.card,
      fade: UIClasses.motion.fade,
      slide: UIClasses.motion.slide
    };

    const isCustom = initial !== undefined || animate !== undefined || exit !== undefined || transition !== undefined;
    const motionProps = isCustom 
      ? { initial, animate, exit, transition }
      : (presets[animation] || presets.entrance);

    return (
      <Component 
        {...motionProps} 
        whileHover={whileHover}
        whileTap={whileTap}
        className={className} 
        {...props}
      >
        {children}
      </Component>
    );
  },

  // Proxy genérico de elementos animados
  Motion: motion,

  // Tarjeta animada unificada
  Card: ({ children, className = '', animation = 'card', ...props }) => (
    <UI.AnimatedBox 
      animation={animation} 
      className={`${UIClasses.utils.cardWhite} ${className}`} 
      {...props}
    >
      {children}
    </UI.AnimatedBox>
  ),

  AnimatePresence: ({ children, mode = "wait", ...props }) => (
    <AnimatePresence mode={mode} {...props}>{children}</AnimatePresence>
  )
};
