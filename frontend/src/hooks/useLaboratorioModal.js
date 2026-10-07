// hooks/useLaboratorioModal.js
import { useState, useEffect, useMemo } from 'react';
import { actualizarEstudio, crearEstudio } from '@/api/laboratorio';
import { listaOrdenes } from '@/api/ordenes';
import { listaClientes } from '@/api/clientes';
import { listaPacientes } from '@/api/paciente';
import { toast } from 'react-toastify';
import { PLANTILLAS_MAESTRAS, buscarPlantillaInteligente } from '@/utils/plantillasLaboratorio';

export function useLaboratorioModal({ isOpen, onClose, estudio = null, onSaveAndDispatch = null }) {
  const [formData, setFormData] = useState({
    codigoEstudio: '',
    nombreAnalisis: '',
    area: 'Química Clínica',
    tipoMuestra: 'Sangre Total (EDTA)',
    descripcion: '',
    pacienteNombre: '',
    pacienteTelefono: '',
    pacienteId: null,
    ordenId: null,
    folioOrden: '',
    servicioOrigen: '',
    parametros: [
      { nombre: '', unidad: '', valorReferenciaMin: '', valorReferenciaMax: '', valorReferenciaTexto: '' }
    ]
  });

  const [ordenes, setOrdenes] = useState([]);
  const [ordenSeleccionadaId, setOrdenSeleccionadaId] = useState('');
  const [estudiosDeLaOrden, setEstudiosDeLaOrden] = useState([]);
  const [estudioActivoIndex, setEstudioActivoIndex] = useState(0);

  // Estados para Clientes Corporativos / Empresas y Pacientes
  const [clientes, setClientes] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState('');
  const [cargandoDatos, setCargandoDatos] = useState(false);

  const [loading, setLoading] = useState(false);
  const [cargandoOrdenes, setCargandoOrdenes] = useState(false);
  const [errores, setErrores] = useState({});
  const [modoEdicionAvanzada, setModoEdicionAvanzada] = useState(false);

  // Cargar órdenes creadas, clientes y pacientes del sistema
  useEffect(() => {
    const cargarCatalogosIniciales = async () => {
      setCargandoOrdenes(true);
      setCargandoDatos(true);
      try {
        const [resOrd, resCli, resPac] = await Promise.allSettled([
          listaOrdenes('servicio', ''),
          listaClientes(),
          listaPacientes('', '')
        ]);

        if (resOrd.status === 'fulfilled') {
          setOrdenes(Array.isArray(resOrd.value?.data) ? resOrd.value.data : []);
        }
        if (resCli.status === 'fulfilled') {
          setClientes(Array.isArray(resCli.value?.data) ? resCli.value.data : []);
        }
        if (resPac.status === 'fulfilled') {
          setPacientes(Array.isArray(resPac.value?.data) ? resPac.value.data : []);
        }
      } catch (err) {
        console.error('Error al cargar datos en useLaboratorioModal:', err);
      } finally {
        setCargandoOrdenes(false);
        setCargandoDatos(false);
      }
    };
    if (isOpen) cargarCatalogosIniciales();
  }, [isOpen]);

  // Inicializar o restablecer formulario cuando cambia el estudio o se abre el modal
  useEffect(() => {
    if (estudio) {
      setFormData({
        codigoEstudio: estudio.codigoEstudio || '',
        nombreAnalisis: estudio.nombreAnalisis || '',
        area: estudio.area || 'Química Clínica',
        tipoMuestra: estudio.tipoMuestra || 'Sangre Total (EDTA)',
        descripcion: estudio.descripcion || '',
        pacienteNombre: estudio.pacienteNombre || '',
        pacienteTelefono: estudio.pacienteTelefono || '',
        pacienteId: estudio.pacienteId || null,
        ordenId: estudio.ordenId || null,
        folioOrden: estudio.folioOrden || '',
        servicioOrigen: estudio.servicioOrigen || '',
        parametros: Array.isArray(estudio.parametros) ? estudio.parametros : []
      });
      setOrdenSeleccionadaId(estudio.ordenId || '');
    } else {
      setFormData({
        codigoEstudio: '',
        nombreAnalisis: '',
        area: 'Química Clínica',
        tipoMuestra: 'Sangre Total (EDTA)',
        descripcion: '',
        pacienteNombre: '',
        pacienteTelefono: '',
        pacienteId: null,
        ordenId: null,
        folioOrden: '',
        servicioOrigen: '',
        parametros: [
          { nombre: '', unidad: '', valorReferenciaMin: '', valorReferenciaMax: '', valorReferenciaTexto: '' }
        ]
      });
      setOrdenSeleccionadaId('');
      setEstudiosDeLaOrden([]);
      setEstudioActivoIndex(0);
      setModoEdicionAvanzada(false);
    }
    setErrores({});
  }, [estudio, isOpen]);

  // Filtrar pacientes según la empresa/cliente seleccionada
  const pacientesFiltrados = useMemo(() => {
    if (!clienteSeleccionadoId) return pacientes;
    return pacientes.filter(p => {
      const cId = p.cliente?.id || p.cliente?._id || p.cliente;
      return String(cId) === String(clienteSeleccionadoId);
    });
  }, [pacientes, clienteSeleccionadoId]);

  // Manejar cambio de Empresa / Cliente Corporativo
  const handleCambiarClienteEmpresa = (e) => {
    const nuevoClienteId = e.target.value;
    setClienteSeleccionadoId(nuevoClienteId);

    // Si el paciente actual ya no está en los pacientes filtrados de la nueva empresa, limpiamos la selección
    if (nuevoClienteId && formData.pacienteId) {
      const pacActual = pacientes.find(p => String(p._id) === String(formData.pacienteId));
      const cId = pacActual?.cliente?.id || pacActual?.cliente?._id || pacActual?.cliente;
      if (cId && String(cId) !== String(nuevoClienteId)) {
        setFormData(prev => ({
          ...prev,
          pacienteId: null,
          pacienteNombre: '',
          pacienteTelefono: ''
        }));
      }
    }
  };

  // Manejar selección de Paciente desde el menú desplegable
  const handleSeleccionarPaciente = (e) => {
    const pacId = e.target.value;
    if (!pacId) {
      setFormData(prev => ({
        ...prev,
        pacienteId: null,
        pacienteNombre: '',
        pacienteTelefono: ''
      }));
      return;
    }

    const pac = pacientes.find(p => String(p._id) === String(pacId));
    if (!pac) return;

    const nombreCompleto = [pac.nombre, pac.apellidoPaterno, pac.apellidoMaterno].filter(Boolean).join(' ') || pac.nombre;
    const tel = pac.telefono || pac.celular || '';

    setFormData(prev => ({
      ...prev,
      pacienteId: pac._id,
      pacienteNombre: nombreCompleto,
      pacienteTelefono: tel
    }));

    // Si el paciente tiene cliente corporativo y no había empresa seleccionada, la ajustamos automáticamente
    const cId = pac.cliente?.id || pac.cliente?._id || pac.cliente;
    if (cId && !clienteSeleccionadoId) {
      setClienteSeleccionadoId(String(cId));
    }

    if (errores.pacienteNombre) {
      setErrores(prev => {
        const next = { ...prev };
        delete next.pacienteNombre;
        return next;
      });
    }
  };

  // Manejar selección de Orden de Laboratorio desde el select
  const handleSeleccionarOrden = (e) => {
    const selectedId = e.target.value;
    setOrdenSeleccionadaId(selectedId);

    if (!selectedId) {
      setFormData(prev => ({
        ...prev,
        ordenId: null,
        folioOrden: '',
        pacienteNombre: '',
        pacienteTelefono: '',
        pacienteId: null,
        codigoEstudio: '',
        nombreAnalisis: '',
        parametros: []
      }));
      setEstudiosDeLaOrden([]);
      return;
    }

    const ord = ordenes.find(o => String(o._id) === String(selectedId));
    if (!ord) return;

    let pacId = ord.paciente?._id || (typeof ord.paciente === 'string' && ord.paciente.length === 24 ? ord.paciente : null);
    let nombrePac = ord.paciente?.nombre || ord.cliente || 'Paciente Particular';
    let telPac = ord.paciente?.telefono || '';
    const folio = ord.folio || `LAB-ORD-${selectedId.slice(-4)}`;

    // Si la orden ya tiene paciente registrado, buscamos sus datos completos
    if (pacId) {
      const pacObj = pacientes.find(p => String(p._id) === String(pacId));
      if (pacObj) {
        nombrePac = [pacObj.nombre, pacObj.apellidoPaterno, pacObj.apellidoMaterno].filter(Boolean).join(' ') || pacObj.nombre;
        telPac = pacObj.telefono || pacObj.celular || telPac;
        const cId = pacObj.cliente?.id || pacObj.cliente?._id || pacObj.cliente;
        if (cId) setClienteSeleccionadoId(String(cId));
      }
    } else if (ord.cliente) {
      const clObj = clientes.find(c => c.nombre?.toLowerCase() === ord.cliente?.toLowerCase() || String(c._id) === String(ord.cliente));
      if (clObj) {
        setClienteSeleccionadoId(String(clObj._id));
      }
    }

    // Extraer lista de estudios solicitados en la orden
    let items = [];
    if (Array.isArray(ord.grupoServicio) && ord.grupoServicio.length > 0) {
      items = ord.grupoServicio.map((gs, idx) => {
        const nombreEstudio = gs.estudio || gs.servicio || gs.nombreServicio || gs.nombre || ord.servicio || `Estudio #${idx + 1}`;
        const codigoEstudio = gs.codigo || gs.codigoEstudio || '';
        return {
          ...gs,
          estudio: nombreEstudio,
          codigo: codigoEstudio
        };
      });
    } else {
      const nombreEstudio = ord.servicio || 'Biometría Hemática Completa';
      items = [{ estudio: nombreEstudio, codigo: 'BH' }];
    }

    setEstudiosDeLaOrden(items);
    setEstudioActivoIndex(0);

    aplicarEstudioDeLaOrden(items[0], nombrePac, telPac, pacId, selectedId, folio);
  };

  // Aplicar un estudio específico de la orden seleccionada con carga de analitos
  const aplicarEstudioDeLaOrden = (itemEstudio, nomPac, telPac, pacId, ordId, folio) => {
    const nombre = itemEstudio.estudio || itemEstudio.servicio || itemEstudio.nombre || 'Análisis Clínico';
    const codigoManual = itemEstudio.codigo || itemEstudio.codigoEstudio || '';

    // Búsqueda inteligente de plantilla por sinónimos clínicos (ej: hematoma / hematología -> BH con 15 analitos)
    const plantilla = buscarPlantillaInteligente(nombre, codigoManual);

    const codigoFinal = plantilla?.codigo || (codigoManual ? codigoManual.toUpperCase() : 'LAB');
    const nombreFinal = plantilla?.nombre || nombre;
    const areaFinal = plantilla?.area || 'Química Clínica';
    const muestraFinal = plantilla?.tipoMuestra || 'Sangre Total (EDTA)';
    const descripcionFinal = plantilla?.descripcion || '';
    const parametrosFinales = plantilla?.parametros
      ? plantilla.parametros.map(p => ({ ...p }))
      : [{ nombre: 'Resultado', unidad: 'mg/dL', valorReferenciaMin: '', valorReferenciaMax: '', valorReferenciaTexto: 'Normal' }];

    setFormData(prev => ({
      ...prev,
      ordenId: ordId || prev.ordenId,
      folioOrden: folio || prev.folioOrden,
      pacienteNombre: nomPac ?? prev.pacienteNombre,
      pacienteTelefono: telPac ?? prev.pacienteTelefono,
      pacienteId: pacId ?? prev.pacienteId,
      codigoEstudio: codigoFinal,
      nombreAnalisis: nombreFinal,
      area: areaFinal,
      tipoMuestra: muestraFinal,
      descripcion: descripcionFinal,
      servicioOrigen: nombre,
      parametros: parametrosFinales
    }));

    toast.info(`🔬 Plantilla «${nombreFinal}» cargada con ${parametrosFinales.length} analitos para ${nomPac}`);
  };

  // Cambiar entre múltiples estudios de la misma orden
  const handleCambiarSubEstudio = (index) => {
    setEstudioActivoIndex(index);
    const item = estudiosDeLaOrden[index];
    if (item) {
      aplicarEstudioDeLaOrden(item, formData.pacienteNombre, formData.pacienteTelefono, formData.pacienteId, formData.ordenId, formData.folioOrden);
    }
  };

  // Carga manual o cambio de plantilla predefinida LIS
  const handleAplicarPlantillaManual = (codigoPlantilla) => {
    if (!codigoPlantilla) return;
    const plantilla = PLANTILLAS_MAESTRAS[codigoPlantilla];
    if (!plantilla) return;

    setFormData(prev => ({
      ...prev,
      codigoEstudio: plantilla.codigo,
      nombreAnalisis: plantilla.nombre,
      area: plantilla.area,
      tipoMuestra: plantilla.tipoMuestra,
      descripcion: plantilla.descripcion || prev.descripcion,
      parametros: plantilla.parametros.map(p => ({ ...p }))
    }));

    setErrores(prev => {
      const next = { ...prev };
      delete next.codigoEstudio;
      delete next.nombreAnalisis;
      delete next.parametros;
      return next;
    });

    toast.info(`⚡ Plantilla «${plantilla.nombre}» cargada (${plantilla.parametros.length} analitos clínicos)`);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errores[name]) {
      setErrores(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Manejo de Parámetros / Analitos
  const handleAgregarParametro = () => {
    setFormData(prev => ({
      ...prev,
      parametros: [
        ...prev.parametros,
        { nombre: '', unidad: '', valorReferenciaMin: '', valorReferenciaMax: '', valorReferenciaTexto: '' }
      ]
    }));
  };

  const handleEliminarParametro = (index) => {
    setFormData(prev => ({
      ...prev,
      parametros: prev.parametros.filter((_, i) => i !== index)
    }));
  };

  const handleParametroChange = (index, field, value) => {
    setFormData(prev => {
      const nuevosParams = [...prev.parametros];
      nuevosParams[index] = {
        ...nuevosParams[index],
        [field]: value
      };
      return { ...prev, parametros: nuevosParams };
    });
  };

  const validate = () => {
    const newErrs = {};
    if (!formData.pacienteNombre || !String(formData.pacienteNombre).trim()) {
      newErrs.pacienteNombre = 'Debes asignar o seleccionar un paciente para este análisis';
    }
    if (!formData.codigoEstudio || !String(formData.codigoEstudio).trim()) {
      newErrs.codigoEstudio = 'El código LIS es obligatorio (ej. BH, GLU)';
    }
    if (!formData.nombreAnalisis || !String(formData.nombreAnalisis).trim()) {
      newErrs.nombreAnalisis = 'El nombre del análisis es obligatorio';
    }
    setErrores(newErrs);
    if (Object.keys(newErrs).length > 0) {
      if (newErrs.pacienteNombre) toast.warning(newErrs.pacienteNombre);
    }
    return Object.keys(newErrs).length === 0;
  };

  const handleSubmit = async (e, shouldDispatch = false) => {
    if (e) e.preventDefault();
    if (!validate()) return;

    // Limpiar parámetros vacíos
    const parametrosLimpios = formData.parametros
      .filter(p => p.nombre && p.nombre.trim())
      .map(p => ({
        nombre: p.nombre.trim(),
        unidad: p.unidad ? p.unidad.trim() : '',
        valorReferenciaMin: p.valorReferenciaMin !== '' && !isNaN(Number(p.valorReferenciaMin)) ? Number(p.valorReferenciaMin) : null,
        valorReferenciaMax: p.valorReferenciaMax !== '' && !isNaN(Number(p.valorReferenciaMax)) ? Number(p.valorReferenciaMax) : null,
        valorReferenciaTexto: p.valorReferenciaTexto ? p.valorReferenciaTexto.trim() : ''
      }));

    const payload = {
      ...formData,
      codigoEstudio: formData.codigoEstudio.toUpperCase().trim(),
      nombreAnalisis: formData.nombreAnalisis.trim(),
      pacienteNombre: formData.pacienteNombre.trim(),
      pacienteTelefono: formData.pacienteTelefono.trim(),
      servicioOrigen: formData.servicioOrigen.trim(),
      ordenId: formData.ordenId || null,
      folioOrden: formData.folioOrden || '',
      parametros: parametrosLimpios
    };

    setLoading(true);
    try {
      let resultadoGuardado = null;
      if (estudio && estudio._id) {
        const res = await actualizarEstudio(estudio._id, payload);
        resultadoGuardado = res?.data || payload;
        toast.success('Ficha técnica de análisis actualizada con éxito');
      } else {
        const res = await crearEstudio(payload);
        resultadoGuardado = res?.data || payload;
        toast.success('Ficha técnica de análisis creada y vinculada a la orden');
      }

      onClose();

      if (shouldDispatch && typeof onSaveAndDispatch === 'function') {
        onSaveAndDispatch({
          ...payload,
          _id: resultadoGuardado?._id || estudio?._id
        });
      }
    } catch (error) {
      console.error('Error al guardar estudio:', error);
      toast.error(error.response?.data?.error || 'Error al guardar la ficha técnica del análisis');
    } finally {
      setLoading(false);
    }
  };

  return {
    formData,
    errores,
    ordenes,
    ordenSeleccionadaId,
    estudiosDeLaOrden,
    estudioActivoIndex,
    clientes,
    pacientes,
    pacientesFiltrados,
    clienteSeleccionadoId,
    cargandoDatos,
    cargandoOrdenes,
    loading,
    modoEdicionAvanzada,
    setModoEdicionAvanzada,
    handleSeleccionarOrden,
    handleSeleccionarPaciente,
    handleCambiarClienteEmpresa,
    handleCambiarSubEstudio,
    handleAplicarPlantillaManual,
    handleChange,
    handleAgregarParametro,
    handleEliminarParametro,
    handleParametroChange,
    handleSubmit
  };
}
