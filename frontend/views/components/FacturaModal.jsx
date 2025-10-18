import { XMarkIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { listaClientes } from '../../api/clientes';
import { crearFactura } from '../../api/facturas';
import {
  VariantModalCompletoExterno,
  VariantModalCompletoInterno,
  alertError,
  buttonAdd,
  buttonDelete,
  divModalExterno,
  divModalInterno,
  input,
  scroll,
  select,
  variantButton
} from '../../public/TailwindsTablas';
import { facturaValidator } from '../../validators/FacturaValidator';
import ModalSeccionado from '../functions/ModalSeleccionado';
export default function FacturaModal({ isOpen, onClose }) {
  const {register,handleSubmit,reset,setValue,watch,formState: { errors, isSubmitting },
} = useForm({
    resolver: zodResolver(facturaValidator),
    defaultValues: {
      cliente: '',
      clienteNumero: '',
      oficina: '',
      regimen: '',
      metodoPago: '',
      Moneda: '',
      cveExportacion: '',
      comentarios: '',
      TipoRelacion: '',
      cveConfirmacion: '',
      Tipo: '',
      serie: '',
      Plazo_vencimiento: '',
      folio: '',
      TipoCambio: '',
      lugarExpedicion: '',
      descripcionServicio: '',
      regimenFiscal: '',
      noCertificado: '',
      noCertificadoSAT: '',
      fechaEmision: '',
      fechaCertificacion: '',
      Nombre: '',
      rfc: '',
      CFDI: '',
      CuentasBancarias: '',
      Calle: '',
      Colonia: '',
      Ciudad: '',
      Estado: '',
      Pais: '',
      CodigoPostal: '',
      correo: '',
      corresponsal: ''
    }
  });


const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
const [clientes, setClientes] = useState(null);
const [mostrarClientes, setMostrarClientes] = useState(true);
  
const capturarFactura = async (data) => {
    const payload = {
      ...data,
      fechaEmision: new Date(data.fechaEmision).toISOString(),
      fechaCertificacion: new Date(data.fechaCertificacion).toISOString(),
    };

    try {
      console.log('Datos enviados:', payload);
      await crearFactura(payload);
      reset();
      onClose?.();
    } catch (error) {
      console.error('Error al guardar factura:', error?.message || error);
    }
  };
  

  const cargarClientes = async () => {
    try 
    {
      const res = await listaClientes();
      setClientes(res.data);
    }
    catch (error) 
    {
      console.error('Error al cargar clientes:', error.message);
    }
  };



  useEffect(() => {
    cargarClientes();
  }, []);

  const clienteFieldsMap = {
  Nombre: 'nombre',
  rfc: 'rfc',
  CFDI: 'Cfdi',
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
  {
  return path.split('.').reduce((acc, key) => acc?.[key], obj);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <Motion.div className={divModalExterno} variants={VariantModalCompletoExterno} initial="hidden" animate="visible" exit="exit">
          <Motion.div className={divModalInterno} variants={VariantModalCompletoInterno} initial="hidden" animate="visible" exit="exit">
            <Motion.button type="button" onClick={onClose} className={buttonDelete} whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
              <XMarkIcon className="h-5 w-5 text-white" />
            </Motion.button>
              {/* 🗓️ Fechas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 mb-4">
                <div className="flex flex-col">
                  <label className="text-sm font-semibold mb-1">Fecha de emisión</label>
                  <input {...register('fechaEmision')} type="date" className={input} />
                  <p className={alertError}>{errors.fechaEmision?.message || '\u00A0'}</p>
                </div>
                <div className="flex flex-col">
                  <label className="text-sm font-semibold mb-1">Fecha de certificación</label>
                  <input {...register('fechaCertificacion')} type="date" className={input} />
                  <p className={alertError}>{errors.fechaCertificacion?.message || '\u00A0'}</p>
                </div>
              </div>

              <h2 className="text-xl font-bold mb-4">🧾 Crear nueva factura</h2>

            
            <Motion.form onSubmit={handleSubmit(capturarFactura)} className="space-y-6">
              <div className={scroll}>
                {/* 🔍 Selección de cliente */}
                <div className="col-span-2">
                  <label className="text-sm font-semibold">Seleccionar cliente</label>
                    <select {...register('cliente')} onChange={(e) => {
                        const id = e.target.value;
                        const cliente = clientes.find(c => c._id === id);
                        setClienteSeleccionado(cliente);
                        setValue('cliente', id);
                      
                        if (cliente) 
                        {
                          Object.entries(clienteFieldsMap).forEach(([formField, backendPath]) => {
                            const valor = getNestedValue(cliente, backendPath);
                            setValue(formField, valor || '');
                          });
                        }
                      }}className={select}>
                      <option value="">Selecciona cliente</option>
                      {clientes.map(c => (<option key={c._id} value={c._id}>{c.nombre} — {c.rfc}</option>))}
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
                      ]} mostrar={mostrarClientes} setMostrar={setMostrarClientes} register={register} errors={errors} watch={watch} />)}

                     {/* 📄 Datos de factura */}
                     <div className="col-span-2 border-t pt-4">
                       <h3 className="text-lg font-semibold text-blue-700 mb-2">Datos de factura</h3>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         {[
                           'clienteNumero', 'oficina', 'regimen', 'metodoPago', 'Moneda', 'cveExportacion',
                           'comentarios', 'TipoRelacion', 'cveConfirmacion', 'Tipo', 'serie',
                           'Plazo_vencimiento', 'folio', 'TipoCambio', 'lugarExpedicion',
                           'descripcionServicio', 'regimenFiscal', 'noCertificado', 'noCertificadoSAT'
                         ].map((campo) => (
                           <div key={campo} className="flex flex-col">
                             <input {...register(campo)} placeholder={campo} className={input} />
                             <p className={alertError}>{errors[campo]?.message || '\u00A0'}</p>
                           </div>
                         ))}
                       </div>
                     </div>

            {/* ✅ Botón de guardar */}
            <div className="flex justify-end mt-6 col-span-2">
              <Motion.button type="submit" className={buttonAdd} disabled={isSubmitting} whileHover="whileHover" whileTap="whileTap" variants={buttonAdd}>
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="4" fill="none" />
                    </svg>
                    Guardando...
                  </span>
                ) : ('Guardar')}
              </Motion.button>
            </div>
        </div>
      </Motion.form>
      </Motion.div>
    </Motion.div>
  )}
</AnimatePresence>
  );
}