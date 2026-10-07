import React, { useState, useEffect, useCallback } from 'react';
import { 
  CircleStackIcon, 
  ArrowDownTrayIcon, 
  ArrowPathIcon, 
  TrashIcon, 
  DocumentArrowUpIcon, 
  CheckCircleIcon, 
  ExclamationTriangleIcon,
  ShieldCheckIcon,
  ClockIcon,
  DocumentDuplicateIcon,
  ServerStackIcon,
  SparklesIcon,
  MagnifyingGlassIcon,
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon
} from '@heroicons/react/24/outline';
import { UI } from '@/components/ui/UI';
import { 
  obtenerEstadisticasBD, 
  listarBackups, 
  crearBackup, 
  descargarBackup, 
  restaurarBackup, 
  eliminarBackup 
} from '@/api/backup';
import Swal from 'sweetalert2';

export default function BackupModal({ isOpen, onClose }) {
  const [tabActiva, setTabActiva] = useState('crear');
  const [cargando, setCargando] = useState(false);
  const [stats, setStats] = useState(null);
  const [backups, setBackups] = useState([]);
  const [nivelZoom, setNivelZoom] = useState(1); // 0: 85%, 1: 100%, 2: 125%, 3: 150%, 4: 175%
  
  // Formulario Crear
  const [descripcion, setDescripcion] = useState('');
  const [incluirLogs, setIncluirLogs] = useState(true);

  // Formulario Restaurar
  const [archivoSeleccionado, setArchivoSeleccionado] = useState(null);
  const [modoRestauracion, setModoRestauracion] = useState('replace'); // 'replace' | 'merge'

  // Escalas de tipografía dinámica para la lupa
  const zoomStyles = [
    { label: '85%', textClass: 'text-[11px] leading-tight', titleClass: 'text-xs', inputClass: 'text-[11px] p-2', badgeClass: 'text-[9px] px-1 py-0.5' },
    { label: '100%', textClass: 'text-xs leading-normal', titleClass: 'text-sm', inputClass: 'text-xs p-2.5', badgeClass: 'text-[10px] px-1.5 py-0.5' },
    { label: '125%', textClass: 'text-sm leading-relaxed', titleClass: 'text-base', inputClass: 'text-sm p-3', badgeClass: 'text-xs px-2 py-1' },
    { label: '150%', textClass: 'text-base leading-relaxed', titleClass: 'text-lg', inputClass: 'text-base p-3.5', badgeClass: 'text-sm px-2.5 py-1' },
    { label: '175%', textClass: 'text-lg leading-loose', titleClass: 'text-xl', inputClass: 'text-lg p-4', badgeClass: 'text-base px-3 py-1.5' },
  ];

  const currentZoom = zoomStyles[nivelZoom] || zoomStyles[1];

  const aumentarZoom = () => setNivelZoom(prev => Math.min(prev + 1, zoomStyles.length - 1));
  const disminuirZoom = () => setNivelZoom(prev => Math.max(prev - 1, 0));
  const resetearZoom = () => setNivelZoom(1);

  // Cargar datos
  const cargarDatos = useCallback(async () => {
    try {
      setCargando(true);
      const [resStats, resList] = await Promise.all([
        obtenerEstadisticasBD(),
        listarBackups()
      ]);
      setStats(resStats.data.data);
      setBackups(resList.data.data || []);
    } catch (error) {
      console.error('Error al cargar datos de backup:', error);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      cargarDatos();
    }
  }, [isOpen, cargarDatos]);

  // Generar Backup
  const handleCrearBackup = async (descargarInmediato = true) => {
    try {
      setCargando(true);
      const res = await crearBackup({ descripcion, incluirLogs });
      const filename = res.data.data.filename;

      Swal.fire({
        icon: 'success',
        title: '¡Copia Generada!',
        text: `El archivo ${filename} se guardó exitosamente en el servidor.`,
        timer: 2000,
        showConfirmButton: false
      });

      if (descargarInmediato) {
        await descargarBackup(filename);
      }

      setDescripcion('');
      cargarDatos();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.response?.data?.message || 'No se pudo generar la copia de seguridad'
      });
    } finally {
      setCargando(false);
    }
  };

  // Descargar archivo existente
  const handleDescargar = async (filename) => {
    try {
      setCargando(true);
      await descargarBackup(filename);
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error de descarga',
        text: 'No se pudo descargar el archivo de respaldo'
      });
    } finally {
      setCargando(false);
    }
  };

  // Eliminar backup
  const handleEliminar = async (filename) => {
    const result = await Swal.fire({
      title: '¿Eliminar Respaldo?',
      text: `Se borrará definitivamente el archivo ${filename} del servidor.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        setCargando(true);
        await eliminarBackup(filename);
        Swal.fire('Eliminado', 'El archivo ha sido eliminado', 'success');
        cargarDatos();
      } catch (error) {
        Swal.fire('Error', 'No se pudo eliminar el archivo', 'error');
      } finally {
        setCargando(false);
      }
    }
  };

  // Restaurar Backup Local o Subido
  const handleRestaurar = async (filename = null) => {
    const mensajeAdvertencia = modoRestauracion === 'replace'
      ? '⚠️ ATENCIÓN: El modo "Reemplazo Total" limpiará las colecciones actuales y las reescribirá con los datos del respaldo.'
      : 'ℹ️ Modo "Fusión": Los registros existentes se actualizarán y se conservarán los registros que no estén en el respaldo.';

    const result = await Swal.fire({
      title: '¿Confirmar Restauración?',
      html: `<div class="text-left text-sm text-slate-600"><p class="mb-2 font-bold text-amber-700">${mensajeAdvertencia}</p><p>¿Estás seguro de que deseas proceder con la restauración de la base de datos?</p></div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#4f46e5',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, restaurar ahora',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        setCargando(true);
        let res;

        if (filename) {
          // Desde archivo del servidor
          res = await restaurarBackup({ filename, modo: modoRestauracion });
        } else if (archivoSeleccionado) {
          // Desde archivo local subido
          const formData = new FormData();
          formData.append('backupFile', archivoSeleccionado);
          formData.append('modo', modoRestauracion);
          res = await restaurarBackup(formData, true);
        } else {
          Swal.fire('Atención', 'Selecciona un archivo de respaldo para restaurar', 'info');
          setCargando(false);
          return;
        }

        const resumen = res.data.data;
        Swal.fire({
          icon: 'success',
          title: '¡Base de Datos Restaurada!',
          html: `<div class="text-sm text-left">
            <p><strong>Colecciones restauradas:</strong> ${resumen.coleccionesRestauradas}</p>
            <p><strong>Documentos insertados:</strong> ${resumen.documentosRestaurados}</p>
          </div>`
        });

        setArchivoSeleccionado(null);
        cargarDatos();
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: 'Error al restaurar',
          text: error.response?.data?.message || 'Ocurrió un fallo durante la restauración de la base de datos'
        });
      } finally {
        setCargando(false);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="💾 Centro de Copias de Seguridad y Respaldo de BD"
      subtitulo="Gestión integral de snapshots, exportación JSON y restauración segura"
      tamano="3xl"
      className="!my-auto"
      footer={
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2 w-full pt-1">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <ShieldCheckIcon className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className={currentZoom.textClass}>Respaldos cifrados con Checksum SHA-256 e integridad referencial</span>
          </div>
          <UI.Btn variant="secondary" onClick={onClose} size="sm" className="!text-xs font-bold px-4">
            Cerrar
          </UI.Btn>
        </div>
      }
    >
      <div className="flex flex-col gap-3.5 -mt-1">
        
        {/* Barra superior: Lupa de Zoom y Navegación de Pestañas */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-slate-100/90 border border-slate-200/90 rounded-xl">
          {/* Selector de Pestañas */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setTabActiva('crear')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-all ${currentZoom.textClass} ${
                tabActiva === 'crear'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50'
              }`}
            >
              <CircleStackIcon className="w-3.5 h-3.5" />
              1. Crear
            </button>

            <button
              type="button"
              onClick={() => setTabActiva('servidor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-all ${currentZoom.textClass} ${
                tabActiva === 'servidor'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50'
              }`}
            >
              <ServerStackIcon className="w-3.5 h-3.5" />
              2. Servidor ({backups.length})
            </button>

            <button
              type="button"
              onClick={() => setTabActiva('restaurar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-all ${currentZoom.textClass} ${
                tabActiva === 'restaurar'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50'
              }`}
            >
              <DocumentArrowUpIcon className="w-3.5 h-3.5" />
              3. Restaurar
            </button>
          </div>

          {/* Herramienta Lupa de Texto */}
          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 mr-1 flex items-center gap-1 select-none">
              <MagnifyingGlassIcon className="w-3.5 h-3.5 text-indigo-600" />
              Lupa:
            </span>
            <button
              type="button"
              onClick={disminuirZoom}
              disabled={nivelZoom === 0}
              title="Disminuir tamaño de letra"
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-700 transition-colors"
            >
              <MagnifyingGlassMinusIcon className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono font-bold text-indigo-700 w-10 text-center select-none">
              {currentZoom.label}
            </span>
            <button
              type="button"
              onClick={aumentarZoom}
              disabled={nivelZoom === zoomStyles.length - 1}
              title="Aumentar tamaño de letra"
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-700 transition-colors"
            >
              <MagnifyingGlassPlusIcon className="w-4 h-4" />
            </button>
            {nivelZoom !== 1 && (
              <button
                type="button"
                onClick={resetearZoom}
                title="Restablecer tamaño (100%)"
                className="text-[10px] text-slate-400 hover:text-indigo-600 ml-1 underline transition-colors"
              >
                100%
              </button>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PESTAÑA 1: CREAR RESPALDO */}
        {/* ========================================================================= */}
        {tabActiva === 'crear' && (
          <div className="flex flex-col gap-3.5">
            
            {/* Tarjeta de Métricas Rápidas */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3 bg-gradient-to-br from-indigo-50/70 to-white border border-indigo-100/80 rounded-xl flex items-center gap-3">
                <div className="p-2 bg-indigo-600 text-white rounded-lg shadow-xs shrink-0">
                  <ServerStackIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Base de Datos</p>
                  <p className={`font-black text-slate-800 truncate ${currentZoom.titleClass}`}>{stats?.databaseName || 'MongoDB'}</p>
                </div>
              </div>

              <div className="p-3 bg-gradient-to-br from-emerald-50/70 to-white border border-emerald-100/80 rounded-xl flex items-center gap-3">
                <div className="p-2 bg-emerald-600 text-white rounded-lg shadow-xs shrink-0">
                  <CircleStackIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Colecciones</p>
                  <p className={`font-black text-slate-800 ${currentZoom.titleClass}`}>{stats?.totalColecciones ?? '...'}</p>
                </div>
              </div>

              <div className="p-3 bg-gradient-to-br from-blue-50/70 to-white border border-blue-100/80 rounded-xl flex items-center gap-3">
                <div className="p-2 bg-blue-600 text-white rounded-lg shadow-xs shrink-0">
                  <SparklesIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Documentos</p>
                  <p className={`font-black text-slate-800 ${currentZoom.titleClass}`}>{stats?.totalDocumentos?.toLocaleString() ?? '...'}</p>
                </div>
              </div>
            </div>

            {/* Opciones del Backup */}
            <div className="p-3.5 bg-slate-50/90 border border-slate-200/90 rounded-xl flex flex-col gap-2.5">
              <h4 className={`font-bold text-slate-700 uppercase tracking-wider ${currentZoom.titleClass}`}>
                Configurar Nuevo Respaldo
              </h4>
              
              <div>
                <label className={`font-semibold text-slate-600 block mb-1 ${currentZoom.textClass}`}>
                  Descripción o Etiqueta (Opcional):
                </label>
                <input
                  type="text"
                  placeholder="Ej: Cierre de mes / Antes de actualización"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className={`w-full bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none ${currentZoom.inputClass}`}
                />
              </div>

              <div className="flex items-center gap-2 mt-0.5">
                <input
                  type="checkbox"
                  id="incluirLogs"
                  checked={incluirLogs}
                  onChange={(e) => setIncluirLogs(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                />
                <label htmlFor="incluirLogs" className={`text-slate-700 font-medium select-none cursor-pointer ${currentZoom.textClass}`}>
                  Incluir historial de bitácora y auditoría (Logs)
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1.5">
                <UI.Btn
                  variant="primary"
                  onClick={() => handleCrearBackup(true)}
                  disabled={cargando}
                  className={`flex items-center gap-2 font-bold ${currentZoom.inputClass}`}
                >
                  <ArrowDownTrayIcon className="w-4 h-4" />
                  {cargando ? 'Generando...' : 'Crear y Descargar Respaldo (.JSON)'}
                </UI.Btn>

                <UI.Btn
                  variant="secondary"
                  onClick={() => handleCrearBackup(false)}
                  disabled={cargando}
                  className={`flex items-center gap-2 ${currentZoom.inputClass}`}
                >
                  <ServerStackIcon className="w-4 h-4 text-slate-600" />
                  Guardar en Servidor
                </UI.Btn>
              </div>
            </div>

            {/* Listado de Colecciones */}
            {stats?.colecciones && (
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-200 flex justify-between items-center">
                  <span className={`font-bold text-slate-700 uppercase ${currentZoom.textClass}`}>Detalle de Colecciones</span>
                  <span className={`text-slate-500 font-medium ${currentZoom.textClass}`}>{stats.colecciones.length} activas</span>
                </div>
                <div className="max-h-36 overflow-y-auto p-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5 bg-slate-50/40">
                  {stats.colecciones.map((col) => (
                    <div key={col.nombre} className="flex justify-between items-center p-1.5 bg-white border border-slate-200/80 rounded-lg shadow-2xs">
                      <span className={`font-mono text-slate-700 truncate ${currentZoom.textClass}`}>{col.nombre}</span>
                      <span className={`font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded ${currentZoom.badgeClass}`}>
                        {col.documentos}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* PESTAÑA 2: COPIAS EN SERVIDOR */}
        {/* ========================================================================= */}
        {tabActiva === 'servidor' && (
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <span className={`text-slate-500 ${currentZoom.textClass}`}>
                Respaldos automáticos diarios retenidos por 7 días.
              </span>
              <button
                onClick={cargarDatos}
                className={`flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-bold ${currentZoom.textClass}`}
              >
                <ArrowPathIcon className="w-3.5 h-3.5" /> Actualizar
              </button>
            </div>

            {backups.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl">
                <ServerStackIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className={`font-bold text-slate-700 ${currentZoom.titleClass}`}>No hay copias de seguridad en el servidor</p>
                <p className={`text-slate-500 mt-1 ${currentZoom.textClass}`}>Genera una nueva copia desde la pestaña 1.</p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto shadow-xs">
                <table className="w-full text-left">
                  <thead className={`bg-slate-100 text-slate-700 font-bold border-b border-slate-200 sticky top-0 ${currentZoom.textClass}`}>
                    <tr>
                      <th className="p-2.5">Archivo / Fecha</th>
                      <th className="p-2.5">Descripción</th>
                      <th className="p-2.5">Tamaño</th>
                      <th className="p-2.5">Docs</th>
                      <th className="p-2.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {backups.map((b) => (
                      <tr key={b.filename} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-2.5">
                          <p className={`font-mono font-bold text-indigo-900 truncate max-w-[170px] ${currentZoom.textClass}`}>{b.filename}</p>
                          <p className="text-[10px] text-slate-400">{new Date(b.creadoEn).toLocaleString()}</p>
                        </td>
                        <td className={`p-2.5 text-slate-600 max-w-[140px] truncate ${currentZoom.textClass}`}>
                          {b.metadata?.descripcion || 'Respaldo'}
                        </td>
                        <td className={`p-2.5 font-bold text-slate-700 ${currentZoom.textClass}`}>{b.tamanoLegible}</td>
                        <td className="p-2.5">
                          <span className={`bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold rounded ${currentZoom.badgeClass}`}>
                            {b.metadata?.totalDocumentos ?? 'N/A'}
                          </span>
                        </td>
                        <td className="p-2.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleDescargar(b.filename)}
                              title="Descargar archivo a mi PC"
                              className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            >
                              <ArrowDownTrayIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleRestaurar(b.filename)}
                              title="Restaurar base de datos con esta copia"
                              className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            >
                              <ArrowPathIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEliminar(b.filename)}
                              title="Eliminar archivo del servidor"
                              className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* PESTAÑA 3: RESTAURAR DESDE ARCHIVO */}
        {/* ========================================================================= */}
        {tabActiva === 'restaurar' && (
          <div className="flex flex-col gap-3">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5">
              <ExclamationTriangleIcon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className={`text-amber-800 ${currentZoom.textClass}`}>
                <p className="font-bold">Restauración de Base de Datos</p>
                <p className="mt-0.5">
                  Carga un archivo <code>.json</code> generado previamente para restaurar el contenido del sistema.
                </p>
              </div>
            </div>

            {/* Selector de Modo */}
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <span className={`font-bold text-slate-700 block mb-1.5 ${currentZoom.textClass}`}>Modo de Restauración:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className={`p-2 rounded-lg border cursor-pointer flex items-center gap-2 transition-all ${
                  modoRestauracion === 'replace' ? 'bg-indigo-50 border-indigo-400 text-indigo-900' : 'bg-white border-slate-200 text-slate-600'
                }`}>
                  <input
                    type="radio"
                    name="modo"
                    value="replace"
                    checked={modoRestauracion === 'replace'}
                    onChange={() => setModoRestauracion('replace')}
                    className="text-indigo-600"
                  />
                  <div>
                    <p className={`font-bold ${currentZoom.textClass}`}>Reemplazo Limpio</p>
                    <p className="text-[10px] text-slate-500">Vacía las tablas y carga el respaldo</p>
                  </div>
                </label>

                <label className={`p-2 rounded-lg border cursor-pointer flex items-center gap-2 transition-all ${
                  modoRestauracion === 'merge' ? 'bg-indigo-50 border-indigo-400 text-indigo-900' : 'bg-white border-slate-200 text-slate-600'
                }`}>
                  <input
                    type="radio"
                    name="modo"
                    value="merge"
                    checked={modoRestauracion === 'merge'}
                    onChange={() => setModoRestauracion('merge')}
                    className="text-indigo-600"
                  />
                  <div>
                    <p className={`font-bold ${currentZoom.textClass}`}>Fusión / Merge</p>
                    <p className="text-[10px] text-slate-500">Actualiza registros y conserva los demás</p>
                  </div>
                </label>
              </div>
            </div>

            {/* Zona de Arrastrar y Soltar */}
            <div className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-4 text-center bg-slate-50/50 transition-colors">
              <input
                type="file"
                id="backupFileInput"
                accept=".json"
                onChange={(e) => setArchivoSeleccionado(e.target.files[0] || null)}
                className="hidden"
              />
              <label htmlFor="backupFileInput" className="cursor-pointer flex flex-col items-center gap-1.5">
                <DocumentArrowUpIcon className="w-8 h-8 text-indigo-600" />
                <span className={`font-bold text-slate-700 ${currentZoom.textClass}`}>
                  {archivoSeleccionado ? archivoSeleccionado.name : 'Haz clic o arrastra tu archivo .json de respaldo'}
                </span>
                <span className="text-[10px] text-slate-400">
                  {archivoSeleccionado ? `Tamaño: ${(archivoSeleccionado.size / 1024 / 1024).toFixed(2)} MB` : 'Archivos compatibles: .json de respaldo HIS PRO'}
                </span>
              </label>
            </div>

            <div className="flex justify-end pt-0.5">
              <UI.Btn
                variant="primary"
                onClick={() => handleRestaurar(null)}
                disabled={!archivoSeleccionado || cargando}
                className={`flex items-center gap-2 font-bold px-4 ${currentZoom.inputClass}`}
              >
                <ArrowPathIcon className="w-4 h-4" />
                {cargando ? 'Restaurando...' : 'Iniciar Restauración'}
              </UI.Btn>
            </div>
          </div>
        )}

      </div>
    </UI.ModalGeneral>
  );
}
