import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { 
  PlusIcon,
  DocumentArrowDownIcon,
  EyeIcon,
  CodeBracketIcon,
  DocumentTextIcon,
  CalendarDaysIcon,
  UserIcon,
  SparklesIcon,
  DocumentCheckIcon,
  FunnelIcon,
  XMarkIcon,
  MagnifyingGlassIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { listarRecetas, descargarRecetaPDF, exportarRecetaFHIR, enviarRecetaWhatsApp } from '@/api/recetas';
import RecetaModal from '@/components/RecetaModal';
import RecetaViewModal from '@/components/RecetaViewModal';
import DispensacionModal from '@/components/DispensacionModal';
import { UIClasses } from '@/styles/UIClasses';
import { UI } from '@/components/ui/UI';

export default function Recetas() {
  const [recetas, setRecetas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [selectedReceta, setSelectedReceta] = useState(null);
  const [isDispensarOpen, setIsDispensarOpen] = useState(false);
  const [recetaParaDispensar, setRecetaParaDispensar] = useState(null);

  // 🔍 Filtros de Búsqueda y Personalizados
  const [filtro, setFiltro] = useState('');
  const [filtroPaciente, setFiltroPaciente] = useState('todos');
  const [filtroDiagnostico, setFiltroDiagnostico] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos'); // 'todos' | 'pendiente' | 'parcial' | 'surtida'
  const [filtroMedico, setFiltroMedico] = useState('todos');
  const [filtroPeriodo, setFiltroPeriodo] = useState('todos'); // 'todos' | 'hoy' | 'semana' | 'mes' | 'personalizado'
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [mostrarFiltrosAvanzados, setMostrarFiltrosAvanzados] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const fetchRecetas = async () => {
    setLoading(true);
    try {
      const res = await listarRecetas();
      setRecetas(res.data?.data || []);
    } catch (error) {
      toast.error("Error al cargar el historial de recetas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecetas();
  }, []);

  const handlePreview = (receta) => {
    setSelectedReceta(receta);
    setIsPreviewOpen(true);
  };

  const handleAbrirDispensar = (receta) => {
    setRecetaParaDispensar(receta);
    setIsDispensarOpen(true);
  };

  const handleExportFHIR = async (id) => {
    try {
      const res = await exportarRecetaFHIR(id);
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(res.data.data, null, 2));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `receta-fhir-${id}.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
      Swal.fire('Éxito', 'Recurso FHIR R4 generado correctamente', 'success');
    } catch (error) {
      Swal.fire('Error', 'No se pudo exportar a FHIR', 'error');
    }
  };

  const handleDownloadPDF = async (id) => {
    try {
      const res = await descargarRecetaPDF(id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `receta-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Descargando PDF de receta...");
    } catch (error) {
      toast.error("No se pudo descargar el PDF");
    }
  };

  // 📱 Enviar Receta Médica en PDF con QR por WhatsApp
  const handleEnviarWhatsApp = async (receta) => {
    const telDefault = receta.paciente?.telefono || '';
    const folio = receta.hashValidacion 
      ? `RX-${receta.hashValidacion.substring(0, 8).toUpperCase()}` 
      : `#${receta._id.substring(receta._id.length - 6).toUpperCase()}`;
    const nombrePac = `${receta.paciente?.nombre || 'Paciente'} ${receta.paciente?.apellidoPaterno || receta.paciente?.apellido || ''}`.trim();

    const { value: tel } = await Swal.fire({
      title: 'Enviar Receta por WhatsApp',
      html: `
        <div class="text-left text-xs text-slate-600 space-y-2">
          <p>Se enviará el <b>PDF Oficial con Código QR de Verificación</b> de la receta <b>${folio}</b> al paciente <b>${nombrePac}</b>.</p>
          <label class="block font-bold text-slate-700 mt-2">Número de WhatsApp (10 dígitos o con lada internacional):</label>
        </div>
      `,
      input: 'text',
      inputValue: telDefault,
      inputPlaceholder: 'Ej: 5219999999999 o 9999999999',
      showCancelButton: true,
      confirmButtonText: '📤 Enviar por WhatsApp',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#10B981',
      inputValidator: (val) => {
        if (!val || val.trim().length < 8) {
          return 'Ingresa un número telefónico válido (mínimo 8 dígitos)';
        }
      }
    });

    if (tel) {
      try {
        toast.info('Generando PDF y enviando receta por WhatsApp...');
        const res = await enviarRecetaWhatsApp(receta._id, tel.trim());
        if (res.data?.envioDirecto) {
          Swal.fire({
            icon: 'success',
            title: '¡Receta Enviada con Éxito!',
            text: `El PDF oficial y los accesos de validación fueron entregados al WhatsApp de ${nombrePac}.`
          });
        } else if (res.data?.directWhatsappUrl) {
          const abriOpc = await Swal.fire({
            icon: 'info',
            title: 'Enlace de WhatsApp Listo',
            text: 'El servicio directo de WhatsApp no está conectado en este momento. ¿Deseas abrir WhatsApp Web con el mensaje pre-cargado para compartir la receta?',
            showCancelButton: true,
            confirmButtonText: 'Abrir WhatsApp Web',
            cancelButtonText: 'Cerrar',
            confirmButtonColor: '#10B981'
          });
          if (abriOpc.isConfirmed) {
            window.open(res.data.directWhatsappUrl, '_blank');
          }
        } else {
          toast.success(res.data?.mensaje || 'Receta procesada con éxito');
        }
      } catch (err) {
        console.error(err);
        toast.error(err.response?.data?.message || 'Error al enviar la receta por WhatsApp');
      }
    }
  };

  // Lista única de médicos encontrados en las recetas para el filtro personalizado
  const listaMedicos = useMemo(() => {
    const medicosMap = new Map();
    recetas.forEach(r => {
      if (r.medico) {
        const id = r.medico._id ? r.medico._id.toString() : (typeof r.medico === 'string' ? r.medico : null);
        const nombreCompleto = [
          r.medico.nombre || '',
          r.medico.apellidoPaterno || r.medico.apellido || '',
          r.medico.apellidoMaterno || ''
        ].filter(Boolean).join(' ') || (typeof r.medico === 'string' ? r.medico : 'Médico General');
        if (id && !medicosMap.has(id)) {
          medicosMap.set(id, nombreCompleto);
        } else if (!id && nombreCompleto && !medicosMap.has(nombreCompleto)) {
          medicosMap.set(nombreCompleto, nombreCompleto);
        }
      }
    });
    return Array.from(medicosMap.entries()).map(([id, nombre]) => ({ id, nombre }));
  }, [recetas]);

  // Lista única de pacientes encontrados en las recetas para el filtro personalizado
  const listaPacientes = useMemo(() => {
    const map = new Map();
    recetas.forEach(r => {
      const p = r.paciente;
      if (p) {
        const id = p._id ? p._id.toString() : (typeof p === 'string' ? p : null);
        const nombre = [
          p.nombre,
          p.apellidoPaterno || p.apellido,
          p.apellidoMaterno
        ].filter(Boolean).join(' ') || (typeof p === 'string' ? p : 'Paciente');
        if (id && !map.has(id)) {
          map.set(id, nombre);
        } else if (!id && nombre && !map.has(nombre)) {
          map.set(nombre, nombre);
        }
      }
    });
    return Array.from(map.entries())
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [recetas]);

  // Lista única de diagnósticos encontrados en las recetas
  const listaDiagnosticos = useMemo(() => {
    const map = new Map();
    recetas.forEach(r => {
      if (r.diagnostico && typeof r.diagnostico === 'string') {
        const d = r.diagnostico.trim();
        if (d) {
          const count = map.get(d) || 0;
          map.set(d, count + 1);
        }
      }
    });
    return Array.from(map.entries())
      .map(([diag, count]) => ({ diag, count }))
      .sort((a, b) => b.count - a.count);
  }, [recetas]);

  // Contadores para métricas y filtros rápidos
  const conteos = useMemo(() => {
    let pendientes = 0;
    let parciales = 0;
    let surtidas = 0;
    recetas.forEach(r => {
      const st = (r.estadoDispensacion || 'pendiente').toLowerCase();
      if (st === 'surtida') surtidas++;
      else if (st === 'parcial') parciales++;
      else pendientes++;
    });
    return { total: recetas.length, pendientes, parciales, surtidas };
  }, [recetas]);

  // Función de normalización para búsqueda insensible a mayúsculas y acentos (Sergio vs sergio)
  const normalizar = (txt) => {
    if (!txt) return '';
    return String(txt)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  };

  // 🔍 Filtro compuesto inteligente
  const recetasFiltradas = useMemo(() => {
    const rawQuery = filtro.trim();
    const query = normalizar(rawQuery);
    const queryTokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    return recetas.filter(r => {
      // 1. Filtro de búsqueda textual multi-término (Paciente, Diagnóstico, Folio, Médico, Medicamentos)
      if (queryTokens.length > 0) {
        const nombrePaciente = normalizar([
          r.paciente?.nombre,
          r.paciente?.apellidoPaterno,
          r.paciente?.apellido,
          r.paciente?.apellidoMaterno,
          typeof r.paciente === 'string' ? r.paciente : ''
        ].filter(Boolean).join(' '));

        const telefonoPaciente = normalizar(r.paciente?.telefono);
        const curpPaciente = normalizar(r.paciente?.curp);
        const emailPaciente = normalizar(r.paciente?.email);

        const folio = normalizar(`rx-${r.hashValidacion || ''} ${r.hashValidacion || ''} ${r._id || ''}`);

        const nombreMedico = normalizar([
          r.medico?.nombre,
          r.medico?.apellidoPaterno,
          r.medico?.apellido,
          r.medico?.apellidoMaterno,
          r.medico?.especialidad,
          typeof r.medico === 'string' ? r.medico : ''
        ].filter(Boolean).join(' '));

        const diagnostico = normalizar(r.diagnostico);

        const medicamentosTexto = normalizar(
          Array.isArray(r.medicamentos) 
            ? r.medicamentos.map(m => `${m.nombre || ''} ${m.indicaciones || ''} ${m.dosis || ''}`).join(' ') 
            : ''
        );

        const jsonRaw = normalizar(JSON.stringify(r));

        const corpus = `${nombrePaciente} ${telefonoPaciente} ${curpPaciente} ${emailPaciente} ${folio} ${nombreMedico} ${diagnostico} ${medicamentosTexto} ${jsonRaw}`;

        // Todos los términos ingresados por el usuario deben coincidir en alguna parte de la receta
        const coincide = queryTokens.every(token => corpus.includes(token));
        if (!coincide) return false;
      }

      // 2. Filtro específico por Paciente
      if (filtroPaciente !== 'todos') {
        const pacId = r.paciente?._id?.toString() || (typeof r.paciente === 'string' ? r.paciente : '');
        const pacNombre = normalizar([
          r.paciente?.nombre,
          r.paciente?.apellidoPaterno || r.paciente?.apellido,
          r.paciente?.apellidoMaterno
        ].filter(Boolean).join(' '));

        const targetPac = normalizar(filtroPaciente);
        if (pacId !== filtroPaciente && !pacNombre.includes(targetPac)) {
          return false;
        }
      }

      // 3. Filtro específico por Diagnóstico
      if (filtroDiagnostico !== 'todos') {
        const diagReceta = normalizar(r.diagnostico);
        const targetDiag = normalizar(filtroDiagnostico);
        if (!diagReceta.includes(targetDiag)) {
          return false;
        }
      }

      // 4. Filtro por Médico Prescriptor
      if (filtroMedico !== 'todos') {
        const medId = r.medico?._id?.toString() || (typeof r.medico === 'string' ? r.medico : '');
        if (medId !== filtroMedico) return false;
      }

      // 5. Filtro por Estado de Farmacia
      if (filtroEstado !== 'todos') {
        const estado = (r.estadoDispensacion || 'pendiente').toLowerCase();
        if (estado !== filtroEstado) return false;
      }

      // 6. Filtro por Período de Fecha
      if (filtroPeriodo !== 'todos' && r.fecha) {
        const fechaReceta = new Date(r.fecha);
        const fechaSoloDia = new Date(r.fecha);
        fechaSoloDia.setHours(0, 0, 0, 0);

        if (filtroPeriodo === 'hoy') {
          if (fechaSoloDia.getTime() !== hoy.getTime()) return false;
        } else if (filtroPeriodo === 'semana') {
          const hace7Dias = new Date(hoy);
          hace7Dias.setDate(hace7Dias.getDate() - 7);
          if (fechaReceta < hace7Dias) return false;
        } else if (filtroPeriodo === 'mes') {
          const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
          if (fechaReceta < inicioMes) return false;
        } else if (filtroPeriodo === 'personalizado') {
          if (fechaDesde) {
            const fDesde = new Date(`${fechaDesde}T00:00:00`);
            if (fechaReceta < fDesde) return false;
          }
          if (fechaHasta) {
            const fHasta = new Date(`${fechaHasta}T23:59:59`);
            if (fechaReceta > fHasta) return false;
          }
        }
      }

      return true;
    });
  }, [recetas, filtro, filtroPaciente, filtroDiagnostico, filtroMedico, filtroEstado, filtroPeriodo, fechaDesde, fechaHasta]);

  const hayFiltrosActivos = Boolean(
    filtro || 
    filtroPaciente !== 'todos' ||
    filtroDiagnostico !== 'todos' ||
    filtroEstado !== 'todos' || 
    filtroMedico !== 'todos' || 
    filtroPeriodo !== 'todos' || 
    fechaDesde || 
    fechaHasta
  );

  const handleLimpiarFiltros = () => {
    setFiltro('');
    setFiltroPaciente('todos');
    setFiltroDiagnostico('todos');
    setFiltroEstado('todos');
    setFiltroMedico('todos');
    setFiltroPeriodo('todos');
    setFechaDesde('');
    setFechaHasta('');
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(recetasFiltradas.length / itemsPerPage);
  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return recetasFiltradas.slice(start, start + itemsPerPage);
  }, [recetasFiltradas, currentPage]);

  return (
    <UI.Shell
      title="Historial de Recetas y Prescripciones"
      subtitle="Control de recetas médicas digitales, formato FHIR R4 e historial farmacológico"
      icon={DocumentTextIcon}
      searchValue={filtro}
      onSearchChange={(e) => {
        setFiltro(e.target.value);
        setCurrentPage(1);
      }}
      searchPlaceholder="Buscar por paciente, folio (RX-...), médico, medicamento o diagnóstico..."
      actions={
        <div className="flex items-center gap-2">
          <UI.Btn
            variant={mostrarFiltrosAvanzados ? "primary" : "secondary"}
            icon={FunnelIcon}
            onClick={() => setMostrarFiltrosAvanzados(prev => !prev)}
            title="Mostrar / Ocultar filtros avanzados"
          >
            Filtros {hayFiltrosActivos && <span className="ml-1 px-1.5 py-0.2 rounded-full bg-indigo-500 text-white text-[10px]">Activos</span>}
          </UI.Btn>
          <UI.Btn
            icon={PlusIcon}
            onClick={() => setIsModalOpen(true)}
            variant="primary"
          >
            Nueva Receta
          </UI.Btn>
        </div>
      }
    >
      {/* 🧭 Métricas y Filtros Rápidos a un Clic */}
      <UI.AnimatedBox animation="entrance" className="mb-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Card: Total */}
          <button
            type="button"
            onClick={() => { setFiltroEstado('todos'); setCurrentPage(1); }}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              filtroEstado === 'todos' 
                ? 'bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-500/20 shadow-xs' 
                : 'bg-white hover:bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase">
              <span>Total Registradas</span>
              <DocumentTextIcon className="w-4 h-4 text-indigo-500" />
            </div>
            <p className="text-xl font-black text-slate-900 mt-1">{conteos.total}</p>
            <span className="text-[11px] text-slate-500 font-medium">Todas las recetas</span>
          </button>

          {/* Card: Por Surtir */}
          <button
            type="button"
            onClick={() => { setFiltroEstado('pendiente'); setCurrentPage(1); }}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              filtroEstado === 'pendiente' 
                ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-500/20 shadow-xs' 
                : 'bg-white hover:bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-amber-700 font-bold uppercase">
              <span>Por Surtir</span>
              <ClockIcon className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-xl font-black text-amber-900 mt-1">{conteos.pendientes}</p>
            <span className="text-[11px] text-amber-600 font-medium">Pendientes en farmacia</span>
          </button>

          {/* Card: Surtidas Parciales */}
          <button
            type="button"
            onClick={() => { setFiltroEstado('parcial'); setCurrentPage(1); }}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              filtroEstado === 'parcial' 
                ? 'bg-blue-50/80 border-blue-300 ring-2 ring-blue-500/20 shadow-xs' 
                : 'bg-white hover:bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-blue-700 font-bold uppercase">
              <span>Parciales</span>
              <SparklesIcon className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-xl font-black text-blue-900 mt-1">{conteos.parciales}</p>
            <span className="text-[11px] text-blue-600 font-medium">Surtido parcial</span>
          </button>

          {/* Card: Surtidas Completas */}
          <button
            type="button"
            onClick={() => { setFiltroEstado('surtida'); setCurrentPage(1); }}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              filtroEstado === 'surtida' 
                ? 'bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-500/20 shadow-xs' 
                : 'bg-white hover:bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-emerald-700 font-bold uppercase">
              <span>Surtidas</span>
              <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-xl font-black text-emerald-900 mt-1">{conteos.surtidas}</p>
            <span className="text-[11px] text-emerald-600 font-medium">Completadas con éxito</span>
          </button>
        </div>
      </UI.AnimatedBox>

      {/* 🛠️ Panel de Filtros Personalizados (Expandible / Colapsable) */}
      {(mostrarFiltrosAvanzados || hayFiltrosActivos) && (
        <UI.AnimatedBox animation="entrance" className="mb-5 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FunnelIcon className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-black uppercase text-slate-800 tracking-wider">Filtros Personalizados</span>
            </div>
            {hayFiltrosActivos && (
              <button
                type="button"
                onClick={handleLimpiarFiltros}
                className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <XMarkIcon className="w-3.5 h-3.5" />
                Limpiar todos los filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-3">
            {/* 1. Búsqueda Textual Rápida */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Búsqueda Rápida
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Paciente, diagnóstico, folio..."
                  value={filtro}
                  onChange={(e) => { setFiltro(e.target.value); setCurrentPage(1); }}
                  className="w-full text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/50 pl-8 pr-7 py-2 text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
                />
                <MagnifyingGlassIcon className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                {filtro && (
                  <button
                    type="button"
                    onClick={() => { setFiltro(''); setCurrentPage(1); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5"
                    title="Limpiar búsqueda"
                  >
                    <XMarkIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. Filtro por Paciente */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Paciente
              </label>
              <select
                value={filtroPaciente}
                onChange={(e) => { setFiltroPaciente(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
              >
                <option value="todos">Todos los Pacientes ({listaPacientes.length})</option>
                {listaPacientes.map(p => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </div>

            {/* 3. Filtro por Diagnóstico */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Diagnóstico
              </label>
              <select
                value={filtroDiagnostico}
                onChange={(e) => { setFiltroDiagnostico(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
              >
                <option value="todos">Todos los Diagnósticos ({listaDiagnosticos.length})</option>
                {listaDiagnosticos.map((item, idx) => (
                  <option key={idx} value={item.diag}>
                    {item.diag.length > 32 ? item.diag.substring(0, 30) + '...' : item.diag} ({item.count})
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Filtro por Médico Prescriptor */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Médico Prescriptor
              </label>
              <select
                value={filtroMedico}
                onChange={(e) => { setFiltroMedico(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
              >
                <option value="todos">Todos los Médicos ({listaMedicos.length})</option>
                {listaMedicos.map(m => (
                  <option key={m.id} value={m.id}>Dr(a). {m.nombre}</option>
                ))}
              </select>
            </div>

            {/* 5. Filtro por Estado de Farmacia */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Estado Farmacia
              </label>
              <select
                value={filtroEstado}
                onChange={(e) => { setFiltroEstado(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
              >
                <option value="todos">Todos ({conteos.total})</option>
                <option value="pendiente">Por Surtir ({conteos.pendientes})</option>
                <option value="parcial">Parcial ({conteos.parciales})</option>
                <option value="surtida">Surtida ({conteos.surtidas})</option>
              </select>
            </div>

            {/* 6. Período de Emisión */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Período Emisión
              </label>
              <select
                value={filtroPeriodo}
                onChange={(e) => { setFiltroPeriodo(e.target.value); setCurrentPage(1); }}
                className="w-full text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
              >
                <option value="todos">Historial Completo</option>
                <option value="hoy">Emitidas Hoy</option>
                <option value="semana">Últimos 7 Días</option>
                <option value="mes">Este Mes</option>
                <option value="personalizado">Rango Personalizado</option>
              </select>
            </div>
          </div>

          {/* Sub-fila: Rango de Fechas cuando es personalizado + Contador de resultados */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-slate-100">
            {filtroPeriodo === 'personalizado' ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Desde:</label>
                  <input
                    type="date"
                    value={fechaDesde}
                    onChange={(e) => { setFechaDesde(e.target.value); setCurrentPage(1); }}
                    className="text-xs rounded-xl border border-slate-200 bg-slate-50/50 px-2 py-1 text-slate-800 focus:bg-white focus:border-indigo-500 outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Hasta:</label>
                  <input
                    type="date"
                    value={fechaHasta}
                    onChange={(e) => { setFechaHasta(e.target.value); setCurrentPage(1); }}
                    className="text-xs rounded-xl border border-slate-200 bg-slate-50/50 px-2 py-1 text-slate-800 focus:bg-white focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-500 font-medium">
                {hayFiltrosActivos ? "Filtros personalizados activos en tiempo real" : "Mostrando todo el historial de recetas"}
              </div>
            )}

            <div className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50/70 border border-indigo-100 rounded-xl px-3 py-1.5 flex items-center gap-2">
              <span className="text-[11px] text-indigo-600 font-sans font-bold">Mostrando:</span>
              <span className="bg-indigo-600 text-white px-2 py-0.5 rounded-md text-[10px]">{recetasFiltradas.length} de {recetas.length} recetas</span>
            </div>
          </div>
        </UI.AnimatedBox>
      )}

      {/* 📊 Tabla de Recetas */}
      <UI.AnimatedBox animation="entrance">
        <UI.Table
          headers={["Folio", "Paciente / Diagnóstico", "Médico Emisor", "Fecha Emisión", "Surtido Farmacia", "Acciones"]}
          loading={loading}
          isEmpty={recetasFiltradas.length === 0}
          emptyIcon={DocumentArrowDownIcon}
          emptyMessage={
            hayFiltrosActivos 
              ? "No hay recetas que coincidan con los filtros aplicados" 
              : "No se encontraron recetas médicas emitidas"
          }
          pagination={
            <UI.Pagination 
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          }
        >
          {currentFilas.map((r, idx) => {
            const folioCorto = r.hashValidacion 
              ? `RX-${r.hashValidacion.substring(0, 8).toUpperCase()}` 
              : `#${r._id.substring(r._id.length - 6).toUpperCase()}`;

            return (
              <UI.Row key={r._id} index={idx}>
                <UI.TD_Badge 
                  label={folioCorto}
                  variant="mono" 
                />
                <UI.TD_TitleDesc 
                  icon={UserIcon}
                  title={`${r.paciente?.nombre || 'Paciente'} ${r.paciente?.apellidoPaterno || r.paciente?.apellido || ''}`}
                  desc={r.diagnostico || 'Sin diagnóstico registrado'}
                />
                <UI.Col>
                  <span className="text-xs font-black uppercase text-slate-700">
                    {r.medico?.nombre ? `Dr. ${r.medico.nombre} ${r.medico.apellidoPaterno || ''}` : 'Médico General'}
                  </span>
                  {r.medico?.especialidad && (
                    <span className="block text-[10px] text-slate-400 font-medium">
                      {r.medico.especialidad}
                    </span>
                  )}
                </UI.Col>
                <UI.Col>
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                    <CalendarDaysIcon className="w-4 h-4 text-slate-400" />
                    <span className="font-mono font-bold">
                      {new Date(r.fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                </UI.Col>
                <UI.Col>
                  <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-full border inline-flex items-center gap-1 ${
                    r.estadoDispensacion === 'surtida' 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                      : r.estadoDispensacion === 'parcial'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      r.estadoDispensacion === 'surtida' ? 'bg-emerald-500' : r.estadoDispensacion === 'parcial' ? 'bg-blue-500' : 'bg-amber-500'
                    }`} />
                    {r.estadoDispensacion === 'surtida' ? 'Surtida' : r.estadoDispensacion === 'parcial' ? 'Parcial' : 'Por Surtir'}
                  </span>
                </UI.Col>
                <UI.TD_Actions 
                  actions={[
                    { 
                      icon: DocumentCheckIcon, 
                      onClick: () => handleAbrirDispensar(r), 
                      title: r.estadoDispensacion === 'surtida' ? "Ver detalles de surtido" : "Surtir en Farmacia con FEFO" 
                    },
                    { 
                      icon: () => (
                        <svg className="w-4 h-4 text-emerald-600" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.007c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.861.174.086.275.072.376-.044.102-.115.434-.506.549-.68.116-.173.232-.144.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824z" />
                        </svg>
                      ),
                      variant: 'actionSuccess',
                      onClick: () => handleEnviarWhatsApp(r), 
                      title: "Enviar Receta PDF por WhatsApp al Paciente" 
                    },
                    { icon: EyeIcon, onClick: () => handlePreview(r), title: "Vista Previa de Receta" },
                    { icon: CodeBracketIcon, onClick: () => handleExportFHIR(r._id), title: "Exportar FHIR R4 (JSON)" },
                    { icon: DocumentArrowDownIcon, onClick: () => handleDownloadPDF(r._id), title: "Descargar PDF" }
                  ]}
                />
              </UI.Row>
            );
          })}
        </UI.Table>
      </UI.AnimatedBox>

      <RecetaModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchRecetas}
      />

      <RecetaViewModal 
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        receta={selectedReceta}
      />

      <DispensacionModal
        isOpen={isDispensarOpen}
        onClose={() => { setIsDispensarOpen(false); setRecetaParaDispensar(null); }}
        recetaInicial={recetaParaDispensar}
        onDispensada={fetchRecetas}
      />
    </UI.Shell>
  );
}
