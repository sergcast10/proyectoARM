// components/MedicoModal.jsx
import { useState, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { medicoSchema } from '../../validators/medicoValidator';
import { crearMedico, actualizarMedico } from '../../api/medicos';
import { listaClientes } from '../../api/clientes';
import { listaPacientes } from '../../api/paciente';
import { TrashIcon, PencilSquareIcon,XMarkIcon,CheckIcon, PlusIcon } from '@heroicons/react/24/solid';

export default function MedicoModal({ isOpen, onClose, medico }) {
  const { register, handleSubmit, setValue, watch, reset } = useForm({
    resolver: zodResolver(medicoSchema),
    defaultValues: { precios: [] }
  });

  const backdropVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 }
  };

  const modalVariants = {
    hidden: { scale: 0.8, opacity: 0, y: -30 },
    visible: {
      scale: 1, opacity: 1, y: 0,
      transition: { type: 'spring', stiffness: 300, damping: 25 }
    },
    exit: { scale: 0.8, opacity: 0, y: -30 }
  };

  const formVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { delay: 0.2 } }
  };

  // Asegura array siempre
  const precios = watch('precios') || [];

  // Estados para agregar
  const [servicio, setServicio] = useState('');
  const [precio, setPrecio] = useState('');
  const [aplicaIVA, setAplicaIVA] = useState(false);
  const [porcentajeIVA, setPorcentajeIVA] = useState(0);
  const [descuentoBase, setDescuentoBase] = useState(0);
  const [tipoEntidad, setTipoEntidad] = useState(''); // '1' para paciente, '2' para empresa
  const [Entidad, setEntidad] = useState(''); 

  const [entidadesDisponibles, setEntidadesDisponibles] = useState([]); // Estado para almacenar entidades cargadas
 
  // Estados para edición por fila
  const [editIndex, setEditIndex] = useState(null);
  const [editServicio, setEditServicio] = useState('');
  const [editPrecio, setEditPrecio] = useState('');
  const [editAplicaIVA, setEditAplicaIVA] = useState(false);
  const [editPorcentajeIVA, setEditPorcentajeIVA] = useState(0);
  const [editDescuentoBase, setEditDescuentoBase] = useState(0);
  const [editTipoEntidad, setEditTipoEntidad] = useState('');
  const [editEntidad,setEditEntidad] = useState([]);// Nuevo estado para entidad
  // Agregar fila
  const addPrecio = () => {
    const parsedPrecio = parseFloat(precio);
    const parsedDescuento = parseFloat(descuentoBase);
    const servicioTrim = servicio.trim();
     // Usar el estado de entidad

    if (!servicioTrim || isNaN(parsedPrecio) || parsedPrecio < 0 || parsedDescuento < 0 || parsedDescuento > 100) return;

    const nuevos = [
      ...precios,
      {
        servicio: servicioTrim,
        precio: parsedPrecio,
        aplicaIVA: aplicaIVA,
        porcentajeIVA: aplicaIVA ? porcentajeIVA : 0,
        descuentoBase: parsedDescuento,
        tipo: tipoEntidad,
        entidad: Entidad
        
      }
    ];

    setValue('precios', nuevos, { shouldDirty: true, shouldValidate: true });
    setServicio('');
    setPrecio('');
    setAplicaIVA(false);
    setPorcentajeIVA(0);
    setDescuentoBase(0);
    setTipoEntidad('');
    setEditEntidad('');
  };

  // Eliminar fila
  const removePrecio = (index) => {
    const nuevos = precios.filter((_, i) => i !== index);
    setValue('precios', nuevos, { shouldDirty: true, shouldValidate: true });
    // Si eliminas la fila que está en edición, resetea edición
    if (editIndex === index) cancelarEdicion();
  };

  // Iniciar edición
  const iniciarEdicion = (index) => {
    setEditIndex(index);
    setEditServicio(precios[index].servicio);
    setEditPrecio(precios[index].precio.toString());
    setEditAplicaIVA(precios[index].aplicaIVA || false);
    setEditPorcentajeIVA(precios[index].porcentajeIVA || 0);
    setEditDescuentoBase(precios[index].descuentoBase || 0);
    setEditEntidad(precios[index].entidad || ''); // Asegura que la entidad se cargue correctamente
    setEditTipoEntidad(precios[index].tipo || ''); // Asegura que la entidad se cargue correctamente
  };
