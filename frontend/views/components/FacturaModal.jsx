import { zodResolver } from '@hookform/resolvers/zod';
import { motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { listaClientes } from '../../api/clientes';
import { listarCotizaciones } from '../../api/cotizaciones';
import { crearFactura } from '../../api/facturas';
import { filtrarServiciosOrdenados } from '../../api/ordenes';
import {
  alertError,
  buttonAdd,
  scrollModal, // ✅ scroll más amplio para modales
  select,
  variantButton
} from '../../public/TailwindsTablas';
import { facturaValidator } from '../../validators/FacturaValidator';
import ModalGeneral from '../functions/ModalGeneral';
import ModalSeccionado from '../functions/ModalSeleccionado';
import ModalTabla from '../functions/ModalTabla';

export default function FacturaModal({ isOpen, onClose, cotizacionPrellenada = null }) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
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
      subtotal: 0,
      ivaTotal: 0,
      totalFactura: 0
    }
  });

  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [serviciosEncontrados, setServiciosEncontrados] = useState([]);
  const [conceptos, setConceptos] = useState([]);
  const [mostrarCliente, setMostrarCliente] = useState(true);
  const [mostrarFechas, setMostrarFechas] = useState(false);
  const [mostrarDatosFactura, setMostrarDatosFactura] = useState(false);
  
  // 🆕 Estados para importación de cotizaciones
  const [cotizaciones, setCotizaciones] = useState([]);
  const [cargandoCotizaciones, setCargandoCotizaciones] = useState(false);

  // 🆕 Función modular para prellenar datos
  const aplicarDatosCotizacion = (cotizacion) => {
    if (!cotizacion) return;

    // 1. Encontrar al cliente en el catálogo para tener sus datos fiscales
    const nombreCliente = cotizacion.clientNombre || cotizacion.cliente;
    const cliente = clientes.find(c => c.nombre === nombreCliente);
    
    if (cliente) {
      setClienteSeleccionado(cliente);
      setValue('cliente', cliente._id);
      
      // Mapear datos fiscales del cliente
      Object.entries(clienteFieldsMap).forEach(([formField, backendPath]) => {
        const valor = getNestedValue(cliente, backendPath);
        setValue(formField, valor || '');
      });
    }

    // 2. Mapear productos de cotización a conceptos de factura
    const productos = cotizacion.productos || cotizacion.servicios || [];
    if (Array.isArray(productos)) {
      const nuevosConceptos = productos.map(p => ({
        id: `pre-${Date.now()}-${Math.random()}`,
        servicio: p.servicio,
        cantidad: p.cantidad || 1,
        precioUnitario: p.precioUnitario || p.precio || 0,
        iva: 16, // Default IVA
        total: p.total || ((p.cantidad || 1) * (p.precioUnitario || p.precio || 0) * 1.16)
      }));
      setConceptos(nuevosConceptos);
    }
    
    // 3. Otros campos por defecto desde la cotización
    setValue('comentarios', `Factura generada desde cotización #${cotizacion.folio || 'N/A'}.`);

    // 🆕 Expandir secciones al importar
    setMostrarCliente(true);
    setMostrarFechas(true);
    setMostrarDatosFactura(true);
  };

  // Efecto para prellenar datos si viene de una cotización externa (ej. botón Facturar)
  useEffect(() => {
    if (isOpen && cotizacionPrellenada && clientes.length > 0) {
      aplicarDatosCotizacion(cotizacionPrellenada);
    } else if (!isOpen) {
      // Limpiar estados al cerrar
      setConceptos([]);
      setClienteSeleccionado(null);
      reset();
    }
  }, [isOpen, cotizacionPrellenada, clientes, reset]);

  // 🆕 Cargar cotizaciones al abrir el modal
  useEffect(() => {
    if (isOpen) {
      (async () => {
        setCargandoCotizaciones(true);
        try {
          const { data } = await listarCotizaciones();
          // Solo mostrar cotizaciones recientes o relevantes si es necesario
          setCotizaciones(data || []);
        } catch (error) {
          console.error('Error al cargar cotizaciones:', error);
        } finally {
          setCargandoCotizaciones(false);
        }
      })();
    }
  }, [isOpen]);

  // Estados para ModalTabla (Edición en fila)
  const [filaEditando, setFilaEditando] = useState(null);
  const [filaTemporal, setFilaTemporal] = useState({});

  const capturarFactura = async (data) => {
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
      await crearFactura(payload);
      toast.success('Factura guardada correctamente');
      reset();
      setConceptos([]);
      onClose?.();
    } catch (error) {
      console.error('Error al guardar factura:', error?.message || error);
      toast.error('Error al guardar la factura');
    }
  };

  const cargarClientes = async () => {
    try {
      const res = await listaClientes();
      setClientes(res.data);
    } catch (error) {
      console.error('Error al cargar clientes:', error.message);
    }
  };

  useEffect(() => {
    cargarClientes();
  }, []);

  // Cargar servicios cuando cambie el cliente (para la tabla de conceptos)
  useEffect(() => {
    if (clienteSeleccionado) {
      (async () => {
        try {
          const { data } = await filtrarServiciosOrdenados({ 
            cliente: clienteSeleccionado.nombre,
            // Como en factura el médico puede ser cualquiera, usamos un wildcard o buscamos sin médico
            // El backend requiere 'medico', así que por ahora buscaremos servicios generales
            // o el usuario podrá escribirlos manualmente.
          });
          setServiciosEncontrados(data || []);
        } catch (error) {
          console.error('Error cargando servicios:', error);
        }
      })();
    }
  }, [clienteSeleccionado]);

  // Totales automáticos
  const { subtotal, ivaTotal, totalFactura } = conceptos.reduce((acc, c) => {
    const st = acc.subtotal + (c.precioUnitario * c.cantidad);
    const iv = acc.ivaTotal + ((c.precioUnitario * c.cantidad) * (c.iva / 100));
    return {
      subtotal: parseFloat(st.toFixed(2)),
      ivaTotal: parseFloat(iv.toFixed(2)),
      totalFactura: parseFloat((st + iv).toFixed(2))
    };
  }, { subtotal: 0, ivaTotal: 0, totalFactura: 0 });

  const columnasConceptos = [
    { key: 'servicio', label: 'SERVICIO', tipo: 'text' },
    { key: 'precioUnitario', label: 'PRECIO U.', tipo: 'number' },
    { key: 'cantidad', label: 'CANT.', tipo: 'number' },
    { key: 'iva', label: 'IVA %', tipo: 'number' },
    { key: 'total', label: 'TOTAL', tipo: 'number' }
  ];

  const clienteFieldsMap = {
    Nombre: 'nombre',
    rfc: 'rfc',
    CFDI: 'CFDI',   // ✅ corregido a mayúsculas
    CuentasBancarias: 'cuentaBancaria',
    Calle: 'calle',
    Colonia: 'colonia',
    Ciudad: 'ciudad',
    Estado: 'estado',
    Pais: 'pais',
    CodigoPostal: 'codigoPostal',
    correo: 'email',
    corresponsal: ''
  };

  const getNestedValue = (obj, path) =>
    path.split('.').reduce((acc, key) => acc?.[key], obj);

  return (
    <ModalGeneral mostrar={isOpen} onClose={onClose} titulo="🧾 Crear nueva factura">
      <Motion.form onSubmit={handleSubmit(capturarFactura)} className="space-y-6">
        <div className={scrollModal}>
          
          {/* 🆕 Importador de Cotización */}
          {!cotizacionPrellenada && (
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6 group transition-all hover:shadow-md">
              <div className="flex items-center gap-2 mb-3">
                <div className="bg-blue-600 p-1.5 rounded-lg text-white">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-blue-900">¿Importar desde cotización?</h4>
                  <p className="text-[11px] text-blue-600">Ahorra tiempo cargando datos existentes</p>
                </div>
              </div>
              
              <select
                onChange={(e) => {
                  const id = e.target.value;
                  const coti = cotizaciones.find(c => c._id === id);
                  if (coti) aplicarDatosCotizacion(coti);
                }}
                className={`${select} bg-white border-blue-200 focus:ring-blue-500 text-sm`}
                disabled={cargandoCotizaciones || cotizaciones.length === 0}
              >
                <option value="">
                  {cargandoCotizaciones ? 'Cargando cotizaciones...' : cotizaciones.length === 0 ? 'No hay cotizaciones para importar' : 'Selecciona una cotización para autocompletar...'}
                </option>
                {cotizaciones.map(c => (
                  <option key={c._id} value={c._id}>
                    #{c.folio} — {c.clientNombre || c.cliente} — ${c.total?.toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 🗓️ Fechas */}
          <ModalSeccionado titulo="Fechas" campos={['fechaEmision', 'fechaCertificacion']}
            mostrar={mostrarFechas} setMostrar={setMostrarFechas}
            register={register} errors={errors} watch={watch}
            tiposCampo={{ fechaEmision: 'date', fechaCertificacion: 'date'}}/>

          {/* 🔍 Selección de cliente */}
          <div className="col-span-2">
            <label className="text-sm font-semibold">Seleccionar cliente</label>
            <select
              {...register('cliente')}
              onChange={(e) => {
                const id = e.target.value;
                const cliente = clientes.find(c => c._id === id);
                setClienteSeleccionado(cliente);
                setValue('cliente', id);

                if (cliente) {
                  Object.entries(clienteFieldsMap).forEach(([formField, backendPath]) => {
                    const valor = getNestedValue(cliente, backendPath);
                    setValue(formField, valor || '');
                  });
                }
              }}
              className={select}
            >
              <option value="">Selecciona cliente</option>
              {clientes.map(c => (
                <option key={c._id} value={c._id}>
                  {c.nombre} — {c.rfc}
                </option>
              ))}
            </select>
            <p className={alertError}>{errors.cliente?.message || '\u00A0'}</p>
          </div>

          {/* 🧍 Datos del cliente */}
          {clienteSeleccionado && (
            <ModalSeccionado
              titulo="Datos del cliente"
              campos={[
                'Nombre', 'rfc', 'CFDI', 'CuentasBancarias', 'Calle', 'Colonia',
                'Ciudad', 'Estado', 'Pais', 'CodigoPostal', 'correo', 'corresponsal'
              ]}
              mostrar={mostrarCliente}
              setMostrar={setMostrarCliente}
              register={register}
              errors={errors}
              watch={watch}
              tiposCampo={{ CFDI: 'select' }}
              selects={{
                CFDI: [
                  { id: 'G03', nombre: 'G03 — Gastos en general' },
                  { id: 'D01', nombre: 'D01 — Honorarios médicos' },
                  { id: 'S01', nombre: 'S01 — Sin efectos fiscales' },
                  { id: 'G01', nombre: 'G01 — Adquisición de mercancías' },
                  { id: 'P01', nombre: 'P01 — Por definir (Obsoleto)' }
                ]
              }}
            />
          )}

          {/* 📄 Datos de factura */}
          <ModalSeccionado
            titulo="Datos de factura"
            mostrar={mostrarDatosFactura}
            setMostrar={setMostrarDatosFactura}
            campos={[
              'clienteNumero', 'oficina', 'regimen', 'metodoPago', 'Moneda', 'cveExportacion',
              'comentarios', 'TipoRelacion', 'cveConfirmacion', 'Tipo', 'serie',
              'Plazo_vencimiento', 'folio', 'TipoCambio', 'lugarExpedicion',
              'regimenFiscal', 'noCertificado', 'noCertificadoSAT'
            ]}
            register={register}
            errors={errors}
            watch={watch}
            tiposCampo={{ metodoPago: 'select', Moneda: 'select' }}
            selects={{
              metodoPago: [
                { id: 'PUE', nombre: 'PUE — Pago en una sola exhibición' },
                { id: 'PPD', nombre: 'PPD — Pago en parcialidades o diferido' }
              ],
              Moneda: [
                { id: 'MXN', nombre: 'MXN — Peso Mexicano' },
                { id: 'USD', nombre: 'USD — Dólar Americano' }
              ]
            }}
          />

          {/* 🛒 Tabla de Conceptos */}
          <div className="mt-8 border-t pt-6">
            <h3 className="text-lg font-bold text-blue-800 mb-4 flex items-center gap-2">
              🛒 Conceptos de Factura
              <span className="text-xs font-normal bg-blue-100 text-blue-600 px-2 py-1 rounded-full">
                {conceptos.length} conceptos
              </span>
            </h3>
            
            <ModalTabla 
              columnas={columnasConceptos}
              datos={conceptos}
              modoCaptura={false}
              mostrarAcciones={false}
              claveUnica="id"
              formateadores={{
                precioUnitario: v => `$${Number(v).toFixed(2)}`,
                total: v => `$${Number(v).toFixed(2)}`
              }}
            />

            {/* Resumen de Totales */}
            <div className="flex justify-end mt-4">
              <div className="bg-gray-50 p-4 rounded-lg border w-64 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-semibold text-gray-800">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">IVA Total:</span>
                  <span className="font-semibold text-gray-800">${ivaTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-base">
                  <span className="font-bold text-blue-800">TOTAL:</span>
                  <span className="font-bold text-blue-800">${totalFactura.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ✅ Botón de guardar */}
        <div className="flex justify-end mt-6">
          <Motion.button
            type="submit"
            className={buttonAdd}
            disabled={isSubmitting}
            variants={variantButton}
          >
            {isSubmitting ? 'Guardando...' : 'Guardar'}
          </Motion.button>
        </div>
      </Motion.form>
    </ModalGeneral>
  );
}