import axiosInstance from '@/api/axiosInstance';
import { listaClientes } from '@/api/clientes';
import { listarPacientesPorCliente } from '@/api/cotizaciones';
import { listaOrdenes } from '@/api/ordenes';
import { listaPacientes } from '@/api/paciente';
import ModalGeneral from '@/functions/ModalGeneral';
import { BeakerIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { UIClasses } from '../../../src/styles/UIClasses';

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

export default function DispatchMachineModal({ isOpen, onClose }) {
  const [loading, setLoading] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [selectedClienteId, setSelectedClienteId] = useState(null);
  const [selectedPacienteId, setSelectedPacienteId] = useState(null);
  const [selectedOrdenId, setSelectedOrdenId] = useState(null);
  
  const [maquinaName, setMaquinaName] = useState('MÁQUINA-SIM-01');
  const [selectedTests, setSelectedTests] = useState([]);

  useEffect(() => {
    if (isOpen) {
      cargarDatosIniciales();
      setSelectedClienteId(null);
      setSelectedPacienteId(null);
      setSelectedOrdenId(null);
      setSelectedTests([]);
    }
  }, [isOpen]);

  const cargarDatosIniciales = async () => {
    try {
      const [respClientes, respOrdenes] = await Promise.all([
        listaClientes(),
        listaOrdenes()
      ]);
      setClientes(respClientes.data);
      setOrdenes(respOrdenes.data);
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
          setPacientes(Array.isArray(resp.data) ? resp.data : []);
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
    if (!selectedPacienteId && !selectedOrdenId) {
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

    let pacienteFinal = 'Paciente Simulación';
    let folioFinal = 'SIM-' + Date.now().toString().slice(-4);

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
        analisis: 'Análisis Personalizado (' + selectedTests.length + ' pruebas)',
        parametrosSolicitados: selectedTests
      });

      toast.success('Petición enviada al equipo exitosamente.');
      onClose();
    } catch (error) {
      toast.error('Error al iniciar el proceso en la máquina.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalGeneral
      titulo="🎛️ Despachar Orden a Equipo"
      mostrar={isOpen}
      onClose={onClose}
    >
      <div className="space-y-6 py-2">
        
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
              options={ordenes.map(o => ({ value: o._id, label: `${o.folio} - ${o.pacienteNombre}`, ...o }))}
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
          <p className={UIClasses.text.highlightCaption + ' px-2'}>2. Configuración del Equipo</p>
          
          <UI.Input
            label="Identificador del Equipo"
            value={maquinaName}
            onChange={(e) => setMaquinaName(e.target.value)}
            placeholder="Ej. MÁQUINA-HEMATOLOGIA-A"
          />

          <div className="space-y-3">
            <div className="flex justify-between items-center px-1">
              <label className="text-xs font-bold text-slate-600">Parámetros a solicitar</label>
              <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-1 rounded font-black border border-indigo-100/50">
                {selectedTests.length} seleccionados
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
              {TEST_OPTIONS.map(test => {
                const isSelected = selectedTests.some(t => t.codigo === test.codigo);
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
             <button onClick={onClose} className={UIClasses.buttons.secondary}>
               Cancelar
             </button>
             <button 
                onClick={handleDispatch}
                disabled={loading}
                className={`${UIClasses.buttons.primary} !bg-indigo-600`}
              >
                {loading ? 'Enviando...' : (
                  <>
                    <PaperAirplaneIcon className="w-4 h-4" />
                    Enviar a Máquina
                  </>
                )}
             </button>
           </div>
        </div>
      </div>
    </ModalGeneral>
  );
}

