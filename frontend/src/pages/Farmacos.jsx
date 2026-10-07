import { 
  PlusIcon, 
  PencilSquareIcon, 
  TrashIcon, 
  BeakerIcon, 
  SparklesIcon,
  MapPinIcon,
  MagnifyingGlassIcon,
  TableCellsIcon,
  Squares2X2Icon,
  ExclamationTriangleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ArchiveBoxIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
  TagIcon,
  DocumentCheckIcon,
  ArrowsRightLeftIcon,
  ArrowUpRightIcon,
  ArrowDownLeftIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-toastify';
import { 
  listarFarmacos, 
  crearFarmaco, 
  actualizarFarmaco, 
  eliminarFarmaco, 
  syncFarmacosGlobalesIA,
  obtenerResumenInventario,
  registrarLoteFarmaco,
  ajustarStockFarmaco,
  obtenerKardex
} from '@/api/farmacos';
import DispensacionModal from '@/components/DispensacionModal';
import KardexModal from '@/components/KardexModal';
import SyncIAModal from '@/components/SyncIAModal';
import LocalizadorFarmaciasModal from '@/components/LocalizadorFarmaciasModal';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';

export default function Farmacos({ isKiosk = false }) {
  const [farmacos, setFarmacos] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('catalogo'); // 'catalogo' | 'alertas'

  // Modales
  const [showModal, setShowModal] = useState(false);
  const [showLoteModal, setShowLoteModal] = useState(false);
  const [showAjusteModal, setShowAjusteModal] = useState(false);
  const [selectedFarmaco, setSelectedFarmaco] = useState(null);
  const [editItem, setEditItem] = useState(null);

  // Modales de Dispensación, Kardex, Sync IA y Localizador Externo
  const [showDispensacionModal, setShowDispensacionModal] = useState(false);
  const [showKardexModal, setShowKardexModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showLocalizadorModal, setShowLocalizadorModal] = useState(false);
  const [farmacoParaLocalizar, setFarmacoParaLocalizar] = useState(null);
  const [farmacoParaKardex, setFarmacoParaKardex] = useState(null);
  const [kardexMovimientos, setKardexMovimientos] = useState([]);
  const [loadingKardex, setLoadingKardex] = useState(false);
  const [kardexFiltroTipo, setKardexFiltroTipo] = useState('todos');

  const handleOpenLocalizador = (farmaco) => {
    setFarmacoParaLocalizar(farmaco);
    setShowLocalizadorModal(true);
  };

  // Filtros y vistas
  const [searchTerm, setSearchTerm] = useState("");
  const [tipoFilter, setTipoFilter] = useState("todos");
  const [recetaFilter, setRecetaFilter] = useState("todos");
  const [stockFilter, setStockFilter] = useState("todos"); // "todos" | "bajo" | "agotado" | "disponible"
  const [fraccionFilter, setFraccionFilter] = useState("todos");
  const [viewMode, setViewMode] = useState("tabla"); // "tabla" | "tarjetas"
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Sincronización IA
  const [isSyncingIA, setIsSyncingIA] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncText, setSyncText] = useState("");

  // Formularios
  const [formData, setFormData] = useState({
    nombreComercial: '',
    nombreGenerico: '',
    claveInsumo: '',
    codigoBarras: '',
    presentacion: '',
    categoria: 'otros',
    fraccionControl: 'libre_venta',
    precioCosto: 0,
    precioVenta: 0,
    stockMinimo: 5,
    puntoReorden: 10,
    ubicacionAlmacen: 'Estante Principal',
    descripcion: '',
    activo: true,
    requiereReceta: false,
    enFarmacia: true
  });

  const [loteData, setLoteData] = useState({
    numeroLote: '',
    fechaCaducidad: '',
    cantidad: '',
    precioCompra: ''
  });

  const [ajusteData, setAjusteData] = useState({
    tipoMovimiento: 'entrada',
    cantidad: '',
    motivo: '',
    numeroLote: ''
  });

  const fetchFarmacosYResumen = async () => {
    setLoading(true);
    try {
      const [resFarmacos, resResumen] = await Promise.all([
        listarFarmacos(),
        obtenerResumenInventario()
      ]);
      setFarmacos(resFarmacos.data.data || []);
      setResumen(resResumen.data.data || null);
    } catch (error) {
      toast.error("Error al sincronizar inventario de farmacia");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmacosYResumen();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, tipoFilter, recetaFilter, stockFilter, fraccionFilter]);

  const handleEdit = (f) => {
    setEditItem(f);
    setFormData({
      nombreComercial: f.nombreComercial || '',
      nombreGenerico: f.nombreGenerico || '',
      claveInsumo: f.claveInsumo || '',
      codigoBarras: f.codigoBarras || '',
      presentacion: f.presentacion || '',
      categoria: f.categoria || 'otros',
      fraccionControl: f.fraccionControl || 'libre_venta',
      precioCosto: f.precioCosto || 0,
      precioVenta: f.precioVenta || 0,
      stockMinimo: f.stockMinimo || 5,
      puntoReorden: f.puntoReorden || 10,
      ubicacionAlmacen: f.ubicacionAlmacen || 'Estante Principal',
      descripcion: f.descripcion || '',
      activo: f.activo !== undefined ? f.activo : true,
      requiereReceta: f.requiereReceta || false,
      enFarmacia: f.enFarmacia !== undefined ? f.enFarmacia : true
    });
    setShowModal(true);
  };

  const handleDelete = async (id, nombre) => {
    if (!window.confirm(`¿Está seguro de eliminar "${nombre}" del catálogo?`)) return;
    try {
      await eliminarFarmaco(id);
      toast.success("Fármaco eliminado del catálogo");
      fetchFarmacosYResumen();
    } catch (e) {
      toast.error("Error al eliminar el fármaco");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editItem) {
        await actualizarFarmaco(editItem._id, formData);
        toast.success("Fármaco e inventario actualizados");
      } else {
        await crearFarmaco(formData);
        toast.success("Fármaco añadido al catálogo");
      }
      setShowModal(false);
      setEditItem(null);
      fetchFarmacosYResumen();
    } catch (error) {
      toast.error(error.response?.data?.message || "Error al guardar");
    }
  };

  const handleOpenLotes = (f) => {
    setSelectedFarmaco(f);
    setLoteData({
      numeroLote: '',
      fechaCaducidad: '',
      cantidad: '',
      precioCompra: f.precioCosto || ''
    });
    setShowLoteModal(true);
  };

  const handleGuardarLote = async (e) => {
    e.preventDefault();
    if (!selectedFarmaco || !loteData.numeroLote || !loteData.fechaCaducidad || !loteData.cantidad) {
      toast.warning("Por favor complete todos los campos requeridos del lote.");
      return;
    }
    try {
      await registrarLoteFarmaco(selectedFarmaco._id, loteData);
      toast.success(`Lote ${loteData.numeroLote} registrado exitosamente.`);
      setShowLoteModal(false);
      fetchFarmacosYResumen();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error al registrar lote.");
    }
  };

  const cargarKardexGeneral = async (tipo = kardexFiltroTipo) => {
    setLoadingKardex(true);
    try {
      const res = await obtenerKardex({ tipo: tipo === 'todos' ? undefined : tipo, limit: 100 });
      setKardexMovimientos(res.data?.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Error al cargar el Kardex de inventario");
    } finally {
      setLoadingKardex(false);
    }
  };

  const handleOpenAjuste = (f) => {
    setSelectedFarmaco(f);
    setAjusteData({
      tipoMovimiento: 'entrada',
      cantidad: '',
      motivo: '',
      numeroLote: ''
    });
    setShowAjusteModal(true);
  };

  const handleGuardarAjuste = async (e) => {
    e.preventDefault();
    if (!selectedFarmaco || !ajusteData.cantidad || !ajusteData.motivo) {
      toast.warning("Ingrese la cantidad y el motivo del ajuste.");
      return;
    }
    try {
      await ajustarStockFarmaco(selectedFarmaco._id, ajusteData);
      toast.success("Ajuste de stock registrado.");
      setShowAjusteModal(false);
      fetchFarmacosYResumen();
    } catch (err) {
      toast.error(err.response?.data?.message || "Error al ajustar stock.");
    }
  };

  const handleSyncIA = async () => {
    try {
      setIsSyncingIA(true);
      setSyncProgress(10);
      setSyncText("Conectando con repositorios farmacéuticos globales...");

      const phases = [
        { progress: 30, text: "Analizando guías de farmacopea...", time: 1500 },
        { progress: 65, text: "Importando posologías y presentaciones...", time: 3500 },
        { progress: 90, text: "Validando compatibilidad con el catálogo local...", time: 6000 }
      ];

      const timers = phases.map(phase => 
        setTimeout(() => {
          setSyncProgress(phase.progress);
          setSyncText(phase.text);
        }, phase.time)
      );

      const res = await syncFarmacosGlobalesIA();
      timers.forEach(t => clearTimeout(t));
      setSyncProgress(100);
      setSyncText("¡Sincronización completada exitosamente!");

      setTimeout(() => {
        setIsSyncingIA(false);
        toast.success(`Se sincronizaron ${res.data.results} fármacos globales.`);
        fetchFarmacosYResumen();
      }, 700);
    } catch (error) {
      setIsSyncingIA(false);
      toast.error("Error al sincronizar con la IA global.");
      fetchFarmacosYResumen();
    }
  };

  // Filtrado
  const filteredItems = useMemo(() => {
    return farmacos.filter(f => {
      const matchSearch = f.nombreComercial?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          f.nombreGenerico?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          f.codigoBarras?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          f.categoria?.toLowerCase().includes(searchTerm.toLowerCase());
                          
      const matchTipo = tipoFilter === "todos" || f.categoria === tipoFilter;
      const matchFraccion = fraccionFilter === "todos" || f.fraccionControl === fraccionFilter;
      const matchReceta = recetaFilter === "todos" 
                          ? true 
                          : recetaFilter === "si" ? f.requiereReceta : !f.requiereReceta;

      let matchStock = true;
      if (stockFilter === 'bajo') {
        matchStock = f.stockActual > 0 && f.stockActual <= (f.stockMinimo || 5);
      } else if (stockFilter === 'agotado') {
        matchStock = f.stockActual === 0;
      } else if (stockFilter === 'disponible') {
        matchStock = f.stockActual > (f.stockMinimo || 5);
      }

      return matchSearch && matchTipo && matchReceta && matchFraccion && matchStock;
    });
  }, [farmacos, searchTerm, tipoFilter, recetaFilter, fraccionFilter, stockFilter]);

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredItems.slice(start, start + itemsPerPage);
  }, [filteredItems, currentPage, itemsPerPage]);

  return (
    <div className={isKiosk ? "min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-100 p-6 md:p-10 font-sans" : ""}>
      <UI.Shell
        title={isKiosk ? "Kiosco de Consulta Farmacéutica" : "Farmacia & Vademécum"}
        subtitle={isKiosk ? "Búsqueda interactiva de existencias, precios y ubicación en almacén" : "Control integral de stock, lotes, caducidades y catálogo farmacológico inteligente"}
        icon={SparklesIcon}
        searchValue={searchTerm}
        onSearchChange={(e) => setSearchTerm(e.target.value)}
        actions={
          isKiosk ? (
            <span className="px-4 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-2xl text-xs font-black uppercase tracking-wider inline-flex items-center gap-2">
              🖥️ Terminal Kiosco de Consulta
            </span>
          ) : (
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200/80 shadow-inner">
                <button
                  type="button"
                  onClick={() => setViewMode('tabla')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                    viewMode === 'tabla'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                  title="Vista en Tabla"
                >
                  <TableCellsIcon className="w-4 h-4" />
                  <span>Tabla</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('tarjetas')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                    viewMode === 'tarjetas'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                  title="Vista en Tarjetas"
                >
                  <Squares2X2Icon className="w-4 h-4" />
                  <span>Tarjetas</span>
                </button>
              </div>

              <UI.Btn 
                onClick={() => setShowDispensacionModal(true)}
                variant="primary"
                icon={DocumentCheckIcon}
                title="Dispensar y Surtir Receta Médica con FEFO"
                className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-100"
              >
                Surtir Receta
              </UI.Btn>

              <UI.Btn 
                onClick={() => setShowSyncModal(true)}
                variant="magic"
                icon={SparklesIcon}
                title="Centro de Inteligencia Farmacéutica & Sync IA"
              >
                Sync IA Global
              </UI.Btn>

              <UI.Btn 
                onClick={() => { setEditItem(null); setFormData({ nombreComercial: '', nombreGenerico: '', claveInsumo: '', codigoBarras: '', presentacion: '', categoria: 'otros', fraccionControl: 'libre_venta', precioCosto: 0, precioVenta: 0, stockMinimo: 5, puntoReorden: 10, ubicacionAlmacen: 'Estante Principal', descripcion: '', activo: true, requiereReceta: false, enFarmacia: true }); setShowModal(true); }}
                variant="primary"
                icon={PlusIcon}
              >
                Nuevo Fármaco
              </UI.Btn>
            </div>
          )
        }
      >
        {/* 📊 KPI CARDS DE FARMACIA E INVENTARIO */}
        {!isKiosk && resumen && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <ArchiveBoxIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Fármacos</p>
                <h4 className="text-xl font-black text-slate-800 mt-0.5">{resumen.totalFarmacos}</h4>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">En catálogo activo</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CurrencyDollarIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Valor Inventario</p>
                <h4 className="text-xl font-black text-emerald-700 mt-0.5">${resumen.valorInventarioVenta?.toLocaleString('es-MX')}</h4>
                <p className="text-[10px] text-slate-400 font-mono">Costo: ${resumen.valorInventarioCosto?.toLocaleString('es-MX')}</p>
              </div>
            </div>

            <div 
              onClick={() => { setStockFilter(stockFilter === 'bajo' ? 'todos' : 'bajo'); setActiveTab('catalogo'); }}
              className={`p-5 rounded-3xl border shadow-sm flex items-center gap-4 cursor-pointer transition-all ${
                stockFilter === 'bajo' || resumen.conteoStockBajo > 0
                  ? 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/70' 
                  : 'bg-white border-slate-100'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <ExclamationTriangleIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-800">Stock Crítico</p>
                <h4 className="text-xl font-black text-amber-900 mt-0.5">{resumen.conteoStockBajo + resumen.conteoAgotados}</h4>
                <p className="text-[10px] text-amber-700 font-medium mt-0.5">
                  {resumen.conteoAgotados} agotados, {resumen.conteoStockBajo} por reordenar
                </p>
              </div>
            </div>

            <div 
              onClick={() => setActiveTab(activeTab === 'alertas' ? 'catalogo' : 'alertas')}
              className={`p-5 rounded-3xl border shadow-sm flex items-center gap-4 cursor-pointer transition-all ${
                resumen.alertasCaducidad?.totalAlertas > 0
                  ? 'bg-rose-50/70 border-rose-200 hover:bg-rose-100/70'
                  : 'bg-white border-slate-100'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <ClockIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-rose-800">Alertas Caducidad</p>
                <h4 className="text-xl font-black text-rose-900 mt-0.5">
                  {resumen.alertasCaducidad?.totalAlertas || 0}
                </h4>
                <p className="text-[10px] text-rose-700 font-medium mt-0.5">
                  {resumen.alertasCaducidad?.vencidos?.length || 0} vencidos, {resumen.alertasCaducidad?.proximos30Dias?.length || 0} en &lt;30d
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 📑 PESTAÑAS DE NAVEGACIÓN */}
        <div className="flex items-center gap-2 mb-6 border-b border-slate-200/80 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('catalogo')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all ${
              activeTab === 'catalogo'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <BeakerIcon className="w-4 h-4" />
            <span>Catálogo e Inventario ({filteredItems.length})</span>
          </button>

          {!isKiosk && (
            <button
              type="button"
              onClick={() => setActiveTab('alertas')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'alertas'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-100'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              <ClockIcon className="w-4 h-4" />
              <span>Semáforo de Caducidades ({resumen?.alertasCaducidad?.totalAlertas || 0})</span>
            </button>
          )}

          {!isKiosk && (
            <button
              type="button"
              onClick={() => { setActiveTab('kardex'); cargarKardexGeneral(); }}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'kardex'
                  ? 'bg-indigo-700 text-white shadow-md shadow-indigo-200'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              <ArrowsRightLeftIcon className="w-4 h-4" />
              <span>Kardex y Movimientos</span>
            </button>
          )}
        </div>

        {/* 🔍 BARRA DE FILTROS */}
        {activeTab === 'catalogo' && (
          <div className="flex flex-wrap gap-4 mb-8 bg-slate-50/50 p-5 rounded-3xl border border-slate-100 items-end">
            <div className="flex-1 min-w-[180px]">
              <UI.Select 
                label="Categoría"
                value={tipoFilter}
                onChange={(e) => setTipoFilter(e.target.value)}
                options={[
                  { id: 'todos', nombre: 'Todas las Categorías' },
                  { id: 'analgesicos', nombre: 'Analgésicos' },
                  { id: 'antibioticos', nombre: 'Antibióticos' },
                  { id: 'antiinflamatorios', nombre: 'Antiinflamatorios' },
                  { id: 'antihistaminicos', nombre: 'Antihistamínicos' },
                  { id: 'antivirales', nombre: 'Antivirales' },
                  { id: 'cardiovasculares', nombre: 'Cardiovasculares' },
                  { id: 'neurologicos', nombre: 'Neurológicos' },
                  { id: 'endocrinos', nombre: 'Endocrinos' },
                  { id: 'gastrointestinales', nombre: 'Gastrointestinales' },
                  { id: 'oncologicos', nombre: 'Oncológicos' },
                  { id: 'inmunosupresores', nombre: 'Inmunosupresores' },
                  { id: 'vacunas', nombre: 'Vacunas' },
                  { id: 'otros', nombre: 'Otros' }
                ]}
              />
            </div>

            <div className="flex-1 min-w-[160px]">
              <UI.Select 
                label="Estado de Stock"
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                options={[
                  { id: 'todos', nombre: 'Todos los Niveles' },
                  { id: 'disponible', nombre: '✅ En Stock Normal' },
                  { id: 'bajo', nombre: '⚠️ Stock Crítico' },
                  { id: 'agotado', nombre: '⛔ Agotados (0 uds)' }
                ]}
              />
            </div>

            <div className="flex-1 min-w-[180px]">
              <UI.Select 
                label="Control Sanitario (COFEPRIS)"
                value={fraccionFilter}
                onChange={(e) => setFraccionFilter(e.target.value)}
                options={[
                  { id: 'todos', nombre: 'Todas las Fracciones' },
                  { id: 'libre_venta', nombre: 'Libre Venta (OTC)' },
                  { id: 'receta', nombre: 'Requiere Receta' },
                  { id: 'antibiotico', nombre: 'Antibiótico (Retener)' },
                  { id: 'controlado_f1', nombre: 'Controlado Frac. I' },
                  { id: 'controlado_f2', nombre: 'Controlado Frac. II' },
                  { id: 'controlado_f3', nombre: 'Controlado Frac. III' }
                ]}
              />
            </div>

            <div className="flex-shrink-0">
              <UI.Btn 
                variant="secondary" 
                onClick={() => { setTipoFilter('todos'); setRecetaFilter('todos'); setStockFilter('todos'); setFraccionFilter('todos'); setSearchTerm(''); }}
                className="h-[42px]"
              >
                Limpiar Filtros
              </UI.Btn>
            </div>
          </div>
        )}

        {/* 🔴 TAB 2: SEMÁFORO DE CADUCIDADES */}
        {activeTab === 'alertas' && resumen && (
          <div className="space-y-6">
            {/* Lotes Vencidos */}
            {resumen.alertasCaducidad?.vencidos?.length > 0 && (
              <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6">
                <div className="flex items-center gap-3 mb-4 text-rose-800">
                  <XCircleIcon className="w-6 h-6 text-rose-600" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Lotes Vencidos (Acción Inmediata Requerida: Retirar de Anaquel)
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {resumen.alertasCaducidad.vencidos.map((l, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-rose-200 shadow-sm flex justify-between items-center">
                      <div>
                        <h4 className="text-xs font-black text-slate-800">{l.nombreComercial}</h4>
                        <p className="text-[10px] text-slate-500 font-mono">Lote: {l.numeroLote} • {l.cantidad} uds</p>
                        <p className="text-[10px] font-bold text-rose-600 mt-1">
                          Venció el {new Date(l.fechaCaducidad).toLocaleDateString()} ({Math.abs(l.diasRestantes)} días expirado)
                        </p>
                      </div>
                      <UI.Btn size="sm" variant="danger" onClick={() => handleOpenAjuste({ _id: l.farmacoId, nombreComercial: l.nombreComercial })}>
                        Merma
                      </UI.Btn>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Próximos a vencer en menos de 30 días */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6">
              <div className="flex items-center gap-3 mb-4 text-amber-800">
                <ExclamationTriangleIcon className="w-6 h-6 text-amber-600" />
                <h3 className="text-sm font-black uppercase tracking-wider">
                  Próximos a Vencer en menos de 30 Días ({resumen.alertasCaducidad?.proximos30Dias?.length || 0})
                </h3>
              </div>
              {resumen.alertasCaducidad?.proximos30Dias?.length === 0 ? (
                <p className="text-xs text-amber-700 font-medium">No hay lotes con vencimiento crítico a 30 días. 👍</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {resumen.alertasCaducidad.proximos30Dias.map((l, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm flex justify-between items-center">
                      <div>
                        <h4 className="text-xs font-black text-slate-800">{l.nombreComercial}</h4>
                        <p className="text-[10px] text-slate-500 font-mono">Lote: {l.numeroLote} • {l.cantidad} uds</p>
                        <p className="text-[10px] font-bold text-amber-700 mt-1">
                          Caduca en {l.diasRestantes} días ({new Date(l.fechaCaducidad).toLocaleDateString()})
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Próximos a vencer en 31 - 90 días */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4 text-slate-700">
                <ClockIcon className="w-6 h-6 text-indigo-500" />
                <h3 className="text-sm font-black uppercase tracking-wider">
                  Vigencia Media: 31 a 90 Días ({ (resumen.alertasCaducidad?.proximos60Dias?.length || 0) + (resumen.alertasCaducidad?.proximos90Dias?.length || 0) })
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {[...(resumen.alertasCaducidad?.proximos60Dias || []), ...(resumen.alertasCaducidad?.proximos90Dias || [])].map((l, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <h4 className="text-xs font-bold text-slate-800">{l.nombreComercial}</h4>
                    <p className="text-[10px] text-slate-500 font-mono">Lote: {l.numeroLote} • {l.cantidad} uds</p>
                    <p className="text-[10px] font-medium text-indigo-600 mt-1">
                      Vence en {l.diasRestantes} días ({new Date(l.fechaCaducidad).toLocaleDateString()})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 📜 TAB 3: KARDEX Y MOVIMIENTOS GENERALES */}
        {activeTab === 'kardex' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-5 rounded-3xl border border-slate-200/80">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <ArrowsRightLeftIcon className="w-5 h-5 text-indigo-600" />
                  Kardex General de Farmacia
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Auditoría y trazabilidad cronológica de entradas, salidas por receta médica y ajustes
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={kardexFiltroTipo}
                  onChange={(e) => {
                    setKardexFiltroTipo(e.target.value);
                    cargarKardexGeneral(e.target.value);
                  }}
                  className="text-xs font-bold px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="todos">Todos los Movimientos</option>
                  <option value="ENTRADA_COMPRA">Solo Entradas / Compras</option>
                  <option value="DISPENSACION_RECETA">Solo Salidas por Receta</option>
                  <option value="AJUSTE_MANUAL">Solo Ajustes Manuales</option>
                  <option value="MERMA_CADUCIDAD">Solo Mermas por Caducidad</option>
                </select>

                <button
                  type="button"
                  onClick={() => cargarKardexGeneral()}
                  className="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition-all cursor-pointer"
                  title="Actualizar Kardex"
                >
                  <ArrowPathIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tabla de Movimientos Kardex */}
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-400 tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4">Fecha / Hora</th>
                      <th className="py-3 px-4">Tipo</th>
                      <th className="py-3 px-4">Fármaco</th>
                      <th className="py-3 px-4">Lote</th>
                      <th className="py-3 px-4 text-center">Cant.</th>
                      <th className="py-3 px-4 text-center">Stock Post.</th>
                      <th className="py-3 px-4">Folio / Motivo</th>
                      <th className="py-3 px-4">Responsable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loadingKardex ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          Cargando movimientos del Kardex...
                        </td>
                      </tr>
                    ) : kardexMovimientos.length > 0 ? (
                      kardexMovimientos.map((m) => {
                        const esEntrada = m.cantidad > 0;
                        return (
                          <tr key={m._id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                              {new Date(m.createdAt).toLocaleDateString('es-MX', { 
                                day: '2-digit', 
                                month: 'short', 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border inline-flex items-center gap-1 ${
                                m.tipo === 'ENTRADA_COMPRA' 
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                  : m.tipo === 'DISPENSACION_RECETA'
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : m.tipo === 'MERMA_CADUCIDAD'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}>
                                {m.tipo === 'ENTRADA_COMPRA' ? <ArrowDownLeftIcon className="w-3 h-3 text-emerald-600" /> : <DocumentCheckIcon className="w-3 h-3 text-indigo-600" />}
                                {m.tipo.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-bold text-slate-800">{m.farmaco?.nombreComercial || 'Fármaco'}</span>
                              <p className="text-[10px] text-slate-400">{m.farmaco?.presentacion || ''}</p>
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-slate-700">
                              {m.numeroLote || 'General'}
                            </td>
                            <td className="py-3 px-4 text-center font-bold whitespace-nowrap">
                              <span className={esEntrada ? 'text-emerald-600' : 'text-rose-600'}>
                                {esEntrada ? `+${m.cantidad}` : m.cantidad}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-black text-slate-800">
                              {m.stockPosterior}
                            </td>
                            <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate" title={m.motivo || m.folioReceta}>
                              {m.folioReceta ? (
                                <span className="font-mono text-indigo-600 font-bold">Receta: {m.folioReceta}</span>
                              ) : (
                                m.motivo || 'Movimiento'
                              )}
                            </td>
                            <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                              {m.usuarioNombre || 'Sistema'}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          No se han registrado movimientos de inventario con los filtros seleccionados.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 📋 TAB 1: CATÁLOGO DE MEDICAMENTOS (TABLA O TARJETAS) */}
        {activeTab === 'catalogo' && (
          <UI.AnimatePresence mode="wait">
            {isSyncingIA ? (
              <UI.AnimatedBox key="syncing" animation="entrance" className={UIClasses.farmacos.syncWrapper}>
                <div className={UIClasses.farmacos.syncCard}>
                  <h3 className={UIClasses.farmacos.syncTitle}>
                    <span>Motor Vademécum IA</span>
                    <span className="text-indigo-600 font-bold tracking-tight text-lg">{syncProgress}%</span>
                  </h3>
                  <p className={UIClasses.text.sectionTitle + " text-indigo-400 mb-8"}>{syncText}</p>
                  <div className={UIClasses.farmacos.syncProgressTrack}>
                    <Motion.div 
                      className={UIClasses.farmacos.syncProgressBar}
                      {...UIClasses.motion.progressBar(syncProgress)}
                    />
                  </div>
                </div>
              </UI.AnimatedBox>
            ) : loading ? (
              <div className="flex flex-col items-center justify-center py-40 text-slate-300">
                <ArrowPathIcon className="w-8 h-8 animate-spin text-indigo-600" />
                <p className="mt-4 font-black uppercase tracking-widest text-[10px]">Cargando inventario farmacéutico...</p>
              </div>
            ) : viewMode === 'tabla' ? (
              <UI.AnimatedBox key="table-view" animation="entrance" className="space-y-4">
                <UI.Table
                  headers={[
                    { title: 'Medicamento & Presentación', className: 'min-w-[280px]' },
                    { title: 'Categoría', className: 'w-36 min-w-[130px]' },
                    { title: 'Stock en Almacén', className: 'w-48 min-w-[160px]' },
                    { title: 'Precios ($)', className: 'w-28 min-w-[100px]' },
                    { title: 'Control Sanitario', className: 'w-36 min-w-[130px]' },
                    { title: 'Lotes Activos', align: 'center', className: 'w-32 min-w-[110px]' },
                    ...(!isKiosk ? [{ title: 'Acciones', align: 'right', className: 'w-44 min-w-[160px]' }] : [])
                  ]}
                  loading={loading}
                  isEmpty={!loading && paginatedItems.length === 0}
                  emptyMessage="No se encontraron medicamentos en el inventario"
                >
                  {paginatedItems.map((f) => {
                    const stock = Number(f.stockActual) || 0;
                    const stockMin = Number(f.stockMinimo) || 5;
                    const esAgotado = stock === 0;
                    const esBajo = stock > 0 && stock <= stockMin;

                    return (
                      <UI.Row key={f._id}>
                        <UI.TD_TitleDesc 
                          icon={BeakerIcon}
                          title={f.nombreComercial}
                          desc={`${f.nombreGenerico} • ${f.presentacion}`}
                        />
                        <UI.Col className="whitespace-nowrap">
                          <UI.Badge text={f.categoria} variant="gray" />
                          {f.codigoBarras && (
                            <span className="block text-[9px] font-mono text-slate-400 mt-1">
                              EAN: {f.codigoBarras}
                            </span>
                          )}
                        </UI.Col>
                        <UI.Col className="whitespace-nowrap">
                          <div className="space-y-1">
                            {esAgotado ? (
                              <div>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-50 text-rose-700 border border-rose-200">
                                  ⛔ Agotado (0)
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleOpenLocalizador(f)}
                                  className="flex items-center gap-1 text-[10px] font-bold text-purple-600 hover:text-purple-800 hover:underline mt-1 cursor-pointer"
                                  title="Localizar en farmacias externas en México"
                                >
                                  <MapPinIcon className="w-3.5 h-3.5 text-purple-600" />
                                  <span>¿Dónde conseguirlo?</span>
                                </button>
                              </div>
                            ) : esBajo ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-700 border border-amber-200">
                                ⚠️ Stock Bajo ({stock} uds)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                                ✅ {stock} uds en stock
                              </span>
                            )}
                            <p className="text-[9px] text-slate-400 font-mono">Mín: {stockMin} • Ubic: {f.ubicacionAlmacen || 'General'}</p>
                          </div>
                        </UI.Col>
                        <UI.Col className="whitespace-nowrap">
                          <div className="space-y-0.5 font-mono">
                            <p className="text-xs font-black text-slate-800">${f.precioVenta?.toLocaleString('es-MX') || 0} <span className="text-[9px] text-slate-400 font-sans font-normal">Venta</span></p>
                            <p className="text-[10px] text-slate-400">${f.precioCosto?.toLocaleString('es-MX') || 0} Costo</p>
                          </div>
                        </UI.Col>
                        <UI.Col className="whitespace-nowrap">
                          {f.fraccionControl === 'antibiotico' ? (
                            <UI.Badge text="💊 Antibiótico" variant="warning" />
                          ) : f.fraccionControl?.startsWith('controlado') ? (
                            <UI.Badge text="🚨 Controlado" variant="danger" />
                          ) : f.requiereReceta ? (
                            <UI.Badge text="📋 Receta Req." variant="info" />
                          ) : (
                            <UI.Badge text="✅ Libre Venta" variant="success" />
                          )}
                        </UI.Col>
                        <UI.Col align="center" className="whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenLotes(f)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition-colors border border-slate-200"
                            title="Gestionar lotes y caducidades"
                          >
                            <ArchiveBoxIcon className="w-3.5 h-3.5" />
                            <span>{f.lotes?.filter(l => l.activo !== false && l.cantidad > 0)?.length || 0} Lote(s)</span>
                          </button>
                        </UI.Col>
                        {!isKiosk && (
                          <UI.TD_Actions 
                            actions={[
                              {
                                icon: MapPinIcon,
                                onClick: () => handleOpenLocalizador(f),
                                title: "Localizar en farmacias externas / internet",
                                className: "text-purple-600 hover:bg-purple-50 hover:text-purple-700"
                              },
                              {
                                icon: ClockIcon,
                                onClick: () => { setFarmacoParaKardex(f); setShowKardexModal(true); },
                                title: "Consultar Kardex de movimientos",
                                className: "text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
                              },
                              {
                                icon: TagIcon,
                                onClick: () => handleOpenAjuste(f),
                                title: "Ajuste rápido de inventario",
                                className: "text-amber-600 hover:bg-amber-50 hover:text-amber-700"
                              },
                              {
                                icon: PencilSquareIcon,
                                onClick: () => handleEdit(f),
                                title: "Editar fármaco"
                              },
                              {
                                icon: TrashIcon,
                                onClick: () => handleDelete(f._id, f.nombreComercial),
                                variant: "actionDanger",
                                title: "Eliminar fármaco"
                              }
                            ]}
                          />
                        )}
                      </UI.Row>
                    );
                  })}
                </UI.Table>

                {filteredItems.length > itemsPerPage && (
                  <UI.Pagination 
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    totalResults={filteredItems.length}
                    resultsPerPage={itemsPerPage}
                  />
                )}
              </UI.AnimatedBox>
            ) : (
              <UI.AnimatedBox key="cards-view" animation="entrance" className="space-y-6">
                <UI.Grid md={2} lg={3} gap={6}>
                  {paginatedItems.map((f) => {
                    const stock = Number(f.stockActual) || 0;
                    const stockMin = Number(f.stockMinimo) || 5;
                    const esAgotado = stock === 0;
                    const esBajo = stock > 0 && stock <= stockMin;

                    return (
                      <Motion.div 
                        key={f._id}
                        whileHover={{ y: -6, boxShadow: '0 20px 40px -12px rgba(99, 102, 241, 0.12)' }}
                        className={UIClasses.farmacos.drugCard}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className={UIClasses.farmacos.drugIconBox}>
                            <BeakerIcon className={UIClasses.utils.iconLargeInner} />
                          </div>
                          {!isKiosk && (
                            <div className="flex items-center gap-1">
                              <UI.Btn 
                                variant="secondary"
                                icon={MapPinIcon}
                                onClick={() => handleOpenLocalizador(f)}
                                size="sm"
                                title="Localizar en farmacias externas / internet"
                                className="text-purple-600 hover:bg-purple-50 border-purple-200"
                              />
                              <UI.Btn 
                                variant="secondary"
                                icon={ArchiveBoxIcon}
                                onClick={() => handleOpenLotes(f)}
                                size="sm"
                              />
                              <UI.Btn 
                                variant="action"
                                icon={PencilSquareIcon}
                                onClick={() => handleEdit(f)}
                                size="sm"
                              />
                            </div>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h3 className={UIClasses.text.title}>{f.nombreComercial}</h3>
                          <p className={UIClasses.text.captionItalic + " text-indigo-600"}>{f.nombreGenerico}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{f.presentacion}</p>
                        </div>

                        {/* Estado de Stock y Precio */}
                        <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                          <div>
                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Precio Venta</p>
                            <p className="text-base font-black text-slate-800">${f.precioVenta?.toLocaleString('es-MX') || 0}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Existencia</p>
                            {esAgotado ? (
                              <span className="text-xs font-black text-rose-600">Agotado</span>
                            ) : esBajo ? (
                              <span className="text-xs font-black text-amber-600">{stock} uds (Bajo)</span>
                            ) : (
                              <span className="text-xs font-black text-emerald-600">{stock} uds</span>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <UI.Badge text={f.categoria} variant="gray" />
                          {f.fraccionControl === 'antibiotico' ? (
                            <UI.Badge text="💊 Antibiótico" variant="warning" />
                          ) : f.requiereReceta ? (
                            <UI.Badge text="📋 Receta" variant="info" />
                          ) : (
                            <UI.Badge text="✅ Venta Libre" variant="success" />
                          )}
                        </div>

                        {f.descripcion && (
                          <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-2 mt-4 pt-3 border-t border-slate-50">
                            {f.descripcion}
                          </p>
                        )}
                      </Motion.div>
                    );
                  })}
                </UI.Grid>
              </UI.AnimatedBox>
            )}
          </UI.AnimatePresence>
        )}

        {/* 📦 MODAL DE LOTES E INGRESO DE INVENTARIO */}
        <UI.AnimatePresence>
          {showLoteModal && selectedFarmaco && (
            <div className={UIClasses.modals.overlay}>
              <UI.AnimatedBox animation="modal" className={UIClasses.modals.container + " max-w-2xl"}>
                <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-black text-white flex items-center gap-2">
                      <ArchiveBoxIcon className="w-5 h-5 text-indigo-400" />
                      Lotes de Inventario: {selectedFarmaco.nombreComercial}
                    </h2>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Stock Total: {selectedFarmaco.stockActual || 0} unidades
                    </p>
                  </div>
                  <button onClick={() => setShowLoteModal(false)} className="text-slate-400 hover:text-white">
                    <XCircleIcon className="w-6 h-6" />
                  </button>
                </div>

                <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                  {/* Lista de lotes existentes */}
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-3">
                      Lotes Registrados en Almacén
                    </h3>
                    {(!selectedFarmaco.lotes || selectedFarmaco.lotes.length === 0) ? (
                      <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        No hay lotes específicos registrados. Registre el primer lote a continuación.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {selectedFarmaco.lotes.map((lote, idx) => {
                          const caducidad = new Date(lote.fechaCaducidad);
                          const dias = Math.ceil((caducidad - new Date()) / (1000 * 60 * 60 * 24));
                          const esVencido = dias < 0;
                          const esCritico = dias >= 0 && dias <= 30;

                          return (
                            <div key={idx} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                              <div>
                                <p className="text-xs font-black text-slate-800">Lote: {lote.numeroLote}</p>
                                <p className="text-[10px] text-slate-500 font-mono">
                                  Caducidad: {caducidad.toLocaleDateString()} 
                                  {esVencido ? (
                                    <span className="text-rose-600 font-black ml-2">⛔ Vencido ({Math.abs(dias)}d)</span>
                                  ) : esCritico ? (
                                    <span className="text-amber-600 font-black ml-2">⚠️ Vence en {dias} días</span>
                                  ) : (
                                    <span className="text-emerald-600 font-bold ml-2">({dias} días vigentes)</span>
                                  )}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="inline-block px-3 py-1 bg-white rounded-xl font-black text-xs text-indigo-600 border border-slate-200">
                                  {lote.cantidad} uds
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Formulario para registrar nueva entrada de lote */}
                  <form onSubmit={handleGuardarLote} className="p-5 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-indigo-900 flex items-center gap-2">
                      <PlusIcon className="w-4 h-4 text-indigo-600" />
                      Registrar Nueva Entrada de Lote
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <UI.Input 
                        label="Número de Lote"
                        required
                        value={loteData.numeroLote}
                        onChange={(e) => setLoteData({ ...loteData, numeroLote: e.target.value })}
                        placeholder="Ej. LOT-2026-A1"
                      />
                      <UI.Input 
                        label="Fecha de Caducidad"
                        type="date"
                        required
                        value={loteData.fechaCaducidad}
                        onChange={(e) => setLoteData({ ...loteData, fechaCaducidad: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <UI.Input 
                        label="Cantidad (Unidades)"
                        type="number"
                        min="1"
                        required
                        value={loteData.cantidad}
                        onChange={(e) => setLoteData({ ...loteData, cantidad: e.target.value })}
                        placeholder="Ej. 50"
                      />
                      <UI.Input 
                        label="Precio de Compra / Costo ($)"
                        type="number"
                        step="0.01"
                        value={loteData.precioCompra}
                        onChange={(e) => setLoteData({ ...loteData, precioCompra: e.target.value })}
                        placeholder="Ej. 45.00"
                      />
                    </div>

                    <UI.Btn type="submit" variant="primary" className="w-full">
                      Ingresar Lote al Almacén
                    </UI.Btn>
                  </form>
                </div>
              </UI.AnimatedBox>
            </div>
          )}
        </UI.AnimatePresence>

        {/* ⚙️ MODAL DE AJUSTE RÁPIDO DE INVENTARIO */}
        <UI.AnimatePresence>
          {showAjusteModal && selectedFarmaco && (
            <div className={UIClasses.modals.overlay}>
              <UI.AnimatedBox animation="modal" className={UIClasses.modals.container + " max-w-md"}>
                <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-black text-white flex items-center gap-2">
                      <TagIcon className="w-5 h-5 text-indigo-400" />
                      Ajuste de Stock: {selectedFarmaco.nombreComercial}
                    </h2>
                    <p className="text-xs text-slate-400 font-mono">Stock actual: {selectedFarmaco.stockActual || 0} uds</p>
                  </div>
                  <button onClick={() => setShowAjusteModal(false)} className="text-slate-400 hover:text-white">
                    <XCircleIcon className="w-6 h-6" />
                  </button>
                </div>

                <form onSubmit={handleGuardarAjuste} className="p-6 space-y-4">
                  <UI.Select 
                    label="Tipo de Movimiento"
                    value={ajusteData.tipoMovimiento}
                    onChange={(e) => setAjusteData({ ...ajusteData, tipoMovimiento: e.target.value })}
                    options={[
                      { id: 'entrada', nombre: '➕ Entrada Manual' },
                      { id: 'salida', nombre: '➖ Salida de Inventario' },
                      { id: 'merma', nombre: '🗑️ Merma / Caducado' },
                      { id: 'ajuste_inventario', nombre: '⚙️ Corrección de Auditoría' }
                    ]}
                  />

                  <UI.Input 
                    label="Cantidad de Unidades"
                    type="number"
                    min="1"
                    required
                    value={ajusteData.cantidad}
                    onChange={(e) => setAjusteData({ ...ajusteData, cantidad: e.target.value })}
                    placeholder="Ej. 10"
                  />

                  <UI.Input 
                    label="Motivo o Justificación"
                    required
                    value={ajusteData.motivo}
                    onChange={(e) => setAjusteData({ ...ajusteData, motivo: e.target.value })}
                    placeholder="Ej. Merma por vencimiento / Ajuste de inventario físico"
                  />

                  <div className="flex gap-3 pt-2">
                    <UI.Btn variant="secondary" onClick={() => setShowAjusteModal(false)} className="flex-1">
                      Cancelar
                    </UI.Btn>
                    <UI.Btn type="submit" variant="primary" className="flex-1">
                      Aplicar Ajuste
                    </UI.Btn>
                  </div>
                </form>
              </UI.AnimatedBox>
            </div>
          )}
        </UI.AnimatePresence>

        {/* ✏️ MODAL CREAR / EDITAR FÁRMACO */}
        <UI.AnimatePresence>
          {showModal && (
            <div className={UIClasses.modals.overlay}>
              <UI.AnimatedBox animation="modal" className={UIClasses.modals.container + " max-w-2xl"}>
                <div className="p-6 bg-slate-900 text-white relative overflow-hidden flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-black text-white">
                      {editItem ? 'Editar Medicamento & Precios' : 'Nuevo Medicamento en Catálogo'}
                    </h2>
                    <p className="text-xs text-slate-400">Vademécum & Farmacia Pro</p>
                  </div>
                  <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white">
                    <XCircleIcon className="w-6 h-6" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <UI.Input 
                      label="Nombre Comercial"
                      required
                      value={formData.nombreComercial}
                      onChange={(e) => setFormData({ ...formData, nombreComercial: e.target.value })}
                      placeholder="Ej. Paracetamol Tempra"
                    />
                    <UI.Input 
                      label="Nombre Genérico / Sustancia"
                      required
                      value={formData.nombreGenerico}
                      onChange={(e) => setFormData({ ...formData, nombreGenerico: e.target.value })}
                      placeholder="Ej. Paracetamol 500mg"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <UI.Input 
                      label="Presentación"
                      required
                      value={formData.presentacion}
                      onChange={(e) => setFormData({ ...formData, presentacion: e.target.value })}
                      placeholder="Ej. Caja con 20 Tabletas"
                    />
                    <UI.Select 
                      label="Categoría"
                      value={formData.categoria}
                      onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                      options={[
                        { id: 'analgesicos', nombre: 'Analgésicos' },
                        { id: 'antibioticos', nombre: 'Antibióticos' },
                        { id: 'antiinflamatorios', nombre: 'Antiinflamatorios' },
                        { id: 'antihistaminicos', nombre: 'Antihistamínicos' },
                        { id: 'antivirales', nombre: 'Antivirales' },
                        { id: 'cardiovasculares', nombre: 'Cardiovasculares' },
                        { id: 'neurologicos', nombre: 'Neurológicos' },
                        { id: 'endocrinos', nombre: 'Endocrinos' },
                        { id: 'gastrointestinales', nombre: 'Gastrointestinales' },
                        { id: 'otros', nombre: 'Otros' }
                      ]}
                    />
                    <UI.Select 
                      label="Control Sanitario (COFEPRIS)"
                      value={formData.fraccionControl}
                      onChange={(e) => setFormData({ ...formData, fraccionControl: e.target.value })}
                      options={[
                        { id: 'libre_venta', nombre: 'Libre Venta (OTC)' },
                        { id: 'receta', nombre: 'Requiere Receta' },
                        { id: 'antibiotico', nombre: 'Antibiótico (Retener)' },
                        { id: 'controlado_f1', nombre: 'Controlado Frac. I' },
                        { id: 'controlado_f2', nombre: 'Controlado Frac. II' },
                        { id: 'controlado_f3', nombre: 'Controlado Frac. III' }
                      ]}
                    />
                  </div>

                  {/* Precios e Inventario */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <UI.Input 
                      label="Precio Costo ($)"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.precioCosto}
                      onChange={(e) => setFormData({ ...formData, precioCosto: Number(e.target.value) })}
                    />
                    <UI.Input 
                      label="Precio Venta ($)"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.precioVenta}
                      onChange={(e) => setFormData({ ...formData, precioVenta: Number(e.target.value) })}
                    />
                    <UI.Input 
                      label="Stock Mínimo"
                      type="number"
                      min="0"
                      value={formData.stockMinimo}
                      onChange={(e) => setFormData({ ...formData, stockMinimo: Number(e.target.value) })}
                    />
                    <UI.Input 
                      label="Ubicación Almacén"
                      value={formData.ubicacionAlmacen}
                      onChange={(e) => setFormData({ ...formData, ubicacionAlmacen: e.target.value })}
                      placeholder="Ej. Estante A-2"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <UI.Input 
                      label="Código de Barras / EAN-13"
                      value={formData.codigoBarras}
                      onChange={(e) => setFormData({ ...formData, codigoBarras: e.target.value })}
                      placeholder="Ej. 7501234567890"
                    />
                    <UI.Input 
                      label="Clave de Cuadro Básico / SSA"
                      value={formData.claveInsumo}
                      onChange={(e) => setFormData({ ...formData, claveInsumo: e.target.value })}
                      placeholder="Ej. 010.000.0104.00"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Descripción y Propiedades</label>
                    <textarea 
                      value={formData.descripcion}
                      onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      rows={2}
                      placeholder="Propiedades farmacológicas, vía de administración..."
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <UI.Btn onClick={() => setShowModal(false)} variant="secondary" className="flex-1">
                      Cancelar
                    </UI.Btn>
                    <UI.Btn type="submit" variant="primary" className="flex-1 shadow-lg shadow-indigo-100">
                      Guardar Fármaco
                    </UI.Btn>
                  </div>
                </form>
              </UI.AnimatedBox>
            </div>
          )}
        </UI.AnimatePresence>

        {/* 💊 MODAL DE DISPENSACIÓN DE RECETAS (FEFO) */}
        <DispensacionModal
          isOpen={showDispensacionModal}
          onClose={() => setShowDispensacionModal(false)}
          onDispensada={() => {
            fetchFarmacosYResumen();
            if (activeTab === 'kardex') cargarKardexGeneral();
          }}
        />

        {/* 📜 MODAL DE KARDEX INDIVIDUAL POR FÁRMACO */}
        <KardexModal
          isOpen={showKardexModal}
          onClose={() => { setShowKardexModal(false); setFarmacoParaKardex(null); }}
          farmaco={farmacoParaKardex}
        />

        {/* ✨ MODAL CENTRO DE INTELIGENCIA FARMACÉUTICA & SYNC IA */}
        <SyncIAModal
          isOpen={showSyncModal}
          onClose={() => setShowSyncModal(false)}
          onSuccess={fetchFarmacosYResumen}
        />

        {/* 📍 MODAL LOCALIZADOR EXTERNO DE MEDICAMENTOS */}
        <LocalizadorFarmaciasModal
          isOpen={showLocalizadorModal}
          onClose={() => { setShowLocalizadorModal(false); setFarmacoParaLocalizar(null); }}
          farmaco={farmacoParaLocalizar}
        />
      </UI.Shell>
    </div>
  );
}
