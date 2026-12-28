import { consultarCurpOficial, eliminarPaciente, extraerDatosINE, listaPacientes } from '@/api/paciente';
import ExpedientePacienteModal from "@/components/ExpedientePacienteModal";
import PacienteModal from "@/components/PacienteModal";
import ImportModal from "@/components/ui/ImportModal";
import LoteINEModal from "@/components/ui/LoteINEModal";
import QRScannerModal from "@/components/ui/QRScannerModal";
import { UI } from '@/components/ui/UI';
import { useModalManager } from '@/hooks/useModalManager';
import { useSortableData } from '@/hooks/useSortableData';
import { UIClasses } from '@/styles/UIClasses';
import {
  ArrowPathIcon,
  ArrowUpTrayIcon,
  CalendarDaysIcon,
  EnvelopeIcon,
  FolderOpenIcon,
  FunnelIcon,
  IdentificationIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PhoneIcon,
  PlusIcon,
  QrCodeIcon,
  TrashIcon,
  UserGroupIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';

export default function PacientesPage() {
  const [pacientes, setPacientes] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [escaneandoINE, setEscaneandoINE] = useState(false);
  const modal = useModalManager();
  const [genderFilter, setGenderFilter] = useState('todos');
  const [docFilter, setDocFilter] = useState('todos');
  const [curpFilter, setCurpFilter] = useState('todos'); // 'todos', 'con_curp', 'sin_curp'
  const [campoBusqueda, setCampoBusqueda] = useState('todos'); // 'todos', 'nombre', 'curp', 'telefono', 'email'
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [tipoFechaRango, setTipoFechaRango] = useState('fechaNacimiento'); // 'fechaNacimiento', 'createdAt'
  const [edadRangoFilter, setEdadRangoFilter] = useState('todas'); // 'todas', 'pediatrico', 'adulto', 'mayor'
  const [mostrarFiltrosAvanzados, setMostrarFiltrosAvanzados] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const ineInputRef = React.useRef(null);

  const handleQRScanSuccess = async (datos) => {
    let datosCompletos = {
      nombre: datos.nombre || '',
      apellidoPaterno: datos.apellidoPaterno || '',
      apellidoMaterno: datos.apellidoMaterno || '',
      curp: (datos.curp || '').trim().toUpperCase(),
      fechaNacimiento: datos.fechaNacimiento || '',
      genero: datos.genero || 'Otro',
      direccion: datos.direccion || '',
      telefono: datos.telefono || '',
      entidadFederativa: datos.entidadFederativa || '',
      municipio: datos.municipio || ''
    };

    const curp = datosCompletos.curp;
    if (curp && curp.length === 18 && (!datosCompletos.nombre || !datosCompletos.apellidoPaterno)) {
      const toastId = toast.loading('🏛️ Obteniendo Nombres oficiales desde RENAPO...');
      try {
        const resRenapo = await consultarCurpOficial(curp);
        toast.dismiss(toastId);
        if (resRenapo.data?.success && resRenapo.data?.data) {
          datosCompletos = {
            ...datosCompletos,
            ...resRenapo.data.data
          };
          toast.success('✅ Expediente completado con datos oficiales de RENAPO');
        }
      } catch (err) {
        toast.dismiss(toastId);
      }
    }

    modal.open('paciente', datosCompletos);
  };

  const handleSubirINE = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEscaneandoINE(true);
    const toastId = toast.loading("🤖 Analizando credencial INE con IA...");

    try {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const base64 = ev.target.result.split(',')[1];
          const res = await extraerDatosINE(base64, file.type || 'image/jpeg');
          toast.dismiss(toastId);

          if (res.data?.success && res.data?.data) {
            const datos = res.data.data;
            toast.success("✅ Datos extraídos de la credencial con éxito");
            modal.open('paciente', {
              nombre: datos.nombre || '',
              apellidoPaterno: datos.apellidoPaterno || '',
              apellidoMaterno: datos.apellidoMaterno || '',
              curp: datos.curp || '',
              fechaNacimiento: datos.fechaNacimiento || '',
              genero: datos.genero || 'Otro',
              direccion: datos.direccion || '',
              entidadFederativa: datos.entidadFederativa || '',
              municipio: datos.municipio || ''
            });
          } else {
            toast.error("No se pudieron extraer datos legibles de la imagen");
          }
        } catch (err) {
          toast.dismiss(toastId);
          toast.error(err.response?.data?.error || "Error al procesar la imagen de la credencial");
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

  const cargarPacientes = async (term = searchTerm, campo = campoBusqueda) => {
    setLoading(true);
    try {
      const res = await listaPacientes(campo, term);
      setPacientes(res.data || []);
    } catch (error) {
      toast.error("Error al conectar con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = setTimeout(() => cargarPacientes(searchTerm, campoBusqueda), 300);
    return () => clearTimeout(handler);
  }, [searchTerm, campoBusqueda]);

  const handleModalClose = () => {
    modal.close();
    cargarPacientes();
  };

  const mostrarPacienteModalSeleccionado = (paciente) => {
    modal.open('paciente', paciente);
  };

  const mostrarExpediente = (paciente) => {
    modal.open('expediente', paciente);
  };

  const eliminarPacienteBoton = async (paciente) => {
    const result = await Swal.fire({
      title: '¿Eliminar paciente?',
      text: `Estás a punto de eliminar a ${paciente.nombre} ${paciente.apellido || ''}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444'
    });

    if (result.isConfirmed) {
      try {
        await eliminarPaciente(paciente._id);
        toast.success('Paciente eliminado correctamente');
        cargarPacientes();
      } catch (error) {
        toast.error('Error al eliminar paciente');
      }
    }
  };

  // Filtrado multivariable: género, documentación, CURP, fechas y rango de edad
  const pacientesFiltrados = useMemo(() => {
    return pacientes.filter(p => {
      // 1. Género
      if (genderFilter !== 'todos' && (p.genero || '').toLowerCase() !== genderFilter.toLowerCase()) {
        return false;
      }

      // 2. Documentación / Contacto
      if (docFilter === 'con_ine' && (!p.ineFrontal && !p.ineReverso && !p.ineData)) return false;
      if (docFilter === 'sin_ine' && (p.ineFrontal || p.ineReverso || p.ineData)) return false;
      if (docFilter === 'con_telefono' && !p.telefono) return false;
      if (docFilter === 'sin_contacto' && (p.telefono || p.email)) return false;

      // 3. 🪪 Filtro por CURP (del ejemplo del usuario)
      const tieneCurp = Boolean(p.curp && String(p.curp).trim().length > 0);
      if (curpFilter === 'con_curp' && !tieneCurp) return false;
      if (curpFilter === 'sin_curp' && tieneCurp) return false;

      // 4. 📅 Filtro por Rango de Fechas (del ejemplo del usuario: "fecha de tal tiempo a tal")
      if (fechaInicio || fechaFin) {
        const fechaRaw = tipoFechaRango === 'createdAt' ? p.createdAt : p.fechaNacimiento;
        if (!fechaRaw) return false;
        const fechaObj = new Date(fechaRaw);
        if (isNaN(fechaObj.getTime())) return false;

        if (fechaInicio) {
          const dInicio = new Date(fechaInicio);
          dInicio.setHours(0, 0, 0, 0);
          if (fechaObj < dInicio) return false;
        }
        if (fechaFin) {
          const dFin = new Date(fechaFin);
          dFin.setHours(23, 59, 59, 999);
          if (fechaObj > dFin) return false;
        }
      }

      // 5. 🎂 Filtro por Rango de Edad
      if (edadRangoFilter !== 'todas') {
        if (!p.fechaNacimiento) return false;
        const nac = new Date(p.fechaNacimiento);
        if (isNaN(nac.getTime())) return false;

        const hoy = new Date();
        let edad = hoy.getFullYear() - nac.getFullYear();
        const m = hoy.getMonth() - nac.getMonth();
        if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;

        if (edadRangoFilter === 'pediatrico' && edad >= 18) return false;
        if (edadRangoFilter === 'adulto' && (edad < 18 || edad >= 60)) return false;
        if (edadRangoFilter === 'mayor' && edad < 60) return false;
      }

      return true;
    });
  }, [pacientes, genderFilter, docFilter, curpFilter, fechaInicio, fechaFin, tipoFechaRango, edadRangoFilter]);

  const { items: sortedFilas } = useSortableData(pacientesFiltrados);
  const totalPages = Math.ceil(sortedFilas.length / itemsPerPage);

  const currentFilas = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedFilas.slice(start, start + itemsPerPage);
  }, [sortedFilas, currentPage]);

  const totalFiltrosActivos = useMemo(() => {
    let c = 0;
    if (genderFilter !== 'todos') c++;
    if (docFilter !== 'todos') c++;
    if (curpFilter !== 'todos') c++;
    if (fechaInicio || fechaFin) c++;
    if (edadRangoFilter !== 'todas') c++;
    if (searchTerm) c++;
    return c;
  }, [genderFilter, docFilter, curpFilter, fechaInicio, fechaFin, edadRangoFilter, searchTerm]);

  const limpiarTodosLosFiltros = () => {
    setGenderFilter('todos');
    setDocFilter('todos');
    setCurpFilter('todos');
    setFechaInicio('');
    setFechaFin('');
    setTipoFechaRango('fechaNacimiento');
    setEdadRangoFilter('todas');
    setSearchTerm('');
    setCampoBusqueda('todos');
    setCurrentPage(1);
    toast.info('Filtros restablecidos');
  };

  return (
    <UI.Shell
      title="Padrón de Pacientes"
      subtitle="Expediente clínico electrónico y control integral de pacientes"
      icon={UserGroupIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      searchPlaceholder={`Buscar por ${campoBusqueda === 'todos' ? 'nombre, CURP, teléfono...' : campoBusqueda}...`}
      actions={
        <div className="flex flex-wrap gap-2.5 items-center">
          {/* Selector de Campo de Búsqueda */}
          <div className="flex items-center gap-1.5 bg-white px-2.5 py-2 rounded-xl border border-slate-200 shadow-2xs">
            <MagnifyingGlassIcon className="w-4 h-4 text-indigo-500" />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Buscar por:</span>
            <select
              value={campoBusqueda}
              onChange={(e) => { setCampoBusqueda(e.target.value); setCurrentPage(1); }}
              className="text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="todos">Todo (Nombre, CURP, Teléfono)</option>
              <option value="nombre">Nombre / Apellidos</option>
              <option value="curp">CURP oficial</option>
              <option value="telefono">Teléfono</option>
              <option value="email">Correo Electrónico</option>
            </select>
          </div>

          <input
            type="file"
            ref={ineInputRef}
            accept="image/*"
            className="hidden"
            onChange={handleSubirINE}
          />
          <UI.Btn
            variant="secondary"
            icon={QrCodeIcon}
            onClick={() => modal.open('qr')}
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
            {escaneandoINE ? '🤖 Leyendo INE...' : '🪪 Subir Foto INE'}
          </UI.Btn>
          <UI.Btn
            variant="secondary"
            onClick={() => modal.open('lote')}
            className="border-indigo-500/40 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-500 shadow-sm font-black"
          >
            📑 Lote Fotos INE (Masivo)
          </UI.Btn>
          <UI.Btn 
            variant="secondary" 
            icon={ArrowUpTrayIcon} 
            onClick={() => modal.open('import')}
          >
            Importar Excel
          </UI.Btn>
          <UI.Btn 
            variant="primary" 
            icon={PlusIcon} 
            onClick={() => modal.open('paciente', null)}
          >
            Nuevo Paciente
          </UI.Btn>
        </div>
      }
    >
      {/* 🧭 Filtros Rápidos y Botón de Filtros Avanzados */}
      <UI.AnimatedBox animation="entrance" className="mb-4">
        <UI.Flex justify="between" items="center" className="flex-wrap gap-4">
          <div className="flex flex-wrap gap-2 items-center">
            {/* Píldoras de Género */}
            {[
              { id: 'todos', label: `Todos (${pacientes.length})` },
              { id: 'masculino', label: 'Masculino' },
              { id: 'femenino', label: 'Femenino' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setGenderFilter(tab.id); setCurrentPage(1); }}
                className={`${UIClasses.pills.base} ${genderFilter === tab.id ? UIClasses.pills.active : UIClasses.pills.inactive}`}
              >
                {tab.label}
              </button>
            ))}

            {/* Selector de Tipo de Documentación / Contacto */}
            <div className="flex items-center gap-1.5 ml-1 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Doc:</span>
              <select
                value={docFilter}
                onChange={(e) => { setDocFilter(e.target.value); setCurrentPage(1); }}
                className="text-xs font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="todos">Todos los registros</option>
                <option value="con_ine">🪪 Con INE registrada</option>
                <option value="sin_ine">⚠️ Sin INE adjunta</option>
                <option value="con_telefono">📞 Con teléfono</option>
                <option value="sin_contacto">❌ Sin datos de contacto</option>
              </select>
            </div>

            {/* Botón Desplegable de Filtros Avanzados (CURP, Rango de Fechas, Edad) */}
            <button
              type="button"
              onClick={() => setMostrarFiltrosAvanzados(prev => !prev)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                mostrarFiltrosAvanzados || curpFilter !== 'todos' || fechaInicio || fechaFin || edadRangoFilter !== 'todas'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <FunnelIcon className="w-4 h-4" />
              <span>Filtros Avanzados</span>
              {totalFiltrosActivos > 0 && (
                <span className="w-4 h-4 rounded-full bg-white text-indigo-600 text-[10px] font-black flex items-center justify-center">
                  {totalFiltrosActivos}
                </span>
              )}
            </button>

            {totalFiltrosActivos > 0 && (
              <button
                type="button"
                onClick={limpiarTodosLosFiltros}
                className="text-xs font-bold text-rose-600 hover:text-rose-800 hover:underline flex items-center gap-1 ml-1"
                title="Limpiar todos los filtros"
              >
                <XMarkIcon className="w-3.5 h-3.5" />
                Limpiar
              </button>
            )}
          </div>

          <span className={UIClasses.text.badge}>
            Total: {pacientesFiltrados.length} Pacientes
          </span>
        </UI.Flex>
      </UI.AnimatedBox>

      {/* 🎛️ Panel Desplegable de Filtros Avanzados (CURP, Fechas de tal tiempo a tal, Rango de Edad) */}
      <AnimatePresence>
        {mostrarFiltrosAvanzados && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden mb-6"
          >
            <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                    <FunnelIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Filtros Avanzados y Criterios Específicos</h3>
                    <p className="text-[11px] text-slate-400">Filtra por CURP, rango de fechas de tal tiempo a tal y rangos de edad</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={limpiarTodosLosFiltros}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 hover:underline"
                >
                  <ArrowPathIcon className="w-3.5 h-3.5" />
                  Restablecer
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Filtro por CURP (Con CURP / Sin CURP) */}
                <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100 space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                    🪪 Filtro por CURP
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'todos', label: 'Todos' },
                      { id: 'con_curp', label: 'Con CURP' },
                      { id: 'sin_curp', label: 'Sin CURP' }
                    ].map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { setCurpFilter(item.id); setCurrentPage(1); }}
                        className={`py-1.5 px-2 text-[11px] font-bold rounded-lg border transition-all ${
                          curpFilter === item.id
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Filtro por Rango de Fechas (Desde - Hasta) */}
                <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      📅 Rango de Fechas
                    </label>
                    <select
                      value={tipoFechaRango}
                      onChange={(e) => setTipoFechaRango(e.target.value)}
                      className="text-[10px] font-black text-indigo-600 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="fechaNacimiento">F. Nacimiento</option>
                      <option value="createdAt">F. Registro</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 block mb-0.5">Desde:</span>
                      <input
                        type="date"
                        value={fechaInicio}
                        onChange={(e) => { setFechaInicio(e.target.value); setCurrentPage(1); }}
                        className="w-full text-xs font-semibold px-2 py-1 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 block mb-0.5">Hasta:</span>
                      <input
                        type="date"
                        value={fechaFin}
                        onChange={(e) => { setFechaFin(e.target.value); setCurrentPage(1); }}
                        className="w-full text-xs font-semibold px-2 py-1 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Filtro por Rango de Edad */}
                <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100 space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                    🎂 Rango de Edad
                  </label>
                  <select
                    value={edadRangoFilter}
                    onChange={(e) => { setEdadRangoFilter(e.target.value); setCurrentPage(1); }}
                    className="w-full text-xs font-bold px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 cursor-pointer shadow-2xs"
                  >
                    <option value="todas">Todas las edades</option>
                    <option value="pediatrico">👶 Pediátrico / Menor (0 a 17 años)</option>
                    <option value="adulto">🧑 Adulto (18 a 59 años)</option>
                    <option value="mayor">🧓 Adulto Mayor (60 años o más)</option>
                  </select>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <UI.AnimatedBox animation="card">
        <UI.Table
          tableId="tabla-pacientes"
          showQuickFilter={true}
          quickFilterPlaceholder="Filtrar pacientes en pantalla..."
          headers={['Paciente', 'Contacto', 'CURP', 'Ubicación', 'F. Nacimiento', 'Acciones']}
          loading={loading}
          isEmpty={!loading && currentFilas.length === 0}
          emptyText="No se encontraron pacientes registrados"
          pagination={
            <UI.Pagination 
              currentPage={currentPage} 
              totalPages={totalPages} 
              onPageChange={setCurrentPage} 
            />
          }
        >
          {currentFilas.map((fila) => (
            <UI.Row key={fila._id}>
              <UI.Col>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white font-bold text-xs shadow-xs">
                    {(fila.nombre?.[0] || 'P').toUpperCase()}
                  </div>
                  <div>
                    <span className={UIClasses.text.title}>
                      {`${fila.nombre} ${fila.apellidoPaterno || ''} ${fila.apellidoMaterno || ''}`}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={UIClasses.status.neutral}>{fila.genero || 'No especificado'}</span>
                    </div>
                  </div>
                </div>
              </UI.Col>
              <UI.Col>
                <div className="flex flex-col gap-1">
                  {fila.telefono && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                      <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
                      <span>{fila.telefono}</span>
                    </div>
                  )}
                  {fila.email && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <EnvelopeIcon className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate max-w-[150px]">{fila.email}</span>
                    </div>
                  )}
                  {!fila.telefono && !fila.email && <span className={UIClasses.status.neutral}>Sin contacto</span>}
                </div>
              </UI.Col>
              <UI.Col>
                <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                  {fila.curp || '---'}
                </span>
              </UI.Col>
              <UI.Col>
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-slate-700 truncate max-w-[180px]">
                    {fila.municipio || fila.entidadFederativa || '---'}
                  </span>
                  <span className="text-[10px] text-slate-400 truncate max-w-[180px]">
                    {fila.direccion || 'Sin dirección registrada'}
                  </span>
                </div>
              </UI.Col>
              <UI.Col>
                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                  <CalendarDaysIcon className="w-4 h-4 text-slate-400" />
                  <span className="font-mono font-bold">
                    {fila.fechaNacimiento ? new Date(fila.fechaNacimiento).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) : '---'}
                  </span>
                </div>
              </UI.Col>
              <UI.TD_Actions 
                actions={[
                  { icon: FolderOpenIcon, onClick: () => modal.open('expediente', fila), title: "Expediente Clínico" },
                  { icon: PencilSquareIcon, onClick: () => modal.open('paciente', fila), title: "Editar" },
                  { icon: TrashIcon, onClick: () => eliminarPacienteBoton(fila), variant: "actionDanger", title: "Eliminar" }
                ]}
              />
            </UI.Row>
          ))}
        </UI.Table>
      </UI.AnimatedBox>

      <PacienteModal 
        isOpen={modal.isOpen('paciente')} 
        onClose={handleModalClose} 
        paciente={modal.payload}
      />

      <ImportModal
        isOpen={modal.isOpen('import')}
        onClose={modal.close}
        type="pacientes"
        onImportSuccess={cargarPacientes}
      />

      <ExpedientePacienteModal
        isOpen={modal.isOpen('expediente')}
        onClose={modal.close}
        pacienteId={modal.payload?._id}
      />

      <QRScannerModal
        isOpen={modal.isOpen('qr')}
        onClose={modal.close}
        onScanSuccess={handleQRScanSuccess}
      />

      <LoteINEModal
        isOpen={modal.isOpen('lote')}
        onClose={modal.close}
        onImportSuccess={cargarPacientes}
      />
    </UI.Shell>
  );
}
