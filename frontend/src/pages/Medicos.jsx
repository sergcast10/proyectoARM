import React, { useEffect, useMemo, useState, useRef } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { 
  AcademicCapIcon, 
  PencilSquareIcon, 
  TrashIcon, 
  PlusIcon, 
  ShieldCheckIcon, 
  EnvelopeIcon, 
  PhoneIcon, 
  CheckBadgeIcon,
  QrCodeIcon,
  IdentificationIcon,
  UserGroupIcon,
  ArrowDownTrayIcon,
  ArrowUpTrayIcon
} from '@heroicons/react/24/outline';
import { eliminarMedico, listarMedicos, exportarMedicosExcel } from '@/api/medicos';
import { extraerDatosINE, consultarCurpOficial } from '@/api/paciente';
import MedicoModal from '@/components/MedicoModal';
import EFirmaModal from '@/components/ui/EFirmaModal';
import QRScannerModal from '@/components/ui/QRScannerModal';
import LoteMedicosModal from '@/components/ui/LoteMedicosModal';
import ImportModal from '@/components/ui/ImportModal';
import { UI } from '@/components/ui/UI';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';

export default function Medicos() {
  const [medicos, setMedicos] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEFirmaModalOpen, setIsEFirmaModalOpen] = useState(false);
  const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
  const [isLoteMedicosModalOpen, setIsLoteMedicosModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [escaneandoINE, setEscaneandoINE] = useState(false);
  const [medicoSeleccionado, setMedicoSeleccionado] = useState(null);
  const [firmaFilter, setFirmaFilter] = useState('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const ineInputRef = useRef(null);

  const handleExportarExcel = async () => {
    setExporting(true);
    try {
      const response = await exportarMedicosExcel('nombre', searchTerm);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `directorio_medicos_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Directorio de médicos exportado con éxito');
    } catch (error) {
      console.error('Error al exportar médicos:', error);
      toast.error('Error al exportar médicos a Excel');
    } finally {
      setExporting(false);
    }
  };

  const cargarMedicos = async (term = searchTerm) => {
    setLoading(true);
    try {
      const res = await listarMedicos('nombre', term);
      setMedicos(res.data || []);
    } catch (err) {
      console.error('Error al cargar médicos:', err);
      toast.error("Error al conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      cargarMedicos();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const handleModalClose = () => {
    setIsModalOpen(false);
    setMedicoSeleccionado(null);
    cargarMedicos(); 
  };

  const handleQRScanSuccess = async (datos) => {
    let datosCompletos = {
      nombre: datos.nombre || '',
      apellidoPaterno: datos.apellidoPaterno || '',
      apellidoMaterno: datos.apellidoMaterno || '',
      curp: (datos.curp || '').trim().toUpperCase(),
      rfc: (datos.curp ? datos.curp.substring(0, 10) : ''),
      especialidad: datos.especialidad || 'Medicina General',
      cedulaProfesional: datos.cedulaProfesional || '',
      telefono: datos.telefono || '',
      email: datos.email || '',
      direccionConsultorio: datos.direccion || ''
    };

    const curp = datosCompletos.curp;
    if (curp && curp.length === 18 && (!datosCompletos.nombre || !datosCompletos.apellidoPaterno)) {
      const toastId = toast.loading('🏛️ Obteniendo Nombres oficiales desde RENAPO...');
      try {
        const resRenapo = await consultarCurpOficial(curp);
        toast.dismiss(toastId);
        if (resRenapo.data?.success && resRenapo.data?.data) {
          datosCompletos = { ...datosCompletos, ...resRenapo.data.data };
          toast.success('✅ Datos oficiales de RENAPO aplicados');
        }
      } catch (err) {
        toast.dismiss(toastId);
      }
    }

    setMedicoSeleccionado(datosCompletos);
    setIsModalOpen(true);
  };

  const handleSubirINE = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEscaneandoINE(true);
    const toastId = toast.loading("🤖 Escaneando credencial / cédula del médico...");

    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const base64 = ev.target.result.split(',')[1];
          const res = await extraerDatosINE(base64, file.type || 'image/jpeg');
          toast.dismiss(toastId);

          if (res.data?.success && res.data?.data) {
            const datos = res.data.data;
            handleQRScanSuccess(datos);
            toast.success("✅ Formulario del médico autocompletado");
          } else {
            toast.error("No se pudieron extraer datos legibles");
          }
        } catch (err) {
          toast.dismiss(toastId);
          toast.error(err.response?.data?.error || "Error al procesar la imagen");
        } finally {
          setEscaneandoINE(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      toast.dismiss(toastId);
      toast.error("Error al leer el archivo");
      setEscaneandoINE(false);
    }
    e.target.value = '';
  };

  const eliminarMedicoBoton = async (medico) => {
    const result = await Swal.fire({
      title: '¿Eliminar médico?',
      text: `Estás a punto de eliminar a ${medico.nombre} ${medico.apellidoPaterno || ''}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await eliminarMedico(medico._id);
        toast.success('Médico eliminado correctamente');
        cargarMedicos();
      } catch (error) {
        toast.error('Error al eliminar médico');
      }
    }
  };

  // Filtrado por estado de firma
  const medicosFiltrados = useMemo(() => {
    if (firmaFilter === 'con-firma') return medicos.filter(m => !!m.eFirmaVinculada);
    if (firmaFilter === 'sin-firma') return medicos.filter(m => !m.eFirmaVinculada);
    return medicos;
  }, [medicos, firmaFilter]);

  const { items: sortedFilas } = useSortableData(medicosFiltrados);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  const conFirmaCount = useMemo(() => medicos.filter(m => !!m.eFirmaVinculada).length, [medicos]);

  return (
    <UI.Shell
      title="Directorio Médico"
      subtitle="Administración del equipo de especialistas y vinculación de firma electrónica SAT"
      icon={AcademicCapIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex flex-wrap gap-2.5 items-center">
          <input
            type="file"
            ref={ineInputRef}
            accept="image/*"
            className="hidden"
            onChange={handleSubirINE}
          />
          <UI.Btn
            variant="secondary"
            icon={ArrowDownTrayIcon}
            onClick={handleExportarExcel}
            disabled={exporting || medicos.length === 0}
          >
            {exporting ? 'Exportando...' : 'Exportar Excel'}
          </UI.Btn>
          <UI.Btn
            variant="secondary"
            icon={ArrowUpTrayIcon}
            onClick={() => setIsImportModalOpen(true)}
          >
            Importar Excel
          </UI.Btn>
          <UI.Btn
            variant="secondary"
            icon={QrCodeIcon}
            onClick={() => setIsQRScannerOpen(true)}
            className="border-cyan-500/40 text-cyan-600 hover:bg-cyan-50 hover:border-cyan-500 shadow-sm"
          >
            📷 Escanear INE / QR
          </UI.Btn>
          <UI.Btn
            variant="secondary"
            icon={IdentificationIcon}
            onClick={() => ineInputRef.current?.click()}
            disabled={escaneandoINE}
            className="border-emerald-500/40 text-emerald-600 hover:bg-emerald-50 hover:border-emerald-500 shadow-sm"
          >
            {escaneandoINE ? '🤖 Leyendo...' : '🪪 Subir Foto INE/Cédula'}
          </UI.Btn>
          <UI.Btn
            variant="secondary"
            onClick={() => setIsLoteMedicosModalOpen(true)}
            className="border-indigo-500/40 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-500 shadow-sm font-black"
          >
            📑 Lote Fotos Médicos (Masivo)
          </UI.Btn>
          <UI.Btn
            variant="primary"
            icon={PlusIcon}
            onClick={() => { setMedicoSeleccionado(null); setIsModalOpen(true); }}
          >
            Nuevo Médico
          </UI.Btn>
        </div>
      }
    >
      {/* 🧭 Filtros Rápidos y Métricas */}
      <UI.AnimatedBox animation="entrance" className="mb-6">
        <UI.Flex justify="between" items="center" className="flex-wrap gap-4">
          <div className="flex gap-2">
            {[
              { id: 'todos', label: `Todos (${medicos.length})` },
              { id: 'con-firma', label: `🔒 e.Firma SAT (${conFirmaCount})` },
              { id: 'sin-firma', label: `⚠️ Pendientes (${medicos.length - conFirmaCount})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setFirmaFilter(tab.id); setCurrentPage(1); }}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${
                  firmaFilter === tab.id
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <UI.Flex items="center" gap={2}>
            <UI.Badge 
              variant="info" 
              text={`${sortedFilas.length} Especialistas`} 
            />
          </UI.Flex>
        </UI.Flex>
      </UI.AnimatedBox>

      {/* 📊 Tabla de Médicos */}
      <UI.AnimatedBox animation="entrance">
        <UI.Table
          tableId="tabla-medicos"
          showQuickFilter={true}
          quickFilterPlaceholder="Filtrar médicos en pantalla..."
          headers={["Médico / Especialidad", "Email / Teléfono", "e.Firma SAT", "Acciones"]}
          loading={loading}
          isEmpty={sortedFilas.length === 0}
          emptyIcon={AcademicCapIcon}
          emptyMessage="No se encontraron especialistas médicos"
          pagination={
            <UI.Pagination 
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          }
        >
          {currentFilas.map((fila, idx) => (
            <UI.Row key={fila?._id ? `${fila._id}-${idx}` : idx} index={idx}>
              <UI.TD_TitleDesc 
                icon={AcademicCapIcon}
                title={`Dr(a). ${fila.nombre} ${fila.apellidoPaterno || ''}`}
                desc={fila.especialidad ? `${fila.especialidad} ${fila.cedulaProfesional ? `• Céd. ${fila.cedulaProfesional}` : ''}` : 'Médico General'}
              />
              <UI.Col>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <EnvelopeIcon className="w-3.5 h-3.5 text-indigo-400" />
                    {fila.email || 'Sin correo'}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 font-bold flex items-center gap-1.5">
                    <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
                    {fila.telefono || 'Sin teléfono'}
                  </span>
                </div>
              </UI.Col>
              <UI.TD_Badge 
                label={fila.eFirmaVinculada ? '🔒 SAT Vinculada' : '⚠️ Pendiente e.firma'} 
                variant={fila.eFirmaVinculada ? 'success' : 'warning'} 
              />
              <UI.TD_Actions 
                actions={[
                  { icon: ShieldCheckIcon, onClick: () => { setMedicoSeleccionado(fila); setIsEFirmaModalOpen(true); }, title: "Vincular e.firma (SAT)" },
                  { icon: PencilSquareIcon, onClick: () => { setMedicoSeleccionado(fila); setIsModalOpen(true); }, title: "Editar" },
                  { icon: TrashIcon, onClick: () => eliminarMedicoBoton(fila), variant: "actionDanger", title: "Eliminar" }
                ]}
              />
            </UI.Row>
          ))}
        </UI.Table>
      </UI.AnimatedBox>

      <MedicoModal 
        isOpen={isModalOpen} 
        onClose={handleModalClose} 
        medico={medicoSeleccionado}
      />

      <EFirmaModal
        isOpen={isEFirmaModalOpen}
        onClose={() => { setIsEFirmaModalOpen(false); cargarMedicos(); }}
        medicoId={medicoSeleccionado?._id}
        medicoNombre={medicoSeleccionado?.nombre}
      />

      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        onScanSuccess={handleQRScanSuccess}
      />

      <LoteMedicosModal
        isOpen={isLoteMedicosModalOpen}
        onClose={() => setIsLoteMedicosModalOpen(false)}
        onImportSuccess={cargarMedicos}
      />

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        type="medicos"
        onImportSuccess={cargarMedicos}
      />
    </UI.Shell>
  );
}
