import { listaClientes } from '@/api/clientes';
import { listarMedicos } from '@/api/medicos';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';
import {
  BriefcaseIcon,
  CalculatorIcon,
  CheckCircleIcon,
  CheckIcon,
  DocumentTextIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Swal from 'sweetalert2';

const tarifaOrdenSchema = z.object({
  servicioPrincipal: z.string().trim().min(1, 'Ingresa el nombre del servicio principal'),
  medico: z.string().trim().min(1, 'Selecciona el médico asignado al servicio'),
  cliente: z.string().trim().min(1, 'Selecciona el cliente específico'),
  precio: z
    .string()
    .trim()
    .min(1, 'Ingresa un precio')
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, 'Ingresa un precio mayor a $0'),
  iva: z.enum(['16', '8', '7', '0'])
});

export default function OrdenModal({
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

  // Datos de paciente preservados en edición
  const [pacienteNombre, setPacienteNombre] = useState('');
  const [pacienteTelefono, setPacienteTelefono] = useState('');

  // Servicios / Tarifas Capturados
  const [serviciosCapturados, setServiciosCapturados] = useState([]);

  // React Hook Form + Zod para Servicio Principal y Captura de Tarifa
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    reset,
    trigger,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(tarifaOrdenSchema),
    defaultValues: {
      servicioPrincipal: '',
      cliente: 'Todos (Público General)',
      medico: '',
      precio: '',
      iva: '16'
    }
  });

  const nuevoMedico = watch('medico');
  const nuevoCliente = watch('cliente');
  const nuevoPrecio = watch('precio');
  const nuevoIva = watch('iva');

  // Estado para Edición en Línea en la Tabla
  const [filaEditando, setFilaEditando] = useState(null);
  const [filaTemporal, setFilaTemporal] = useState({});
  const [guardando, setGuardando] = useState(false);

  // Cargar Catálogos Iniciales
  useEffect(() => {
    const cargarCatalogos = async () => {
      try {
        const [resClientes, resMedicos] = await Promise.all([
          listaClientes(),
          listarMedicos()
        ]);
        const listaC = resClientes.data || [];
        const listaM = resMedicos.data || [];

        setClientes(listaC);
        setMedicos(listaM);

        // Preseleccionar primer médico
        if (listaM.length > 0 && !getValues('medico')) {
          setValue('medico', listaM[0].nombre);
        }
      } catch (error) {
        console.error('Error al cargar catálogos en OrdenModal:', error);
      }
    };

    if (mostrar) cargarCatalogos();
  }, [mostrar, getValues, setValue]);

  // Cargar Orden para Edición o Resetear para Nueva Orden
  useEffect(() => {
    if (!mostrar) return;

    if (orden && orden._id) {
      reset({
        servicioPrincipal: orden.servicio || '',
        cliente: 'Todos (Público General)',
        medico: medicos[0]?.nombre || '',
        precio: '',
        iva: '16'
      });
      setPacienteNombre(orden.paciente?.nombre || orden.cliente || '');
      setPacienteTelefono(orden.paciente?.telefono || '');

      if (Array.isArray(orden.grupoServicio) && orden.grupoServicio.length > 0) {
        const formateados = orden.grupoServicio.map((s, idx) => {
          const precioNum = Number(s.precio || 0);
          const ivaNum = Number(s.iva != null ? s.iva : 16);
          const totalNum = Number(s.total || (precioNum + (precioNum * ivaNum) / 100));
          return {
            id: s._id || `temp-${idx}-${Date.now()}`,
            servicio: s.servicio || s.estudio || orden.servicio || `Servicio #${idx + 1}`,
            cliente: s.cliente || 'Todos (Público General)',
            medico: s.medico || 'Sin médico',
            precio: precioNum,
            iva: ivaNum,
            total: totalNum
          };
        });
        setServiciosCapturados(formateados);
      } else {
        setServiciosCapturados([]);
      }
    } else {
      // Nueva Orden
      reset({
        servicioPrincipal: '',
        cliente: 'Todos (Público General)',
        medico: medicos[0]?.nombre || '',
        precio: '',
        iva: '16'
      });
      setPacienteNombre('');
      setPacienteTelefono('');
      setServiciosCapturados([]);
      setFilaEditando(null);
      setFilaTemporal({});
    }
  }, [mostrar, orden, medicos, reset]);

  const cerrarModal = () => {
    setFilaEditando(null);
    setFilaTemporal({});
    if (typeof setOrden === 'function') setOrden({});
    setMostrar(false);
  };

  // Agregar nuevo servicio / tarifa a la tabla validado con Zod
  const onAgregarServicio = (data) => {
    const conceptoFinal = data.servicioPrincipal.trim();
    const precioNum = parseFloat(data.precio);
    const ivaNum = parseFloat(data.iva || '0');
    const totalNum = precioNum + (precioNum * ivaNum) / 100;

    const nuevoRegistro = {
      id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      servicio: conceptoFinal,
      cliente: data.cliente,
      medico: data.medico,
      precio: precioNum,
      iva: ivaNum,
      total: totalNum
    };

    setServiciosCapturados((prev) => [...prev, nuevoRegistro]);
    setValue('precio', '');
  };

  // Manejo de edición en línea
  const handleIniciarEdicion = (fila, index) => {
    setFilaEditando(index);
    setFilaTemporal({ ...fila });
  };

  const handleGuardarEdicion = () => {
    if (filaEditando === null) return;
    const precioNum = parseFloat(filaTemporal.precio || 0);
    const ivaNum = parseFloat(filaTemporal.iva || 0);
    const totalNum = precioNum + (precioNum * ivaNum) / 100;

    const copia = [...serviciosCapturados];
    copia[filaEditando] = {
      ...filaTemporal,
      precio: precioNum,
      iva: ivaNum,
      total: totalNum
    };
    setServiciosCapturados(copia);
    setFilaEditando(null);
    setFilaTemporal({});
  };

  const handleCancelarEdicion = () => {
    setFilaEditando(null);
    setFilaTemporal({});
  };

  const handleEliminarItem = (index) => {
    setServiciosCapturados((prev) => prev.filter((_, i) => i !== index));
    if (filaEditando === index) {
      setFilaEditando(null);
      setFilaTemporal({});
    }
  };

  // Totales financieros en tiempo real
  const totales = useMemo(() => {
    const subtotal = serviciosCapturados.reduce((sum, item) => sum + Number(item.precio || 0), 0);
    const totalIVA = serviciosCapturados.reduce((sum, item) => {
      const p = Number(item.precio || 0);
      const ivaTasa = Number(item.iva || 0);
      return sum + (p * ivaTasa) / 100;
    }, 0);
    const totalGeneral = subtotal + totalIVA;

    return {
      cantidad: serviciosCapturados.length,
      subtotal,
      totalIVA,
      totalGeneral
    };
  }, [serviciosCapturados]);

  // Guardar Orden Completa
  const handleGuardarOrden = async () => {
    const rawServicio = (getValues('servicioPrincipal') || '').trim();
    const tituloFinal = rawServicio || serviciosCapturados[0]?.servicio || '';
    if (!tituloFinal) {
      await trigger('servicioPrincipal');
      return Swal.fire('Atención', 'Ingresa el nombre o concepto del servicio principal', 'warning');
    }

    if (serviciosCapturados.length === 0) {
      return Swal.fire('Atención', 'Debes agregar al menos un servicio o tarifa a la tabla', 'warning');
    }

    setGuardando(true);
    try {
      const payload = {
        _id: orden?._id || undefined,
        folio: orden?.folio || undefined,
        servicio: tituloFinal,
        paciente: {
          nombre: pacienteNombre.trim(),
          telefono: pacienteTelefono.trim()
        },
        estado: orden?.estado || 'pendiente',
        grupoServicio: serviciosCapturados.map((s) => {
          const idEsTemporal = String(s.id).startsWith('temp-') || String(s.id).startsWith('new-');
          return {
            _id: idEsTemporal ? undefined : s.id,
            cliente: s.cliente,
            medico: s.medico,
            servicio: s.servicio,
            estudio: s.servicio,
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
      console.error('Error al guardar orden:', err);
      Swal.fire('Error', 'No se pudo guardar la orden de trabajo', 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <UI.ModalGeneral
      titulo={orden?._id ? 'Editar Orden de Trabajo' : 'Nueva Orden de Trabajo / Servicios'}
      mostrar={mostrar}
      onClose={cerrarModal}
      tamano="6xl"
      footer={
        <UI.Flex justify="between" items="center" className="w-full">
          <UI.Flex items="center" gap={3}>
            <UI.Badge
              text={`${totales.cantidad} ${totales.cantidad === 1 ? 'Servicio' : 'Servicios'}`}
              variant={totales.cantidad > 0 ? 'info' : 'neutral'}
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
              disabled={guardando || serviciosCapturados.length === 0}
            >
              {guardando ? 'Guardando...' : orden?._id ? 'Actualizar Orden' : 'Guardar Orden de Trabajo'}
            </UI.Btn>
          </UI.Flex>
        </UI.Flex>
      }
    >
      <UI.Stack gap={5}>
        
        {/* 📋 SECCIÓN 1: Identificación del Servicio Principal y Paciente */}
        <UI.Box variant="bordered" className="bg-slate-50/60 !p-5 rounded-2xl border-slate-200">
          <UI.Flex items="center" gap={2} className="mb-3 pb-2 border-b border-slate-200/80">
            <DocumentTextIcon className="w-5 h-5 text-indigo-600" />
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
              1. Identificación de la Orden de Trabajo
            </h3>
          </UI.Flex>

          <UI.Grid cols={1} md={12} gap={4}>
            <div className="md:col-span-6">
              <UI.Input
                label="Servicio"
                placeholder="Ej. Consulta Médica, Check-up, Certificado..."
                required
                error={errors.servicioPrincipal?.message}
                {...register('servicioPrincipal')}
              />
            </div>
          </UI.Grid>
        </UI.Box>

        {/* 💼 SECCIÓN 2: Captura de Médico, Cliente, Precio e IVA */}
        <UI.Box variant="highlight" className="bg-indigo-50/30 border-2 border-indigo-200 !p-5 rounded-2xl space-y-4">
          <UI.Flex items="center" gap={2} className="border-b border-indigo-100 pb-3">
            <BriefcaseIcon className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950">
                2. Asignar Tarifa / Precio por Cliente
              </h3>
              <p className="text-[11px] text-slate-500">
                Selecciona el médico, el cliente específico al que aplica el precio y la tasa de IVA.
              </p>
            </div>
          </UI.Flex>

          <form onSubmit={handleSubmit(onAgregarServicio)} noValidate className="space-y-3">
            <UI.Grid cols={1} md={12} gap={3} className="items-end">
              {/* Médico */}
              <div className="md:col-span-4">
                <UI.Select
                  label="Médico"
                  value={nuevoMedico}
                  onChange={(val) => {
                    const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                    setValue('medico', v, { shouldValidate: true });
                  }}
                  options={medicos.map((m) => ({
                    value: m.nombre,
                    label: m.especialidad ? `Dr(a). ${m.nombre} (${m.especialidad})` : `Dr(a). ${m.nombre}`
                  }))}
                />
                {errors.medico && <p className={UIClasses.forms.error}>{errors.medico.message}</p>}
              </div>

              {/* Cliente Específico */}
              <div className="md:col-span-4">
                <UI.Select
                  label="Cliente Específico"
                  value={nuevoCliente}
                  onChange={(val) => {
                    const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                    setValue('cliente', v, { shouldValidate: true });
                  }}
                  options={[
                    { value: 'Todos (Público General)', label: '🌍 Todos (Público General / Universal)' },
                    ...clientes.map((c) => ({
                      value: c.nombre,
                      label: `🏢 ${c.nombre}`
                    }))
                  ]}
                />
                {errors.cliente && <p className={UIClasses.forms.error}>{errors.cliente.message}</p>}
              </div>

              {/* Precio */}
              <div className="md:col-span-2">
                <UI.Input
                  label="Precio ($)"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  required
                  error={errors.precio?.message}
                  {...register('precio')}
                />
              </div>

              {/* IVA (16%, 8%, 7%, 0%) */}
              <div className="md:col-span-1">
                <UI.Select
                  label="IVA"
                  value={nuevoIva}
                  onChange={(val) => {
                    const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                    setValue('iva', v, { shouldValidate: true });
                  }}
                  options={[
                    { value: '16', label: '16%' },
                    { value: '8', label: '8%' },
                    { value: '7', label: '7%' },
                    { value: '0', label: '0%' }
                  ]}
                />
              </div>

              {/* Botón Agregar */}
              <div className="md:col-span-1 flex items-end">
                <UI.Btn
                  type="submit"
                  variant="primary"
                  icon={PlusIcon}
                  size="md"
                  className="w-full shadow-sm shadow-indigo-200 cursor-pointer"
                  title="Agregar a la tabla"
                >
                  +
                </UI.Btn>
              </div>
            </UI.Grid>

            {nuevoPrecio && !isNaN(parseFloat(nuevoPrecio)) && (
              <div className="text-right text-xs text-slate-600 font-medium">
                Precio: <strong>${parseFloat(nuevoPrecio).toFixed(2)}</strong> + IVA ({nuevoIva}%):{' '}
                <strong className="text-indigo-700 font-mono">
                  ${(parseFloat(nuevoPrecio) * (1 + parseFloat(nuevoIva) / 100)).toFixed(2)} MXN
                </strong>
              </div>
            )}
          </form>
        </UI.Box>

        {/* 📊 SECCIÓN 3: Tabla de Servicios Capturados para Editar y Eliminar */}
        <UI.Box variant="bordered" className="!p-0 overflow-hidden rounded-2xl shadow-xs">
          <div className="p-3.5 bg-slate-900 text-white flex justify-between items-center">
            <UI.Flex items="center" gap={2}>
              <CalculatorIcon className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-black uppercase tracking-wider">
                3. Servicios Registrados en la Orden ({serviciosCapturados.length})
              </h3>
            </UI.Flex>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">
              Total: ${totales.totalGeneral.toFixed(2)} MXN
            </span>
          </div>

          {serviciosCapturados.length === 0 ? (
            <UI.EmptyState
              icon={BriefcaseIcon}
              title="No hay servicios agregados en la orden"
              subtitle="Ingresa el médico, servicio, cliente y precio arriba y presiona '+' para agregarlo a la tabla."
              className="py-10 bg-transparent border-0"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className={styles.tableHeaderRow}>
                  <tr>
                    <th className="px-5 py-3">Servicio</th>
                    <th className="px-5 py-3">Cliente Específico</th>
                    <th className="px-5 py-3">Médico</th>
                    <th className="px-5 py-3 text-right">Precio ($)</th>
                    <th className="px-5 py-3 text-center">IVA</th>
                    <th className="px-5 py-3 text-right">Total ($)</th>
                    <th className="px-5 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {serviciosCapturados.map((fila, idx) => {
                    const estaEditando = filaEditando === idx;

                    if (estaEditando) {
                      return (
                        <tr key={fila.id || idx} className={styles.tableRowEditing}>
                          {/* Servicio editable */}
                          <td className="px-5 py-3">
                            <input
                              type="text"
                              className={UIClasses.forms.input + ' !py-1 !px-2.5 text-xs'}
                              value={filaTemporal.servicio || ''}
                              onChange={(e) => setFilaTemporal({ ...filaTemporal, servicio: e.target.value })}
                            />
                          </td>

                          {/* Cliente editable */}
                          <td className="px-5 py-3">
                            <UI.Select
                              value={filaTemporal.cliente}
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

                          {/* Médico editable */}
                          <td className="px-5 py-3">
                            <UI.Select
                              value={filaTemporal.medico}
                              onChange={(val) => {
                                const v = typeof val === 'object' && val !== null ? (val.target?.value ?? val.value ?? val.id ?? val) : val;
                                setFilaTemporal({ ...filaTemporal, medico: v });
                              }}
                              options={medicos.map((m) => ({ value: m.nombre, label: m.nombre }))}
                              className="min-w-[130px]"
                            />
                          </td>

                          {/* Precio editable */}
                          <td className="px-5 py-3">
                            <input
                              type="number"
                              step="0.01"
                              className={UIClasses.forms.input + ' !py-1 !px-2.5 text-xs w-24 font-mono text-right'}
                              value={filaTemporal.precio || ''}
                              onChange={(e) => setFilaTemporal({ ...filaTemporal, precio: e.target.value })}
                            />
                          </td>

                          {/* IVA editable */}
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
                                { value: '7', label: '7%' },
                                { value: '0', label: '0%' }
                              ]}
                              className="min-w-[75px]"
                            />
                          </td>

                          {/* Total recalculado */}
                          <td className="px-5 py-3 font-mono font-black text-sm text-slate-800 text-right">
                            ${(
                              (parseFloat(filaTemporal.precio) || 0) *
                              (1 + (parseFloat(filaTemporal.iva) || 0) / 100)
                            ).toFixed(2)}
                          </td>

                          {/* Acciones de edición */}
                          <td className="px-5 py-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={handleGuardarEdicion}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer"
                                title="Guardar cambios"
                              >
                                <CheckIcon className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={handleCancelarEdicion}
                                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg cursor-pointer"
                                title="Cancelar edición"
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
                        <td className="px-5 py-3 font-bold text-slate-800">
                          {fila.servicio}
                        </td>
                        <td className="px-5 py-3">
                          {fila.cliente === 'Todos (Público General)' || !fila.cliente ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              <span>🌍</span>
                              <span>Público General</span>
                            </span>
                          ) : (
                            <span className="text-slate-700 font-semibold">{fila.cliente}</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-slate-600 font-medium">
                          {fila.medico}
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
                              title="Editar servicio"
                            >
                              <PencilSquareIcon className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEliminarItem(idx)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                              title="Eliminar servicio"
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
