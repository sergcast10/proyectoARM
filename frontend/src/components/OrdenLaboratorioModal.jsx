import { listaClientes } from '@/api/clientes';
import { listarEstudios } from '@/api/laboratorio';
import { listarMedicos } from '@/api/medicos';
import { listaPacientes } from '@/api/paciente';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import {
  BeakerIcon,
  CalculatorIcon,
  CheckCircleIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
  UserCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Swal from 'sweetalert2';

const itemManualLabSchema = z.object({
  estudio: z.string().trim().min(1, 'Ingresa el nombre del análisis de laboratorio'),
  codigo: z.string().optional().default(''),
  precio: z
    .string()
    .trim()
    .min(1, 'Ingresa un precio')
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, 'Ingresa un precio mayor a $0'),
  iva: z.enum(['16', '8', '0'])
});

// 🔬 Catálogo Maestro de Análisis Clínicos Frecuentes
const ANALISIS_LABORATORIO_PREDEFINIDOS = [
  { codigo: 'GLU', nombre: 'Glucosa en Ayuno', area: 'Química Clínica', precioSugerido: 90, icon: '🧪' },
  { codigo: 'BH', nombre: 'Biometría Hemática Completa', area: 'Hematología', precioSugerido: 180, icon: '🩸' },
  { codigo: 'QS6', nombre: 'Química Sanguínea (6 Elementos)', area: 'Química Clínica', precioSugerido: 350, icon: '🔬' },
  { codigo: 'COL', nombre: 'Perfil de Lípidos / Colesterol', area: 'Química Clínica', precioSugerido: 260, icon: '🫀' },
  { codigo: 'EGO', nombre: 'Examen General de Orina (EGO)', area: 'Urianálisis', precioSugerido: 120, icon: '🟡' },
  { codigo: 'HB', nombre: 'Hemoglobina Glicosilada (HbA1c)', area: 'Hematología', precioSugerido: 280, icon: '🩸' },
  { codigo: 'CREA', nombre: 'Creatinina y Urea Sérica', area: 'Función Renal', precioSugerido: 150, icon: '💧' },
  { codigo: 'PFH', nombre: 'Pruebas de Función Hepática (TGO/TGP)', area: 'Enzimología', precioSugerido: 320, icon: '🧬' },
  { codigo: 'TP', nombre: 'Tiempos de Coagulación (TP / TTPa)', area: 'Coagulación', precioSugerido: 220, icon: '⏱️' },
  { codigo: 'HCG', nombre: 'Prueba de Embarazo (Fracción Beta)', area: 'Inmunología', precioSugerido: 200, icon: '👶' },
  { codigo: 'ELEC', nombre: 'Electrolitos Séricos (6 Parámetros)', area: 'Electrolitos', precioSugerido: 380, icon: '⚡' },
  { codigo: 'TSH', nombre: 'Perfil Tiroideo (TSH, T3, T4)', area: 'Endocrinología', precioSugerido: 450, icon: '🦋' }
];

