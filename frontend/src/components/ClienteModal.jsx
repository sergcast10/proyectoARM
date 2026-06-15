import { actualizarCliente, crearCliente } from '@/api/clientes';
import { clienteSchema } from '@/validators/ClienteValidator';
import { PlusIcon, TrashIcon, UserIcon, MapPinIcon, BriefcaseIcon, CreditCardIcon } from '@heroicons/react/24/outline';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import Swal from 'sweetalert2';
import { ModalShell } from './ui/ModalShell';
import { FormSection } from './shared/FormSection';

import { SATValidator } from '../utils/SATValidator';
import { UIClasses } from '../styles/UIClasses';import { UI } from '@/components/ui/UI';


export default function ClienteModal({ isOpen, onClose, cliente }) {
  const methods = useForm({
    resolver: zodResolver(clienteSchema),
    defaultValues: {
      nombre: '',
      email: '',
      telefono: '',
      calle: '',
      colonia: '',
      ciudad: '',
      estado: '',
      pais: 'México',
      codigoPostal: '',
      tipoPago: 'Efectivo',
      rfc: '',
      cuentasBancarias: [],
      cfdi: 'G03',
      usoCFDI: 'G03',
      regimenFiscal: '601',
      activo: true,
      metodoEnvio: 'correo',
      tempCuentaTipo: 'Cuenta',
      tempCuentaBanco: '',
      tempCuentaNumero: ''
    }
  });

  const { handleSubmit, reset, watch, setValue, formState: { isSubmitting } } = methods;

  // 📝 Normalización automática SAT (CFDI 4.0)
  const nombreWatch = watch('nombre');
  const rfcWatch = watch('rfc');

  useEffect(() => {
    if (nombreWatch) {
      const normalizado = SATValidator.normalizarNombre(nombreWatch);
      if (nombreWatch !== normalizado) {
        setValue('nombre', normalizado, { shouldValidate: true });
      }
    }
  }, [nombreWatch, setValue]);

  useEffect(() => {
    if (rfcWatch && rfcWatch !== rfcWatch.toUpperCase()) {
      setValue('rfc', rfcWatch.toUpperCase(), { shouldValidate: true });
    }
  }, [rfcWatch, setValue]);

  const [cuentasCliente, setCuentasCliente] = useState([]);
  const tipoPagoSeleccionado = watch('tipoPago');
  const mostrarCamposCuenta = ['Transferencia', 'Tarjeta'].includes(tipoPagoSeleccionado);

  // Cargar/Resetear datos del cliente
  useEffect(() => {
    if (isOpen) {
      if (cliente) {
        reset({ ...cliente });
        setCuentasCliente(cliente.cuentasBancarias || []);
      } else {
        reset({
          pais: 'México',
          tipoPago: 'Efectivo',
          cfdi: 'G03',
          usoCFDI: 'G03',
          regimenFiscal: '601',
          activo: true,
          metodoEnvio: 'correo'
        });
        setCuentasCliente([]);
      }
    }
  }, [isOpen, cliente, reset]);

  const agregarCuenta = () => {
    const tipo = watch('tempCuentaTipo');
    const banco = watch('tempCuentaBanco')?.trim();
    const numero = watch('tempCuentaNumero')?.trim();

    if (!banco || !numero) {
      Swal.fire({ icon: 'warning', title: 'Datos incompletos', text: 'Captura banco y número de cuenta.' });
      return;
    }

    const nuevaCuenta = { tipo, banco, numero };
    setCuentasCliente(prev => [...prev, nuevaCuenta]);
    setValue('tempCuentaBanco', '');
    setValue('tempCuentaNumero', '');
  };

  const eliminarCuenta = (index) => {
    setCuentasCliente(prev => prev.filter((_, i) => i !== index));
  };

  const onFormSubmit = async (data) => {
    const payload = { ...data, cuentasBancarias: cuentasCliente };
    try {
      if (cliente?._id) {
        await actualizarCliente(cliente._id, payload);
        Swal.fire('¡Actualizado!', 'Cliente actualizado correctamente', 'success');
      } else {
        await crearCliente(payload);
        Swal.fire('¡Registrado!', 'Cliente creado correctamente', 'success');
      }
      onClose();
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Error al ahorrar', text: error?.message || 'Error de conexión' });
    }
  };

  const modalFooter = (
    <div className="flex gap-4">
      <button type="button" onClick={onClose} className={UIClasses.buttons.secondary}>
        Cancelar
      </button>
      <Motion.button 
        whileHover={UIClasses.motion.hover}
        whileTap={UIClasses.motion.tap}
        type="submit" 
        form="formCliente" 
        disabled={isSubmitting} 
        className={UIClasses.buttons.primary}
      >
        {isSubmitting ? 'Guardando...' : cliente ? 'Actualizar Cliente' : 'Registrar Cliente'}
      </Motion.button>
    </div>
  );

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={cliente ? 'Editar Cliente' : 'Nuevo Cliente'}
      subtitle="Ficha técnica de contacto y facturación"
      icon={UserIcon}
      footer={modalFooter}
    >
      <FormProvider {...methods}>
        <form id="formCliente" onSubmit={handleSubmit(onFormSubmit)} className="space-y-8">
          <FormSection 
            titulo="1. Información Personal" 
            campos={['nombre', 'email', 'telefono']}
            labels={{
              nombre: "Razón Social / Nombre Completo",
              email: "Correos electrónicos",
              telefono: "Teléfono de contacto"
            }}
          />

          <FormSection 
            titulo="2. Domicilio Fiscal" 
            campos={['calle', 'colonia', 'ciudad', 'estado', 'codigoPostal', 'pais']}
            labels={{ codigoPostal: "C.P.", ciudad: "Ciudad / Delegación" }}
          />

          <FormSection 
            titulo="3. Datos Fiscales (SAT)" 
            campos={['rfc', 'cfdi', 'regimenFiscal', 'metodoEnvio']}
            tiposCampo={{ rfc: 'text', cfdi: 'select', regimenFiscal: 'select', metodoEnvio: 'select' }}
            selects={{
              cfdi: SATValidator.catalogos.usoCFDI,
              regimenFiscal: SATValidator.catalogos.regimenFiscal,
              metodoEnvio: [
                { id: 'correo', nombre: 'Correo Electrónico' },
                { id: 'avion', nombre: 'Paquetería Aérea' },
                { id: 'logistica', nombre: 'Logística Terrestre' }
              ]
            }}
          />

          <FormSection 
            titulo="4. Configuración de Pago" 
            campos={['tipoPago', 'activo']}
            tiposCampo={{ tipoPago: 'select', activo: 'checkbox' }}
            selects={{ tipoPago: ['Efectivo', 'Transferencia', 'Tarjeta', 'Crédito'] }}
          />

          {mostrarCamposCuenta && (
            <Motion.div 
              {...UIClasses.motion.page}
              className={UIClasses.forms.section}
            >
              <div className="flex items-center gap-3 text-indigo-600 font-black uppercase text-[10px] tracking-[0.2em]">
                <CreditCardIcon className="w-5 h-5" />
                Gestión de Cuentas Bancarias
              </div>
              
              <div className={UIClasses.forms.grid}>
                <FormSection 
                  titulo="" 
                  initOpen={true}
                  campos={['tempCuentaTipo', 'tempCuentaBanco', 'tempCuentaNumero']}
                  tiposCampo={{ tempCuentaTipo: 'select' }}
                  selects={{ tempCuentaTipo: ['Cuenta', 'Tarjeta Débito', 'Tarjeta Crédito'] }}
                />
              </div>

              <div className="flex justify-end">
                <button 
                  type="button" 
                  onClick={agregarCuenta} 
                  className={UIClasses.buttons.primary + " py-3 px-6 text-[11px]"}
                >
                  <PlusIcon className="w-4 h-4" /> Registrar Cuenta
                </button>
              </div>

              <AnimatePresence>
                {cuentasCliente.length > 0 && (
                  <div className="mt-4 bg-white rounded-[2rem] border border-indigo-100 overflow-hidden shadow-sm">
                    <UI.Table headers={['Tipo', 'Banco', 'Número', 'Acciones']}>
                      {cuentasCliente.map((cta, idx) => (
                        <UI.Row key={idx} index={idx}>
                          <UI.Col className="uppercase font-black text-slate-400 text-[10px]">{cta.tipo}</UI.Col>
                          <UI.Col className="font-black text-slate-700 uppercase tracking-tight">{cta.banco}</UI.Col>
                          <UI.Col className="font-mono text-indigo-600 font-black text-xs">{cta.numero}</UI.Col>
                          <UI.Col className="text-right">
                             <button 
                               type="button" 
                               onClick={() => eliminarCuenta(idx)} 
                               className={UIClasses.buttons.actionDanger}
                             >
                                <TrashIcon className="w-4 h-4" />
                             </button>
                          </UI.Col>
                        </UI.Row>
                      ))}
                    </UI.Table>
                  </div>
                )}
              </AnimatePresence>
            </Motion.div>
          )}
        </form>
      </FormProvider>
    </ModalShell>
  );
}



