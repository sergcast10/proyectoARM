import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { 
  DocumentTextIcon, 
  PlusIcon,
  DocumentMagnifyingGlassIcon,
  EnvelopeIcon,
  BanknotesIcon,
  PencilSquareIcon,
  TrashIcon,
  BuildingOffice2Icon,
  CalendarDaysIcon,
  CurrencyDollarIcon,
  CheckBadgeIcon,
  LockClosedIcon,
  EyeIcon,
  ShieldCheckIcon,
  ArrowDownTrayIcon,
  TableCellsIcon
} from '@heroicons/react/24/outline';
import { eliminarCotizacion, cancelarCotizacion, listarCotizaciones, vistaPreviaPDF, cambiarValidacionCotizacion, descargarPDF, descargarExcel, enviarCotizacionWhatsApp } from '@/api/cotizaciones';
import CotizacionModal from '@/components/CotizacionModal';
import FacturaModal from '@/components/FacturaModal';
import ClienteModal from '@/components/ClienteModal';
import PacienteModal from '@/components/PacienteModal';
import SendEmailModal from '@/components/ui/SendEmailModal';
import VistaPreviaModal from '@/components/VistaPreviaModal';
import AuditoriaCotizacionModal from '@/components/AuditoriaCotizacionModal';
import { UI } from '@/components/ui/UI';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';

const WhatsAppIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
  </svg>
);

