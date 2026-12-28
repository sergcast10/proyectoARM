import { listaClientes } from '@/api/clientes';
import { obtenerConfiguracion } from '@/api/configuracion';
import { listarCotizaciones } from '@/api/cotizaciones';
import { crearFactura, listaFacturas } from '@/api/facturas';
import { UIClasses } from '@/styles/UIClasses';
import { facturaValidator } from '@/validators/FacturaValidator';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import CustomSelect from './ui/CustomSelect';
import { UI } from './ui/UI';



const listaRegimenFiscal = [
  { id: '601', nombre: '601 — General de Ley Personas Morales' },
  { id: '603', nombre: '603 — Personas Morales con Fines no Lucrativos' },
  { id: '605', nombre: '605 — Sueldos y Salarios' },
  { id: '606', nombre: '606 — Arrendamiento' },
  { id: '608', nombre: '608 — Demás ingresos' },
  { id: '610', nombre: '610 — Residentes en el Extranjero' },
  { id: '611', nombre: '611 — Ingresos por Dividendos' },
  { id: '612', nombre: '612 — Personas Físicas con Actividades Empresariales' },
  { id: '616', nombre: '616 — Sin obligaciones fiscales' },
  { id: '621', nombre: '621 — Incorporación Fiscal' },
  { id: '625', nombre: '625 — Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras' },
  { id: '626', nombre: '626 — Régimen Simplificado de Confianza (RESICO)' }
];

const listaFormaPago = [
  { id: '01', nombre: '01 — Efectivo' },
  { id: '02', nombre: '02 — Cheque nominativo' },
  { id: '03', nombre: '03 — Transferencia electrónica' },
  { id: '04', nombre: '04 — Tarjeta de crédito' },
  { id: '28', nombre: '28 — Tarjeta de débito' },
  { id: '99', nombre: '99 — Por definir' }
];

const clienteFieldsMap = {
  Nombre: 'nombre',
  rfc: 'rfc',
  CFDI: 'cfdi',
  usoCFDI: 'usoCFDI',
  regimenFiscal: 'regimenFiscal',
  CuentasBancarias: 'cuentaBancaria',
  Calle: 'calle',
  Colonia: 'colonia',
  Ciudad: 'ciudad',
  Estado: 'estado',
  Pais: 'pais',
  CodigoPostal: 'codigoPostal',
  correo: 'email'
};

const columnasConceptos = [
  { key: 'servicio', label: 'SERVICIO', tipo: 'text' },
  { key: 'precioUnitario', label: 'PRECIO U.', tipo: 'number' },
  { key: 'cantidad', label: 'CANT.', tipo: 'number' },
  { key: 'iva', label: 'IVA %', tipo: 'number' },
  { key: 'total', label: 'TOTAL', tipo: 'number' }
];