const cargarEntidades = async (tipo) => {
  try {
    let data = [];
    if (tipo === 'Paciente') {
      const res = await listaPacientes();
      data = res.data;
    } else if (tipo === 'Empresa') {
      const res = await listaClientes();
      data = res.data;
    }
    setEntidadesDisponibles(data); // ← aquí usas el nuevo estado
  } catch (error) {
    console.error('Error al cargar entidades:', error);
  }
};

const buttonVariants = {
  whileHover:{ scale: 1.05 }, 
  whileTap:{ scale: 0.95 }
  };

  // Guardar edición de la fila actual
const guardarEdicion = () => {
  if (editIndex === null) return;

  const parsedPrecio = parseFloat(editPrecio);
  const servicioTrim = editServicio.trim();
  const parsedDescuento = parseFloat(editDescuentoBase);

  if (!servicioTrim || isNaN(parsedPrecio) || parsedPrecio < 0 || parsedDescuento < 0 || parsedDescuento > 100) {
    console.warn('Datos inválidos en la edición');
    return;
  }

  if (editAplicaIVA && ![8, 16].includes(editPorcentajeIVA)) {
    console.warn('Porcentaje de IVA inválido');
    return;
  }

  const nuevos = precios.map((p, i) =>
    i === editIndex
      ? {
          servicio: servicioTrim,
          precio: parsedPrecio,
          aplicaIVA: editAplicaIVA,
          porcentajeIVA: editPorcentajeIVA,
          descuentoBase: parsedDescuento,
          entidad: editEntidad,
          tipo: editTipoEntidad

        }
      : p
  );

  setValue('precios', nuevos, { shouldDirty: true, shouldValidate: true });
  cancelarEdicion();
};
  // Cancelar edición
  const cancelarEdicion = () => {
    setEditIndex(null);
    setEditServicio('');
    setEditPrecio('');
    setEditAplicaIVA(false);
    setEditPorcentajeIVA(0);
    setEditDescuentoBase(0);
    setEditEntidad(''); // Resetear entidad al valor por defecto
    setEditTipoEntidad(''); // Resetear tipo de entidad al valor por defecto
  };

  // Atajos de teclado en inputs de edición: Enter = guardar, Escape = cancelar
  const onEditKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      guardarEdicion();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelarEdicion();
    }
  };

  // Submit del formulario
  const capturarMedico = async (data) => {
     const preciosActualizados = watch('precios') || [];
    const payload = {
    ...data,
    precios: preciosActualizados
  };

    try 
    {
      if (medico?._id) 
      {
        const id = typeof medico._id === 'object' ? medico._id.toString() : medico._id;
        await actualizarMedico(id, payload);
      } 
      else
      {
          console.log('Payload enviado:', payload);
        await crearMedico(payload);
      }
      alert('Médico guardado exitosamente');
      reset();
      onClose?.();
    } 
    catch (error) 
    {
      console.error('Error al guardar médico:', error?.message || error);
    }
  };

  // Carga/limpieza del formulario
  useEffect(() => {
    if (medico)
    {
      reset({ ...medico, precios: Array.isArray(medico.precios) ? medico.precios : [] });
    } 
    else 
    {
      reset({ precios: [] });
    }
    // Al cambiar de médico, cancela edición
    cancelarEdicion();
  }, [medico, reset]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <Motion.div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50" variants={backdropVariants} initial="hidden" animate="visible" exit="exit">
          <Motion.div className="bg-white dark:bg-zinc-900 p-6 rounded-lg w-full max-w-5xl shadow-lg" variants={modalVariants} initial="hidden" animate="visible" exit="exit">
            <Motion.h2 className="text-xl font-bold mb-4 text-center" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              {medico ? 'Editar Médico' : 'Registrar Médico'}
            </Motion.h2>

            <Motion.form onSubmit={handleSubmit(capturarMedico)} className="space-y-4" variants={formVariants} initial="hidden" animate="visible">
              <input {...register('nombre')} placeholder="Nombre" className="input" />
 
              <input {...register('especialidad')} placeholder="Especialidad" className="input" />
 
              <input {...register('telefono')} placeholder="Teléfono" className="input" />
 
              <input {...register('email')} placeholder="Email" className="input" />
 

              <div className="mt-4">
                <h3 className="font-semibold mb-2">Servicios y Precios</h3>

                {/* Agregar nueva fila */}
                <div className="grid grid-cols-1 md:grid-cols-6 gap-2 mb-2 items-end">
                  <input value={servicio} onChange={(e) => setServicio(e.target.value)} placeholder="Servicio" className="input flex-1"/>
                  <input type="number" step="0.01" min="0" value={precio} onChange={(e) => setPrecio(e.target.value)} placeholder="Precio" className="input w-28"/>

                  <label className="flex items-center gap-2">
                  <input type="checkbox" checked={aplicaIVA} onChange={(e) => setAplicaIVA(e.target.checked)} />
                  Aplica IVA
                  </label>
                      
                <div className="w-24">
                  <select value={porcentajeIVA} onChange={(e) => setPorcentajeIVA(Number(e.target.value))} className={`input w-full transition-opacity duration-200 ${   aplicaIVA ? 'opacity-100 visible' : 'opacity-0 invisible' }`}>
                    <option value={8}>8%</option>
                    <option value={16}>16%</option>
                  </select>

                </div>
                
                <input type="number" step="0.01" min="0" max="100" value={descuentoBase} onChange={(e) => setDescuentoBase(e.target.value)} placeholder="Descuento (%)" className="input w-28"/>

                <div className="flex gap-2 items-end"> 

                </div>
                   {/* Select de tipo */}
                  <div className="flex flex-col">
                    <label className="text-sm font-medium mb-1">Tipo</label>
                    <select value={tipoEntidad} onChange={(e) => {   const tipo = e.target.value;   setTipoEntidad(tipo);   cargarEntidades(tipo); }} className="input w-40">
                      <option value="">Selecciona tipo</option>
                      <option value="Paciente">Paciente</option>
                      <option value="Empresa">Empresa</option>
                    </select>
                    
                  </div>
                                  {/* Select de entidad */}
                  <div className="flex flex-col">
                    <label className="text-sm font-medium mb-1">Entidad</label>
                    <select value={Entidad} onChange={(e) => setEntidad(e.target.value)} className="input w-60">
                      <option value="">Selecciona entidad</option>
                      {entidadesDisponibles.map((entidad) => (
                        <option key={entidad._id} value={entidad.nombre}>
                          {entidad.nombre}
                        </option>
                      ))}
                    </select>
                  </div>


                <div className="flex justify-end col-span-1">
                  <Motion.button type="button" onClick={addPrecio} className="bg-blue-600 text-white p-2 shadow square-full hover:bg-blue-700"  variants={buttonVariants} title="Agregar servicio">
                    <PlusIcon className="h-5 w-5" />
                  </Motion.button>
                </div>

                </div>

                {/* Tabla de edición en línea */}
                <table className="min-w-full table-fixed divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                  <thead className="bg-gradient-to-r from-green-600 to-emerald-500 text-white text-sm">
                    <tr>
                      <th className="px-4 py-3 w-1/6">Servicio</th>
                      <th className="px-4 py-3 w-1/6">Precio</th>
                      <th className="px-4 py-3 w-1/6">Aplica IVA</th>
                      <th className="px-4 py-3 w-1/6">IVA</th>
                      <th className="px-4 py-3 w-1/6">Descuento</th>
                      <th className="px-4 py-3 w-1/6">Tipo</th>
                      <th className="px-4 py-3 w-1/6">Entidad a aplicar</th>
                      
                      <th className="px-4 py-3 w-1/6">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {precios.map((p, i) => (
                      <Motion.tr key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                        {editIndex === i ? (
                          <>
                            <td>
                              <input value={editServicio} onChange={(e) => setEditServicio(e.target.value)} onKeyDown={onEditKeyDown} className="input" placeholder="Servicio" autoFocus/>
                            </td>
                            <td>
                              <input type="number" step="0.01" min="0" value={editPrecio} onChange={(e) => setEditPrecio(e.target.value)} onKeyDown={onEditKeyDown} className="input" placeholder="Precio"/>
                            </td>
                            <td>
                              <label className="flex items-center gap-2">
                                <input type="checkbox" checked={editAplicaIVA} onChange={(e) => setEditAplicaIVA(e.target.checked)}/>
                                Aplica IVA
                              </label>
                            
                            </td>
                            <td>
                              {editAplicaIVA && (
                                <select value={editPorcentajeIVA} onChange={(e) => setEditPorcentajeIVA(Number(e.target.value))} className="input" disabled={!editAplicaIVA}>
                                  <option value={0}>0%</option>
                                  <option value={8}>8%</option>
                                  <option value={16}>16%</option>
                                </select>
                              )}
                            </td>
                            <td>
                              <input type="number" step="0.01" min="0" max="100" value={editDescuentoBase} onChange={(e) => setEditDescuentoBase(e.target.value)} onKeyDown={onEditKeyDown} className="input" placeholder="Descuento (%)"/>
                            </td>
                            <td>
                              <select value={editTipoEntidad} onChange={(e) => {   const tipo = e.target.value;   setEditTipoEntidad(tipo);   cargarEntidades(tipo); }} className="input">
                                <option value="">Selecciona tipo</option>
                                <option value="Paciente">Paciente</option>
                                <option value="Empresa">Empresa</option>
                              </select>
                            </td>
                            <td>
                              <select value={editEntidad} onChange={(e) => setEditEntidad(e.target.value)} className="input mt-2">
                                <option value="">Selecciona entidad</option>
                                {entidadesDisponibles.map((entidad) => (
                                  <option key={entidad._id} value={entidad.nombre}>
                                    {entidad.nombre}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="flex w-full justify-center">
                              <div className="flex gap-2 flex-wrap">
                              <Motion.button type="button" onClick={guardarEdicion} className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700" variants={buttonVariants}>
                                <CheckIcon className="h-5 w-5" />
                              </Motion.button>
                              <Motion.button type="button" onClick={cancelarEdicion} className="bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600" variants={buttonVariants}>
                                < XMarkIcon className="h-5 w-5" />
                              </Motion.button>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td>{p.servicio}</td>
                            <td>${p.precio}</td>
                            <td>{p.aplicaIVA ? `Sí (${p.porcentajeIVA}%)` : 'No'}</td>
                            <td>{p.aplicaIVA ? `${p.porcentajeIVA}%` : '0%'}</td>
                            <td>{p.descuentoBase ? `${p.descuentoBase}%` : '0%'}</td>
                            <td>{p.tipo}</td>
                            <td>{p.entidad}</td>
                            
                            <td className="flex gap-2">
                              <Motion.button type="button" onClick={() => iniciarEdicion(i)} className="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600"  variants={buttonVariants} title="Editar servicio">
                                <PencilSquareIcon className="h-5 w-5" />
                              </Motion.button>
                              <Motion.button type="button" onClick={() => removePrecio(i)} className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 flex items-center justify-center"  variants={buttonVariants} title="Eliminar servicio">
                                <TrashIcon className="h-5 w-5" />
                              </Motion.button>
                            </td>
                          </>
                        )}
                      </Motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Acciones del formulario */}
              <div className="flex justify-end gap-2 mt-4">
                <Motion.button type="button" onClick={onClose} className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  Cancelar
                </Motion.button>
                <Motion.button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  Guardar
                </Motion.button>
              </div>
            </Motion.form>
          </Motion.div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
}