export default function Cotizaciones() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isClienteModalOpen, setIsClienteModalOpen] = useState(false);
  const [isPacienteModalOpen, setIsPacienteModalOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isAuditoriaModalOpen, setIsAuditoriaModalOpen] = useState(false);
  const [cotizacionParaAuditoria, setCotizacionParaAuditoria] = useState(null);
  const [cotizacionParaEmail, setCotizacionParaEmail] = useState(null);
  const [cotizacionSeleccionado, setCotizacionSeleccionado] = useState(null);
  const [vistaPreviaVisible, setVistaPreviaVisible] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isFacturaModalOpen, setIsFacturaModalOpen] = useState(false);
  const [datosParaFacturar, setDatosParaFacturar] = useState(null);
  const [statusFilter, setStatusFilter] = useState('todos');
  const [montoFilter, setMontoFilter] = useState('todos');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const cargarCotizaciones = async (term = searchTerm) => {
    setLoading(true);
    try {
      const res = await listarCotizaciones('cliente', term);
      setCotizaciones(res.data || []);
    } catch (err) {
      console.error('Error al cargar cotizaciones:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarCotizaciones();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setCotizacionSeleccionado(null);
    cargarCotizaciones();
  };

  const mostrarVistaPrevia = async (cotizacionId) => {
    try {
      const res = await vistaPreviaPDF(cotizacionId);
      const blobUrl = URL.createObjectURL(res.data);
      setPreviewUrl(blobUrl);
      setVistaPreviaVisible(true);
    } catch (error) {
      console.error('Error al cargar vista previa:', error);
      toast.error('No se pudo cargar el PDF');
    }
  };

  const handleDescargarPDF = async (cotizacion) => {
    try {
      const res = await descargarPDF(cotizacion._id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const folio = cotizacion._id?.toString().slice(-6).toUpperCase() || 'doc';
      link.download = `Cotizacion-${folio}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      toast.success('PDF descargado correctamente');
    } catch (error) {
      console.error('Error al descargar PDF:', error);
      toast.error('Error al descargar el PDF de la cotización');
    }
  };

  const handleDescargarExcel = async (cotizacion) => {
    try {
      const res = await descargarExcel(cotizacion._id);
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const folio = cotizacion._id?.toString().slice(-6).toUpperCase() || 'doc';
      link.download = `Cotizacion-${folio}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      toast.success('Excel descargado correctamente');
    } catch (error) {
      console.error('Error al descargar Excel:', error);
      toast.error('Error al descargar el Excel de la cotización');
    }
  };

  const handleEnviarWhatsApp = async (fila) => {
    const defaultTel = fila.telefonoCliente || fila.telefono || '';
    const folio = fila.folio || fila._id.toString().substring(0, 8).toUpperCase();
    const { value: tel } = await Swal.fire({
      title: 'Enviar Cotización por WhatsApp',
      html: `
        <div class="text-left text-sm text-slate-600 space-y-2">
          <p>Se enviará el PDF oficial de la cotización <b>#${folio}</b> al WhatsApp de <b>${fila.cliente || 'Cliente'}</b>.</p>
          <label class="block font-bold text-xs text-slate-700 mt-2">Número de WhatsApp (10 dígitos o con lada internacional):</label>
        </div>
      `,
      input: 'text',
      inputValue: defaultTel,
      inputPlaceholder: 'Ej: 5219999999999 o 9999999999',
      showCancelButton: true,
      confirmButtonText: '📤 Enviar Cotización',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#10B981',
      inputValidator: (val) => {
        if (!val || val.trim().length < 8) {
          return 'Ingrese un número telefónico válido (mínimo 8 dígitos)';
        }
      }
    });

    if (tel) {
      try {
        toast.info('Generando y enviando cotización por WhatsApp...');
        const res = await enviarCotizacionWhatsApp(fila._id, { telefonoDestino: tel.trim() });
        toast.success(res.data?.message || '¡Cotización enviada con éxito!');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Error al enviar cotización por WhatsApp');
      }
    }
  };

  const cancelarCotizacionBoton = async (cotizacion) => {
    const { value: motivo, isConfirmed } = await Swal.fire({
      title: 'Cancelar Cotización',
      html: `Estás a punto de cancelar la cotización de <b>${cotizacion.cliente}</b> (#${cotizacion._id.toString().slice(-6).toUpperCase()}).<br><br><span class="text-xs text-slate-500 font-medium">Por normativa de auditoría clínica, ingrese el motivo o justificación de cancelación:</span>`,
      input: 'textarea',
      inputPlaceholder: 'Ej: El paciente decidió reagendar / Presupuesto duplicado / Error en estudios capturados...',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: '🚫 Confirmar Cancelación',
      cancelButtonText: 'Regresar',
      inputValidator: (val) => {
        if (!val || val.trim().length < 4) {
          return 'El motivo de cancelación es obligatorio para auditoría (mínimo 4 caracteres).';
        }
      }
    });

    if (isConfirmed && motivo) {
      try {
        await cancelarCotizacion(cotizacion._id, motivo.trim());
        toast.success('Cotización cancelada y asentada en auditoría correctamente');
        cargarCotizaciones();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Error al cancelar la cotización');
      }
    }
  };

  const prepararFactura = (cotizacion) => {
    setDatosParaFacturar(cotizacion);
    setIsFacturaModalOpen(true);
  };

  const handleValidarCotizacion = async (cotizacion) => {
    const confirm = await Swal.fire({
      title: '¿Validar cotización?',
      html: `Estás a punto de <b>validar y bloquear</b> la cotización de <b>${cotizacion.cliente}</b>.<br><br><span class="text-xs text-slate-500">Una vez validada, la cotización quedará <b>protegida contra cualquier modificación</b>.</span>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#4f46e5',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, validar y bloquear',
      cancelButtonText: 'Cancelar'
    });

    if (!confirm.isConfirmed) return;

    try {
      await cambiarValidacionCotizacion(cotizacion._id, true);
      toast.success('Cotización validada correctamente. Ha quedado protegida.');
      cargarCotizaciones();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al validar cotización');
    }
  };

  const handleDesvalidarCotizacion = async (cotizacion) => {
    const confirm = await Swal.fire({
      title: '¿Desbloquear cotización?',
      html: `¿Deseas regresar la cotización de <b>${cotizacion.cliente}</b> a estado <b>Borrador</b> para permitirle modificaciones autorizadas?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f59e0b',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, desbloquear',
      cancelButtonText: 'Cancelar'
    });

    if (!confirm.isConfirmed) return;

    try {
      await cambiarValidacionCotizacion(cotizacion._id, false);
      toast.info('Cotización desbloqueada a borrador.');
      cargarCotizaciones();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error al desbloquear cotización');
    }
  };

  // Filtrado por estado y rango de importe
  const cotizacionesFiltradas = useMemo(() => {
    return cotizaciones.filter(c => {
      // Estado
      const esCancelada = c.estado === 'cancelada' || c.activo === false;
      if (statusFilter === 'canceladas' && !esCancelada) return false;
      if (statusFilter === 'facturadas' && (!c.facturada || esCancelada)) return false;
      if (statusFilter === 'validadas' && (!c.validada || c.facturada || esCancelada)) return false;
      if (statusFilter === 'borrador' && (c.validada || c.facturada || esCancelada)) return false;

      // Rango de importe
      const total = Number(c.total || 0);
      if (montoFilter === 'menor1000' && total >= 1000) return false;
      if (montoFilter === '1000a5000' && (total < 1000 || total > 5000)) return false;
      if (montoFilter === 'mayor5000' && total <= 5000) return false;

      // Rango de fechas de emisión
      if (fechaInicio || fechaFin) {
        const fRaw = c.fechaEmision || c.createdAt;
        if (!fRaw) return false;
        const fObj = new Date(fRaw);
        if (isNaN(fObj.getTime())) return false;

        if (fechaInicio) {
          const dIni = new Date(fechaInicio);
          dIni.setHours(0, 0, 0, 0);
          if (fObj < dIni) return false;
        }
        if (fechaFin) {
          const dFin = new Date(fechaFin);
          dFin.setHours(23, 59, 59, 999);
          if (fObj > dFin) return false;
        }
      }

      return true;
    });
  }, [cotizaciones, statusFilter, montoFilter, fechaInicio, fechaFin]);

  const { items: sortedFilas } = useSortableData(cotizacionesFiltradas);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  const facturadasCount = useMemo(() => cotizaciones.filter(c => !!c.facturada && c.estado !== 'cancelada' && c.activo !== false).length, [cotizaciones]);
  const validadasCount = useMemo(() => cotizaciones.filter(c => !!c.validada && !c.facturada && c.estado !== 'cancelada' && c.activo !== false).length, [cotizaciones]);
  const borradoresCount = useMemo(() => cotizaciones.filter(c => !c.validada && !c.facturada && c.estado !== 'cancelada' && c.activo !== false).length, [cotizaciones]);
  const canceladasCount = useMemo(() => cotizaciones.filter(c => c.estado === 'cancelada' || c.activo === false).length, [cotizaciones]);

  return (
    <UI.Shell
      title="Cotizaciones y Presupuestos"
      subtitle="Generación, control y auditoría clínica de propuestas comerciales"
      icon={DocumentTextIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <UI.Btn
            variant="secondary"
            onClick={() => setIsClienteModalOpen(true)}
            className="text-xs font-bold"
          >
            + Cliente
          </UI.Btn>
          <UI.Btn
            variant="secondary"
            onClick={() => setIsPacienteModalOpen(true)}
            className="text-xs font-bold"
          >
            + Paciente
          </UI.Btn>
          <UI.Btn
            variant="primary"
            icon={PlusIcon}
            onClick={() => { setCotizacionSeleccionado(null); setIsModalOpen(true); }}
          >
            Nueva Cotización
          </UI.Btn>
        </div>
      }
    >
      {/* 🧭 Filtros y Métricas */}
      <UI.AnimatedBox animation="entrance" className="mb-6">
        <UI.Flex justify="between" items="center" className="flex-wrap gap-4">
          <div className="flex flex-wrap gap-2 items-center">
            {[
              { id: 'todos', label: `Todas (${cotizaciones.length})` },
              { id: 'borrador', label: `🟡 Borradores (${borradoresCount})` },
              { id: 'validadas', label: `🔵 Validadas (${validadasCount})` },
              { id: 'facturadas', label: `🟢 Facturadas (${facturadasCount})` },
              { id: 'canceladas', label: `🔴 Canceladas (${canceladasCount})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setStatusFilter(tab.id); setCurrentPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                  statusFilter === tab.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {/* Selector de Rango de Importe */}
            <div className="flex items-center gap-1.5 ml-1 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Monto:</span>
              <select
                value={montoFilter}
                onChange={(e) => { setMontoFilter(e.target.value); setCurrentPage(1); }}
                className="text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="todos">Todos los importes</option>
                <option value="menor1000">Menores a $1,000</option>
                <option value="1000a5000">$1,000 a $5,000</option>
                <option value="mayor5000">Mayores a $5,000</option>
              </select>
            </div>

            {/* Filtro Rango de Fechas */}
            <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-xl border border-slate-200 text-xs">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Fechas:</span>
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => { setFechaInicio(e.target.value); setCurrentPage(1); }}
                className="text-xs font-semibold px-1 py-0.5 border border-slate-200 rounded text-slate-700 focus:outline-none"
                title="Fecha emisión desde"
              />
              <span className="text-slate-400">-</span>
              <input
                type="date"
                value={fechaFin}
                onChange={(e) => { setFechaFin(e.target.value); setCurrentPage(1); }}
                className="text-xs font-semibold px-1 py-0.5 border border-slate-200 rounded text-slate-700 focus:outline-none"
                title="Fecha emisión hasta"
              />
              {(fechaInicio || fechaFin) && (
                <button
                  type="button"
                  onClick={() => { setFechaInicio(''); setFechaFin(''); }}
                  className="text-slate-400 hover:text-slate-600 font-bold ml-1 text-xs"
                  title="Limpiar fechas"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <UI.Flex items="center" gap={2}>
            <UI.Badge 
              variant="info" 
              text={`${sortedFilas.length} Presupuestos`} 
            />
          </UI.Flex>
        </UI.Flex>
      </UI.AnimatedBox>

      {/* 📊 Tabla de Cotizaciones */}
      <UI.AnimatedBox animation="entrance">
        <UI.Table
          tableId="tabla-cotizaciones"
          showQuickFilter={true}
          quickFilterPlaceholder="Filtrar cotizaciones en pantalla..."
          headers={["Cliente / Referencia", "Fecha Emisión", "Importe Total", "Estado", "Acciones"]}
          loading={loading}
          isEmpty={sortedFilas.length === 0}
          emptyIcon={DocumentTextIcon}
          emptyMessage="No se encontraron cotizaciones registradas"
          pagination={
            <UI.Pagination 
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          }
        >
          {currentFilas.map((fila, idx) => (
            <UI.Row key={fila._id} index={idx}>
              <UI.TD_TitleDesc 
                icon={BuildingOffice2Icon}
                title={fila.cliente}
                desc={`Folio: #${fila?._id?.toString().slice(-6).toUpperCase() || '------'}`}
              />
              <UI.Col>
                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                  <CalendarDaysIcon className="w-4 h-4 text-slate-400" />
                  <span className="font-mono font-bold">
                    {fila.fechaCotizacion ? new Date(fila.fechaCotizacion).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '---'}
                  </span>
                </div>
              </UI.Col>
              <UI.Col>
                <span className="text-sm font-black text-indigo-700 font-mono">
                  ${Number(fila.total || 0).toFixed(2)}
                </span>
              </UI.Col>
              <UI.TD_Badge 
                label={
                  fila.estado === 'cancelada' || fila.activo === false 
                    ? 'Cancelada' 
                    : fila.facturada 
                    ? 'Facturada' 
                    : (fila.validada ? 'Validada' : 'Borrador')
                }
                variant={
                  fila.estado === 'cancelada' || fila.activo === false 
                    ? 'danger' 
                    : fila.facturada 
                    ? 'success' 
                    : (fila.validada ? 'info' : 'warning')
                }
              />
              <UI.TD_Actions 
                actions={[
                  { 
                    icon: ShieldCheckIcon, 
                    onClick: () => { setCotizacionParaAuditoria(fila); setIsAuditoriaModalOpen(true); }, 
                    title: "Expediente de Auditoría Clínica e Historial de Cambios",
                    className: "text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700" 
                  },
                  { icon: DocumentMagnifyingGlassIcon, onClick: () => mostrarVistaPrevia(fila._id), title: "Vista Previa PDF" },
                  { icon: ArrowDownTrayIcon, onClick: () => handleDescargarPDF(fila), title: "Descargar PDF directo" },
                  { icon: TableCellsIcon, onClick: () => handleDescargarExcel(fila), title: "Descargar Excel (.xlsx) directo", variant: "actionSuccess" },
                  { icon: EnvelopeIcon, onClick: () => { setCotizacionParaEmail(fila); setIsEmailModalOpen(true); }, title: "Enviar por Correo" },
                  { icon: WhatsAppIcon, onClick: () => handleEnviarWhatsApp(fila), title: "Enviar PDF por WhatsApp", variant: "actionSuccess" },
                  ...(!fila.facturada && fila.estado !== 'cancelada' && fila.activo !== false ? [{ icon: BanknotesIcon, onClick: () => prepararFactura(fila), title: "Convertir a Factura SAT" }] : []),
                  ...(!fila.facturada && !fila.validada && fila.estado !== 'cancelada' && fila.activo !== false ? [
                    { icon: CheckBadgeIcon, onClick: () => handleValidarCotizacion(fila), title: "Validar Cotización (Bloquear contra cambios)", variant: "actionSuccess" }
                  ] : []),
                  ...(!fila.facturada && fila.validada && fila.estado !== 'cancelada' && fila.activo !== false ? [
                    { icon: LockClosedIcon, onClick: () => handleDesvalidarCotizacion(fila), title: "Desbloquear Cotización (Permitir edición)", variant: "actionWarning" }
                  ] : []),
                  { 
                    icon: (fila.validada || fila.facturada || fila.estado === 'cancelada' || fila.activo === false) ? EyeIcon : PencilSquareIcon, 
                    onClick: () => { setCotizacionSeleccionado(fila); setIsModalOpen(true); }, 
                    title: (fila.estado === 'cancelada' || fila.activo === false) ? "Ver Cotización (Cancelada)" : (fila.validada || fila.facturada) ? "Ver Cotización (Validada / Bloqueada)" : "Editar Cotización" 
                  },
                  ...(!fila.facturada && fila.estado !== 'cancelada' && fila.activo !== false ? [
                    { icon: TrashIcon, onClick: () => cancelarCotizacionBoton(fila), variant: "actionDanger", title: "Cancelar Cotización (Auditoría Clínica)" }
                  ] : [])
                ]}
              />
            </UI.Row>
          ))}
        </UI.Table>
      </UI.AnimatedBox>

      {/* Modales */}
      <CotizacionModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        cotizacion={cotizacionSeleccionado}
      />

      <VistaPreviaModal
        visible={vistaPreviaVisible}
        isOpen={vistaPreviaVisible}
        onClose={() => setVistaPreviaVisible(false)}
        previewUrl={previewUrl}
        pdfUrl={previewUrl}
        titulo="Cotización"
      />

      <FacturaModal
        isOpen={isFacturaModalOpen}
        onClose={() => { 
          setIsFacturaModalOpen(false); 
          setDatosParaFacturar(null);
          cargarCotizaciones(); 
        }}
        cotizacionPrellenada={datosParaFacturar}
        datosCotizacion={datosParaFacturar}
      />

      <SendEmailModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        documentId={cotizacionParaEmail?._id}
        documentType="cotizacion"
        defaultEmail={cotizacionParaEmail?.email || cotizacionParaEmail?.emailCliente || ''}
        documentFolio={cotizacionParaEmail?._id?.toString().slice(-6).toUpperCase()}
      />

      <ClienteModal
        isOpen={isClienteModalOpen}
        onClose={() => setIsClienteModalOpen(false)}
      />

      <PacienteModal
        isOpen={isPacienteModalOpen}
        onClose={() => setIsPacienteModalOpen(false)}
      />

      {/* 🛡️ Modal de Auditoría Clínica */}
      <AuditoriaCotizacionModal
        isOpen={isAuditoriaModalOpen}
        onClose={() => {
          setIsAuditoriaModalOpen(false);
          setCotizacionParaAuditoria(null);
        }}
        cotizacionId={cotizacionParaAuditoria?._id}
        cotizacionFolio={cotizacionParaAuditoria ? `#${cotizacionParaAuditoria._id?.toString().slice(-6).toUpperCase()}` : ''}
      />
    </UI.Shell>
  );
}