export default function FacturaModal({ isOpen, onClose, cotizacionPrellenada = null, datosCotizacion = null }) {
  const cotizacionAImportar = cotizacionPrellenada || datosCotizacion;
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    trigger,
    getValues,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(facturaValidator),
    defaultValues: {
      cliente: '',
      fechaEmision: new Date().toISOString().split('T')[0],
      fechaCertificacion: new Date().toISOString().split('T')[0],
      clienteNumero: '',
      oficina: 'MATRIZ',
      regimen: '',
      metodoPago: 'PUE',
      formaPago: '03',
      Moneda: 'MXN',
      cveExportacion: '01',
      comentarios: '',
      TipoRelacion: '01',
      cveConfirmacion: 'N/A',
      Tipo: 'I',
      serie: 'A',
      Plazo_vencimiento: '0',
      folio: '',
      TipoCambio: '1',
      lugarExpedicion: '88000',
      descripcionServicio: '',
      regimenFiscal: '601',
      usoCFDI: 'G03',
      noCertificado: '00001000000504465028',
      noCertificadoSAT: '00001000000504204441',
      Nombre: '',
      rfc: '',
      CFDI: 'G03',
      CuentasBancarias: '',
      Calle: '',
      Colonia: '',
      Ciudad: '',
      Estado: '',
      Pais: 'MEX',
      CodigoPostal: '',
      corresponsal: '',
      conceptos: [],
      totalFactura: 0,
      cotizacionId: null
    }
  });

  // 📝 Normalización automática CFDI 4.0
  const nombreWatch = watch('Nombre');
  const rfcWatch = watch('rfc');

  useEffect(() => {
    if (nombreWatch && nombreWatch !== nombreWatch.toUpperCase()) {
      setValue('Nombre', nombreWatch.toUpperCase(), { shouldValidate: true });
    }
  }, [nombreWatch, setValue]);

  useEffect(() => {
    if (rfcWatch && rfcWatch !== rfcWatch.toUpperCase()) {
      setValue('rfc', rfcWatch.toUpperCase(), { shouldValidate: true });
    }
  }, [rfcWatch, setValue]);

  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [conceptos, setConceptos] = useState([]);
  const [mostrarCliente, setMostrarCliente] = useState(true);
  const [mostrarFechas, setMostrarFechas] = useState(false);
  const [mostrarDatosFactura, setMostrarDatosFactura] = useState(false);
  
  const [cotizaciones, setCotizaciones] = useState([]);
  const [cargandoCotizaciones, setCargandoCotizaciones] = useState(false);
  const [configuracion, setConfiguracion] = useState(null);

  const handleAgregarConcepto = () => {
    const nuevo = {
      id: `manual-${Date.now()}-${Math.random()}`,
      servicio: 'Consulta o Servicio Médico',
      cantidad: 1,
      precioUnitario: 500,
      iva: 16,
      total: 580,
      claveProdServ: '85121500',
      claveUnidad: 'E48',
      objetoImp: '02'
    };
    setConceptos(prev => [...prev, nuevo]);
  };

  const handleCambiarConcepto = (id, field, value) => {
    setConceptos(prev => prev.map(c => {
      if (c.id !== id) return c;
      const updated = { ...c, [field]: value };
      const cant = field === 'cantidad' ? Number(value) : Number(updated.cantidad || 1);
      const pu = field === 'precioUnitario' ? Number(value) : Number(updated.precioUnitario || 0);
      const ivaVal = field === 'iva' ? Number(value) : Number(updated.iva || 16);
      updated.total = parseFloat(((cant * pu) * (1 + ivaVal / 100)).toFixed(2));
      return updated;
    }));
  };

  const handleEliminarConcepto = (id) => {
    setConceptos(prev => prev.filter(c => c.id !== id));
  };

  const extraerValorSelect = (val, cleanVal) => {
    if (cleanVal !== undefined && cleanVal !== null) return String(cleanVal);
    if (val === null || val === undefined) return '';
    if (typeof val === 'object') {
      return String(val.target?.value ?? val.value ?? val.id ?? '');
    }
    return String(val);
  };

  const getClientePublicoGeneral = () => ({
    _id: 'publico-general',
    clienteNumero: 'PG-001',
    nombre: 'PÚBLICO EN GENERAL',
    rfc: 'XAXX010101000',
    regimenFiscal: '616',
    regimen: '616 — Sin obligaciones fiscales',
    usoCFDI: 'S01',
    cfdi: 'S01',
    calle: 'CONOCIDO',
    colonia: 'CENTRO',
    ciudad: 'NUEVO LAREDO',
    estado: 'TAMAULIPAS',
    pais: 'MEX',
    codigoPostal: configuracion?.lugarExpedicion || getValues('lugarExpedicion') || '88000',
    email: 'contacto@viasalud.com',
    corresponsal: ''
  });

  const listaCompletaClientes = useMemo(() => {
    const pg = getClientePublicoGeneral();
    return [
      { ...pg, _id: 'publico-general', nombre: 'PÚBLICO EN GENERAL', label: '🌍 PÚBLICO EN GENERAL' },
      ...clientes
    ];
  }, [clientes, configuracion]);

  const aplicarDatosCotizacion = (cotizacion, clientesList = listaCompletaClientes) => {
    if (!cotizacion) return;
    
    const clienteTarget = cotizacion.clienteId || cotizacion.cliente;
    const nombreCliente = cotizacion.clientNombre || (typeof cotizacion.cliente === 'string' ? cotizacion.cliente : '');

    const esPublicoGeneral = 
      !nombreCliente || 
      nombreCliente.trim() === '' ||
      nombreCliente.toUpperCase().includes('PUBLICO') || 
      nombreCliente.toUpperCase().includes('PÚBLICO') ||
      String(clienteTarget || '').toLowerCase().includes('publico');

    // Buscar cliente en el catálogo por ID o por coincidencia de nombre / razón social
    const candidatos = Array.isArray(clientesList) && clientesList.length > 0 ? clientesList : listaCompletaClientes;
    let cliente = (candidatos || []).find(c => 
      (clienteTarget && String(c._id) === String(clienteTarget)) ||
      (c.nombre && nombreCliente && c.nombre.trim().toLowerCase() === String(nombreCliente).trim().toLowerCase()) ||
      (c.razonSocial && nombreCliente && c.razonSocial.trim().toLowerCase() === String(nombreCliente).trim().toLowerCase())
    );

    if (!cliente && esPublicoGeneral) {
      cliente = getClientePublicoGeneral();
    }
    
    if (cliente) {
      setClienteSeleccionado(cliente);
      setValue('cliente', cliente._id, { shouldValidate: true });
      clearErrors?.('cliente');
      Object.entries(clienteFieldsMap).forEach(([formField, backendPath]) => {
        let valor = getNestedValue(cliente, backendPath);
        if (['rfc', 'Nombre', 'Calle', 'Colonia', 'Ciudad', 'Estado'].includes(formField)) {
          valor = String(valor || '').toUpperCase();
        }
        setValue(formField, valor || '', { shouldValidate: true });
      });
      setValue('clienteNumero', cliente.clienteNumero || 'S/N', { shouldValidate: true });
      if (cliente.rfc) setValue('rfc', cliente.rfc.toUpperCase(), { shouldValidate: true });
      if (cliente.nombre) setValue('Nombre', cliente.nombre.toUpperCase(), { shouldValidate: true });
      if (cliente.regimenFiscal) {
        const reg = listaRegimenFiscal.find(r => r.id === cliente.regimenFiscal);
        if (reg) {
          setValue('regimenFiscal', reg.id, { shouldValidate: true });
          setValue('regimen', reg.nombre, { shouldValidate: true });
        } else {
          setValue('regimenFiscal', cliente.regimenFiscal, { shouldValidate: true });
          setValue('regimen', cliente.regimenFiscal, { shouldValidate: true });
        }
      }
      if (cliente.usoCFDI) {
        setValue('usoCFDI', cliente.usoCFDI, { shouldValidate: true });
      } else if (cliente.cfdi) {
        setValue('usoCFDI', cliente.cfdi, { shouldValidate: true });
      }
      if (cliente.email || cliente.correo) {
        setValue('correo', cliente.email || cliente.correo, { shouldValidate: true });
      }
      if (cliente.codigoPostal) {
        setValue('CodigoPostal', cliente.codigoPostal, { shouldValidate: true });
      }
    } else {
      // Si es un cliente libre sin expediente previo, inicializar con datos seguros válidos para CFDI 4.0
      const clienteExterno = {
        _id: 'publico-general',
        nombre: (nombreCliente || 'PÚBLICO EN GENERAL').toUpperCase(),
        rfc: 'XAXX010101000',
        clienteNumero: 'S/N',
        regimenFiscal: '616',
        usoCFDI: 'S01',
        codigoPostal: configuracion?.lugarExpedicion || getValues('lugarExpedicion') || '88000',
        calle: 'CONOCIDO',
        colonia: 'CENTRO',
        ciudad: 'NUEVO LAREDO',
        estado: 'TAMAULIPAS',
        pais: 'MEX',
        email: 'contacto@viasalud.com'
      };
      setClienteSeleccionado(clienteExterno);
      setValue('cliente', clienteExterno._id, { shouldValidate: true });
      clearErrors?.('cliente');
      setValue('Nombre', clienteExterno.nombre, { shouldValidate: true });
      setValue('clienteNumero', 'S/N', { shouldValidate: true });
      setValue('rfc', 'XAXX010101000', { shouldValidate: true });
      setValue('regimenFiscal', '616', { shouldValidate: true });
      setValue('regimen', '616 — Sin obligaciones fiscales', { shouldValidate: true });
      setValue('usoCFDI', 'S01', { shouldValidate: true });
      setValue('CFDI', 'S01', { shouldValidate: true });
      setValue('Calle', 'CONOCIDO', { shouldValidate: true });
      setValue('Colonia', 'CENTRO', { shouldValidate: true });
      setValue('Ciudad', 'NUEVO LAREDO', { shouldValidate: true });
      setValue('Estado', 'TAMAULIPAS', { shouldValidate: true });
      setValue('Pais', 'MEX', { shouldValidate: true });
      setValue('CodigoPostal', configuracion?.lugarExpedicion || getValues('lugarExpedicion') || '88000', { shouldValidate: true });
      setValue('correo', 'contacto@viasalud.com', { shouldValidate: true });
    }

    const productos = cotizacion.productos || cotizacion.servicios || [];
    const cotizacionIva = cotizacion.ivaPorcentaje !== undefined && cotizacion.ivaPorcentaje !== null 
      ? Number(cotizacion.ivaPorcentaje) 
      : 16;

    if (Array.isArray(productos) && productos.length > 0) {
      const nuevosConceptos = productos.map(p => {
        const cant = Number(p.cantidad || 1);
        const pu = Number(p.precioUnitario || p.precio || 0);
        const totalCalc = parseFloat(((cant * pu) * (1 + cotizacionIva / 100)).toFixed(2));

        const nombreServicioBase = p.servicio || 'Servicio o Análisis Médico';
        const tienePaciente = p.paciente && typeof p.paciente === 'string' && p.paciente.trim().length > 0;
        const descripcionServicio = tienePaciente && !nombreServicioBase.includes(p.paciente.trim())
          ? `${nombreServicioBase} — Paciente: ${p.paciente.trim()}`
          : nombreServicioBase;

        return {
          id: `pre-${Date.now()}-${Math.random()}`,
          servicio: descripcionServicio,
          paciente: tienePaciente ? p.paciente.trim() : null,
          cantidad: cant,
          precioUnitario: pu,
          iva: cotizacionIva,
          total: totalCalc,
          claveProdServ: p.claveProdServ || '85121500', 
          claveUnidad: p.claveUnidad || 'E48', 
          objetoImp: cotizacionIva === 0 ? '01' : '02'
        };
      });
      setConceptos(nuevosConceptos);
    }
    
    const folioTexto = cotizacion.folio || (cotizacion._id ? cotizacion._id.toString().slice(-6).toUpperCase() : 'N/A');
    const pacientesUnicos = [...new Set(productos.map(p => p.paciente && typeof p.paciente === 'string' ? p.paciente.trim() : '').filter(Boolean))];
    const detallePacientes = pacientesUnicos.length > 0
      ? ` | Pacientes: ${pacientesUnicos.join(', ')}`
      : '';
    setValue('comentarios', `Factura generada desde cotización #${folioTexto}.${detallePacientes}`);
    setValue('cotizacionId', cotizacion._id);
    setMostrarCliente(true);
    setMostrarFechas(true);
    setMostrarDatosFactura(true);
    toast.info(`📋 Cotización #${folioTexto} importada (${productos.length} conceptos)`);
  };

  const cargarCotizaciones = async () => {
    setCargandoCotizaciones(true);
    try {
      const { data } = await listarCotizaciones();
      setCotizaciones(data || []);
    } catch (error) {
      console.error('Error al cargar cotizaciones:', error);
    } finally {
      setCargandoCotizaciones(false);
    }
  };

  const cargarConfiguracionYFolio = async () => {
    try {
      const [configRes, facturasRes] = await Promise.all([
        obtenerConfiguracion(),
        listaFacturas()
      ]);
      const config = configRes.data;
      setConfiguracion(config);
      const folioInicial = parseInt(config.folioInicial) || 1;
      const facturas = Array.isArray(facturasRes.data) ? facturasRes.data : [];
      const ultimoFolio = facturas.reduce((max, f) => {
        const folioNum = parseInt(f.folio);
        return folioNum > max ? folioNum : max;
      }, folioInicial - 1);
      const nuevoFolio = ultimoFolio + 1;
      setValue('folio', nuevoFolio.toString());
      if (config.seriePredeterminada) setValue('serie', config.seriePredeterminada);
      if (config.lugarExpedicion) setValue('lugarExpedicion', config.lugarExpedicion);
      if (config.noCertificado) setValue('noCertificado', config.noCertificado);
      if (config.regimenFiscalPredeterminado) setValue('regimenFiscal', config.regimenFiscalPredeterminado);
    } catch (error) {
      console.error('Error al cargar configuración:', error);
      toast.error('No se pudo cargar la configuración del sistema');
    }
  };


  const { subtotal, ivaTotal, totalFactura } = useMemo(() => {
    return conceptos.reduce((acc, c) => {
      const st = acc.subtotal + (c.precioUnitario * c.cantidad);
      const iv = acc.ivaTotal + ((c.precioUnitario * c.cantidad) * (c.iva / 100));
      return {
        subtotal: parseFloat(st.toFixed(2)),
        ivaTotal: parseFloat(iv.toFixed(2)),
        totalFactura: parseFloat((st + iv).toFixed(2))
      };
    }, { subtotal: 0, ivaTotal: 0, totalFactura: 0 });
  }, [conceptos]);

  const cotizacionIdRef = cotizacionAImportar?._id || (typeof cotizacionAImportar === 'string' ? cotizacionAImportar : null);

  useEffect(() => {
    if (isOpen) {
      const inicializarModal = async () => {
        const [dataClientes] = await Promise.all([
          cargarClientes(),
          cargarConfiguracionYFolio(),
          cargarCotizaciones()
        ]);
        
        if (cotizacionAImportar) {
          aplicarDatosCotizacion(cotizacionAImportar, dataClientes);
        }
      };
      
      inicializarModal();
    } else {
      reset();
      setConceptos([]);
      setClienteSeleccionado(null);
    }
  }, [isOpen, cotizacionIdRef]);

  useEffect(() => {
    setValue('conceptos', conceptos, { shouldValidate: true });
    setValue('subtotal', subtotal, { shouldValidate: true });
    setValue('ivaTotal', ivaTotal, { shouldValidate: true });
    setValue('totalFactura', totalFactura, { shouldValidate: true });
  }, [conceptos, subtotal, ivaTotal, totalFactura, setValue]);

  const handleTimbradoClick = async (modo = 'simulacion') => {
    const isValid = await trigger();
    if (!isValid) {
      toast.error('Por favor, completa los campos obligatorios antes de timbrar.');
      return;
    }
    const data = getValues();
    const isReal = modo === 'produccion';

    const step1 = await Swal.fire({
      title: isReal ? '⚠️ ¿EMISIÓN REAL ANTE EL SAT?' : '🧪 ¿Confirmar Simulación?',
      text: isReal 
        ? 'Estás a punto de emitir una factura REAL. Esto genera obligaciones fiscales inmediatas.' 
        : 'Se ejecutará una prueba técnica que no tiene validez fiscal.',
      icon: isReal ? 'warning' : 'info',
      showCancelButton: true,
      confirmButtonColor: isReal ? '#ef4444' : '#4f46e5',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: isReal ? 'Sí, EMITIR CFDI REAL' : 'Iniciar Simulación',
      cancelButtonText: 'Regresar',
      reverseButtons: true
    });
    if (!step1.isConfirmed) return;

    if (isReal) {
      const stepLegal = await Swal.fire({
        title: 'Responsabilidad Legal',
        text: 'Confirmo que los datos del receptor y montos son correctos. Entiendo que esta acción es irreversible.',
        icon: 'error',
        showCancelButton: true,
        confirmButtonText: 'ACEPTO Y EMITO',
        confirmButtonColor: '#b91c1c'
      });
      if (!stepLegal.isConfirmed) return;
    }

    const resSummary = `
      <div class="text-left text-sm space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-200">
        <div class="inline-block px-2 py-0.5 rounded text-[10px] font-black mb-2 ${isReal ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}">
          MODO: ${isReal ? 'PRODUCCIÓN (SAT)' : 'PRUEBAS (SANDBOX)'}
        </div>
        <div class="grid grid-cols-2 gap-2 border-b pb-2">
          <span class="font-bold text-slate-500 uppercase">RFC Receptor:</span>
          <span class="text-slate-900 font-mono">${data.rfc}</span>
          <span class="font-bold text-slate-500 uppercase">Nombre:</span>
          <span class="text-slate-900">${data.Nombre}</span>
        </div>
        <div class="space-y-1">
          <span class="font-bold text-slate-500 uppercase block">Conceptos (${conceptos.length}):</span>
          <div class="max-h-32 overflow-y-auto pt-1">
            ${conceptos.map(c => `
              <div class="flex justify-between py-1 border-b border-slate-100 last:border-0 italic text-slate-600">
                <span>${c.cantidad}x ${c.servicio.substring(0, 30)}</span>
                <span class="font-bold">$${c.total.toFixed(2)}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="flex justify-between items-center pt-2 border-t text-base font-bold">
          <span class="text-slate-700">TOTAL ${isReal ? 'A PAGAR' : 'SIMULADO'}:</span>
          <span class="${isReal ? 'text-red-700' : 'text-indigo-700'} text-lg">$${totalFactura.toFixed(2)}</span>
        </div>
      </div>
    `;

    const step2 = await Swal.fire({
      title: 'Validación Final',
      html: resSummary,
      icon: 'info',
      showCancelButton: true,
      confirmButtonColor: isReal ? '#b91c1c' : '#4f46e5',
      confirmButtonText: isReal ? '🚀 EMITIR CFDI REAL' : '🧪 Timbrar Sandbox',
      cancelButtonText: 'Falta Revisar',
      reverseButtons: true,
      width: '32rem'
    });

    if (step2.isConfirmed) {
      handleSubmit((vals) => capturarFactura(vals, modo))();
    }
  };

  const capturarFactura = async (data, modoTimbrado = null) => {
    const modo = typeof modoTimbrado === 'string' ? modoTimbrado : null;
    const payload = {
      ...data,
      cotizacionId: getValues('cotizacionId') || data.cotizacionId || cotizacionAImportar?._id || null,
      conceptos: conceptos,
      subtotal: subtotal,
      ivaTotal: ivaTotal,
      totalFactura: totalFactura,
      fechaEmision: data.fechaEmision ? new Date(data.fechaEmision).toISOString() : null,
      fechaCertificacion: data.fechaCertificacion ? new Date(data.fechaCertificacion).toISOString() : null,
    };
    try {
      const res = await crearFactura(payload);
      const nuevaFactura = res.data.factura;
      
      // Si el usuario eligió timbrar de una vez
      if (modo) {
        toast.info(`Iniciando timbrado ${modo === 'produccion' ? 'REAL' : 'Sandbox'}...`);
        const { timbrarFactura: apiTimbrar } = await import('@/api/facturas');
        await apiTimbrar(nuevaFactura._id, { modo });
        toast.success(`Factura ${modo === 'produccion' ? 'EMITIDA REAL' : 'Simulada'} con éxito`);
      } else {
        toast.success('Factura guardada correctamente');
      }

      reset();
      setConceptos([]);
      onClose?.();
    } catch (error) {
      console.error('Error al procesar factura:', error?.response?.data || error?.message || error);
      toast.error(error?.response?.data?.error || 'Error al procesar la factura');
    }
  };

  const cargarClientes = async () => {
    try {
      const res = await listaClientes();
      setClientes(res.data);
      return res.data;
    } catch (error) {
      console.error('Error al cargar clientes:', error.message);
      return [];
    }
  };

  const getNestedValue = (obj, path) =>
    path.split('.').reduce((acc, key) => acc?.[key], obj);

  return (
    <UI.ModalGeneral 
      mostrar={isOpen} 
      onClose={onClose} 
      titulo="🧾 Crear nueva factura"
      useForm={true}
      onSubmit={handleSubmit(capturarFactura)}
      footer={
        <div className="flex flex-wrap justify-end gap-3 w-full">
          {/* Botón Sandbox */}
          <button 
            type="button" 
            onClick={() => handleTimbradoClick('simulacion')} 
            className={UIClasses.buttons.info + " flex items-center gap-2 px-4 py-2 border border-blue-200"}
            disabled={isSubmitting} 
          >
            <span className="text-lg">🧪</span>
            {isSubmitting ? '...' : 'Sandbox'}
          </button>

          {/* Botón Real */}
          <UI.Btn 
            type="button" 
            onClick={() => handleTimbradoClick('produccion')} 
            className="flex items-center gap-2 px-4 py-2 shadow-lg shadow-red-100"
            variant="danger"
            disabled={isSubmitting} 
          >
            <span className="text-lg animate-pulse">🚀</span>
            {isSubmitting ? 'Emmitiendo...' : 'EMISIÓN REAL'}
          </UI.Btn>

          {/* Solo Guardar */}
          <UI.Btn 
            type="submit" 
            form="modalForm"
            variant="primary" 
            disabled={isSubmitting} 
          >
            {isSubmitting ? 'Guardando...' : 'Guardar Borrador'}
          </UI.Btn>
        </div>
      }
    >
      <div className={UIClasses.layout.pageContainer}>
        <div className="flex justify-between items-center mb-6 px-1">
          <h4 className={UIClasses.text.popupHeader}>Configuración Inicial</h4>
        </div>
          {cotizacionAImportar ? (
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-2xl p-4 mb-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black shadow-md shadow-indigo-200 text-xl">
                  📋
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-600 text-white px-2 py-0.5 rounded-md">
                      Importado desde Cotización
                    </span>
                    <span className="text-sm font-bold text-slate-800 font-mono">
                      #{cotizacionAImportar.folio || cotizacionAImportar._id?.toString().slice(-6).toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium mt-0.5">
                    Cliente: <b className="text-slate-900">{cotizacionAImportar.clientNombre || cotizacionAImportar.cliente}</b> • Total cotizado: <b className="text-indigo-600 font-mono">${Number(cotizacionAImportar.total || 0).toFixed(2)} MXN</b>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-700 bg-emerald-100/80 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                  ✓ Datos precargados automáticamente
                </span>
              </div>
            </div>
          ) : (
            <div className={UIClasses.utils.highlightCard}>
              <div className="flex items-center gap-3 mb-4">
                <div className={UIClasses.layout.iconBoxInnerMuted + " bg-indigo-600 shadow-lg shadow-indigo-200"}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h4 className={UIClasses.text.highlightCaption}>¿Importar desde cotización?</h4>
                  <p className={UIClasses.text.monoTinyMuted + " text-indigo-500 font-bold"}>Rescata datos existentes en segundos</p>
                </div>
              </div>
              <CustomSelect
                placeholder={cargandoCotizaciones ? 'Consultando...' : cotizaciones.length === 0 ? 'Sin cotizaciones pendientes' : 'Selecciona una cotización para autocompletar...'}
                value={watch('cotizacionId') || ''}
                onChange={(val, cleanVal) => {
                  const selectedId = extraerValorSelect(val, cleanVal);
                  if (!selectedId) return;
                  const coti = cotizaciones.find(c => String(c._id) === String(selectedId));
                  if (coti) {
                    aplicarDatosCotizacion(coti, listaCompletaClientes);
                  }
                }}
                disabled={cargandoCotizaciones || cotizaciones.length === 0}
                options={cotizaciones.filter(c => !c.facturada && c.estado !== 'cancelada').map(c => ({ 
                  value: c._id, 
                  label: `${c.validada ? '🛡️ [VALIDADA] ' : '📝 [Borrador] '}#${c.folio || c._id?.toString().slice(-6).toUpperCase()} — ${c.clientNombre || c.cliente} — $${Number(c.total || 0).toFixed(2)}` 
                }))}
                className="bg-white"
              />
            </div>
          )}
          <UI.ModalSeleccionado titulo="Fechas" campos={['fechaEmision', 'fechaCertificacion']} mostrar={mostrarFechas} setMostrar={setMostrarFechas} register={register} errors={errors} watch={watch} setValue={setValue} tiposCampo={{ fechaEmision: 'date', fechaCertificacion: 'date'}}/>
          <div className="col-span-2">
            <CustomSelect
              label="Seleccionar cliente"
              value={watch('cliente')}
              onChange={(val, cleanVal) => {
                const selectedId = extraerValorSelect(val, cleanVal);
                let cliente = listaCompletaClientes.find(c => String(c._id) === String(selectedId));
                if (!cliente && selectedId === 'publico-general') {
                  cliente = getClientePublicoGeneral();
                }
                setClienteSeleccionado(cliente);
                setValue('cliente', selectedId || '', { shouldValidate: true });
                clearErrors?.('cliente');
                if (cliente) {
                  Object.entries(clienteFieldsMap).forEach(([formField, backendPath]) => {
                    let valor = getNestedValue(cliente, backendPath);
                    if (['rfc', 'Nombre', 'Calle', 'Colonia', 'Ciudad', 'Estado'].includes(formField)) { valor = String(valor || '').toUpperCase(); }
                    setValue(formField, valor || '', { shouldValidate: true });
                  });
                  setValue('clienteNumero', cliente.clienteNumero || 'S/N', { shouldValidate: true });
                  if (cliente.rfc) setValue('rfc', cliente.rfc.toUpperCase(), { shouldValidate: true });
                  if (cliente.nombre) setValue('Nombre', cliente.nombre.toUpperCase(), { shouldValidate: true });
                  if (cliente.regimenFiscal) {
                    const reg = listaRegimenFiscal.find(r => r.id === cliente.regimenFiscal);
                    if (reg) { 
                      setValue('regimenFiscal', reg.id, { shouldValidate: true }); 
                      setValue('regimen', reg.nombre, { shouldValidate: true }); 
                    } else {
                      setValue('regimenFiscal', cliente.regimenFiscal, { shouldValidate: true });
                      setValue('regimen', cliente.regimenFiscal, { shouldValidate: true });
                    }
                  }
                  if (cliente.usoCFDI) { 
                    setValue('usoCFDI', cliente.usoCFDI, { shouldValidate: true }); 
                  } else if (cliente.cfdi) { 
                    setValue('usoCFDI', cliente.cfdi, { shouldValidate: true }); 
                  }
                  if (cliente.email || cliente.correo) {
                    setValue('correo', cliente.email || cliente.correo, { shouldValidate: true });
                  }
                  if (cliente.codigoPostal) {
                    setValue('CodigoPostal', cliente.codigoPostal, { shouldValidate: true });
                  }
                }
              }}
              options={listaCompletaClientes.map(c => ({ value: c._id, label: `${c.nombre} — ${c.rfc}` }))}
              error={errors.cliente?.message}
            />
          </div>
          {clienteSeleccionado && (
            <UI.ModalSeleccionado
              titulo="Datos del cliente"
              campos={['Nombre', 'rfc', 'CFDI', 'usoCFDI', 'CuentasBancarias', 'Calle', 'Colonia', 'Ciudad', 'Estado', 'Pais', 'CodigoPostal', 'correo', 'corresponsal']}
              mostrar={mostrarCliente} setMostrar={setMostrarCliente} register={register} errors={errors} watch={watch} setValue={setValue} tiposCampo={{ CFDI: 'select', usoCFDI: 'select' }}
              labels={{ Nombre: "Razón Social (Mayúsculas, sin S.A. de C.V.)", rfc: "RFC (Ejem: GOB010101XYZ)", CodigoPostal: "C.P. del Domicilio Fiscal", correo: "Correos electrónicos (separados por coma)" }}
              selects={{
                CFDI: [{ id: 'G03', nombre: 'G03 — Gastos en general' }, { id: 'D01', nombre: 'D01 — Honorarios médicos' }, { id: 'S01', nombre: 'S01 — Sin efectos fiscales' }, { id: 'G01', nombre: 'G01 — Adquisición de mercancías' }, { id: 'P01', nombre: 'P01 — Por definir (Obsoleto)' }],
                usoCFDI: [{ id: 'G03', nombre: 'G03 — Gastos en general' }, { id: 'D01', nombre: 'D01 — Honorarios médicos' }, { id: 'S01', nombre: 'S01 — Sin efectos fiscales' }, { id: 'CP01', nombre: 'CP01 — Pagos' }, { id: 'CN01', nombre: 'CN01 — Nómina' }]
              }}
            />
          )}
          <UI.ModalSeleccionado
            titulo="Datos de factura" mostrar={mostrarDatosFactura} setMostrar={setMostrarDatosFactura} register={register} errors={errors} watch={watch} setValue={setValue}
            campos={['clienteNumero', 'oficina', 'regimen', 'metodoPago', 'formaPago', 'Moneda', 'cveExportacion', 'comentarios', 'TipoRelacion', 'cveConfirmacion', 'Tipo', 'serie', 'Plazo_vencimiento', 'folio', 'TipoCambio', 'lugarExpedicion', 'regimenFiscal', 'noCertificado', 'noCertificadoSAT']}
            tiposCampo={{ metodoPago: 'select', formaPago: 'select', Moneda: 'select', regimenFiscal: 'select' }}
            selects={{
              metodoPago: [{ id: 'PUE', nombre: 'PUE — Pago en una sola exhibición' }, { id: 'PPD', nombre: 'PPD — Pago en parcialidades o diferido' }],
              formaPago: listaFormaPago,
              Moneda: [{ id: 'MXN', nombre: 'MXN — Peso Mexicano' }, { id: 'USD', nombre: 'USD — Dólar Americano' }],
              regimenFiscal: listaRegimenFiscal
            }}
          />
          <div className="mt-8 border-t pt-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className={`${UIClasses.text.pageTitle} text-indigo-800 flex items-center gap-2`}>
                🛒 Conceptos de Factura <span className={UIClasses.status.info}>{conceptos.length} conceptos</span>
              </h3>
              <UI.Btn 
                type="button" 
                onClick={handleAgregarConcepto} 
                variant="primary"
                className="py-2 px-4 text-xs"
              >
                <span>+</span> Añadir Concepto
              </UI.Btn>
            </div>

            {conceptos.length === 0 ? (
              <div className={UIClasses.facturas.emptyConcepts}>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">No se han agregado conceptos</p>
                <p className="text-[11px] text-slate-400 mt-1">Haz clic en "+ Añadir Concepto", usa el Asistente Mágico o importa una Cotización.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                {conceptos.map((c, index) => (
                  <div key={c.id || index} className={UIClasses.facturas.conceptRow}>
                    <div className="md:col-span-5">
                      <label className={UIClasses.forms.label}>Servicio / Producto</label>
                      <input 
                        type="text" 
                        value={c.servicio} 
                        onChange={(e) => handleCambiarConcepto(c.id, 'servicio', e.target.value)}
                        className={UIClasses.facturas.conceptInput}
                        placeholder="Descripción del concepto"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={UIClasses.forms.label}>Cant.</label>
                      <input 
                        type="number" 
                        min="1" 
                        value={c.cantidad} 
                        onChange={(e) => handleCambiarConcepto(c.id, 'cantidad', e.target.value)}
                        className={UIClasses.facturas.conceptInput}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={UIClasses.forms.label}>Precio Unit.</label>
                      <input 
                        type="number" 
                        min="0" 
                        step="0.01" 
                        value={c.precioUnitario} 
                        onChange={(e) => handleCambiarConcepto(c.id, 'precioUnitario', e.target.value)}
                        className={UIClasses.facturas.conceptInput}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={UIClasses.forms.label}>Total (+IVA)</label>
                      <span className={UIClasses.facturas.conceptTotal}>
                        ${Number(c.total || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="md:col-span-1 text-right flex items-end justify-end">
                      <button 
                        type="button" 
                        onClick={() => handleEliminarConcepto(c.id)} 
                        className={UIClasses.buttons.actionDanger + " mt-4 md:mt-0"}
                        title="Eliminar concepto"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end mt-8">
              <div className={UIClasses.utils.summaryCard}>
                <div className="flex justify-between text-[11px] font-black text-slate-400 uppercase tracking-wider"><span>Subtotal:</span><span className="text-slate-600">$ {subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span></div>
                <div className="flex justify-between text-[11px] font-black text-slate-400 uppercase tracking-wider"><span>IVA ({conceptos.length > 0 && conceptos[0]?.iva !== undefined ? `${conceptos[0].iva}%` : '16%'}):</span><span className="text-slate-600">$ {ivaTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span></div>
                <div className="flex justify-between border-t border-slate-200/50 pt-3 text-sm"><span className="font-black text-slate-500 uppercase tracking-widest">TOTAL</span><span className="font-black text-indigo-600 text-lg">$ {totalFactura.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span></div>
              </div>
            </div>
          </div>
      </div>
    </UI.ModalGeneral>
  );
}


