import { 
  ChartBarIcon, 
  DocumentCheckIcon, 
  DocumentTextIcon, 
  PencilSquareIcon,
  ArrowDownTrayIcon,
  TableCellsIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import axiosInstance from '@/api/axiosInstance';
import { descargarExcel as descargarExcelCot, descargarPDF as descargarPDFCot, listarCotizaciones } from '@/api/cotizaciones';
import { descargarExcel as descargarExcelFact, descargarPDF as descargarPDFFact, listaFacturas } from '@/api/facturas';
import AdvancedFilter from '@/components/ui/AdvancedFilter';



import { UIClasses } from '@/styles/UIClasses';import { UI } from '@/components/ui/UI';


const tabs = [
  { id: 'facturas', name: 'Facturas', icon: DocumentTextIcon },
  { id: 'cotizaciones', name: 'Cotizaciones', icon: PencilSquareIcon },
  { id: 'laboratorio', name: 'Laboratorio', icon: DocumentCheckIcon },
];

export default function Reportes() {
  const [activeTab, setActiveTab] = useState('facturas');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroActivo, setFiltroActivo] = useState({ campo: '', valor: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const camposFiltro = useMemo(() => activeTab === 'laboratorio' ? [
    { key: 'nombreAnalisis', label: 'Nombre', type: 'text' },
    { key: 'codigoEstudio', label: 'Código', type: 'text' }
  ] : [
    { key: 'cliente', label: 'Cliente', type: 'text' },
    { key: 'paciente', label: 'Paciente', type: 'text' },
    { key: 'Nombre', label: 'Empresa', type: 'text' }
  ], [activeTab]);

  useEffect(() => {
    setFiltroActivo({ campo: camposFiltro[0].key, valor: '' });
    setCurrentPage(1);
  }, [activeTab, camposFiltro]);

  const fetchData = async () => {
    setLoading(true);
    try {
      let response;
      const { campo, valor } = filtroActivo;

      if (activeTab === 'facturas') {
        response = await listaFacturas(1, 1000, campo, valor);
        const facturasData = response.data?.facturas || response.data || [];
        setData(Array.isArray(facturasData) ? facturasData : []);
      } else if (activeTab === 'cotizaciones') {
        response = await listarCotizaciones(campo, valor);
        setData(Array.isArray(response.data) ? response.data : []);
      } else if (activeTab === 'laboratorio') {
        response = await axiosInstance.get(`/estudios-clinicos?campo=${campo}&valor=${valor}`);
        setData(Array.isArray(response.data) ? response.data : []);
      }
    } catch (error) {
      console.error(`Error al cargar ${activeTab}:`, error);
      toast.error(`No se pudieron cargar los datos de ${activeTab}`);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab, filtroActivo]);

  const handleExport = async (id, format, type) => {
    try {
      let response;
      const fileName = `${type}-${id}.${format}`;
      
      if (type === 'factura') {
        response = format === 'pdf' ? await descargarPDFFact(id) : await descargarExcelFact(id);
      } else if (type === 'cotizacion') {
        response = format === 'pdf' ? await descargarPDFCot(id) : await descargarExcelCot(id);
      }

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Exportación ${format.toUpperCase()} iniciada`);
    } catch (error) {
      console.error('Error al exportar:', error);
      toast.error('Error al generar el archivo');
    }
  };

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return data.slice(start, start + itemsPerPage);
  }, [data, currentPage]);

  const totalPages = Math.ceil(data.length / itemsPerPage);

  return (
    <UI.Shell
      title="Centro de Reportes"
      subtitle="Generación y exportación de documentos administrativos y clínicos"
      icon={ChartBarIcon}
    >
      <div className="space-y-8">
        {/* Selector de Pestañas Moderno */}
        <div className="flex p-1.5 bg-slate-100/50 backdrop-blur-sm rounded-[2rem] border border-slate-200/60 w-fit mx-auto shadow-inner">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  relative flex items-center gap-3 px-8 py-3 rounded-3xl text-xs font-black uppercase tracking-widest transition-all duration-500
                  ${isActive ? 'text-white' : 'text-slate-400 hover:text-slate-600'}
                `}
              >
                {isActive && (
                  <Motion.div
                    layoutId="activeTabReport"
                    className="absolute inset-0 bg-slate-900 rounded-3xl shadow-xl shadow-slate-200"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <Icon className={`w-5 h-5 relative z-10 ${isActive ? 'animate-pulse' : ''}`} />
                <span className="relative z-10">{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Filtro Avanzado */}
        <div className="bg-white/70 backdrop-blur-md p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <AdvancedFilter 
            campos={camposFiltro}
            onFiltrar={setFiltroActivo}
          />
        </div>

        {/* Tabla Premuim */}
        <UI.Table
          headers={["Referencia / Id", activeTab === 'laboratorio' ? "Análisis Clínico" : "Cliente / Paciente", "Fecha de Emisión", "Monto Total", "Acciones"]}
          loading={loading}
          isEmpty={data.length === 0}
          emptyIcon={DocumentTextIcon}
          emptyMessage={`No hay registros de ${activeTab} que coincidan con el filtro`}
          pagination={
            <UI.Pagination 
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          }
        >
          {paginatedData.map((item, idx) => (
            <UI.Row key={item?._id || idx} index={idx}>
              <UI.Col>
                <div className="flex flex-col">
                  <span className="font-mono text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100 w-fit">
                    {activeTab === 'facturas' ? `${item?.serie || 'S/S'}-${item?.folio || '0'}` : (item?._id?.toString().substring(0, 8).toUpperCase() || 'S/ID')}
                  </span>
                  <span className="text-[8px] text-slate-300 font-bold mt-1 uppercase tracking-tighter">UUID: {item?._id?.toString().slice(-6) || '------'}</span>
                </div>
              </UI.Col>
              <UI.Col>
                <div className="flex flex-col">
                  <span className="text-sm font-black text-slate-700 uppercase tracking-tight">
                    {activeTab === 'laboratorio' ? item.nombreAnalisis : (item.Nombre || item.cliente)}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold mt-0.5">
                    {activeTab === 'laboratorio' ? `CÓDIGO: ${item.codigoEstudio}` : (item.rfc || item.paciente || '---')}
                  </span>
                </div>
              </UI.Col>
              <UI.Col>
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="text-xs font-bold font-mono">
                    {new Date(item.createdAt || item.fechaEmision || item.fechaCotizacion).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </UI.Col>
              <UI.Col>
                <span className="text-sm font-black text-slate-900">
                  ${(item.totalFactura || item.total || item.precio || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </UI.Col>
              <UI.Col className="text-right">
                <div className="flex justify-end gap-3">
                  {activeTab !== 'laboratorio' ? (
                    <>
                      <Motion.button 
                        whileHover={UIClasses.motion.hover}
                        whileTap={UIClasses.motion.tap}
                        onClick={() => handleExport(item._id, 'pdf', activeTab === 'facturas' ? 'factura' : 'cotizacion')}
                        className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all border border-red-100"
                        title="Descargar PDF"
                      >
                        <DocumentTextIcon className="w-5 h-5" />
                      </Motion.button>
                      <Motion.button 
                        whileHover={UIClasses.motion.hover}
                        whileTap={UIClasses.motion.tap}
                        onClick={() => handleExport(item._id, 'xlsx', activeTab === 'facturas' ? 'factura' : 'cotizacion')}
                        className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all border border-emerald-100"
                        title="Descargar Excel"
                      >
                        <UI.ColsIcon className="w-5 h-5" />
                      </Motion.button>
                    </>
                  ) : (
                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest italic">Archivo</span>
                  )}
                </div>
              </UI.Col>
            </UI.Row>
          ))}
        </UI.Table>
      </div>
    </UI.Shell>
  );
}



