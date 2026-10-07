import {
    actualizarOrden,
    crearOrden,
    eliminarOrden,
    exportarOrdenesExcel,
    listaOrdenes
} from '@/api/ordenes';
import OrdenModal from '@/components/OrdenModal';
import OrdenLaboratorioModal from '@/components/OrdenLaboratorioModal';
import OrdenResultadosModal from '@/components/OrdenResultadosModal';
import { UI } from '@/components/ui/UI';
import { useSortableData } from '@/hooks/useSortableData';
import {
    ArrowDownTrayIcon,
    ArrowUpTrayIcon,
    BeakerIcon,
    BriefcaseIcon,
    BuildingOfficeIcon,
    CheckCircleIcon,
    ClipboardDocumentCheckIcon,
    ClockIcon,
    EyeIcon,
    PencilSquareIcon,
    PhoneIcon,
    SparklesIcon,
    TrashIcon,
    UserIcon,
    XCircleIcon
} from '@heroicons/react/24/outline';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';

export default function OrdenesPage() {
  const [tabActiva, setTabActiva] = useState('laboratorio'); // 'laboratorio' | 'servicios'
  const [subFiltroLab, setSubFiltroLab] = useState('todos'); // 'todos' | 'pendientes' | 'resultados_listos' | 'validadas'
  const [subFiltroServicios, setSubFiltroServicios] = useState('todos'); // 'todos' | 'activas' | 'completadas' | 'canceladas'

  const [mostrarModal, setMostrarModal] = useState(false);
  const [mostrarModalLaboratorio, setMostrarModalLaboratorio] = useState(false);
  const [mostrarResultadosModal, setMostrarResultadosModal] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [ordenClinicaSeleccionada, setOrdenClinicaSeleccionada] = useState(null);

  const [ordenes, setOrdenes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [orden, setOrden] = useState({
    cliente: '',
    medico: '',
    paciente: '',
    servicio: '',
    precio: 0,
    iva: 0,
    total: 0,
    activo: true
  });

  const cargarOrdenes = async (term = searchTerm) => {
    setLoading(true);
    try {
      const res = await listaOrdenes('servicio', term);
      setOrdenes(res.data || []);
    } catch (error) {
      console.error('Error al cargar órdenes:', error);
      toast.error('Error al cargar las órdenes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarOrdenes();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const capturarOrden = async (ordenData) => {
    try {
      if (!ordenData.servicio || !Array.isArray(ordenData.grupoServicio)) {
        toast.error('La orden está incompleta');
        return;
      }
      if (ordenData._id) {
        await actualizarOrden(ordenData._id, ordenData);
        toast.success('Orden actualizada correctamente');
      } else {
        await crearOrden(ordenData);
        toast.success('Orden creada correctamente');
      }
      cargarOrdenes();
      setMostrarModal(false);
      setMostrarModalLaboratorio(false);
    } catch (error) {
      console.error('Error al guardar orden:', error);
      toast.error('Error al guardar la orden');
    }
  };

  const eliminarOrdenBoton = async (ordenSeleccionada) => {
    const id = ordenSeleccionada._id;
    const result = await Swal.fire({
      title: '¿Eliminar orden?',
      text: `Estás a punto de eliminar la orden de ${ordenSeleccionada.servicio}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (!result.isConfirmed) return;

    try {
      await eliminarOrden(id);
      toast.success('Orden eliminada correctamente');
      cargarOrdenes();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Error al eliminar orden');
    }
  };

  const editarOrdenBoton = (ordenSeleccionada) => {
    setOrden({
      ...ordenSeleccionada,
      grupoServicio: ordenSeleccionada.grupoServicio || []
    });
    const esLab = ordenSeleccionada.tipo === 'laboratorio' || 
                  (ordenSeleccionada.servicio && ordenSeleccionada.servicio.toLowerCase().includes('lab')) || 
                  Boolean(ordenSeleccionada.resultadoId);
    if (esLab) {
      setMostrarModalLaboratorio(true);
    } else {
      setMostrarModal(true);
    }
  };

  const abrirResultadosClinicos = (fila) => {
    setOrdenClinicaSeleccionada(fila);
    setMostrarResultadosModal(true);
  };

  const handleExportarExcel = async () => {
    setExporting(true);
    try {
      const tipoFiltro = tabActiva === 'laboratorio' ? 'laboratorio' : 'servicios';
      const response = await exportarOrdenesExcel(searchTerm ? 'servicio' : '', searchTerm, tipoFiltro);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const nombreTipo = tabActiva === 'laboratorio' ? 'laboratorio_clinico' : 'servicios_medicos';
      link.setAttribute('download', `reporte_ordenes_${nombreTipo}_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Archivo Excel descargado con éxito');
    } catch (error) {
      console.error('Error al exportar órdenes:', error);
      toast.error('Error al exportar órdenes a Excel');
    } finally {
      setExporting(false);
    }
  };

  // Clasificación de órdenes
  const esOrdenLaboratorio = (o) => {
    return o.tipo === 'laboratorio' || Boolean(o.resultadoId) || (o.servicio && o.servicio.toLowerCase().includes('lab'));
  };

  const ordenesLaboratorio = useMemo(() => {
    return ordenes.filter(esOrdenLaboratorio);
  }, [ordenes]);

  const ordenesServicios = useMemo(() => {
    return ordenes.filter(o => !esOrdenLaboratorio(o));
  }, [ordenes]);

  // Contadores para filtros de Laboratorio
  const pendientesLabCount = useMemo(() => {
    return ordenesLaboratorio.filter(o => !o.estado || o.estado === 'pendiente').length;
  }, [ordenesLaboratorio]);

  const resultadosListosCount = useMemo(() => {
    return ordenesLaboratorio.filter(o => o.estado === 'resultados_listos' || o.estado === 'en_proceso').length;
  }, [ordenesLaboratorio]);

  const validadasCount = useMemo(() => {
    return ordenesLaboratorio.filter(o => o.estado === 'validada').length;
  }, [ordenesLaboratorio]);

  // Contadores para filtros de Servicios
  const activasServiciosCount = useMemo(() => {
    return ordenesServicios.filter(o => o.activo !== false && o.estado !== 'completado' && o.estado !== 'completada' && o.estado !== 'cancelada' && o.estado !== 'cancelado').length;
  }, [ordenesServicios]);

  const completadasServiciosCount = useMemo(() => {
    return ordenesServicios.filter(o => o.estado === 'completado' || o.estado === 'completada').length;
  }, [ordenesServicios]);

  const canceladasServiciosCount = useMemo(() => {
    return ordenesServicios.filter(o => o.activo === false || o.estado === 'cancelado' || o.estado === 'cancelada').length;
  }, [ordenesServicios]);

  // Filtrado según pestaña y subfiltro
  const ordenesFiltradas = useMemo(() => {
    if (tabActiva === 'laboratorio') {
      let lista = ordenesLaboratorio;
      if (subFiltroLab === 'pendientes') {
        lista = lista.filter(o => !o.estado || o.estado === 'pendiente');
      } else if (subFiltroLab === 'resultados_listos') {
        lista = lista.filter(o => o.estado === 'resultados_listos' || o.estado === 'en_proceso');
      } else if (subFiltroLab === 'validadas') {
        lista = lista.filter(o => o.estado === 'validada');
      }
      return lista;
    } else {
      let lista = ordenesServicios;
      if (subFiltroServicios === 'activas') {
        lista = lista.filter(o => o.activo !== false && o.estado !== 'completado' && o.estado !== 'completada' && o.estado !== 'cancelada' && o.estado !== 'cancelado');
      } else if (subFiltroServicios === 'completadas') {
        lista = lista.filter(o => o.estado === 'completado' || o.estado === 'completada');
      } else if (subFiltroServicios === 'canceladas') {
        lista = lista.filter(o => o.activo === false || o.estado === 'cancelado' || o.estado === 'cancelada');
      }
      return lista;
    }
  }, [tabActiva, ordenesLaboratorio, ordenesServicios, subFiltroLab, subFiltroServicios]);

  const { items: sortedFilas } = useSortableData(ordenesFiltradas);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage) || 1;

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  const montoTotalPestaña = useMemo(() => {
    return ordenesFiltradas.reduce((sum, o) => {
      const g = o.grupoServicio || [];
      const totalOrden = g.reduce((s, it) => s + Number(it.total || 0), 0);
      return sum + (totalOrden || Number(o.total || 0));
    }, 0);
  }, [ordenesFiltradas]);

  return (
    <UI.Shell
      title="Órdenes de Trabajo y Laboratorio Clínico"
      subtitle="Gestión especializada e independiente para muestras de laboratorio LIS y órdenes de servicios médicos"
      icon={ClipboardDocumentCheckIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex flex-wrap items-center gap-3">
          <UI.Btn 
            variant="secondary" 
            icon={ArrowDownTrayIcon}
            onClick={handleExportarExcel}
            disabled={exporting || ordenesFiltradas.length === 0}
          >
            {exporting ? 'Exportando...' : `Exportar Excel (${tabActiva === 'laboratorio' ? 'Laboratorio' : 'Servicios'})`}
          </UI.Btn>
          <UI.Btn 
            variant="secondary" 
            icon={ArrowUpTrayIcon}
            onClick={() => setIsImportModalOpen(true)}
          >
            Importar Excel
          </UI.Btn>

          {tabActiva === 'laboratorio' ? (
            <UI.Btn
              variant="primary"
              icon={BeakerIcon}
              onClick={() => {
                setOrden({});
                setMostrarModalLaboratorio(true);
              }}
              className="shadow-md shadow-indigo-100 font-bold !bg-indigo-600 hover:!bg-indigo-700"
            >
              🔬 Nueva Orden de Laboratorio
            </UI.Btn>
          ) : (
            <UI.Btn
              variant="primary"
              icon={BriefcaseIcon}
              onClick={() => {
                setOrden({
                  cliente: '',
                  medico: '',
                  paciente: '',
                  servicio: '',
                  precio: 0,
                  iva: 0,
                  total: 0,
                  activo: true
                });
                setMostrarModal(true);
              }}
              className="!bg-emerald-600 hover:!bg-emerald-700 !text-white shadow-md shadow-emerald-100 font-bold"
            >
              🩺 Nueva Orden de Servicios
            </UI.Btn>
          )}
        </div>
      }
    >
      {/* 🧭 SELECTOR DE PESTAÑAS PRINCIPALES */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200/80 w-fit mb-6 shadow-xs">
        <button
          type="button"
          onClick={() => {
            setTabActiva('laboratorio');
            setCurrentPage(1);
          }}
          className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-black text-xs transition-all ${
            tabActiva === 'laboratorio'
              ? 'bg-white text-indigo-700 shadow-sm border border-indigo-100'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <BeakerIcon className={`w-4 h-4 ${tabActiva === 'laboratorio' ? 'text-indigo-600' : 'text-slate-400'}`} />
          <span>🔬 Laboratorio Clínico</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            tabActiva === 'laboratorio' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'
          }`}>
            {ordenesLaboratorio.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTabActiva('servicios');
            setCurrentPage(1);
          }}
          className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-black text-xs transition-all ${
            tabActiva === 'servicios'
              ? 'bg-white text-emerald-800 shadow-sm border border-emerald-100'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <BriefcaseIcon className={`w-4 h-4 ${tabActiva === 'servicios' ? 'text-emerald-600' : 'text-slate-400'}`} />
          <span>🩺 Órdenes de Servicios y Trabajo</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            tabActiva === 'servicios' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
          }`}>
            {ordenesServicios.length}
          </span>
        </button>
      </div>

      {/* 🧭 Filtros secundarios de estado según pestaña activa */}
      <UI.AnimatedBox animation="entrance" className="mb-6">
        <UI.Flex justify="between" items="center" className="flex-wrap gap-4">
          <div className="flex flex-wrap gap-2">
            {tabActiva === 'laboratorio' ? (
              [
                { id: 'todos', label: `Todas (${ordenesLaboratorio.length})` },
                { id: 'pendientes', label: `🟡 Pendientes Muestra (${pendientesLabCount})` },
                { id: 'resultados_listos', label: `🔵 Resultados en Máquina (${resultadosListosCount})` },
                { id: 'validadas', label: `🟢 Validadas (${validadasCount})` }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => { setSubFiltroLab(f.id); setCurrentPage(1); }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black tracking-wide border transition-all ${
                    subFiltroLab === f.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))
            ) : (
              [
                { id: 'todos', label: `Todas (${ordenesServicios.length})` },
                { id: 'activas', label: `🟢 Activas (${activasServiciosCount})` },
                { id: 'completadas', label: `✅ Completadas (${completadasServiciosCount})` },
                { id: 'canceladas', label: `❌ Canceladas (${canceladasServiciosCount})` }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => { setSubFiltroServicios(f.id); setCurrentPage(1); }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black tracking-wide border transition-all ${
                    subFiltroServicios === f.id
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-100'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))
            )}
          </div>

          <UI.Flex items="center" gap={3}>
            <UI.Badge 
              variant="info" 
              text={`Total ${tabActiva === 'laboratorio' ? 'Laboratorio' : 'Servicios'}: $${montoTotalPestaña.toFixed(2)} MXN`} 
            />
          </UI.Flex>
        </UI.Flex>
      </UI.AnimatedBox>

      {/* 📊 TABLA DE LABORATORIO CLÍNICO */}
      {tabActiva === 'laboratorio' && (
        <UI.AnimatedBox animation="entrance">
          <UI.Table
            tableId="tabla-ordenes-laboratorio"
            showQuickFilter={true}
            quickFilterPlaceholder="Filtrar análisis, paciente o folio..."
            headers={["Folio & Análisis Clínicos", "Paciente & Contacto WhatsApp", "Médico Solicitante", "Estado Analizador / Muestra", "Importe", "Acciones"]}
            loading={loading}
            isEmpty={sortedFilas.length === 0}
            emptyIcon={BeakerIcon}
            emptyMessage="No hay órdenes de laboratorio clínico registradas"
            pagination={
              <UI.Pagination 
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            }
          >
            {currentFilas.map((fila, idx) => {
              const totalOrden = (fila.grupoServicio || []).reduce((acc, s) => acc + Number(s.total || 0), 0) || Number(fila.total || 0);
              const folioText = fila.folio || `LAB-${String(idx + 1).padStart(4, '0')}`;
              const pacienteNombre = fila.paciente?.nombre || fila.cliente || 'Público General';
              const pacienteTel = fila.paciente?.telefono || '';

              const esValidada = fila.estado === 'validada';
              const tieneResultados = fila.estado === 'resultados_listos' || fila.resultadoId;

              const cleanTel = pacienteTel ? pacienteTel.replace(/\D/g, '') : '';
              const whatsappUrl = cleanTel ? `https://wa.me/52${cleanTel}` : null;

              return (
                <UI.Row key={fila?._id ? `${fila._id}-${idx}` : idx} index={idx}>
                  {/* Folio y Análisis */}
                  <UI.Col>
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 rounded-xl border shrink-0 bg-indigo-50 text-indigo-700 border-indigo-100">
                        <BeakerIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-black text-xs text-indigo-700 bg-indigo-50/80 px-2 py-0.5 rounded-md border border-indigo-200/60">
                            {folioText}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-indigo-50 text-indigo-700 border-indigo-200">
                            🔬 Muestra Clínica
                          </span>
                        </div>
                        <span className="text-sm font-bold text-slate-800 block mt-0.5">
                          {fila.servicio}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {fila.createdAt ? new Date(fila.createdAt).toLocaleDateString() : 'Activa'} • {(fila.grupoServicio || []).length} prueba(s)
                        </span>
                      </div>
                    </div>
                  </UI.Col>

                  {/* Paciente y Contacto */}
                  <UI.Col>
                    <div>
                      <span className="text-xs font-black text-slate-800 flex items-center gap-1">
                        <UserIcon className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        {pacienteNombre}
                      </span>
                      {fila.cliente && fila.cliente !== pacienteNombre && (
                        <span className="text-[10px] font-semibold text-slate-500 block">
                          🏢 {fila.cliente}
                        </span>
                      )}
                      {pacienteTel ? (
                        <div className="mt-0.5">
                          {whatsappUrl ? (
                            <a 
                              href={whatsappUrl} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="text-[11px] font-mono text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1"
                              title="Abrir chat de WhatsApp"
                            >
                              <PhoneIcon className="w-3 h-3 text-emerald-500" />
                              {pacienteTel}
                            </a>
                          ) : (
                            <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                              <PhoneIcon className="w-3 h-3 text-slate-400" />
                              {pacienteTel}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">
                          Sin teléfono
                        </span>
                      )}
                    </div>
                  </UI.Col>

                  {/* Médico Solicitante */}
                  <UI.Col>
                    <span className="text-xs font-semibold text-slate-700 block">
                      {fila.medico ? `Dr(a). ${fila.medico}` : 'Sin médico asignado'}
                    </span>
                  </UI.Col>

                  {/* Estado Clínico */}
                  <UI.Col>
                    {esValidada ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-600" />
                        Validada
                      </span>
                    ) : tieneResultados ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-200 animate-pulse">
                        <SparklesIcon className="w-3.5 h-3.5 text-blue-600" />
                        Resultados en Máquina
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        <ClockIcon className="w-3.5 h-3.5 text-amber-600" />
                        Pendiente Muestra
                      </span>
                    )}
                  </UI.Col>

                  {/* Importe */}
                  <UI.Col>
                    <span className="font-mono font-black text-sm text-slate-900">
                      ${Number(totalOrden).toFixed(2)}
                    </span>
                  </UI.Col>

                  {/* Acciones de Laboratorio */}
                  <UI.TD_Actions 
                    actions={[
                      {
                        icon: EyeIcon, 
                        onClick: () => abrirResultadosClinicos(fila), 
                        title: "Ficha de Resultados & Analitos",
                        variant: "actionPrimary"
                      },
                      { 
                        icon: PencilSquareIcon, 
                        onClick: () => editarOrdenBoton(fila), 
                        title: "Editar Orden de Laboratorio" 
                      },
                      { 
                        icon: TrashIcon, 
                        onClick: () => eliminarOrdenBoton(fila), 
                        variant: "actionDanger", 
                        title: "Eliminar" 
                      }
                    ]}
                  />
                </UI.Row>
              );
            })}
          </UI.Table>
        </UI.AnimatedBox>
      )}

      {/* 📊 TABLA DE ÓRDENES DE SERVICIOS Y TRABAJO */}
      {tabActiva === 'servicios' && (
        <UI.AnimatedBox animation="entrance">
          <UI.Table
            tableId="tabla-ordenes-servicios"
            showQuickFilter={true}
            quickFilterPlaceholder="Filtrar servicio, cliente o folio..."
            headers={["Folio & Concepto de Servicio", "Empresa / Cliente", "Médico / Especialista", "Estado", "Importe Total", "Acciones"]}
            loading={loading}
            isEmpty={sortedFilas.length === 0}
            emptyIcon={BriefcaseIcon}
            emptyMessage="No hay órdenes de servicios registradas"
            pagination={
              <UI.Pagination 
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            }
          >
            {currentFilas.map((fila, idx) => {
              const totalOrden = (fila.grupoServicio || []).reduce((acc, s) => acc + Number(s.total || 0), 0) || Number(fila.total || 0);
              const folioText = fila.folio || `SRV-${String(idx + 1).padStart(4, '0')}`;
              const clienteNombre = fila.cliente || fila.paciente?.nombre || 'Público General';

              const esCancelada = fila.activo === false || fila.estado === 'cancelado' || fila.estado === 'cancelada';
              const esCompletada = fila.estado === 'completado' || fila.estado === 'completada';

              return (
                <UI.Row key={fila?._id ? `${fila._id}-${idx}` : idx} index={idx}>
                  {/* Folio y Servicio */}
                  <UI.Col>
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 rounded-xl border shrink-0 bg-emerald-50 text-emerald-700 border-emerald-100">
                        <BriefcaseIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-black text-xs text-emerald-800 bg-emerald-50/80 px-2 py-0.5 rounded-md border border-emerald-200/60">
                            {folioText}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-emerald-50 text-emerald-800 border-emerald-200">
                            🩺 Servicio Médico
                          </span>
                        </div>
                        <span className="text-sm font-bold text-slate-800 block mt-0.5">
                          {fila.servicio}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {fila.createdAt ? new Date(fila.createdAt).toLocaleDateString() : 'Activa'} • {(fila.grupoServicio || []).length} concepto(s)
                        </span>
                      </div>
                    </div>
                  </UI.Col>

                  {/* Empresa / Cliente */}
                  <UI.Col>
                    <div>
                      <span className="text-xs font-black text-slate-800 flex items-center gap-1">
                        <BuildingOfficeIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        {clienteNombre}
                      </span>
                      {fila.paciente?.nombre && fila.paciente.nombre !== clienteNombre && (
                        <span className="text-[11px] text-slate-500 block">
                          Paciente: {fila.paciente.nombre}
                        </span>
                      )}
                    </div>
                  </UI.Col>

                  {/* Médico / Especialista */}
                  <UI.Col>
                    <span className="text-xs font-semibold text-slate-700 block">
                      {fila.medico ? `Dr(a). ${fila.medico}` : 'Médico General'}
                    </span>
                  </UI.Col>

                  {/* Estado Administrativo */}
                  <UI.Col>
                    {esCancelada ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircleIcon className="w-3.5 h-3.5 text-rose-500" />
                        Cancelada
                      </span>
                    ) : esCompletada ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-600" />
                        Completada
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Activa
                      </span>
                    )}
                  </UI.Col>

                  {/* Importe Total */}
                  <UI.Col>
                    <span className="font-mono font-black text-sm text-slate-900">
                      ${Number(totalOrden).toFixed(2)}
                    </span>
                  </UI.Col>

                  {/* Acciones de Servicios */}
                  <UI.TD_Actions 
                    actions={[
                      { 
                        icon: PencilSquareIcon, 
                        onClick: () => editarOrdenBoton(fila), 
                        title: "Editar Orden de Servicio" 
                      },
                      { 
                        icon: TrashIcon, 
                        onClick: () => eliminarOrdenBoton(fila), 
                        variant: "actionDanger", 
                        title: "Eliminar" 
                      }
                    ]}
                  />
                </UI.Row>
              );
            })}
          </UI.Table>
        </UI.AnimatedBox>
      )}

      {/* Modal de Órdenes de Trabajo / Servicios */}
      <OrdenModal
        mostrar={mostrarModal}
        setMostrar={setMostrarModal}
        orden={orden}
        setOrden={setOrden}
        capturarOrden={capturarOrden}
      />

      {/* Modal de Laboratorio Clínico */}
      <OrdenLaboratorioModal
        mostrar={mostrarModalLaboratorio}
        setMostrar={setMostrarModalLaboratorio}
        orden={orden}
        setOrden={setOrden}
        capturarOrden={capturarOrden}
      />

      {/* Modal Clínico de Resultados, Analitos y Validación */}
      <OrdenResultadosModal
        mostrar={mostrarResultadosModal}
        onClose={() => setMostrarResultadosModal(false)}
        orden={ordenClinicaSeleccionada}
        onOrdenActualizada={cargarOrdenes}
      />

      {/* Modal de Importación Masiva Excel */}
      <UI.Import 
        isOpen={isImportModalOpen} 
        onClose={() => setIsImportModalOpen(false)} 
        type="ordenes"
        onImportSuccess={cargarOrdenes}
      />
    </UI.Shell>
  );
}