export default function OrdenLaboratorioModal({
  mostrar,
  setMostrar,
  orden,
  setOrden,
  capturarOrden
}) {
  const styles = UIClasses.ordenModal;

  // Catálogos
  const [clientes, setClientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [catalogoEstudios, setCatalogoEstudios] = useState([]);
  const [pacientes, setPacientes] = useState([]);

  // Paciente
  const [modoPaciente, setModoPaciente] = useState('padron');
  const [busquedaPaciente, setBusquedaPaciente] = useState('');
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);
  const [pacienteNombre, setPacienteNombre] = useState('');
  const [pacienteTelefono, setPacienteTelefono] = useState('');
  const [mostrarDropdownPacientes, setMostrarDropdownPacientes] = useState(false);
  const pacienteDropdownRef = useRef(null);

  // Configuración de la Orden de Laboratorio
  const [clienteAsignado, setClienteAsignado] = useState('Todos (Público General)');
  const [medicoSolicitante, setMedicoSolicitante] = useState('');
  const [tituloOrden, setTituloOrden] = useState('');

  // Búsqueda en Catálogo de Laboratorio
  const [busquedaEstudio, setBusquedaEstudio] = useState('');
  const [mostrarDropdownEstudios, setMostrarDropdownEstudios] = useState(false);
  const [mostrarCapturaManual, setMostrarCapturaManual] = useState(false);
  const estudioDropdownRef = useRef(null);

  // Lista de Análisis Clínicos Agregados a la Orden
  const [estudiosCapturados, setEstudiosCapturados] = useState([]);

  // Formulario Manual validado con React Hook Form + Zod
  const {
    register: registerManual,
    handleSubmit: handleSubmitManual,
    setValue: setValueManual,
    watch: watchManual,
    reset: resetManual,
    formState: { errors: errorsManual }
  } = useForm({
    resolver: zodResolver(itemManualLabSchema),
    defaultValues: {
      estudio: '',
      codigo: '',
      precio: '',
      iva: '16'
    }
  });

  const ivaManual = watchManual('iva');

  // Edición en Línea en la Tabla
  const [filaEditando, setFilaEditando] = useState(null);
  const [filaTemporal, setFilaTemporal] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [filtroAreaPills, setFiltroAreaPills] = useState('todas');

  // Cargar Catálogos Iniciales
  useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        const [resClientes, resMedicos, resEstudios, resPacientes] = await Promise.all([
          listaClientes(),
          listarMedicos(),
          listarEstudios().catch(() => ({ data: [] })),
          listaPacientes().catch(() => ({ data: [] }))
        ]);
        const listaC = resClientes.data || [];
        const listaM = resMedicos.data || [];
        const listaE = resEstudios.data?.data || resEstudios.data || [];
        const listaP = resPacientes.data?.data || resPacientes.data || [];

        setClientes(listaC);
        setMedicos(listaM);
        setCatalogoEstudios(listaE);
        setPacientes(listaP);

        if (listaM.length > 0 && !medicoSolicitante) {
          setMedicoSolicitante(listaM[0].nombre);
        }
      } catch (error) {
        console.error('Error al cargar catálogos en OrdenLaboratorioModal:', error);
      }
    };
    if (mostrar) cargarCatalogos();
  }, [mostrar]);

  // Clic fuera de dropdowns
  useEffect(() => {
    const handleClickAfuera = (e) => {
      if (pacienteDropdownRef.current && !pacienteDropdownRef.current.contains(e.target)) {
        setMostrarDropdownPacientes(false);
      }
      if (estudioDropdownRef.current && !estudioDropdownRef.current.contains(e.target)) {
        setMostrarDropdownEstudios(false);
      }
    };
    document.addEventListener('mousedown', handleClickAfuera);
    return () => document.removeEventListener('mousedown', handleClickAfuera);
  }, []);

  // Cargar Orden al Abrir
  useEffect(() => {
    if (!mostrar) return;

    if (orden && orden._id) {
      setTituloOrden(orden.servicio || '');
      setPacienteNombre(orden.paciente?.nombre || orden.cliente || '');
      setPacienteTelefono(orden.paciente?.telefono || '');
      setBusquedaPaciente(orden.paciente?.nombre || orden.cliente || '');
      setPacienteSeleccionado(orden.paciente || null);
      setModoPaciente(orden.paciente?._id ? 'padron' : 'rapido');

      const primerCliente = orden.grupoServicio?.[0]?.cliente || orden.cliente || 'Todos (Público General)';
      const primerMedico = orden.grupoServicio?.[0]?.medico || orden.medico || medicos[0]?.nombre || '';
      setClienteAsignado(primerCliente);
      setMedicoSolicitante(primerMedico);

      if (Array.isArray(orden.grupoServicio) && orden.grupoServicio.length > 0) {
        const formateados = orden.grupoServicio.map((s, idx) => {
          const precioNum = Number(s.precio || 0);
          const ivaNum = Number(s.iva != null ? s.iva : 16);
          const totalNum = Number(s.total || (precioNum + (precioNum * ivaNum) / 100));
          return {
            id: s._id || `temp-${idx}-${Date.now()}`,
            estudio: s.estudio || s.servicio || `Estudio #${idx + 1}`,
            codigo: s.codigo || '',
            cliente: s.cliente || primerCliente,
            medico: s.medico || primerMedico,
            precio: precioNum,
            iva: ivaNum,
            total: totalNum
          };
        });
        setEstudiosCapturados(formateados);
      } else {
        setEstudiosCapturados([]);
      }
    } else {
      setTituloOrden('');
      setPacienteNombre('');
      setPacienteTelefono('');
      setBusquedaPaciente('');
      setPacienteSeleccionado(null);
      setModoPaciente('padron');
      setClienteAsignado('Todos (Público General)');
      setMedicoSolicitante(medicos[0]?.nombre || '');
      setEstudiosCapturados([]);
      setBusquedaEstudio('');
      setMostrarCapturaManual(false);
      resetManual({ estudio: '', codigo: '', precio: '', iva: '16' });
      setFilaEditando(null);
      setFilaTemporal({});
    }
  }, [mostrar, orden, medicos, resetManual]);

  const cerrarModal = () => {
    setFilaEditando(null);
    setFilaTemporal({});
    if (typeof setOrden === 'function') setOrden({});
    setMostrar(false);
  };

  // Filtrado de pacientes predictivo
  const pacientesFiltrados = useMemo(() => {
    if (!busquedaPaciente.trim()) return pacientes.slice(0, 8);
    const term = busquedaPaciente.toLowerCase().trim();
    return pacientes.filter((p) => {
      const nc = `${p.nombre || ''} ${p.apellidoPaterno || ''} ${p.apellidoMaterno || ''}`.toLowerCase();
      const tel = (p.telefono || '').toLowerCase();
      const curp = (p.curp || '').toLowerCase();
      return nc.includes(term) || tel.includes(term) || curp.includes(term);
    }).slice(0, 8);
  }, [pacientes, busquedaPaciente]);

  const handleSeleccionarPacientePadron = (p) => {
    const nc = `${p.nombre || ''} ${p.apellidoPaterno || ''} ${p.apellidoMaterno || ''}`.trim();
    setPacienteSeleccionado(p);
    setPacienteNombre(nc);
    setPacienteTelefono(p.telefono || '');
    setBusquedaPaciente(nc);
    setMostrarDropdownPacientes(false);
  };

  // ⚡ Agregar en 1-Clic Análisis Clínico Frecuente
  const handleAgregar1Click = (item) => {
    const nom = item.nombre || item.nombreAnalisis;
    const cod = item.codigo || '';

    const enCat = catalogoEstudios.find(
      (e) => (e.nombreAnalisis || e.nombre || '').toLowerCase() === nom.toLowerCase()
    );
    const precioBase = enCat 
      ? Number(enCat.precio || enCat.precioBase || item.precioSugerido || 0) 
      : Number(item.precioSugerido || 0);

    const ivaNum = 16;
    const totalNum = precioBase + (precioBase * ivaNum) / 100;

    const nuevo = {
      id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      estudio: nom,
      codigo: cod,
      cliente: clienteAsignado,
      medico: medicoSolicitante || (medicos[0]?.nombre || 'Sin médico'),
      precio: precioBase,
      iva: ivaNum,
      total: totalNum
    };

    setEstudiosCapturados((prev) => [...prev, nuevo]);

    const t = document.getElementById('lab-toast-elem');
    if (t) {
      t.textContent = `✓ ${nom} agregado a la orden`;
      t.style.opacity = '1';
      setTimeout(() => { if (t) t.style.opacity = '0'; }, 1600);
    }
  };

  // Filtrado de Estudios en Catálogo
  const estudiosFiltrados = useMemo(() => {
    if (!busquedaEstudio.trim()) return [];
    const term = busquedaEstudio.toLowerCase().trim();
    return catalogoEstudios.filter((e) => {
      const nom = (e.nombreAnalisis || e.nombre || '').toLowerCase();
      const cod = (e.codigo || '').toLowerCase();
      const area = (e.area || e.categoria || '').toLowerCase();
      return nom.includes(term) || cod.includes(term) || area.includes(term);
    }).slice(0, 10);
  }, [catalogoEstudios, busquedaEstudio]);

  const handleSeleccionarEstudioCatalogo = (estudio) => {
    handleAgregar1Click({
      nombre: estudio.nombreAnalisis || estudio.nombre,
      codigo: estudio.codigo || '',
      precioSugerido: estudio.precio || estudio.precioBase || 0
    });
    setBusquedaEstudio('');
    setMostrarDropdownEstudios(false);
  };

  // Agregar Manual validado con Zod
  const onAgregarManual = (data) => {
    const nom = data.estudio.trim();
    const precioNum = parseFloat(data.precio);
    const ivaNum = parseFloat(data.iva || '16');
    const totalNum = precioNum + (precioNum * ivaNum) / 100;

    const nuevo = {
      id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      estudio: nom,
      codigo: data.codigo || '',
      cliente: clienteAsignado,
      medico: medicoSolicitante || (medicos[0]?.nombre || 'Sin médico'),
      precio: precioNum,
      iva: ivaNum,
      total: totalNum
    };

    setEstudiosCapturados((prev) => [...prev, nuevo]);
    resetManual({ estudio: '', codigo: '', precio: '', iva: '16' });
    setMostrarCapturaManual(false);
  };

  // Edición en Línea
  const handleIniciarEdicion = (fila, index) => {
    setFilaEditando(index);
    setFilaTemporal({ ...fila });
  };

  const handleGuardarEdicion = () => {
    if (filaEditando === null) return;
    const precioNum = parseFloat(filaTemporal.precio || 0);
    const ivaNum = parseFloat(filaTemporal.iva || 16);
    const totalNum = precioNum + (precioNum * ivaNum) / 100;

    const copia = [...estudiosCapturados];
    copia[filaEditando] = {
      ...filaTemporal,
      precio: precioNum,
      iva: ivaNum,
      total: totalNum
    };
    setEstudiosCapturados(copia);
    setFilaEditando(null);
    setFilaTemporal({});
  };

  const handleCancelarEdicion = () => {
    setFilaEditando(null);
    setFilaTemporal({});
  };

  const handleEliminarItem = (index) => {
    setEstudiosCapturados((prev) => prev.filter((_, i) => i !== index));
    if (filaEditando === index) {
      setFilaEditando(null);
      setFilaTemporal({});
    }
  };

  // Totales
  const totales = useMemo(() => {
    const subtotal = estudiosCapturados.reduce((sum, item) => sum + Number(item.precio || 0), 0);
    const totalIVA = estudiosCapturados.reduce((sum, item) => {
      const p = Number(item.precio || 0);
      const ivaTasa = Number(item.iva || 0);
      return sum + (p * ivaTasa) / 100;
    }, 0);
    const totalGeneral = subtotal + totalIVA;

    return {
      cantidad: estudiosCapturados.length,
      subtotal,
      totalIVA,
      totalGeneral
    };
  }, [estudiosCapturados]);

  // Guardar Orden de Laboratorio
  const handleGuardarOrden = async () => {
    if (estudiosCapturados.length === 0) {
      return Swal.fire('Atención', 'Debes agregar al menos un análisis clínico a la orden', 'warning');
    }

    const pacienteFinal = pacienteNombre.trim() || 'Público General';
    const codigosEstudios = estudiosCapturados.map((s) => s.codigo || s.estudio).slice(0, 3).join(', ');
    const mas = estudiosCapturados.length > 3 ? ` (+${estudiosCapturados.length - 3})` : '';

    const tituloFinal = tituloOrden.trim() || `Laboratorio - ${pacienteFinal} [${codigosEstudios}${mas}]`;

    setGuardando(true);
    try {
      const payload = {
        _id: orden?._id || undefined,
        folio: orden?.folio || undefined,
        servicio: tituloFinal,
        tipo: 'laboratorio',
        paciente: {
          _id: pacienteSeleccionado?._id || undefined,
          nombre: pacienteFinal,
          telefono: pacienteTelefono.trim()
        },
        medico: medicoSolicitante || 'Sin médico',
        cliente: clienteAsignado,
        estado: orden?.estado || 'pendiente',
        resultadoId: orden?.resultadoId || undefined,
        grupoServicio: estudiosCapturados.map((s) => {
          const idEsTemporal = String(s.id).startsWith('temp-') || String(s.id).startsWith('new-');
          return {
            _id: idEsTemporal ? undefined : s.id,
            cliente: s.cliente || clienteAsignado,
            medico: s.medico || medicoSolicitante || 'Sin médico',
            servicio: s.estudio,
            estudio: s.estudio,
            tipo: 'laboratorio',
            codigo: s.codigo || '',
            precio: Number(s.precio || 0),
            iva: Number(s.iva != null ? s.iva : 16),
            total: Number(s.total || 0)
          };
        })
      };

      if (typeof setOrden === 'function') setOrden(payload);
      if (typeof capturarOrden === 'function') await capturarOrden(payload);
      cerrarModal();
    } catch (err) {
      console.error('Error al guardar orden de laboratorio:', err);
      Swal.fire('Error', 'No se pudo guardar la orden de laboratorio clínico', 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <UI.ModalGeneral
      titulo={orden?._id ? 'Editar Orden de Laboratorio Clínico' : 'Nueva Orden de Laboratorio Clínico'}
      mostrar={mostrar}
      onClose={cerrarModal}
      tamano="6xl"
      footer={
        <UI.Flex justify="between" items="center" className="w-full">
          <UI.Flex items="center" gap={3}>
            <UI.Badge
              text={`${totales.cantidad} ${totales.cantidad === 1 ? 'Análisis Clínico' : 'Análisis Clínicos'}`}
              variant={totales.cantidad > 0 ? 'success' : 'neutral'}
            />
            <div className="text-xs text-slate-500 font-medium hidden sm:flex items-center gap-2">
              <span>Subtotal: <strong className="text-slate-800">${totales.subtotal.toFixed(2)}</strong></span>
              <span>•</span>
              <span>IVA: <strong className="text-slate-800">${totales.totalIVA.toFixed(2)}</strong></span>
              <span>•</span>
              <span className="text-sm font-black text-indigo-700 font-mono">
                Total: ${totales.totalGeneral.toFixed(2)} MXN
              </span>
            </div>
          </UI.Flex>

          <UI.Flex items="center" gap={3}>
            <UI.Btn type="button" onClick={cerrarModal} variant="secondary">
              Cancelar
            </UI.Btn>
            <UI.Btn
              type="button"
              variant="primary"
              icon={CheckCircleIcon}
              onClick={handleGuardarOrden}
              disabled={guardando || estudiosCapturados.length === 0}
            >
              {guardando ? 'Guardando...' : orden?._id ? 'Actualizar Orden Lab' : 'Guardar Orden de Laboratorio'}
            </UI.Btn>
          </UI.Flex>
        </UI.Flex>
      }
    >
      <UI.Stack gap={5}>
        
        {/* Toast Flotante */}
        <div
          id="lab-toast-elem"
          className="fixed top-5 right-5 z-[9999] pointer-events-none transition-all duration-300 opacity-0 bg-indigo-600 text-white font-bold text-xs py-2 px-4 rounded-xl shadow-xl flex items-center gap-2"
        >
          ✓ Agregado
        </div>

        {/* 🔬 SECCIÓN 1: Paciente y Asignación */}
        <UI.Box variant="bordered" className="bg-indigo-50/20 !p-5 rounded-2xl border-indigo-100">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-indigo-100">
            <UI.Flex items="center" gap={2}>
              <UserCircleIcon className="w-5 h-5 text-indigo-600" />
              <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950">
                1. Paciente y Médico Solicitante
              </h3>
            </UI.Flex>
          </div>

          <UI.Grid cols={1} md={12} gap={4}>
            {/* Nombre del Paciente */}
            <div className="md:col-span-6">
              <UI.Input
                label="Nombre del Paciente"
                placeholder="Ej. Juan Pérez López"
                value={pacienteNombre}
                onChange={(e) => {
                  setPacienteNombre(e.target.value);
                  setBusquedaPaciente(e.target.value);
                }}
              />
            </div>

            {/* Médico Solicitante */}
            <div className="md:col-span-6">
              <UI.Select
                label="👨‍⚕️ Médico Solicitante"
                value={medicoSolicitante}
                onChange={(val) => {
                  const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                  setMedicoSolicitante(v);
                }}
                options={[
                  { value: 'Sin médico', label: 'Sin médico especificado' },
                  ...medicos.map((m) => ({
                    value: m.nombre,
                    label: m.especialidad ? `Dr(a). ${m.nombre} (${m.especialidad})` : `Dr(a). ${m.nombre}`
                  }))
                ]}
              />
            </div>

            {/* Cliente / Convenio */}
            <div className="md:col-span-6">
              <UI.Select
                label="🏢 Cliente / Empresa (Convenio o Particular)"
                value={clienteAsignado}
                onChange={(val) => {
                  const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                  setClienteAsignado(v);
                }}
                options={[
                  { value: 'Todos (Público General)', label: '🌍 Todos (Público General / Universal)' },
                  ...clientes.map((c) => ({
                    value: c.nombre,
                    label: `🏢 ${c.nombre}`
                  }))
                ]}
              />
            </div>

            {/* Título opcional de la orden */}
            <div className="md:col-span-6">
              <UI.Input
                label="Título / Descripción de la Orden (Opcional)"
                placeholder="Autogenerado al guardar si se deja vacío..."
                value={tituloOrden}
                onChange={(e) => setTituloOrden(e.target.value)}
              />
            </div>
          </UI.Grid>
        </UI.Box>

        {/* 🩸 SECCIÓN 2: Selección Rápida de Estudios Clínicos */}
        <UI.Box variant="highlight" className="bg-indigo-50/40 border-2 border-indigo-200 !p-5 rounded-2xl space-y-4">
          <div className="border-b border-indigo-100 pb-3 flex items-center justify-between">
            <UI.Flex items="center" gap={2}>
              <BeakerIcon className="w-5 h-5 text-indigo-600" />
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950">
                  2. Selección de Análisis Clínicos de Laboratorio
                </h3>
                <p className="text-[11px] text-slate-500">
                  Haz clic en cualquier análisis frecuente para sumarlo en 1 segundo o busca en todo el catálogo.
                </p>
              </div>
            </UI.Flex>
          </div>

          {/* Chips 1-Click con Botones de Categorías LIS */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                <SparklesIcon className="w-4 h-4 text-indigo-500" />
                <span>Tipos de Análisis y Máquinas LIS (1-Clic):</span>
              </label>

              {/* Botones de Categorías */}
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'todas', label: 'Todos', icon: '🌟' },
                  { id: 'Hematología', label: 'Hematología', icon: '🩸' },
                  { id: 'Química Clínica', label: 'Química Sanguínea', icon: '🧪' },
                  { id: 'Urianálisis', label: 'Orina', icon: '🟡' },
                  { id: 'Coagulación', label: 'Coagulación', icon: '⏱️' },
                  { id: 'Endocrinología', label: 'Tiroides/Hormonas', icon: '🦋' }
                ].map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFiltroAreaPills(cat.id)}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                      filtroAreaPills === cat.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-indigo-50'
                    }`}
                  >
                    <span>{cat.icon} {cat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto custom-scrollbar p-1">
              {ANALISIS_LABORATORIO_PREDEFINIDOS
                .filter(an => filtroAreaPills === 'todas' || an.area === filtroAreaPills || (filtroAreaPills === 'Química Clínica' && (an.area === 'Química Clínica' || an.area === 'Función Renal' || an.area === 'Enzimología' || an.area === 'Electrolitos')))
                .map((an) => {
                  const veces = estudiosCapturados.filter(
                    (s) => s.codigo === an.codigo || s.estudio.toLowerCase() === an.nombre.toLowerCase()
                  ).length;

                  return (
                    <button
                      key={an.codigo}
                      type="button"
                      onClick={() => handleAgregar1Click(an)}
                      className={`text-xs px-3 py-1.5 rounded-xl border flex items-center gap-2 transition-all cursor-pointer select-none active:scale-95 ${
                        veces > 0
                          ? 'bg-indigo-600 text-white border-indigo-700 font-bold shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 font-medium'
                      }`}
                    >
                      <span>{an.icon}</span>
                      <span className="font-mono text-[10px] uppercase opacity-80">{an.codigo}</span>
                      <span>{an.nombre}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        veces > 0 ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-700'
                      }`}>
                        ${an.precioSugerido}
                      </span>
                      {veces > 0 && <span className="text-[10px]">✓ {veces}</span>}
                    </button>
                  );
              })}
            </div>
          </div>

          {/* Buscador Predictivo */}
          <div className="pt-2 border-t border-indigo-100">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-8 relative" ref={estudioDropdownRef}>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <MagnifyingGlassIcon className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Buscar cualquier estudio en catálogo ({catalogoEstudios.length} registrados):</span>
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Escribe el nombre o código del análisis..."
                    value={busquedaEstudio}
                    onChange={(e) => {
                      setBusquedaEstudio(e.target.value);
                      setMostrarDropdownEstudios(true);
                    }}
                    onFocus={() => setMostrarDropdownEstudios(true)}
                    className={UIClasses.forms.input + " pr-8"}
                  />
                  {busquedaEstudio && (
                    <button
                      type="button"
                      onClick={() => setBusquedaEstudio('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {mostrarDropdownEstudios && busquedaEstudio.trim().length > 0 && (
                  <div className="absolute z-50 left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border border-slate-200 max-h-56 overflow-y-auto">
                    {estudiosFiltrados.length === 0 ? (
                      <div className="p-3 text-center text-xs text-slate-500">
                        No se encontró ningún estudio con "{busquedaEstudio}".
                        <button
                          type="button"
                          onClick={() => {
                            setMostrarCapturaManual(true);
                            setValueManual('estudio', busquedaEstudio, { shouldValidate: true });
                            setMostrarDropdownEstudios(false);
                          }}
                          className="block mx-auto mt-2 text-indigo-600 font-bold hover:underline"
                        >
                          + Capturar manualmente con precio libre
                        </button>
                      </div>
                    ) : (
                      estudiosFiltrados.map((est) => {
                        const nom = est.nombreAnalisis || est.nombre;
                        const precio = est.precio || est.precioBase || 0;
                        return (
                          <div
                            key={est._id || est.codigo || nom}
                            onClick={() => handleSeleccionarEstudioCatalogo(est)}
                            className="p-2.5 text-xs border-b border-slate-100 hover:bg-indigo-50/70 cursor-pointer flex items-center justify-between"
                          >
                            <div>
                              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                                {est.codigo && (
                                  <span className="font-mono text-[10px] bg-slate-100 text-slate-700 px-1 py-0.5 rounded">
                                    {est.codigo}
                                  </span>
                                )}
                                <span>{nom}</span>
                              </p>
                              {est.area && <p className="text-[10px] text-slate-500">Área: {est.area}</p>}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-indigo-600 text-xs">${precio}</span>
                              <span className="bg-indigo-600 text-white text-[10px] px-2 py-0.5 rounded-lg font-bold">
                                + Agregar
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Botón manual */}
              <div className="md:col-span-4 flex items-end">
                <button
                  type="button"
                  onClick={() => setMostrarCapturaManual(!mostrarCapturaManual)}
                  className="w-full text-xs py-2.5 px-3 rounded-xl border border-indigo-200 bg-white text-indigo-700 font-bold hover:bg-indigo-50 flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>{mostrarCapturaManual ? 'Ocultar captura personalizada' : 'Capturar estudio no catalogado'}</span>
                </button>
              </div>
            </div>

            {/* Formulario manual */}
            {mostrarCapturaManual && (
              <form onSubmit={handleSubmitManual(onAgregarManual)} noValidate className="mt-3 p-4 bg-white rounded-2xl border border-indigo-200 space-y-3">
                <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Captura personalizada de análisis clínico:
                </p>
                <UI.Grid cols={1} md={12} gap={3} className="items-end">
                  <div className="md:col-span-5">
                    <UI.Input
                      label="Nombre del Estudio"
                      placeholder="Ej. Tamiz Neonatal Ampliado"
                      required
                      error={errorsManual.estudio?.message}
                      {...registerManual('estudio')}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <UI.Input
                      label="Código (Opcional)"
                      placeholder="Ej. TNA"
                      {...registerManual('codigo')}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <UI.Input
                      label="Precio ($)"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      required
                      error={errorsManual.precio?.message}
                      {...registerManual('precio')}
                    />
                  </div>
                  <div className="md:col-span-1">
                    <UI.Select
                      label="IVA"
                      value={ivaManual}
                      onChange={(val) => {
                        const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                        setValueManual('iva', v, { shouldValidate: true });
                      }}
                      options={[
                        { value: '16', label: '16%' },
                        { value: '8', label: '8%' },
                        { value: '0', label: '0%' }
                      ]}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <UI.Btn type="submit" variant="primary" icon={PlusIcon} size="md" className="w-full">
                      Agregar
                    </UI.Btn>
                  </div>
                </UI.Grid>
              </form>
            )}
          </div>
        </UI.Box>

        {/* 📊 SECCIÓN 3: Estudios Registrados */}
        <UI.Box variant="bordered" className="!p-0 overflow-hidden rounded-2xl shadow-xs">
          <div className="p-3.5 bg-slate-900 text-white flex justify-between items-center">
            <UI.Flex items="center" gap={2}>
              <CalculatorIcon className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-black uppercase tracking-wider">
                3. Estudios Registrados en la Orden ({estudiosCapturados.length})
              </h3>
            </UI.Flex>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">
              Total Lab: ${totales.totalGeneral.toFixed(2)} MXN
            </span>
          </div>

          {estudiosCapturados.length === 0 ? (
            <UI.EmptyState
              icon={BeakerIcon}
              title="No hay análisis agregados"
              subtitle="Toca los chips superiores o busca en el catálogo para agregarlos directamente a la orden."
              className="py-10 bg-transparent border-0"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className={styles.tableHeaderRow}>
                  <tr>
                    <th className="px-5 py-3">Código</th>
                    <th className="px-5 py-3">Análisis Clínico</th>
                    <th className="px-5 py-3">Cliente</th>
                    <th className="px-5 py-3">Médico</th>
                    <th className="px-5 py-3 text-right">Precio ($)</th>
                    <th className="px-5 py-3 text-center">IVA</th>
                    <th className="px-5 py-3 text-right">Total ($)</th>
                    <th className="px-5 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {estudiosCapturados.map((fila, idx) => {
                    const estaEditando = filaEditando === idx;

                    if (estaEditando) {
                      return (
                        <tr key={fila.id || idx} className={styles.tableRowEditing}>
                          <td className="px-5 py-3">
                            <input
                              type="text"
                              className={UIClasses.forms.input + ' !py-1 !px-2 text-xs w-16 font-mono'}
                              value={filaTemporal.codigo || ''}
                              onChange={(e) => setFilaTemporal({ ...filaTemporal, codigo: e.target.value })}
                            />
                          </td>
                          <td className="px-5 py-3">
                            <input
                              type="text"
                              className={UIClasses.forms.input + ' !py-1 !px-2.5 text-xs'}
                              value={filaTemporal.estudio || ''}
                              onChange={(e) => setFilaTemporal({ ...filaTemporal, estudio: e.target.value })}
                            />
                          </td>
                          <td className="px-5 py-3">
                            <UI.Select
                              value={filaTemporal.cliente || clienteAsignado}
                              onChange={(val) => {
                                const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                                setFilaTemporal({ ...filaTemporal, cliente: v });
                              }}
                              options={[
                                { value: 'Todos (Público General)', label: '🌍 Todos (Público General)' },
                                ...clientes.map((c) => ({ value: c.nombre, label: `🏢 ${c.nombre}` }))
                              ]}
                              className="min-w-[130px]"
                            />
                          </td>
                          <td className="px-5 py-3">
                            <UI.Select
                              value={filaTemporal.medico || medicoSolicitante}
                              onChange={(val) => {
                                const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                                setFilaTemporal({ ...filaTemporal, medico: v });
                              }}
                              options={[
                                { value: 'Sin médico', label: 'Sin médico' },
                                ...medicos.map((m) => ({ value: m.nombre, label: m.nombre }))
                              ]}
                              className="min-w-[130px]"
                            />
                          </td>
                          <td className="px-5 py-3">
                            <input
                              type="number"
                              step="0.01"
                              className={UIClasses.forms.input + ' !py-1 !px-2.5 text-xs w-24 font-mono text-right'}
                              value={filaTemporal.precio || ''}
                              onChange={(e) => setFilaTemporal({ ...filaTemporal, precio: e.target.value })}
                            />
                          </td>
                          <td className="px-5 py-3 text-center">
                            <UI.Select
                              value={String(filaTemporal.iva ?? '16')}
                              onChange={(val) => {
                                const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                                setFilaTemporal({ ...filaTemporal, iva: v });
                              }}
                              options={[
                                { value: '16', label: '16%' },
                                { value: '8', label: '8%' },
                                { value: '0', label: '0%' }
                              ]}
                              className="min-w-[75px]"
                            />
                          </td>
                          <td className="px-5 py-3 font-mono font-black text-sm text-slate-800 text-right">
                            ${(
                              (parseFloat(filaTemporal.precio) || 0) *
                              (1 + (parseFloat(filaTemporal.iva) || 0) / 100)
                            ).toFixed(2)}
                          </td>
                          <td className="px-5 py-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={handleGuardarEdicion}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer"
                                title="Guardar"
                              >
                                <CheckIcon className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={handleCancelarEdicion}
                                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg cursor-pointer"
                                title="Cancelar"
                              >
                                <XMarkIcon className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={fila.id || idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3">
                          {fila.codigo ? (
                            <span className="font-mono text-[10px] font-black bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100">
                              {fila.codigo}
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="px-5 py-3 font-bold text-slate-800">
                          {fila.estudio}
                        </td>
                        <td className="px-5 py-3">
                          {fila.cliente === 'Todos (Público General)' || !fila.cliente ? (
                            <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                              🌍 Público General
                            </span>
                          ) : (
                            <span className="text-slate-700 font-semibold">{fila.cliente}</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-slate-600 font-medium">
                          {fila.medico || 'Sin médico'}
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-bold text-slate-700">
                          ${Number(fila.precio || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-center font-mono text-slate-500">
                          {fila.iva}%
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-black text-indigo-700 text-sm">
                          ${Number(fila.total || 0).toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleIniciarEdicion(fila, idx)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                              title="Editar"
                            >
                              <PencilSquareIcon className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEliminarItem(idx)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                              title="Eliminar"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </UI.Box>
      </UI.Stack>
    </UI.ModalGeneral>
  );
}
