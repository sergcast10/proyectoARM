import { cancelarFactura, listaFacturas, timbrarFactura, vistaPreviaPDF } from "@/api/facturas";
import ExcelIcon from '@/assets/icons/archivoExcel.svg?react';
import XmlIcon from '@/assets/icons/archivoXml.svg?react';
import FacturaModal from '@/components/FacturaModal';
import { UI } from '@/components/ui/UI';
import VistaPreviaModal from '@/components/VistaPreviaModal';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';
import {
  BoltIcon,
  DocumentArrowDownIcon,
  DocumentTextIcon,
  EyeIcon,
  NoSymbolIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';

export default function Facturas() {
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tipoArchivo, setTipoArchivo] = useState('pdf');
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

    const confirm = await Swal.fire({
      title: '🚀 EMISIÓN REAL SAT',
      text: '¿Confirmas la validez legal de todos los datos?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'EMITIR AHORA',
      confirmButtonColor: '#ef4444'
    });

    if (confirm.isConfirmed) {
      Swal.fire({ title: 'Timbrando CFDI Real...', allowOutsideClick: false, showConfirmButton: false, didOpen: () => Swal.showLoading() });
      try {
        await timbrarFactura(factura._id, { modo: 'produccion' });
        Swal.fire({ title: 'Éxito', text: 'Factura oficial emitida', icon: 'success' });
        cargarFacturas();
      } catch (error) {
        Swal.fire({ title: 'Error SAT', text: error.response?.data?.error || 'Falla técnica', icon: 'error' });
      }
    }
  };

  const handleCancelar = async (factura) => {
    const { value: motivo } = await Swal.fire({
      title: '🚫 Cancelación',
      input: 'select',
      inputOptions: MOTIVOS_SAT,
      inputPlaceholder: 'Motivo SAT',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      inputValidator: (v) => !v && 'Selecciona un motivo'
    });

    if (motivo) {
      try {
        await cancelarFactura(factura._id, { motivo });
        toast.success(`Factura cancelada: ${factura.serie}-${factura.folio}`);
        cargarFacturas();
      } catch (error) {
        toast.error('Falla al cancelar');
      }
    }
  };

  const verFactura = async (id, tipo = 'pdf') => {
    try {
      setTipoArchivo(tipo);
      const res = await vistaPreviaPDF(id, tipo);
      const blob = new Blob([res.data], { type: tipo === 'xml' ? 'application/xml' : 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));
      setShowPreviewModal(true);
    } catch (error) {
      toast.error('Error al generar vista previa');
    }
  };

  const descargarArchivo = async (id, tipo = 'pdf') => {
    try {
      const res = await vistaPreviaPDF(id, tipo);
      const url = URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `factura_${id}.${tipo === 'excel' ? 'xlsx' : tipo}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error('Falla al descargar');
    }
  };

  const { items: sortedFilas } = useSortableData(facturas);

  return (
    <UI.Shell
      title="Facturación Electrónica"
      subtitle="Emisión y gestión de comprobantes fiscales CFDI 4.0"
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
      <UI.Table
        headers={["Folio", "Cliente / RFC", "Fecha", "Total", "Estado", "Acciones"]}
        loading={loading}
        isEmpty={sortedFilas.length === 0}
        emptyIcon={DocumentArrowDownIcon}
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
              label={`${fila.serie}-${fila.folio}`} 
              variant="mono" 
            />
            <UI.TD_TitleDesc 
              title={fila.Nombre || 'SIN NOMBRE'}
              desc={`RFC: ${fila.rfc || 'S/D'}`}
            />
            <UI.Col>
              <span className="text-sm text-slate-500 font-mono">
                {fila.fechaEmision ? new Date(fila.fechaEmision).toLocaleDateString() : '---'}
              </span>
            </UI.Col>
            <UI.Col>
              <span className="text-sm font-bold text-slate-800 font-mono">
                ${(fila.totalFactura || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </UI.Col>
            <UI.TD_Badge 
              label={fila.cancelada ? 'Cancelada' : (fila.timbrada ? 'Timbrada' : 'Borrador')}
              variant={fila.cancelada ? 'danger' : (fila.timbrada ? 'success' : 'gray')}
            />
            <UI.Col className="text-right">
              <div className="flex justify-end gap-3 items-center">
                <UI.Flex gap={1} className="p-1 bg-slate-50 rounded-xl border border-slate-100">
                  <button onClick={() => verFactura(fila._id, 'pdf')} className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors" title="Ver PDF"><EyeIcon className="w-4 h-4" /></button>
                  <button onClick={() => descargarArchivo(fila._id, 'xml')} className="p-1.5 text-slate-400 hover:text-amber-500 transition-colors" title="XML"><XmlIcon className="w-4 h-4" /></button>
                  <button onClick={() => descargarArchivo(fila._id, 'excel')} className="p-1.5 text-slate-400 hover:text-emerald-500 transition-colors" title="EXCEL"><ExcelIcon className="w-4 h-4" /></button>
                </UI.Flex>

                {!fila.timbrada && !fila.cancelada && (
                  <UI.Flex gap={2}>
                    <button onClick={() => handleTimbrar(fila)} className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[9px] font-black uppercase tracking-tighter hover:bg-indigo-100 border border-indigo-100 transition-all flex items-center gap-1"><BoltIcon className="w-3 h-3" /> Sandbox</button>
                    <button onClick={() => handleTimbrarReal(fila)} className="px-3 py-1 bg-red-50 text-red-600 rounded-lg text-[9px] font-black uppercase tracking-tighter hover:bg-red-100 border border-red-100 transition-all flex items-center gap-1 animate-pulse"><BoltIcon className="w-3 h-3 fill-red-600" /> Emitir</button>
                  </UI.Flex>
                )}

                {fila.timbrada && !fila.cancelada && (
                  <UI.Btn
                    variant="actionDanger"
                    icon={NoSymbolIcon}
                    onClick={() => handleCancelar(fila)}
                    title="Cancelar"
                    size="sm"
                  />
                )}
              </div>
            </UI.Col>
          </UI.Row>
        ))}
      </UI.Table>

      <FacturaModal isOpen={isModalOpen} onClose={handleModalClose} loading={loading} />
      <VistaPreviaModal visible={showPreviewModal} onClose={() => { setShowPreviewModal(false); URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }} previewUrl={previewUrl} tipo={tipoArchivo} />
    </UI.Shell>
  );
}
