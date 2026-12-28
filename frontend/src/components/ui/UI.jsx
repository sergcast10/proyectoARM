import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { buscarEnfermedades } from '@/api/cie11';
import CustomDateInput from '@/components/ui/CustomDateInput';
import CustomSelect from '@/components/ui/CustomSelect';
import ImportModal from '@/components/ui/ImportModal';
import { PageShell } from '@/components/ui/PageShell';
import { PremiumTable, TableCell, TableRow, TableContext, useTable } from '@/components/ui/PremiumTable';
import TablePagination from '@/components/ui/TablePagination';
import ModalGeneral from '@/components/ui/ModalGeneral';
import ModalSeleccionado from '@/components/ui/ModalSeleccionado';
import ModalTabla from '@/components/ui/ModalTabla';
import SkeletonTable from '@/components/ui/SkeletonTable';
import LegalDisclaimerModal from '@/components/ui/LegalDisclaimerModal';
import BackupModal from '@/components/ui/BackupModal';
import { UIClasses } from '@/styles/UIClasses';

/**
 * 🎨 UI Master Component (Arquitectura de Diseño Unificada)
 * Objeto maestro que centraliza todos los componentes de interfaz para permitir
 * importaciones de una sola línea en todo el frontend:
 * `import { UI } from '@/components/ui/UI'`
 */
