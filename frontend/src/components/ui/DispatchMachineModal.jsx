import axiosInstance from '@/api/axiosInstance';
import { listaClientes } from '@/api/clientes';
import { listarPacientesPorCliente } from '@/api/cotizaciones';
import { listaOrdenes } from '@/api/ordenes';
import { listaPacientes } from '@/api/paciente';
import { UIClasses } from '@/styles/UIClasses';
import { ArrowPathIcon, BeakerIcon, PaperAirplaneIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { io } from 'socket.io-client';
import CustomSelect from './CustomSelect';
import { UI } from './UI';

const TEST_OPTIONS = [
  { codigo: 'GLU', nombre: 'Glucosa', unidad: 'mg/dL', low: 70, high: 100 },
  { codigo: 'COL', nombre: 'Colesterol', unidad: 'mg/dL', low: 120, high: 200 },
  { codigo: 'HB', nombre: 'Hemoglobina', unidad: 'g/dL', low: 12, high: 16 },
  { codigo: 'PLT', nombre: 'Plaquetas', unidad: '/µL', low: 150, high: 450 },
  { codigo: 'CREA', nombre: 'Creatinina', unidad: 'mg/dL', low: 0.7, high: 1.3 },
  { codigo: 'UREA', nombre: 'Urea', unidad: 'mg/dL', low: 10, high: 50 },
  { codigo: 'TGP', nombre: 'TGP (ALT)', unidad: 'U/L', low: 10, high: 40 },
  { codigo: 'TGO', nombre: 'TGO (AST)', unidad: 'U/L', low: 10, high: 40 }
];

export default function DispatchMachineModal({ isOpen, onClose, initialData = null }) {
  const [loading, setLoading] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [selectedClienteId, setSelectedClienteId] = useState(null);
  const [selectedPacienteId, setSelectedPacienteId] = useState(null);
  const [selectedOrdenId, setSelectedOrdenId] = useState(null);
  
  const [maquinaName, setMaquinaName] = useState('');
  const [selectedTests, setSelectedTests] = useState([]);
  const [equiposDetectados, setEquiposDetectados] = useState([]);
  const [cargandoEquipos, setCargandoEquipos] = useState(false);

  const cargarEquiposDetectados = async () => {
    setCargandoEquipos(true);
    try {
      const resp = await axiosInstance.get('/equipos/detectados');
      const lista = resp.data?.data || [];
      setEquiposDetectados(lista);
      if (lista.length > 0 && !maquinaName) {
        setMaquinaName(lista[0].id);
      }
    } catch (error) {
      console.error('Error al consultar equipos detectados:', error);
    } finally {
      setCargandoEquipos(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    cargarDatosIniciales();
    cargarEquiposDetectados();

    // Precargar datos si provienen de un análisis o fila específica
    if (initialData) {
      if (initialData.ordenId) {
        setSelectedOrdenId(initialData.ordenId);
      }
      if (initialData.pacienteId) {
        setSelectedPacienteId(initialData.pacienteId);
      }
      
      // Mapear analitos del estudio a la lista de pruebas seleccionadas
      if (Array.isArray(initialData.parametros) && initialData.parametros.length > 0) {
        const tests = initialData.parametros.map(p => ({
          codigo: p.nombre ? p.nombre.slice(0, 6).toUpperCase().replace(/\s+/g, '') : 'TEST',
          nombre: p.nombre,
          unidad: p.unidad || '',
          low: p.valorReferenciaMin ?? 70,
          high: p.valorReferenciaMax ?? 100
        }));
        setSelectedTests(tests);
      } else {
        setSelectedTests([]);
      }
    } else {
      setSelectedClienteId(null);
      setSelectedPacienteId(null);
      setSelectedOrdenId(null);
      setSelectedTests([]);
    }

    // Conectar WebSocket para recibir detecciones de hardware en tiempo real
    const defaultApiHost = `${window.location.protocol}//${window.location.hostname}:3000`;
    const socket = io((import.meta.env.VITE_API_URL || defaultApiHost).replace(/\/api$/, ''), {
      auth: { token: localStorage.getItem('token') },
      transports: ['polling', 'websocket'],
      withCredentials: true,
      reconnection: true
    });

    const onDetectadas = (lista) => {
      if (Array.isArray(lista)) {
        setEquiposDetectados(lista);
      }
    };

    const onConectada = (nuevoEquipo) => {
      toast.info(`🔬 ¡Nuevo analizador detectado: ${nuevoEquipo.nombre} (${nuevoEquipo.tipoConexion})!`, {
        icon: '🔌'
      });
      setEquiposDetectados(prev => {
        if (prev.some(e => e.id === nuevoEquipo.id)) return prev;
        return [nuevoEquipo, ...prev];
      });
    };

    const onDesconectada = (data) => {
      toast.warn(`🔌 Analizador desconectado: ${data.nombre || data.id}`);
      setEquiposDetectados(prev => prev.filter(e => e.id !== data.id));
    };

    socket.on('maquinas:detectadas', onDetectadas);
    socket.on('maquina:conectada', onConectada);
    socket.on('maquina:desconectada', onDesconectada);

    return () => {
      socket.off('maquinas:detectadas', onDetectadas);
      socket.off('maquina:conectada', onConectada);
      socket.off('maquina:desconectada', onDesconectada);
      socket.disconnect();
    };
  }, [isOpen, initialData]);

  const cargarDatosIniciales = async () => {
    try {
      const [respClientes, respOrdenes] = await Promise.all([
        listaClientes(),
        listaOrdenes()
      ]);
      const listOrd = respOrdenes.data || [];
      setClientes(respClientes.data || []);
      setOrdenes(listOrd);

      // Si initialData tiene folio pero no ordenId, intentar vincular por folio
      if (initialData?.folioOrden && !selectedOrdenId) {
        const found = listOrd.find(o => o.folio === initialData.folioOrden);
        if (found) setSelectedOrdenId(found._id);
      }
    } catch (error) {
      console.error('Error al cargar datos referenciales:', error);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const fetchPacientes = async () => {
      try {
        if (selectedClienteId) {
          const resp = await listarPacientesPorCliente(selectedClienteId);
          setPacientes(Array.isArray(resp.data) ? resp.data : []);
        } else {
          const resp = await listaPacientes();
          const listPac = Array.isArray(resp.data) ? resp.data : [];
          setPacientes(listPac);

          // Vincular paciente por nombre si no se tenía el ID
          if (initialData?.pacienteNombre && !selectedPacienteId) {
            const found = listPac.find(p => p.nombre?.toLowerCase().includes(initialData.pacienteNombre.toLowerCase()));
            if (found) setSelectedPacienteId(found._id);
          }
        }
      } catch (error) {
        console.error('Error al cargar pacientes:', error);
      }
    };
    fetchPacientes();
  }, [selectedClienteId, isOpen]);

  const toggleTest = (test) => {
    setSelectedTests(prev => {
      if (prev.find(t => t.codigo === test.codigo)) {
        return prev.filter(t => t.codigo !== test.codigo);
      } else {
        return [...prev, test];
      }
    });
  };

  const handleDispatch = async () => {
    if (!selectedPacienteId && !selectedOrdenId && !initialData?.pacienteNombre) {
      toast.warning('Debe seleccionar un paciente o una orden para vincular el ensayo.');
      return;
    }
    if (selectedTests.length === 0) {
      toast.warning('Debe seleccionar al menos un parámetro a analizar.');
      return;
    }
    if (!maquinaName.trim()) {
      toast.warning('Debe nombrar la máquina/equipo (ej. MÁQUINA-SIM-01).');
      return;
    }

    let pacienteFinal = initialData?.pacienteNombre || 'Paciente Simulación';
    let folioFinal = initialData?.folioOrden || ('SIM-' + Date.now().toString().slice(-4));

    if (selectedPacienteId) {
      const p = pacientes.find(x => x._id === selectedPacienteId);
      if (p) pacienteFinal = p.nombre;
    } else if (selectedOrdenId) {
      const o = ordenes.find(x => x._id === selectedOrdenId);
      if (o) {
        pacienteFinal = o.pacienteNombre;
        folioFinal = o.folio;
      }
    }

    setLoading(true);
    try {
      await axiosInstance.post('/procesos/iniciar', {
        idMaquina: maquinaName,
        paciente: pacienteFinal,
        folioOrden: folioFinal,
        analisis: initialData?.nombreAnalisis || ('Análisis Personalizado (' + selectedTests.length + ' pruebas)'),
        parametrosSolicitados: selectedTests
      });

      toast.success(`🚀 Petición enviada al analizador ${maquinaName} exitosamente.`);
      onClose();
    } catch (error) {
      toast.error('Error al iniciar el proceso en la máquina.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <UI.ModalGeneral
      titulo="🎛️ Despachar Orden a Equipo Analizador LIS"
      subtitulo={initialData ? `Enviando ${initialData.nombreAnalisis || 'Estudio'} para ${initialData.pacienteNombre || 'Paciente'}` : 'Seleccione la orden y el analizador para procesar la muestra'}
      mostrar={isOpen}
      onClose={onClose}
      tamano="3xl"
    >
      <div className="space-y-6 py-2">
        
        {/* Banner de datos precargados si viene de un estudio específico */}
        {initialData && (
          <div className="p-3 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-300/60 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-emerald-600 text-white rounded-lg shadow-sm">
                <SparklesIcon className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs font-black text-slate-800">
                  {initialData.nombreAnalisis} {initialData.folioOrden ? `(${initialData.folioOrden})` : ''}
                </p>
                <p className="text-[11px] text-slate-600 font-medium">
                  Paciente: <span className="font-bold text-emerald-800">{initialData.pacienteNombre || 'General'}</span> • {selectedTests.length} analitos listos
                </p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
              Precargado
            </span>
          </div>
        )}

        {/* Vinculación */}
        <UI.Box variant="gray" padding="p-4" className="space-y-4">
          <p className={UIClasses.text.caption + ' px-2'}>1. Vinculación del Paciente / Orden</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <CustomSelect 
              label="Cliente (Opcional)"
              placeholder="Todos los clientes..."
              options={clientes.map(c => ({ value: c._id, label: c.nombre, ...c }))}
              value={selectedClienteId}
              onChange={(val) => {
                setSelectedClienteId(val);
                setSelectedPacienteId(null);
                setSelectedOrdenId(null);
              }}
            />
            <CustomSelect 
              label="Paciente"
              placeholder="Buscar paciente..."
              options={pacientes.map(p => ({ value: p._id, label: p.nombre, ...p }))}
              value={selectedPacienteId}
              onChange={(val) => {
                setSelectedPacienteId(val);
                setSelectedOrdenId(null);
              }}
            />
            <CustomSelect 
              label="Orden (Folio)"
              placeholder="Buscar folio..."
              options={ordenes.map(o => {
                const folio = o.folio || o.folioOrden || ('ORD-' + (o._id ? String(o._id).slice(-4).toUpperCase() : '0000'));
                const pacienteStr = o.pacienteNombre || (typeof o.paciente === 'string' ? o.paciente : o.paciente?.nombre) || o.servicio || 'Orden General';
                return {
                  value: o._id,
                  label: `${folio} - ${pacienteStr}`,
                  ...o
                };
              })}
              value={selectedOrdenId}
              onChange={(val) => {
                setSelectedOrdenId(val);
                setSelectedPacienteId(null);
                setSelectedClienteId(null);
              }}
            />
          </div>
        </UI.Box>

        {/* Configuración del equipo */}
        <UI.Box variant="card" padding="p-4" className="space-y-4 shadow-sm border-indigo-100">
          <div className="flex justify-between items-center px-2 flex-wrap gap-2">
            <p className={UIClasses.text.highlightCaption}>2. Configuración del Analizador LIS</p>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Detección en tiempo real activa
              </span>
              <button
                type="button"
                onClick={cargarEquiposDetectados}
                disabled={cargandoEquipos}
                className="p-1 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                title="Escanear puertos y red ahora"
              >
                <ArrowPathIcon className={`w-3.5 h-3.5 ${cargandoEquipos ? 'animate-spin text-indigo-600' : ''}`} />
              </button>
            </div>
          </div>

          {/* Chips de equipos detectados automáticamente en vivo */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-500 px-1 flex items-center justify-between">
              <span>Equipos detectados en vivo (LAN / USB / Bluetooth):</span>
              <span className="text-[10px] text-slate-400 font-bold">{equiposDetectados.length} en línea</span>
            </label>
            {equiposDetectados.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {equiposDetectados.map(eq => {
                  const active = maquinaName === eq.id || maquinaName === eq.nombre;
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => setMaquinaName(eq.id)}
                      className={`text-xs px-3 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all cursor-pointer ${
                        active 
                          ? 'bg-indigo-600 text-white border-indigo-700 font-bold shadow-sm ring-2 ring-indigo-200' 
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300 font-medium'
                      }`}
                    >
                      <span>{eq.icon || '🔬'}</span>
                      <span>{eq.nombre}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${active ? 'bg-indigo-700 text-indigo-100' : 'bg-slate-200 text-slate-600'}`}>
                        {eq.tipoConexion}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50/80 border border-dashed border-slate-200 rounded-2xl text-center space-y-1">
                <p className="text-xs font-bold text-slate-600 flex items-center justify-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                  Esperando conexión de analizadores por puerto USB o Red LAN
                </p>
                <p className="text-[10px] text-slate-400 font-medium">
                  Conecte el cable USB del equipo a la computadora o encienda el analizador en la red local para despachar la orden.
                </p>
              </div>
            )}
          </div>
          
          <UI.Input
            label="Identificador Manual / Nombre del Equipo"
            value={maquinaName}
            onChange={(e) => setMaquinaName(e.target.value)}
            placeholder="Ej. MÁQUINA-HEMATOLOGIA-A"
          />

          <div className="space-y-3">
            <div className="flex justify-between items-center px-1">
              <label className="text-xs font-bold text-slate-600">Parámetros a solicitar a la máquina</label>
              <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-1 rounded font-black border border-indigo-100/50">
                {selectedTests.length} seleccionados
              </span>
            </div>
            
            {/* Si hay analitos específicos del estudio, mostrarlos arriba */}
            {initialData && Array.isArray(initialData.parametros) && initialData.parametros.length > 0 && (
              <div className="p-2.5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-1.5">
                <span className="text-[11px] font-bold text-indigo-900 block">
                  Analitos configurados para {initialData.nombreAnalisis}:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {initialData.parametros.map((p, idx) => (
                    <span key={idx} className="text-[11px] px-2 py-0.5 bg-white text-indigo-700 rounded-md border border-indigo-200 font-medium shadow-2xs">
                      {p.nombre} {p.unidad ? `(${p.unidad})` : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
              {TEST_OPTIONS.map(test => {
                const isSelected = selectedTests.some(t => t.codigo === test.codigo || t.nombre?.toLowerCase() === test.nombre.toLowerCase());
                return (
                  <div 
                    key={test.codigo}
                    onClick={() => toggleTest(test)}
                    className={`
                      border rounded-xl p-2 cursor-pointer transition-all flex items-center justify-between
                      ${isSelected ? 'bg-indigo-600 border-indigo-700 text-white shadow-md' : 'bg-white border-slate-200 hover:border-indigo-300'}
                    `}
                  >
                    <div className="flex flex-col">
                      <span className={`text-[10px] font-black uppercase tracking-tighter ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                        {test.codigo}
                      </span>
                      <span className={`text-xs font-bold truncate max-w-[100px] ${isSelected ? 'text-white' : 'text-slate-700'}`}>
                        {test.nombre}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </UI.Box>

        {/* Footer actions */}
        <div className="flex justify-between items-center pt-2">
           <div className="flex bg-orange-50 p-3 rounded-2xl items-center gap-3 border border-orange-100">
              <BeakerIcon className="w-6 h-6 text-orange-400" />
              <div className="flex flex-col">
                 <span className="text-[10px] text-orange-600 font-bold uppercase tracking-widest">Tiempo Estimado</span>
                 <span className="text-sm font-black text-orange-700">
                    {selectedTests.length > 0 ? (selectedTests.length * 5) + ' segundos' : '---'}
                 </span>
              </div>
           </div>

           <div className="flex gap-3">
             <UI.Btn variant="secondary" onClick={onClose}>
               Cancelar
             </UI.Btn>
             <UI.Btn onClick={handleDispatch} disabled={loading} variant="primary" icon={PaperAirplaneIcon}>
                {loading ? 'Enviando...' : 'Enviar a Máquina'}
             </UI.Btn>
           </div>
        </div>
      </div>
    </UI.ModalGeneral>
  );
}
