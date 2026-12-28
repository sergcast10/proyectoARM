// hooks/useLaboratorioModal.js
import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { actualizarEstudio, crearEstudio } from '@/api/laboratorio';
import { listaOrdenes } from '@/api/ordenes';
import { listaClientes } from '@/api/clientes';
import { listaPacientes } from '@/api/paciente';
import { toast } from 'react-toastify';
import { PLANTILLAS_MAESTRAS, buscarPlantillaInteligente } from '@/utils/plantillasLaboratorio';

const parametroSchema = z.object({
  nombre: z.string().optional().default(''),
  unidad: z.string().optional().default(''),
  valorReferenciaMin: z.union([z.string(), z.number(), z.null()]).optional().default(''),
  valorReferenciaMax: z.union([z.string(), z.number(), z.null()]).optional().default(''),
  valorReferenciaTexto: z.string().optional().default('')
});

const laboratorioSchema = z.object({
  codigoEstudio: z.string().trim().min(1, 'El código LIS es obligatorio (ej. BH, GLU)'),
  nombreAnalisis: z.string().trim().min(1, 'El nombre del análisis es obligatorio'),
  area: z.string().default('Química Clínica'),
  tipoMuestra: z.string().default('Sangre Total (EDTA)'),
  descripcion: z.string().optional().default(''),
  pacienteNombre: z.string().trim().min(1, 'Debes asignar o seleccionar un paciente para este análisis'),
  pacienteTelefono: z.string().optional().default(''),
  pacienteId: z.string().nullable().optional().default(null),
  ordenId: z.string().nullable().optional().default(null),
  folioOrden: z.string().optional().default(''),
  servicioOrigen: z.string().optional().default(''),
  parametros: z.array(parametroSchema).default([])
});