export const UI = {
  
  // =========================================================================
  // 🏛️ 1. CONTENEDORES DE PÁGINA Y ESTRUCTURA (Layouts)
  // =========================================================================

  /**
   * Shell: Contenedor principal de página con barra superior, título y breadcrumbs.
   */
  Shell: PageShell,

  /**
   * Import: Modal genérico para importación masiva de archivos Excel (.xlsx) con validación previa.
   */
  Import: ImportModal,

  // =========================================================================
  // 📊 2. TABLAS Y LISTADOS (Data Tables)
  // =========================================================================

  /**
   * Table: Componente de tabla moderna con diseño glassmorphism y bordes redondeados.
   */
  Table: PremiumTable,

  /**
   * Row: Fila estilizada para tablas con efectos de hover e interacciones.
   */
  Row: TableRow,

  /**
   * Col: Celda individual para tablas con tipografía y alineación consistente.
   */
  Col: TableCell,

  /**
   * Hook para consumir el contexto de tabla y columnas visibles.
   */
  useTable: useTable,
  TableContext: TableContext,

  /**
   * ModalTabla: Tabla interactiva para modales con captura rápida, edición en línea y paginación.
   */
  ModalTabla: ModalTabla,

  /**
   * SkeletonTable: Marcador de posición animado (placeholder) durante la carga de datos en tablas.
   */
  SkeletonTable: SkeletonTable,

  /**
   * Pagination: Barra de paginación reactiva con controles de anterior/siguiente y páginas numeradas.
   */
  Pagination: TablePagination,

  // =========================================================================
  // 🔲 3. MODALES Y ACORDEONES (Dialogs & Accordions)
  // =========================================================================

  /**
   * ModalGeneral / Modal: Ventana modal universal con overlay borroso, bloqueo de scroll y footer de acciones.
   */
  ModalGeneral: ModalGeneral,
  Modal: ModalGeneral,

  /**
   * ModalSeleccionado / AccordionFields: Acordeón colapsable para agrupar secciones de formularios.
   */
  ModalSeleccionado: ModalSeleccionado,
  AccordionFields: ModalSeleccionado,

  /**
   * ModalShell: Alias compatible hacia ModalGeneral.
   */
  ModalShell: ModalGeneral,

  /**
   * Modales de Sistema (Legal & Backups)
   */
  LegalModal: LegalDisclaimerModal,
  BackupModal: BackupModal,

  // =========================================================================
  // 🔘 4. BOTONES Y ACCIONES (Buttons & Interactions)
  // =========================================================================

  /**
   * Btn: Botón institucional con micro-animaciones (whileHover/whileTap) y variantes de color:
   * @param {'primary'|'secondary'|'danger'|'success'|'action'|'actionDanger'} variant
   * @param {'sm'|'md'|'lg'} size
   * @param {React.ComponentType} icon
   */
  Btn: ({ 
    children, variant = 'primary', icon: Icon, onClick, disabled = false, 
    type = 'button', className = '', title = '', size = 'md', ...props 
  }) => {
    const btnSizes = UIClasses?.btnSizes || {
      sm: "px-3 py-1.5 text-[10px]",
      md: "",
      lg: "px-6 py-3 text-sm",
      iconSm: "w-3.5 h-3.5",
      iconMd: "w-5 h-5",
      disabled: "opacity-50 cursor-not-allowed grayscale"
    };
    const baseClass = UIClasses?.buttons?.[variant] || UIClasses?.buttons?.primary || '';
    const sizeClasses = btnSizes[size] || '';
    const iconSize = size === 'sm' ? btnSizes.iconSm : btnSizes.iconMd;

    return (
      <motion.button
        type={type} 
        onClick={!disabled ? onClick : undefined}
        className={`${baseClass} ${sizeClasses} flex items-center justify-center gap-2 ${className} ${disabled ? btnSizes.disabled : ''}`}
        whileHover={!disabled ? UIClasses?.motion?.hover : {}}
        whileTap={!disabled ? UIClasses?.motion?.tap : {}}
        disabled={disabled} 
        title={title} 
        {...props}
      >
        {Icon && <Icon className={iconSize} />}
        {children}
      </motion.button>
    );
  },

  // =========================================================================
  // 🏷️ 5. BADGES Y ETIQUETAS (Status Badges)
  // =========================================================================

  /**
   * Badge: Etiqueta pequeña de estado con tipografía mono y paleta armónica:
   * @param {'info'|'success'|'warning'|'danger'|'gray'|'mono'} variant
   * @param {string} text
   */
  Badge: ({ children, text, variant = 'info', className = '', ...props }) => {
    const baseClass = UIClasses.badges.base;
    const variants = UIClasses.badges;
    return (
      <span className={`${baseClass} ${variants[variant] || variants.info} ${className}`} {...props}>
        {children || text}
      </span>
    );
  },

  // =========================================================================
  // 📐 6. HELPERS DE LAYOUT (Grid & Flex)
  // =========================================================================

  /**
   * Grid: Rejilla adaptable con columnas configurables para móvil, tablet y escritorio.
   */
  Grid: ({ children, cols = 1, sm, md = 2, lg = 3, gap = 6, className = '', ...props }) => {
    const smClass = sm ? `sm:grid-cols-${sm}` : '';
    return (
      <div className={`grid grid-cols-${cols} ${smClass} md:grid-cols-${md} lg:grid-cols-${lg} gap-${gap} ${className}`} {...props}>
        {children}
      </div>
    );
  },

  /**
   * Flex: Contenedor flexbox con opciones de orientación, alineación y separación.
   */
  Flex: ({ children, col = false, gap = 2, items = 'center', justify = 'start', className = '', ...props }) => (
    <div className={`flex ${col ? 'flex-col' : 'flex-row'} gap-${gap} items-${items} justify-${justify} ${className}`} {...props}>
      {children}
    </div>
  ),

  /**
   * Stack: Apilamiento vertical con espaciado vertical estandarizado (space-y-*).
   */
  Stack: ({ children, gap = 4, className = '', ...props }) => {
    const gapMap = {
      2: "space-y-2",
      3: "space-y-3",
      4: "space-y-4",
      6: "space-y-6",
      8: "space-y-8"
    };
    return (
      <div className={`${gapMap[gap] || "space-y-4"} ${className}`} {...props}>
        {children}
      </div>
    );
  },

  // =========================================================================
  // 🔍 7. BUSCADORES ESPECIALIZADOS (Search Autocomplete)
  // =========================================================================

  /**
   * CIE11Search: Buscador inteligente conectado a la API de la Clasificación Internacional de Enfermedades (CIE-11).
   */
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
          } catch (error) { 
            console.error("Search Error:", error); 
          } finally { 
            setLoading(false); 
          }
        } else { 
          setResults([]); 
        }
      }, 500);
      return () => clearTimeout(delay);
    }, [query]);

    return (
      <div className={`${UIClasses.cie11Search.wrapper} ${className}`}>
        <div className={UIClasses.cie11Search.inputGroup}>
          <MagnifyingGlassIcon className={UIClasses.cie11Search.searchIcon} />
          <input 
            type="text" 
            placeholder={placeholder} 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={UIClasses.forms.input + " pl-12 text-xs"}
          />
          {loading && (
            <div className={UIClasses.fieldWrapper.spinnerWrapper}>
              <div className={UIClasses.fieldWrapper.spinner}></div>
            </div>
          )}
        </div>
        <AnimatePresence>
          {results.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -10 }}
              className={UIClasses.cie11Search.dropdown}
            >
              {results.map((en) => (
                <button 
                  key={en.idEnfermedad}
                  type="button"
                  onClick={() => { onSelect(en); setQuery(en.nombre); setResults([]); }}
                  className={UIClasses.cie11Search.itemButton}
                >
                  <div className="flex flex-col">
                    <span className={UIClasses.cie11Search.codeChip}>{en.idEnfermedad}</span>
                    <span className={UIClasses.cie11Search.nameText}>{en.nombre}</span>
                  </div>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  },

  // =========================================================================
  // 📝 8. CAMPOS DE FORMULARIO (Inputs & Controls)
  // =========================================================================

  /**
   * SectionHeader: Título separador de sección para estructurar formularios limpios sin desbordamiento.
   */
  SectionHeader: ({ title, children, className = '' }) => (
    <h4 className={`font-bold text-slate-800 border-b border-slate-200 pb-2 text-xs uppercase tracking-wider ${className}`}>
      {title || children}
    </h4>
  ),

  /**
   * Input: Campo de entrada de texto estandarizado con forwardRef, soporte de iconos y errores.
   */
  Input: React.forwardRef(({ 
    label, value, onChange, type = 'text', placeholder = '', id, name, 
    className = '', required = false, error = '', disabled = false, 
    iconLeft, iconRight, ...props 
  }, ref) => (
    <div className={`w-full min-w-0 ${UIClasses.fieldWrapper.container} ${className}`}>
      {label && <UI.Label htmlFor={id} required={required} variant="small">{label}</UI.Label>}
      <div className={UIClasses.fieldWrapper.relative}>
        {iconLeft && <div className={UIClasses.fieldWrapper.iconLeft}>{iconLeft}</div>}
        <input 
          ref={ref}
          id={id} 
          name={name} 
          type={type} 
          value={value} 
          onChange={onChange} 
          placeholder={placeholder} 
          required={required} 
          disabled={disabled}
          className={`${UIClasses.forms.input} ${iconLeft ? 'pl-12' : ''} ${iconRight ? 'pr-12' : ''} ${error ? UIClasses.forms.inputError : ''}`} 
          {...props}
        />
        {iconRight && <div className={UIClasses.fieldWrapper.iconRight}>{iconRight}</div>}
      </div>
      {error && <p className={UIClasses.forms.error}>{error}</p>}
    </div>
  )),

  /**
   * Date: Selector de fecha con icono integrado de calendario.
   */
  Date: ({ label, value, onChange, type = 'date', error = '', className = '' }) => (
    <div className={`${UIClasses.fieldWrapper.container} ${className}`}>
      {label && <UI.Label variant="small" className="ml-1">{label}</UI.Label>}
      <div className={UIClasses.fieldWrapper.relative}>
        <CalendarIcon className={UIClasses.fieldWrapper.dateIcon} />
        <input 
          type={type} 
          value={value} 
          onChange={onChange}
          className={UIClasses.forms.input + " pl-12"}
        />
      </div>
      {error && <p className={UIClasses.forms.error}>{error}</p>}
    </div>
  ),

  /**
   * Select: Selector desplegable Headless UI con búsqueda, selección simple o múltiple y animaciones.
   */
  Select: ({ label, value, onChange, options = [], className = '', placeholder = "Seleccionar...", disabled = false, error, ...props }) => {
    return (
      <CustomSelect 
        label={label} 
        value={value} 
        onChange={onChange}
        options={options} 
        placeholder={placeholder} 
        disabled={disabled} 
        error={error} 
        className={className}
        {...props}
      />
    );
  },

  /**
   * Label: Etiqueta de texto de formulario con soporte de asterisco de campo obligatorio (*).
   */
  Label: ({ children, text, htmlFor, required, variant = 'default', className = '', ...props }) => {
    const baseClass = UIClasses.text[variant === 'small' ? 'labelSmall' : 'label'] || UIClasses.text.label;
    return (
      <label htmlFor={htmlFor} className={`${baseClass} ${className}`} {...props}>
        {children || text}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
    );
  },

  /**
   * Box: Tarjeta contenedora con variantes de diseño (card, highlight, bordered, dashed, info, section):
   * @param {'card'|'highlight'|'bordered'|'dashed'|'info'|'section'} variant
   */
  Box: ({ children, variant = 'card', padding = '', className = '', title, subtitle, ...props }) => {
    const variants = {
      card: UIClasses.utils.cardWhite,
      highlight: UIClasses.utils.highlightCard,
      bordered: "bg-white p-6 rounded-3xl border border-slate-100 shadow-sm",
      dashed: "bg-slate-50 p-6 rounded-3xl border border-dashed border-slate-200 text-center flex flex-col items-center justify-center",
      info: "p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-start gap-3",
      section: UIClasses.modals.sectionCard
    };
    const baseClass = variants[variant] || variants.card;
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

  /**
   * NavTabs: Barra de navegación por pestañas con icono e indicador de pestaña activa.
   */
  NavTabs: ({ active, onChange, tabs = [] }) => (
    <div className={UIClasses.navTabs.container}>
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={isActive ? UIClasses.navTabs.tabActive : UIClasses.navTabs.tabInactive}
          >
            {Icon && <Icon className={isActive ? UIClasses.navTabs.iconActive : UIClasses.navTabs.iconInactive} />}
            {tab.label}
          </button>
        );
      })}
    </div>
  ),

  // =========================================================================
  // 🧩 9. HELPERS PARA CELDAS DE TABLA (Table Cell Helpers)
  // =========================================================================

  /**
   * TD_TitleDesc: Celda de tabla compuesta con icono, título principal y descripción secundaria.
   */
  TD_TitleDesc: ({ icon: Icon, title, desc, className = '' }) => (
    <TableCell className={className}>
      <div className="flex items-center gap-3 min-w-0 max-w-md">
        {Icon && (
          <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100/50 hidden sm:flex shrink-0">
            <Icon className="w-5 h-5 text-slate-400" />
          </div>
        )}
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-bold text-slate-800 truncate block" title={typeof title === 'string' ? title : undefined}>
            {title}
          </span>
          <span className="text-[10px] text-slate-400 font-medium line-clamp-2 leading-relaxed" title={typeof desc === 'string' ? desc : undefined}>
            {desc}
          </span>
        </div>
      </div>
    </TableCell>
  ),

  /**
   * TD_Badge: Celda de tabla que renderiza un Badge estilizado.
   */
  TD_Badge: ({ label, variant }) => (
    <TableCell>
      <UI.Badge text={label} variant={variant} />
    </TableCell>
  ),

  /**
   * TD_Actions: Celda de tabla con botones de acción rápida alineados a la derecha.
   */
  TD_Actions: ({ actions = [], className = '' }) => (
    <TableCell className={`text-right ${className}`.trim()}>
      <div className={UIClasses.tableHelpers.actionsWrapper}>
        {actions.map((action, i) => (
          <button
            key={i}
            type="button"
            onClick={action.onClick}
            title={action.title}
            disabled={action.disabled}
            className={`${
              action.variant === 'actionDanger'
                ? UIClasses.tableHelpers.actionDanger
                : action.variant === 'actionSuccess'
                ? UIClasses.tableHelpers.actionSuccess
                : action.variant === 'actionWarning'
                ? UIClasses.tableHelpers.actionWarning
                : UIClasses.tableHelpers.actionPrimary
            } ${action.className || ''} ${action.disabled ? 'opacity-40 cursor-not-allowed' : ''}`.trim()}
          >
            {action.icon ? <action.icon className="w-4 h-4" /> : <span className="text-xs font-bold px-1">{action.label}</span>}
          </button>
        ))}
      </div>
    </TableCell>
  ),

  /**
   * DynamicField: Motor de renderizado dinámico de campos según tipo (select, radio, checkbox, textarea, date, text).
   */
  DynamicField: ({ campo, tipo, etiqueta, errors, watch, register, handleFieldChange, selects = {}, readOnlyFields = [], placeholders = {} }) => {
    if (tipo === 'select' || tipo === 'multiselect') {
      const isMulti = tipo === 'multiselect' || campo === 'paciente';
      return (
        <CustomSelect 
          label={etiqueta} 
          value={watch?.(campo) || (isMulti ? [] : '')} 
          onChange={(e, cleanVal) => handleFieldChange(cleanVal !== undefined ? cleanVal : (e?.target?.value ?? e))} 
          options={selects[campo]} 
          error={errors[campo]?.message}
          multiple={isMulti}
        />
      );
    }
    if (tipo === 'radio') {
      const opciones = selects[campo] || [];
      const valorActual = watch?.(campo);
      return (
        <div className={UIClasses.radioSelector.container}>
          <UI.Label variant="small">{etiqueta}</UI.Label>
          <div className={UIClasses.radioSelector.wrapper}>
            {opciones.map(opt => {
              const val = opt.id ?? opt.value ?? opt.valor;
              const lbl = opt.nombre ?? opt.label ?? String(val);
              const isSelected = valorActual === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleFieldChange(val)}
                  className={`${UIClasses.radioSelector.buttonBase} ${
                    isSelected
                      ? UIClasses.radioSelector.buttonActive
                      : UIClasses.radioSelector.buttonInactive
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>
      );
    }
    if (tipo === 'checkbox') return (
      <label className={UIClasses.forms.checkboxContainer}>
        <input 
          type="checkbox" 
          checked={!!watch?.(campo)} 
          onChange={(e) => handleFieldChange(e.target.checked)} 
          className={UIClasses.forms.checkbox} 
        />
        <span className={UIClasses.forms.checkboxLabel}>{etiqueta}</span>
      </label>
    );
    if (tipo === 'editor' || tipo === 'textarea') return (
      <div className="col-span-full">
        <UI.Label variant="small">{etiqueta}</UI.Label>
        <textarea 
          className={UIClasses.forms.textarea} 
          placeholder={placeholders[campo] || `Escribe ${etiqueta.toLowerCase()}...`} 
          value={watch?.(campo) || ''} 
          onChange={(e) => handleFieldChange(e.target.value)} 
        />
      </div>
    );
    if (tipo === 'date' || tipo === 'datetime-local') return (
      <CustomDateInput 
        label={etiqueta} 
        type={tipo} 
        value={watch?.(campo) || ''} 
        onChange={(e) => handleFieldChange ? handleFieldChange(e.target.value) : undefined} 
        error={errors[campo]?.message} 
      />
    );
    const registered = register ? register(campo) : {};
    const autoCompleteValue = 
      campo === 'nickname' || campo === 'usuario' ? 'username' :
      campo === 'email' ? 'email' :
      campo === 'password' || campo === 'repetirPassword' ? 'new-password' :
      campo === 'telefono' ? 'tel' : undefined;

    return (
      <UI.Input 
        label={etiqueta} 
        type={tipo} 
        autoComplete={autoCompleteValue}
        value={watch ? (watch(campo) ?? '') : undefined}
        placeholder={placeholders[campo] || `Ingresar ${etiqueta.toLowerCase()}...`} 
        error={errors[campo]?.message} 
        disabled={readOnlyFields.includes(campo)} 
        {...registered}
        onChange={(e) => {
          if (registered.onChange) registered.onChange(e);
          if (handleFieldChange) handleFieldChange(e.target.value);
        }}
      />
    );
  },

  // =========================================================================
  // 🎬 10. ANIMACIONES Y FRAMER MOTION (Motion Primitives)
  // =========================================================================

  /**
   * AnimatedBox: Contenedor animado con presets configurables de Framer Motion:
   * @param {'entrance'|'page'|'modal'|'card'|'fade'|'slide'} animation
   */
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

  /**
   * Motion: Acceso directo a las primitivas `motion` de Framer Motion.
   */
  Motion: motion,

  /**
   * Card: Tarjeta con animación de elevación y bordes suaves predefinidos.
   */
  Card: ({ children, className = '', animation = 'card', ...props }) => (
    <UI.AnimatedBox 
      animation={animation} 
      className={`${UIClasses.utils.cardWhite} ${className}`} 
      {...props}
    >
      {children}
    </UI.AnimatedBox>
  ),

  /**
   * AnimatePresence: Wrapper para transiciones de montaje y desmontaje de Framer Motion.
   */
  AnimatePresence: ({ children, mode = "wait", ...props }) => (
    <AnimatePresence mode={mode} {...props}>{children}</AnimatePresence>
  ),

  // =========================================================================
  // 🔔 11. BANNERS Y ALERTAS DE ESTADO (Alerts & Notifications)
  // =========================================================================

  /**
   * Alert: Banner informativo, de advertencia, éxito o peligro con icono y acciones:
   * @param {'info'|'success'|'warning'|'danger'} variant
   */
  Alert: ({ 
    title, 
    description, 
    children, 
    variant = 'info', 
    icon: Icon, 
    className = '', 
    action, 
    animation = 'slide',
    ...props 
  }) => {
    const alertStyles = UIClasses?.alerts?.[variant] || UIClasses?.alerts?.info || {
      container: "bg-blue-50/80 border-blue-200 text-blue-800",
      iconBox: "bg-blue-100 text-blue-600",
      title: "text-blue-900"
    };

    return (
      <UI.AnimatedBox 
        animation={animation} 
        className={`p-4 rounded-2xl border flex items-start gap-4 shadow-sm ${alertStyles.container} ${className}`}
        {...props}
      >
        {Icon && (
          <div className={`p-2 rounded-xl shrink-0 ${alertStyles.iconBox}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div className="flex-1">
          {title && <h4 className={`font-black text-xs uppercase tracking-wider mb-0.5 ${alertStyles.title}`}>{title}</h4>}
          {description && <p className="text-xs font-medium leading-relaxed opacity-90">{description}</p>}
          {children}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </UI.AnimatedBox>
    );
  },

  /**
   * ItemRow: Fila estructurada para listas con icono, título, valor y badges.
   */
  ItemRow: ({ 
    title, 
    subtitle, 
    value, 
    badge, 
    action, 
    icon: Icon, 
    className = '', 
    ...props 
  }) => (
    <div className={`p-3.5 bg-white rounded-2xl border border-slate-100 text-xs flex items-center justify-between shadow-sm hover:shadow transition-all ${className}`} {...props}>
      <div className="flex items-center gap-3">
        {Icon && <Icon className="w-4 h-4 text-slate-400 shrink-0" />}
        <div>
          {title && <span className="font-bold text-slate-800 block text-xs">{title}</span>}
          {subtitle && <span className="text-[10px] text-slate-400 font-medium block">{subtitle}</span>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {value && <span className="text-slate-500 font-semibold">{value}</span>}
        {badge}
        {action}
      </div>
    </div>
  ),

  /**
   * VoiceBanner: Banner interactivo para respuestas y dictados por voz del asistente IA.
   */
  VoiceBanner: ({ text, label = "Respuesta de Co-Piloto:", icon: Icon, className = '' }) => (
    <div className={`flex items-center gap-4 bg-indigo-600 p-6 rounded-3xl text-white shadow-xl shadow-indigo-200 ${className}`}>
      <div className="shrink-0 bg-white/20 p-3 rounded-full animate-bounce">
        {Icon ? <Icon className="w-8 h-8" /> : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
          </svg>
        )}
      </div>
      <div>
        <span className="block text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">{label}</span>
        <p className="font-medium">"{text}"</p>
      </div>
    </div>
  ),

  // =========================================================================
  // ⌛ 12. ESTADOS DE CARGA Y VACÍO (Loading & Empty States)
  // =========================================================================

  /**
   * LoadingState: Indicador animado de carga con spinner y mensaje dinámico.
   */
  LoadingState: ({ text = 'Cargando datos...', className = '', ...props }) => (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`} {...props}>
      <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
      <p className="text-xs text-slate-400 font-bold uppercase tracking-widest animate-pulse">{text}</p>
    </div>
  ),

  /**
   * EmptyState: Vista amigable para estados sin datos con icono, título y subtítulo.
   */
  EmptyState: ({ icon: Icon, title = 'Sin registros', subtitle = '', className = '', ...props }) => (
    <div className={`flex flex-col items-center justify-center py-12 px-6 text-slate-400 bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-center ${className}`} {...props}>
      {Icon && <Icon className="w-12 h-12 mb-3 text-slate-300" />}
      <p className="text-sm font-bold text-slate-600 uppercase tracking-tight">{title}</p>
      {subtitle && <p className="text-xs text-slate-400 font-medium mt-1">{subtitle}</p>}
    </div>
  ),

  // =========================================================================
  // 🎨 13. ACCESO A TOKENS DE ESTILO (Design Tokens)
  // =========================================================================

  /**
   * Classes / styles: Acceso directo a todas las clases Tailwind del catálogo maestro UIClasses.
   */
  Classes: UIClasses,
  styles: UIClasses
};

export { UIClasses };
export default UI;
