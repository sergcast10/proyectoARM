import { listaClientes } from '@/api/clientes';
import { obtenerConfiguracion } from '@/api/configuracion';
import { listarCotizaciones } from '@/api/cotizaciones';
import { crearFactura, listaFacturas } from '@/api/facturas';
import ModalGeneral from '@/functions/ModalGeneral';
import ModalSeleccionado from '@/functions/ModalSeleccionado';
import ModalTabla from '@/functions/ModalTabla';
import { facturaValidator } from '@/validators/FacturaValidator';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { UIClasses } from '../../src/styles/UIClasses';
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

export default function FacturaModal({ isOpen, onClose, cotizacionPrellenada = null }) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    trigger,
    getValues,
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

  const aplicarDatosCotizacion = (cotizacion, clientesList = clientes) => {
    if (!cotizacion) return;
    const nombreCliente = cotizacion.clientNombre || cotizacion.cliente;
    const cliente = clientesList.find(c => c.nombre === nombreCliente);
    
    if (cliente) {
      setClienteSeleccionado(cliente);
      setValue('cliente', cliente._id);
      Object.entries(clienteFieldsMap).forEach(([formField, backendPath]) => {
        const valor = getNestedValue(cliente, backendPath);
        setValue(formField, valor || '');
      });
    }

    const productos = cotizacion.productos || cotizacion.servicios || [];
    if (Array.isArray(productos)) {
      const nuevosConceptos = productos.map(p => ({
        id: `pre-${Date.now()}-${Math.random()}`,
        servicio: p.servicio,
        cantidad: p.cantidad || 1,
        precioUnitario: p.precioUnitario || p.precio || 0,
        iva: 16,
        total: p.total || ((p.cantidad || 1) * (p.precioUnitario || p.precio || 0) * 1.16),
        claveProdServ: '85121500', 
        claveUnidad: 'E48', 
        objetoImp: '02'
      }));
      setConceptos(nuevosConceptos);
    }
    
    setValue('comentarios', `Factura generada desde cotización #${cotizacion.folio || 'N/A'}.`);
    setValue('cotizacionId', cotizacion._id);
    setMostrarCliente(true);
    setMostrarFechas(true);
    setMostrarDatosFactura(true);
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

  const cargarDatosEjemplo = () => {
    const clienteReal = clientes.length > 0 ? clientes[0] : null;
    const obtenerNombreRegimen = (codigo) => {
      const regimenes = {
        "601": "601 — General de Ley Personas Morales",
        "603": "603 — Personas Morales con Fines no Lucrativos",
        "605": "605 — Sueldos y Salarios",
        "612": "612 — Personas Físicas con Actividades Empresariales",
        "626": "626 — Régimen Simplificado de Confianza (RESICO)"
      };
      return regimenes[codigo] || (codigo ? `${codigo} — Régimen no catalogado` : '601 — General de Ley Personas Morales');
    };

    const datosEjemplo = {
      clienteNumero: clienteReal?.clienteNumero || "CLI-MAG-001",
      oficina: "MATRIZ",
      Nombre: clienteReal?.nombre?.toUpperCase() || "CLIENTE DE PRUEBA MAGICA S.A.",
      rfc: clienteReal?.rfc?.toUpperCase() || "XAXX010101000",
      CFDI: "G03",
      usoCFDI: "G03",
      regimenFiscal: clienteReal?.regimenFiscal || configuracion?.regimenFiscalPredeterminado || "601",
      regimen: obtenerNombreRegimen(clienteReal?.regimenFiscal || configuracion?.regimenFiscalPredeterminado),
      Calle: (clienteReal?.domicilio?.calle || "AV. DE LAS CIENCIAS 500").toUpperCase(),
      Colonia: (clienteReal?.domicilio?.colonia || "CENTRO TECNOLOGICO").toUpperCase(),
      Ciudad: (clienteReal?.domicilio?.ciudad || "CIUDAD DE MEXICO").toUpperCase(),
      Estado: (clienteReal?.domicilio?.estado || "CDMX").toUpperCase(),
      Pais: "MEX",
      CodigoPostal: clienteReal?.domicilio?.codigoPostal || "01210",
      correo: clienteReal?.email || "sandbox@factura-magica.com",
      metodoPago: "PUE",
      formaPago: "01",
      Moneda: "MXN",
      cveExportacion: "01",
      TipoRelacion: "01",
      cveConfirmacion: "N/A",
      Tipo: "I",
      serie: configuracion?.seriePredeterminada || "A",
      folio: (Math.floor(Math.random() * 9000) + 1000).toString(),
      TipoCambio: "1",
      lugarExpedicion: configuracion?.lugarExpedicion || "01210",
      Plazo_vencimiento: "0",
      comentarios: "✨ Factura generada automáticamente para pruebas de validación CFDI 4.0."
    };

    if (clienteReal) {
        setClienteSeleccionado(clienteReal);
        setValue('cliente', clienteReal._id);
    }
    Object.entries(datosEjemplo).forEach(([key, value]) => setValue(key, value, { shouldValidate: true }));
    const conceptosEjemplo = [
      {
        id: `magic-${Date.now()}-1`,
        servicio: "SERVICIO DE CONSULTORÍA EN SISTEMAS (PRUEBA)",
        cantidad: 1,
        precioUnitario: 1500,
        iva: 16,
        total: 1740,
        claveProdServ: '85121500', 
        claveUnidad: 'E48',
        objetoImp: '02'
      }
    ];
    setConceptos(conceptosEjemplo);
    toast.success('✨ ¡Magia aplicada! Datos de prueba listos.', { icon: "🚀", theme: "colored" });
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

  useEffect(() => {
    if (isOpen) {
      const inicializarModal = async () => {
        const dataClientes = await cargarClientes();
        cargarCotizaciones();
        cargarConfiguracionYFolio();
        
        if (cotizacionPrellenada) {
          aplicarDatosCotizacion(cotizacionPrellenada, dataClientes);
        }
      };
      
      inicializarModal();
    } else {
      reset();
      setConceptos([]);
      setClienteSeleccionado(null);
    }
  }, [isOpen]);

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
    const payload = {
      ...data,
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
      if (modoTimbrado) {
        toast.info(`Iniciando timbrado ${modoTimbrado === 'produccion' ? 'REAL' : 'Sandbox'}...`);
        const { timbrarFactura: apiTimbrar } = await import('@/api/facturas');
        await apiTimbrar(nuevaFactura._id, { modo: modoTimbrado });
        toast.success(`Factura ${modoTimbrado === 'produccion' ? 'EMITIDA REAL' : 'Simulada'} con éxito`);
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
    <ModalGeneral 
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
            <button type="button" onClick={cargarDatosEjemplo} className={UIClasses.buttons.magic}>
              <span className="group-hover:animate-bounce">✨</span> ASISTENTE MÁGICO
            </button>
          </div>
          {!cotizacionPrellenada && (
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
                onChange={(val) => {
                  const coti = cotizaciones.find(c => c._id === val);
                  if (coti) aplicarDatosCotizacion(coti);
                }}
                disabled={cargandoCotizaciones || cotizaciones.length === 0}
                options={cotizaciones.filter(c => !c.facturada).map(c => ({ value: c._id, label: `#${c.folio} — ${c.clientNombre || c.cliente} — $${c.total?.toFixed(2)}` }))}
                className="bg-white"
              />
            </div>
          )}
          <ModalSeleccionado titulo="Fechas" campos={['fechaEmision', 'fechaCertificacion']} mostrar={mostrarFechas} setMostrar={setMostrarFechas} register={register} errors={errors} watch={watch} setValue={setValue} tiposCampo={{ fechaEmision: 'date', fechaCertificacion: 'date'}}/>
          <div className="col-span-2">
            <CustomSelect
              label="Seleccionar cliente"
              value={watch('cliente')}
              onChange={(val) => {
                const cliente = clientes.find(c => c._id === val);
                setClienteSeleccionado(cliente);
                setValue('cliente', val);
                if (cliente) {
                  Object.entries(clienteFieldsMap).forEach(([formField, backendPath]) => {
                    let valor = getNestedValue(cliente, backendPath);
                    if (['rfc', 'Nombre', 'Calle', 'Colonia', 'Ciudad', 'Estado'].includes(formField)) { valor = String(valor || '').toUpperCase(); }
                    setValue(formField, valor || '');
                  });
                  setValue('clienteNumero', cliente.clienteNumero || 'S/N');
                  if (cliente.rfc) setValue('rfc', cliente.rfc.toUpperCase());
                  if (cliente.nombre) setValue('Nombre', cliente.nombre.toUpperCase());
                  if (cliente.regimenFiscal) {
                    const reg = listaRegimenFiscal.find(r => r.id === cliente.regimenFiscal);
                    if (reg) { setValue('regimenFiscal', reg.id); setValue('regimen', reg.nombre); }
                  }
                  if (cliente.usoCFDI) { setValue('usoCFDI', cliente.usoCFDI); }
                  else if (cliente.cfdi) { setValue('usoCFDI', cliente.cfdi); }
                }
              }}
              options={clientes.map(c => ({ value: c._id, label: `${c.nombre} — ${c.rfc}` }))}
              error={errors.cliente?.message}
            />
          </div>
          {clienteSeleccionado && (
            <ModalSeleccionado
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
          <ModalSeleccionado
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
                <div className="flex justify-between text-[11px] font-black text-slate-400 uppercase tracking-wider"><span>IVA (16%):</span><span className="text-slate-600">$ {ivaTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span></div>
                <div className="flex justify-between border-t border-slate-200/50 pt-3 text-sm"><span className="font-black text-slate-500 uppercase tracking-widest">TOTAL</span><span className="font-black text-indigo-600 text-lg">$ {totalFactura.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</span></div>
              </div>
            </div>
          </div>
      </div>
    </ModalGeneral>
  );
}