const getInitialLaboratorioValues = () => ({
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

export function useLaboratorioModal({ isOpen, onClose, estudio = null, onSaveAndDispatch = null }) {
  const {
    register,
    handleSubmit: rhfHandleSubmit,
    setValue,
    getValues,
    watch,
    reset,
    clearErrors,
    formState: { errors, isSubmitting: loading }
  } = useForm({
    resolver: zodResolver(laboratorioSchema),
    defaultValues: getInitialLaboratorioValues()
  });

  const watchedData = watch();
  const formData = {
    ...watchedData,
    parametros: Array.isArray(watchedData.parametros) ? watchedData.parametros : []
  };

  const errores = {
    pacienteNombre: errors.pacienteNombre?.message,
    codigoEstudio: errors.codigoEstudio?.message,
    nombreAnalisis: errors.nombreAnalisis?.message
  };

  const [ordenes, setOrdenes] = useState([]);
  const [ordenSeleccionadaId, setOrdenSeleccionadaId] = useState('');
  const [estudiosDeLaOrden, setEstudiosDeLaOrden] = useState([]);
  const [estudioActivoIndex, setEstudioActivoIndex] = useState(0);

  // Estados para Clientes Corporativos / Empresas y Pacientes
  const [clientes, setClientes] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState('');
  const [cargandoDatos, setCargandoDatos] = useState(false);

  const [cargandoOrdenes, setCargandoOrdenes] = useState(false);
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
      reset({
        codigoEstudio: estudio.codigoEstudio || '',
        nombreAnalisis: estudio.nombreAnalisis || '',
        area: estudio.area || 'Química Clínica',
        tipoMuestra: estudio.tipoMuestra || 'Sangre Total (EDTA)',
        descripcion: estudio.descripcion || '',
        pacienteNombre: estudio.pacienteNombre || '',
        pacienteTelefono: estudio.pacienteTelefono || '',
        pacienteId: estudio.pacienteId ? String(estudio.pacienteId) : null,
        ordenId: estudio.ordenId ? String(estudio.ordenId) : null,
        folioOrden: estudio.folioOrden || '',
        servicioOrigen: estudio.servicioOrigen || '',
        parametros: Array.isArray(estudio.parametros) ? estudio.parametros : []
      });
      setOrdenSeleccionadaId(estudio.ordenId || '');
    } else {
      reset(getInitialLaboratorioValues());
      setOrdenSeleccionadaId('');
      setEstudiosDeLaOrden([]);
      setEstudioActivoIndex(0);
      setModoEdicionAvanzada(false);
    }
    clearErrors();
  }, [estudio, isOpen, reset, clearErrors]);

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

    const currentPacienteId = getValues('pacienteId');
    if (nuevoClienteId && currentPacienteId) {
      const pacActual = pacientes.find(p => String(p._id) === String(currentPacienteId));
      const cId = pacActual?.cliente?.id || pacActual?.cliente?._id || pacActual?.cliente;
      if (cId && String(cId) !== String(nuevoClienteId)) {
        setValue('pacienteId', null);
        setValue('pacienteNombre', '');
        setValue('pacienteTelefono', '');
      }
    }
  };

  // Manejar selección de Paciente desde el menú desplegable
  const handleSeleccionarPaciente = (e) => {
    const pacId = e.target.value;
    if (!pacId) {
      setValue('pacienteId', null);
      setValue('pacienteNombre', '');
      setValue('pacienteTelefono', '');
      return;
    }

    const pac = pacientes.find(p => String(p._id) === String(pacId));
    if (!pac) return;

    const nombreCompleto = [pac.nombre, pac.apellidoPaterno, pac.apellidoMaterno].filter(Boolean).join(' ') || pac.nombre;
    const tel = pac.telefono || pac.celular || '';

    setValue('pacienteId', String(pac._id));
    setValue('pacienteNombre', nombreCompleto, { shouldValidate: true });
    setValue('pacienteTelefono', tel);

    const cId = pac.cliente?.id || pac.cliente?._id || pac.cliente;
    if (cId && !clienteSeleccionadoId) {
      setClienteSeleccionadoId(String(cId));
    }
  };

  // Manejar selección de Orden de Laboratorio desde el select
  const handleSeleccionarOrden = (e) => {
    const selectedId = e.target.value;
    setOrdenSeleccionadaId(selectedId);

    if (!selectedId) {
      setValue('ordenId', null);
      setValue('folioOrden', '');
      setValue('pacienteNombre', '');
      setValue('pacienteTelefono', '');
      setValue('pacienteId', null);
      setValue('codigoEstudio', '');
      setValue('nombreAnalisis', '');
      setValue('parametros', []);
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

    const current = getValues();
    setValue('ordenId', ordId ? String(ordId) : current.ordenId);
    setValue('folioOrden', folio || current.folioOrden);
    setValue('pacienteNombre', nomPac ?? current.pacienteNombre, { shouldValidate: true });
    setValue('pacienteTelefono', telPac ?? current.pacienteTelefono);
    setValue('pacienteId', pacId ? String(pacId) : current.pacienteId);
    setValue('codigoEstudio', codigoFinal, { shouldValidate: true });
    setValue('nombreAnalisis', nombreFinal, { shouldValidate: true });
    setValue('area', areaFinal);
    setValue('tipoMuestra', muestraFinal);
    setValue('descripcion', descripcionFinal);
    setValue('servicioOrigen', nombre);
    setValue('parametros', parametrosFinales);

    toast.info(`🔬 Plantilla «${nombreFinal}» cargada con ${parametrosFinales.length} analitos para ${nomPac}`);
  };

  // Cambiar entre múltiples estudios de la misma orden
  const handleCambiarSubEstudio = (index) => {
    setEstudioActivoIndex(index);
    const item = estudiosDeLaOrden[index];
    if (item) {
      const current = getValues();
      aplicarEstudioDeLaOrden(item, current.pacienteNombre, current.pacienteTelefono, current.pacienteId, current.ordenId, current.folioOrden);
    }
  };

  // Carga manual o cambio de plantilla predefinida LIS
  const handleAplicarPlantillaManual = (codigoPlantilla) => {
    if (!codigoPlantilla) return;
    const plantilla = PLANTILLAS_MAESTRAS[codigoPlantilla];
    if (!plantilla) return;

    const currentDesc = getValues('descripcion');
    setValue('codigoEstudio', plantilla.codigo, { shouldValidate: true });
    setValue('nombreAnalisis', plantilla.nombre, { shouldValidate: true });
    setValue('area', plantilla.area);
    setValue('tipoMuestra', plantilla.tipoMuestra);
    setValue('descripcion', plantilla.descripcion || currentDesc);
    setValue('parametros', plantilla.parametros.map(p => ({ ...p })));
    clearErrors(['codigoEstudio', 'nombreAnalisis', 'parametros']);

    toast.info(`⚡ Plantilla «${plantilla.nombre}» cargada (${plantilla.parametros.length} analitos clínicos)`);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValue(name, value, { shouldValidate: true });
  };

  // Manejo de Parámetros / Analitos
  const handleAgregarParametro = () => {
    const currentParams = getValues('parametros') || [];
    setValue('parametros', [
      ...currentParams,
      { nombre: '', unidad: '', valorReferenciaMin: '', valorReferenciaMax: '', valorReferenciaTexto: '' }
    ]);
  };

  const handleEliminarParametro = (index) => {
    const currentParams = getValues('parametros') || [];
    setValue('parametros', currentParams.filter((_, i) => i !== index));
  };

  const handleParametroChange = (index, field, value) => {
    const currentParams = [...(getValues('parametros') || [])];
    currentParams[index] = {
      ...currentParams[index],
      [field]: value
    };
    setValue('parametros', currentParams);
  };

  const handleSubmit = (e, shouldDispatch = false) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();

    return rhfHandleSubmit(
      async (validData) => {
        const parametrosLimpios = (validData.parametros || [])
          .filter(p => p.nombre && p.nombre.trim())
          .map(p => ({
            nombre: p.nombre.trim(),
            unidad: p.unidad ? p.unidad.trim() : '',
            valorReferenciaMin: p.valorReferenciaMin !== '' && p.valorReferenciaMin !== null && !isNaN(Number(p.valorReferenciaMin)) ? Number(p.valorReferenciaMin) : null,
            valorReferenciaMax: p.valorReferenciaMax !== '' && p.valorReferenciaMax !== null && !isNaN(Number(p.valorReferenciaMax)) ? Number(p.valorReferenciaMax) : null,
            valorReferenciaTexto: p.valorReferenciaTexto ? p.valorReferenciaTexto.trim() : ''
          }));

        const payload = {
          ...validData,
          codigoEstudio: validData.codigoEstudio.toUpperCase().trim(),
          nombreAnalisis: validData.nombreAnalisis.trim(),
          pacienteNombre: validData.pacienteNombre.trim(),
          pacienteTelefono: (validData.pacienteTelefono || '').trim(),
          servicioOrigen: (validData.servicioOrigen || '').trim(),
          ordenId: validData.ordenId || null,
          folioOrden: validData.folioOrden || '',
          parametros: parametrosLimpios
        };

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
        }
      },
      (fieldErrors) => {
        if (fieldErrors.pacienteNombre?.message) {
          toast.warning(fieldErrors.pacienteNombre.message);
        }
      }
    )();
  };

  return {
    register,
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
