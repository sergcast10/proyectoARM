import { PlusIcon } from '@heroicons/react/24/solid';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Swal from 'sweetalert2';
import { actualizarCliente, crearCliente } from '../../api/clientes';
import { buttonAdd, buttonDelete, scrollModal, variantButton } from '../../public/TailwindsTablas';
import { clienteSchema } from '../../validators/ClienteValidator';

// Modales institucionales
import ModalGeneral from '../functions/ModalGeneral';
import ModalSeccionado from '../functions/ModalSeleccionado';
import ModalTabla from '../functions/ModalTabla';

export default function ClienteModal({ isOpen, onClose, cliente }) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(clienteSchema),
    defaultValues: {
      nombre: '',
      email: '',
      telefono: '',
      calle: '',
      colonia: '',
      ciudad: '',
      pais: '',
      codigoPostal: '',
      tipoPago: '',
      rfc: '',
      cuentaBancaria: '', // Campo obsoleto pero mantenido por compatibilidad si es necesario
      cuentasBancarias: [],
      cfdi: 'G03',
      activo: true,
      metodoEnvio: 'correo',
      // Campos temporales para capturar nueva cuenta/tarjeta
      tempCuentaTipo: 'Cuenta',
      tempCuentaBanco: '',
      tempCuentaNumero: '',
      // Campos de la sección "Servicios"
      servicioNombre: '',
      servicioPrecio: ''
    }
  });

  // Secciones/accordion
  const [mostrarPersonales, setMostrarPersonales] = useState(true);
  const [mostrarDomicilio, setMostrarDomicilio] = useState(true);
  const [mostrarEmpresariales, setMostrarEmpresariales] = useState(true);
  const [mostrarPago, setMostrarPago] = useState(true);
  const [mostrarServicios, setMostrarServicios] = useState(true);

  // Estado de servicios y cuentas
  const [serviciosCliente, setServiciosCliente] = useState([]);
  const [cuentasCliente, setCuentasCliente] = useState([]);

  // Escuchar cambios en tipo de pago para campos condicionales
  const tipoPagoSeleccionado = watch('tipoPago');
  const mostrarCamposCuenta = ['Transferencia', 'Tarjeta'].includes(tipoPagoSeleccionado);

  // Columnas para la tabla de servicios
  const columnasServicios = [
    { key: 'nombre', label: 'Servicio' },
    { key: 'precio', label: 'Precio', formatter: v => `$${Number(v).toFixed(2)}` }
  ];

  // Columnas para la tabla de cuentas
  const columnasCuentas = [
    { key: 'tipo', label: 'Tipo' },
    { key: 'banco', label: 'Banco' },
    { key: 'numero', label: 'Número' }
  ];

  // Cargar/Resetear datos del cliente
  useEffect(() => {
    if (isOpen) {
      if (cliente) {
        reset({
          ...cliente,
          servicioNombre: '',
          servicioPrecio: '',
          tempCuentaTipo: 'Cuenta',
          tempCuentaBanco: '',
          tempCuentaNumero: ''
        });
        setServiciosCliente(cliente.servicios || []);
        setCuentasCliente(cliente.cuentasBancarias || []);
      } else {
        reset({
          nombre: '',
          email: '',
          telefono: '',
          calle: '',
          colonia: '',
          ciudad: '',
          pais: '',
          codigoPostal: '',
          tipoPago: 'Efectivo',
          rfc: '',
          cuentasBancarias: [],
          cfdi: 'G03',
          activo: true,
          metodoEnvio: 'correo',
          servicioNombre: '',
          servicioPrecio: '',
          tempCuentaTipo: 'Cuenta',
          tempCuentaBanco: '',
          tempCuentaNumero: ''
        });
        setServiciosCliente([]);
        setCuentasCliente([]);
      }
    }
  }, [isOpen, cliente, reset]);

  // Agregar cuenta bancaria
  const agregarCuenta = () => {
    const tipo = watch('tempCuentaTipo');
    const banco = watch('tempCuentaBanco')?.trim();
    const numero = watch('tempCuentaNumero')?.trim();

    if (!banco || !numero) {
      Swal.fire({ icon: 'warning', title: 'Datos incompletos', text: 'Captura banco y número de cuenta/tarjeta.' });
      return;
    }

    setCuentasCliente(prev => [...prev, { tipo, banco, numero }]);
    setValue('tempCuentaBanco', '');
    setValue('tempCuentaNumero', '');
  };

  const eliminarCuenta = (_, index) => {
    setCuentasCliente(prev => prev.filter((__, i) => i !== index));
  };

  // Agregar servicio desde los campos de la sección
  const agregarServicio = () => {
    const nombre = watch('servicioNombre')?.trim();
    const precio = Number(watch('servicioPrecio')) || 0;

    if (!nombre || precio <= 0) {
      Swal.fire({ icon: 'warning', title: 'Datos incompletos', text: 'Captura nombre y un precio mayor a 0.' });
      return;
    }

    setServiciosCliente(prev => [...prev, { nombre, precio }]);
    // Limpiar campos de la sección
    setValue('servicioNombre', '');
    setValue('servicioPrecio', '');
  };

  const eliminarServicio = (_, index) => {
    setServiciosCliente(prev => prev.filter((__, i) => i !== index));
  };

  // Guardar cliente
  const capturarCliente = async (data) => {
    const payload = {
      ...data,
      servicios: serviciosCliente,
      cuentasBancarias: cuentasCliente
    };

    try {
      if (cliente?._id) {
        await actualizarCliente(cliente._id, payload);
        Swal.fire('Actualizado', 'Cliente actualizado correctamente', 'success');
      } else {
        await crearCliente(payload);
        Swal.fire('Registrado', 'Cliente creado correctamente', 'success');
      }
      cerrarModal();
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Error al guardar', text: error?.message || 'Ocurrió un problema inesperado' });
      console.error('Error al guardar cliente:', error);
    }
  };

  const cerrarModal = () => {
    reset({
      nombre: '',
      email: '',
      telefono: '',
      calle: '',
      colonia: '',
      ciudad: '',
      pais: '',
      codigoPostal: '',
      tipoPago: '',
      rfc: '',
      cuentaBancaria: '',
      cfdi: '',
      activo: true,
      servicioNombre: '',
      servicioPrecio: ''
    });
    setServiciosCliente([]);
    setMostrarPersonales(true);
    setMostrarDomicilio(true);
    setMostrarEmpresariales(true);
    setMostrarPago(true);
    setMostrarServicios(true);
    onClose();
  };

  // Footer para el ModalGeneral
  const footer = (
    <div className="flex justify-end gap-3">
      <button
        type="button"
        onClick={cerrarModal}
        className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
      >
        Cancelar
      </button>
      <Motion.button 
        type="submit" 
        form="formCliente"
        className={buttonAdd} 
        disabled={isSubmitting} 
        variants={variantButton}
      >
        {isSubmitting ? 'Guardando...' : cliente ? 'Actualizar Cliente' : 'Registrar Cliente'}
      </Motion.button>
    </div>
  );

  if (!isOpen) return null;

  return (
    <ModalGeneral 
      titulo={cliente ? 'Editar Cliente' : 'Registrar Cliente'} 
      mostrar={isOpen} 
      onClose={cerrarModal}
      footer={footer}
      useForm={false}
    >
      <form id="formCliente" onSubmit={handleSubmit(capturarCliente)} className="h-full">
        <div className={scrollModal}>
          {/* 🧍 Datos personales */}
          <ModalSeccionado
            titulo="Datos personales"
            campos={['nombre', 'telefono', 'email']}
            mostrar={mostrarPersonales}
            setMostrar={setMostrarPersonales}
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
          />

          {/* 🏠 Domicilio */}
          <ModalSeccionado
            titulo="Domicilio"
            campos={['calle', 'colonia', 'ciudad', 'pais', 'codigoPostal']}
            mostrar={mostrarDomicilio}
            setMostrar={setMostrarDomicilio}
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
          />

          {/* 🏢 Datos empresariales */}
          <ModalSeccionado
            titulo="Datos Empresariales"
            campos={['rfc', 'cfdi', 'metodoEnvio']}
            mostrar={mostrarEmpresariales}
            setMostrar={setMostrarEmpresariales}
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
            tiposCampo={{ cfdi: 'select', metodoEnvio: 'select' }}
            selects={{
              cfdi: [
                { id: 'G01', nombre: 'G01 — Adquisición de mercancías' },
                { id: 'G03', nombre: 'G03 — Gastos en general' },
                { id: 'D01', nombre: 'D01 — Honorarios médicos, dentales y gastos hospitalarios' },
                { id: 'D02', nombre: 'D02 — Gastos médicos por incapacidad o discapacidad' },
                { id: 'S01', nombre: 'S01 — Sin efectos fiscales' },
                { id: 'CP01', nombre: 'CP01 — Pagos' }
              ],
              metodoEnvio: [
                { id: 'avion', nombre: 'Avión' },
                { id: 'logistica', nombre: 'Logística' },
                { id: 'correo', nombre: 'Correo' }
              ]
            }}
          />

          {/* 💳 Pago */}
          <ModalSeccionado
            titulo="Datos de Pago"
            campos={['tipoPago', 'activo']}
            mostrar={mostrarPago}
            setMostrar={setMostrarPago}
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
            selects={{ tipoPago: ['Efectivo', 'Transferencia', 'Tarjeta', 'Otro'] }}
            tiposCampo={{ tipoPago: 'select', activo: 'checkbox' }}
          />

          {mostrarCamposCuenta && (
            <Motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 mb-6"
            >
              <div className="text-sm font-semibold text-blue-700 mb-4 flex items-center gap-2">
                <PlusIcon className="w-4 h-4" />
                Registrar Cuenta o Tarjeta
              </div>
              
              <ModalSeccionado
                titulo=""
                campos={['tempCuentaTipo', 'tempCuentaBanco', 'tempCuentaNumero']}
                mostrar={true}
                setMostrar={() => {}}
                register={register}
                errors={errors}
                watch={watch}
                setValue={setValue}
                tiposCampo={{ tempCuentaTipo: 'select' }}
                selects={{ tempCuentaTipo: ['Cuenta', 'Tarjeta Débito', 'Tarjeta Crédito'] }}
              />

              <div className="flex justify-end mt-2">
                <button
                  type="button"
                  onClick={agregarCuenta}
                  className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                >
                  <PlusIcon className="w-4 h-4" />
                  Agregar a la lista
                </button>
              </div>

              {cuentasCliente.length > 0 && (
                <div className="mt-4">
                  <ModalTabla
                    columnas={columnasCuentas}
                    datos={cuentasCliente}
                    acciones={[
                      { label: 'Eliminar', onClick: eliminarCuenta, className: buttonDelete }
                    ]}
                  />
                </div>
              )}
            </Motion.div>
          )}

          {/* 📦 Servicios */}
          <ModalSeccionado
            titulo="Servicios Preferenciales"
            campos={['servicioNombre', 'servicioPrecio']}
            mostrar={mostrarServicios}
            setMostrar={setMostrarServicios}
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
            tiposCampo={{
              servicioNombre: 'text',
              servicioPrecio: 'number'
            }}
          />

          {/* Acciones para agregar y tabla institucional */}
          <div className="flex items-center gap-3 mt-4">
            <Motion.button
              type="button"
              onClick={agregarServicio}
              className={buttonAdd}
              variants={variantButton}
            >
              <span className="flex items-center gap-2">
                <PlusIcon className="w-5 h-5" />
                Agregar servicio
              </span>
            </Motion.button>
          </div>

          {serviciosCliente.length > 0 ? (
            <ModalTabla
              columnas={columnasServicios}
              datos={serviciosCliente}
              acciones={[
                { label: 'Eliminar', onClick: eliminarServicio, className: buttonDelete }
              ]}
            />
          ) : (
            <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg mt-4">
              <p>No hay servicios agregados</p>
              <p className="text-sm">Agrega servicios usando el botón superior</p>
            </div>
          )}
        </div>
      </form>
    </ModalGeneral>
  );
}