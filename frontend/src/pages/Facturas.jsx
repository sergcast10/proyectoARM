import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import {
  DocumentTextIcon,
  PlusIcon,
  DocumentArrowDownIcon,
  EnvelopeIcon,
  EyeIcon,
  NoSymbolIcon,
  BoltIcon,
  BuildingOffice2Icon,
  CalendarDaysIcon,
  CheckBadgeIcon
} from '@heroicons/react/24/outline';
import ExcelIcon from '@/assets/icons/archivoExcel.svg?react';
import XmlIcon from '@/assets/icons/archivoXml.svg?react';
import { cancelarFactura, listaFacturas, timbrarFactura, diagnosticarFactura, vistaPreviaPDF, enviarFacturaWhatsApp } from "@/api/facturas";
import FacturaModal from '@/components/FacturaModal';
import SendEmailModal from '@/components/ui/SendEmailModal';
import VistaPreviaModal from '@/components/VistaPreviaModal';
import { UI } from '@/components/ui/UI';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';

const WhatsAppIcon = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
  </svg>
);

export default function Facturas() {
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [facturaParaEmail, setFacturaParaEmail] = useState(null);
  const [tipoArchivo, setTipoArchivo] = useState('pdf');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [metodoPagoFilter, setMetodoPagoFilter] = useState('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const itemsPerPage = 8;

  const cargarFacturas = async (page = currentPage, term = searchTerm) => {
    setLoading(true);
    try {
      const res = await listaFacturas(page, itemsPerPage, 'folio', term);
      const { facturas: data, pagination } = res.data;
      setFacturas(data || []);
      setTotalPages(pagination.pages || 1);
      setCurrentPage(pagination.page || 1);
    } catch (err) {
      console.error('Error al cargar facturas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarFacturas(currentPage);
    }, 300);
    return () => clearTimeout(handler);
  }, [currentPage, searchTerm]);

  const handleModalClose = () => {
    setIsModalOpen(false);
    cargarFacturas();
  };

  const MOTIVOS_SAT = {
    '01': '01 — Comprobante emitido con errores con relación',
    '02': '02 — Comprobante emitido con errores sin relación',
    '03': '03 — No se llevó a cabo la operación',
    '04': '04 — Operación nominativa relacionada en la factura global'
  };

  const validarFacturaParaTimbrado = (factura) => {
    return [
      {
        label: "RFC del Receptor",
        status: factura.rfc && (factura.rfc.length === 12 || factura.rfc.length === 13) ? "success" : "error",
        message: !factura.rfc ? "Falta RFC" : (factura.rfc.length < 12 || factura.rfc.length > 13 ? "Largo inválido (12-13 car.)" : "Formato correcto")
      },
      {
        label: "Razón Social (Mayúsculas)",
        status: factura.Nombre && factura.Nombre === factura.Nombre.trim().toUpperCase() ? "success" : "error",
        message: !factura.Nombre ? "Falta Razón Social" : (factura.Nombre !== factura.Nombre.trim().toUpperCase() ? "Debe ser MAYÚSCULAS" : "Correcto")
      },
      {
        label: "Código Postal",
        status: factura.CodigoPostal && /^\d{5}$/.test(factura.CodigoPostal) ? "success" : "error",
        message: !factura.CodigoPostal ? "Falta C.P." : (!/^\d{5}$/.test(factura.CodigoPostal) ? "Formato inválido" : "Correcto")
      },
      {
        label: "Régimen Fiscal",
        status: factura.regimenFiscal ? "success" : "error",
        message: !factura.regimenFiscal ? "No asignado" : "Asignado"
      },
      {
        label: "Uso de CFDI",
        status: factura.usoCFDI ? "success" : "error",
        message: !factura.usoCFDI ? "No asignado" : "Asignado"
      },
      {
        label: "Conceptos",
        status: factura.totalFactura > 0 ? "success" : "error",
        message: factura.totalFactura <= 0 ? "Total debe ser > 0" : "Correcto"
      }
    ];
  };

  const mostrarChecklistValidacion = async (checklist) => {
    const hayErrores = checklist.some(item => item.status === 'error');
    const result = await Swal.fire({
      title: '🔍 Validación CFDI 4.0',
      html: `
        <div class="text-left mt-4 border rounded-xl overflow-hidden text-xs">
          <table class="w-full">
            <thead class="bg-slate-50 border-b">
              <tr>
                <th class="px-3 py-2 text-slate-500 font-bold uppercase">Punto</th>
                <th class="px-3 py-2 text-slate-500 font-bold uppercase text-center">Estado</th>
                <th class="px-3 py-2 text-slate-500 font-bold uppercase">Detalle</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${checklist.map(item => `
                <tr class="${item.status === 'error' ? 'bg-red-50/20' : ''}">
                  <td class="px-3 py-2 font-medium text-slate-700">${item.label}</td>
                  <td class="px-3 py-2 text-center">${item.status === 'success' ? '✅' : '❌'}</td>
                  <td class="px-3 py-2 text-slate-500 italic">${item.message}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: hayErrores ? 'Continuar' : 'Proceder',
      cancelButtonText: 'Corregir',
      confirmButtonColor: hayErrores ? '#f59e0b' : '#6366f1',
      width: '32rem'
    });
    return result.isConfirmed;
  };

  const ejecutarDiagnostico = async (factura) => {
    Swal.fire({
      title: 'Auditoría Pre-Vuelo',
      text: 'Analizando reglas SAT CFDI 4.0 y compatibilidad Facturapi...',
      allowOutsideClick: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading()
    });

    try {
      const res = await diagnosticarFactura(factura._id);
      const diag = res.data.diagnostico;
      const hayErrores = diag.puntosErrores > 0;

      await Swal.fire({
        title: '🔍 Diagnóstico Pre-Vuelo CFDI 4.0',
        html: `
          <div class="text-left mt-2 border rounded-xl overflow-hidden text-xs max-h-96 overflow-y-auto">
            <div class="p-3 ${hayErrores ? 'bg-amber-50 text-amber-800 border-b border-amber-200' : 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'} font-bold">
              ${hayErrores ? '⚠️ Observaciones detectadas' : '✅ 100% Listo para Producción (Sin inconsistencias)'}
              <div class="text-[10px] font-normal mt-0.5">${diag.puntosAprobados} de ${diag.totalPuntos} puntos aprobados</div>
            </div>
            <table class="w-full">
              <thead class="bg-slate-50 border-b">
                <tr>
                  <th class="px-3 py-2 text-slate-500 font-bold uppercase text-left">Módulo / Punto</th>
                  <th class="px-3 py-2 text-slate-500 font-bold uppercase text-center">Estado</th>
                  <th class="px-3 py-2 text-slate-500 font-bold uppercase text-left">Detalle</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${diag.checklist.map(item => `
                  <tr class="${item.status === 'error' ? 'bg-red-50/30' : (item.status === 'warning' ? 'bg-amber-50/20' : '')}">
                    <td class="px-3 py-2 font-medium text-slate-700">
                      <span class="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-bold mr-1">${item.modulo}</span>
                      ${item.item}
                    </td>
                    <td class="px-3 py-2 text-center text-sm">${item.status === 'success' ? '✅' : (item.status === 'warning' ? '⚠️' : '❌')}</td>
                    <td class="px-3 py-2 text-slate-600 italic">${item.mensaje}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `,
        confirmButtonText: 'Entendido',
        confirmButtonColor: hayErrores ? '#f59e0b' : '#10b981',
        width: '38rem'
      });
    } catch (error) {
      console.error('Error al diagnosticar factura:', error);
      Swal.fire({
        title: 'Error de Diagnóstico',
        text: error.response?.data?.message || 'No se pudo completar el diagnóstico',
        icon: 'error'
      });
    }
  };

  const handleTimbrar = async (factura) => {
    const checklist = validarFacturaParaTimbrado(factura);
    if (!(await mostrarChecklistValidacion(checklist))) return;

    Swal.fire({
      title: '🧪 Timbrado Sandbox',
      text: `Factura ${factura.serie}-${factura.folio}. Simulación técnica.`,
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Iniciar Simulación',
      confirmButtonColor: '#6366f1'
    }).then(async (result) => {
      if (result.isConfirmed) {
        Swal.fire({ title: 'Certificando...', allowOutsideClick: false, showConfirmButton: false, didOpen: () => Swal.showLoading() });
        try {
          await timbrarFactura(factura._id, { modo: 'simulacion' });
          Swal.fire({ title: 'Completado', text: 'Simulación exitosa', icon: 'success' });
          cargarFacturas();
        } catch (error) {
          Swal.fire({ title: 'Error', text: error.response?.data?.error || 'Falla en servidor', icon: 'error' });
        }
      }
    });
  };

  const handleTimbrarReal = async (factura) => {
    const checklist = validarFacturaParaTimbrado(factura);
    if (!(await mostrarChecklistValidacion(checklist))) return;

    Swal.fire({
      title: '⚠️ Timbrado Fiscal SAT',
      text: `Se enviará la factura ${factura.serie}-${factura.folio} al SAT. Acción legal vinculante.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Timbrar ante SAT',
      confirmButtonColor: '#ef4444'
    }).then(async (result) => {
      if (result.isConfirmed) {
        Swal.fire({ title: 'Timbrando ante el SAT...', allowOutsideClick: false, showConfirmButton: false, didOpen: () => Swal.showLoading() });
        try {
          await timbrarFactura(factura._id, { modo: 'produccion' });
          Swal.fire({ title: '¡Factura Timbrada!', text: 'El comprobante fiscal ha sido certificado ante el SAT.', icon: 'success' });
          cargarFacturas();
        } catch (error) {
          Swal.fire({ title: 'Error SAT', text: error.response?.data?.error || 'Falla al timbrar', icon: 'error' });
        }
      }
    });
  };

  const handleCancelar = (factura) => {
    Swal.fire({
      title: 'Cancelar CFDI ante el SAT',
      html: `
        <div class="text-left space-y-3 mt-2 text-xs">
          <p class="text-slate-600">Factura: <strong>${factura.serie}-${factura.folio}</strong></p>
          <label class="block font-bold text-slate-700">Motivo de Cancelación (Catálogo SAT):</label>
          <select id="swal-motivo" class="w-full p-2.5 border rounded-xl bg-white text-xs">
            ${Object.entries(MOTIVOS_SAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}
          </select>
          <div id="swal-folio-sustitucion-container" style="display:none;" class="space-y-1">
            <label class="block font-bold text-slate-700">Folio Fiscal de Sustitución (UUID):</label>
            <input id="swal-folio-sustitucion" placeholder="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX" class="w-full p-2.5 border rounded-xl font-mono text-xs uppercase" />
          </div>
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Confirmar Cancelación',
      confirmButtonColor: '#ef4444',
      didOpen: () => {
        const select = document.getElementById('swal-motivo');
        const cont = document.getElementById('swal-folio-sustitucion-container');
        select.addEventListener('change', () => {
          cont.style.display = select.value === '01' ? 'block' : 'none';
        });
      },
      preConfirm: () => {
        const motivo = document.getElementById('swal-motivo').value;
        const folioSustitucion = document.getElementById('swal-folio-sustitucion')?.value?.trim();
        if (motivo === '01' && !folioSustitucion) {
          Swal.showValidationMessage('El motivo 01 requiere el Folio Fiscal de Sustitución');
          return false;
        }
        return { motivo, folioSustitucion };
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await cancelarFactura(factura._id, result.value);
          toast.success('Solicitud de cancelación procesada');
          cargarFacturas();
        } catch (error) {
          toast.error(error.response?.data?.error || 'Error al cancelar la factura');
        }
      }
    });
  };

  const verFactura = async (id, tipo = 'pdf') => {
    try {
      const res = await vistaPreviaPDF(id);
      const blobUrl = URL.createObjectURL(res.data);
      setPreviewUrl(blobUrl);
      setTipoArchivo(tipo);
      setShowPreviewModal(true);
    } catch (error) {
      toast.error('Error al generar la vista previa');
    }
  };

  const descargarArchivo = async (id, tipo) => {
    try {
      const res = await vistaPreviaPDF(id);
      const blobUrl = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `Factura_${id}.${tipo === 'excel' ? 'xlsx' : tipo}`;
      a.click();
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      toast.error(`Error al descargar ${tipo.toUpperCase()}`);
    }
  };

  const handleEnviarWhatsApp = async (fila) => {
    const defaultTel = fila.telefono || fila.telefonoReceptor || '';
    const folio = `${fila.serie || 'F'}-${fila.folio || '001'}`;
    const { value: tel } = await Swal.fire({
      title: 'Enviar Factura por WhatsApp',
      html: `
        <div class="text-left text-sm text-slate-600 space-y-2">
          <p>Se enviará el PDF oficial de la factura <b>${folio}</b> al WhatsApp del receptor.</p>
          <label class="block font-bold text-xs text-slate-700 mt-2">Número de WhatsApp (10 dígitos o con lada internacional):</label>
        </div>
      `,
      input: 'text',
      inputValue: defaultTel,
      inputPlaceholder: 'Ej: 5219999999999 o 9999999999',
      showCancelButton: true,
      confirmButtonText: '📤 Enviar Factura',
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
        toast.info('Generando y enviando factura por WhatsApp...');
        const res = await enviarFacturaWhatsApp(fila._id, { telefonoDestino: tel.trim() });
        toast.success(res.data?.message || '¡Factura enviada con éxito!');
      } catch (err) {
        toast.error(err.response?.data?.message || 'Error al enviar factura por WhatsApp');
      }
    }
  };

  // Filtrado por estado y método de pago
  const facturasFiltradas = useMemo(() => {
    return facturas.filter(f => {
      // Estado
      if (statusFilter === 'timbradas' && (!f.timbrada || f.cancelada)) return false;
      if (statusFilter === 'borradores' && (f.timbrada || f.cancelada)) return false;
      if (statusFilter === 'canceladas' && !f.cancelada) return false;

      // Método de Pago
      if (metodoPagoFilter === 'pue' && (f.metodoPago || '').toUpperCase() !== 'PUE') return false;
      if (metodoPagoFilter === 'ppd' && (f.metodoPago || '').toUpperCase() !== 'PPD') return false;

      return true;
    });
  }, [facturas, statusFilter, metodoPagoFilter]);

  const { items: sortedFilas } = useSortableData(facturasFiltradas);

  const timbradasCount = useMemo(() => facturas.filter(f => !!f.timbrada && !f.cancelada).length, [facturas]);
  const totalFacturado = useMemo(() => facturas.reduce((sum, f) => sum + (f.cancelada ? 0 : Number(f.totalFactura || 0)), 0), [facturas]);

  return (
    <UI.Shell
      title="Facturación Electrónica"
      subtitle="Emisión, timbrado y gestión de comprobantes fiscales digitales por internet (CFDI 4.0)"
      icon={DocumentTextIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <UI.Btn
          variant="primary"
          icon={PlusIcon}
          onClick={() => setIsModalOpen(true)}
        >
          Nueva Factura
        </UI.Btn>
      }
    >
      {/* 🧭 Filtros y Métricas */}
      <UI.AnimatedBox animation="entrance" className="mb-6">
        <UI.Flex justify="between" items="center" className="flex-wrap gap-4">
          <div className="flex flex-wrap gap-2 items-center">
            {[
              { id: 'todos', label: `Todas (${facturas.length})` },
              { id: 'timbradas', label: `🔒 Timbradas SAT (${timbradasCount})` },
              { id: 'borradores', label: `🟡 Borradores` },
              { id: 'canceladas', label: `🔴 Canceladas` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                  statusFilter === tab.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {/* Selector de Método de Pago */}
            <div className="flex items-center gap-1.5 ml-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Método:</span>
              <select
                value={metodoPagoFilter}
                onChange={(e) => setMetodoPagoFilter(e.target.value)}
                className="text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="todos">Todos los métodos</option>
                <option value="pue">PUE - Una sola exhibición</option>
                <option value="ppd">PPD - Parcialidades o diferido</option>
              </select>
            </div>
          </div>

          <UI.Flex items="center" gap={2}>
            <UI.Badge 
              variant="info" 
              text={`Total emitido: $${totalFacturado.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`} 
            />
          </UI.Flex>
        </UI.Flex>
      </UI.AnimatedBox>

      {/* 📊 Tabla de Facturas */}
      <UI.AnimatedBox animation="entrance">
        <UI.Table
          tableId="tabla-facturas"
          showQuickFilter={true}
          quickFilterPlaceholder="Filtrar facturas en pantalla..."
          headers={["Folio Fiscal", "Cliente / RFC Receptor", "Fecha Emisión", "Total CFDI", "Estado SAT", "Acciones"]}
          loading={loading}
          isEmpty={sortedFilas.length === 0}
          emptyIcon={DocumentArrowDownIcon}
          emptyMessage="No se encontraron comprobantes fiscales emitidos"
          pagination={
            <UI.Pagination 
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          }
        >
          {sortedFilas.map((fila, idx) => (
            <UI.Row key={fila._id} index={idx}>
              <UI.TD_Badge 
                label={`${fila.serie || 'F'}-${fila.folio || '001'}`} 
                variant="mono" 
              />
              <UI.TD_TitleDesc 
                icon={BuildingOffice2Icon}
                title={fila.Nombre || 'CLIENTE MOSTRADOR'}
                desc={`RFC: ${fila.rfc || 'XAXX010101000'}`}
              />
              <UI.Col>
                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                  <CalendarDaysIcon className="w-4 h-4 text-slate-400" />
                  <span className="font-mono font-bold">
                    {fila.fechaEmision ? new Date(fila.fechaEmision).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '---'}
                  </span>
                </div>
              </UI.Col>
              <UI.Col>
                <span className="text-sm font-black text-slate-900 font-mono">
                  ${(fila.totalFactura || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </span>
              </UI.Col>
              <UI.TD_Badge 
                label={fila.cancelada ? 'Cancelada' : (fila.timbrada ? 'Timbrada SAT' : 'Borrador')}
                variant={fila.cancelada ? 'danger' : (fila.timbrada ? 'success' : 'gray')}
              />
              <UI.Col className="text-right">
                <div className="flex justify-end gap-2 items-center">
                  <div className="flex gap-1 p-1 bg-slate-50 rounded-xl border border-slate-200">
                    <button onClick={() => verFactura(fila._id, 'pdf')} className="p-1.5 text-slate-500 hover:text-indigo-600 transition-colors" title="Ver PDF"><EyeIcon className="w-4 h-4" /></button>
                    <button onClick={() => descargarArchivo(fila._id, 'xml')} className="p-1.5 text-slate-500 hover:text-amber-500 transition-colors" title="XML"><XmlIcon className="w-4 h-4" /></button>
                    <button onClick={() => descargarArchivo(fila._id, 'excel')} className="p-1.5 text-slate-500 hover:text-emerald-500 transition-colors" title="EXCEL"><ExcelIcon className="w-4 h-4" /></button>
                    <button onClick={() => { setFacturaParaEmail(fila); setIsEmailModalOpen(true); }} className="p-1.5 text-slate-500 hover:text-indigo-600 transition-colors" title="Enviar por Correo"><EnvelopeIcon className="w-4 h-4" /></button>
                    <button onClick={() => handleEnviarWhatsApp(fila)} className="p-1.5 text-slate-500 hover:text-emerald-600 transition-colors" title="Enviar por WhatsApp"><WhatsAppIcon className="w-4 h-4 text-emerald-600" /></button>
                  </div>

                  {!fila.timbrada && !fila.cancelada && (
                    <div className="flex gap-1.5">
                      <button onClick={() => ejecutarDiagnostico(fila)} className="px-2 py-1 bg-amber-50 text-amber-700 rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-amber-100 border border-amber-200 transition-all flex items-center gap-1" title="Auditoría Fiscal Pre-Vuelo"><CheckBadgeIcon className="w-3 h-3 text-amber-600" /> Diagnóstico</button>
                      <button onClick={() => handleTimbrar(fila)} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-indigo-100 border border-indigo-200 transition-all flex items-center gap-1"><BoltIcon className="w-3 h-3" /> Sandbox</button>
                      <button onClick={() => handleTimbrarReal(fila)} className="px-2.5 py-1 bg-red-600 text-white rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-red-700 shadow-md shadow-red-200 transition-all flex items-center gap-1 animate-pulse"><BoltIcon className="w-3 h-3 fill-white" /> Emitir SAT</button>
                    </div>
                  )}

                  {fila.timbrada && !fila.cancelada && (
                    <UI.Btn
                      variant="actionDanger"
                      icon={NoSymbolIcon}
                      onClick={() => handleCancelar(fila)}
                      title="Cancelar ante el SAT"
                      size="sm"
                    />
                  )}
                </div>
              </UI.Col>
            </UI.Row>
          ))}
        </UI.Table>
      </UI.AnimatedBox>

      <FacturaModal isOpen={isModalOpen} onClose={handleModalClose} loading={loading} />
      <VistaPreviaModal visible={showPreviewModal} onClose={() => { setShowPreviewModal(false); URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }} previewUrl={previewUrl} tipo={tipoArchivo} />
      
      <SendEmailModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        documentId={facturaParaEmail?._id}
        documentType="factura"
        defaultEmail={facturaParaEmail?.emailCliente || facturaParaEmail?.cliente?.email || ''}
        documentFolio={`${facturaParaEmail?.serie || 'F'}-${facturaParaEmail?.folio || '0'}`}
      />
    </UI.Shell>
  );
}
