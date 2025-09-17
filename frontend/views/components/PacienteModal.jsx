import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { pacienteSchema } from '../../validators/PacienteValidator';
import { crearPaciente, actualizarPaciente } from '../../api/paciente';
import { listaClientes } from '../../api/clientes';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import Swal from 'sweetalert2';
 
export default function PacienteModal({ isOpen, onClose, paciente}) {
  const { register, handleSubmit, setValue, watch,formState: { errors }} = useForm({
    resolver: zodResolver(pacienteSchema),
    defaultValues: {
      
      nombre: '',
      apellido: '',
      genero: '',
      fechaNacimiento: '',
      telefono: '',
      direccion: '',
      email: '',
      padreTutor: '',
      comentarios: '',
      ofertas: false,
      clienteId: ''
    }
  });

  const [clientes, setClientes] = useState([]);
  const [edad, setEdad] = useState('');
  const comentarios = watch('comentarios');
  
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

  const buttonVariants = {
    hover: { scale: 1.05 },
    tap: { scale: 0.95 }
  };
const capturarPaciente = async (data) => {
  console.log('Submit ejecutado');
  console.log('Datos capturados:', data);

  // Validar cliente seleccionado
  const clienteObj = clientes.find(c => c._id === data.clienteId);
  if (!clienteObj) {
    Swal.fire({
      icon: 'error',
      title: 'Cliente inválido',
      text: 'Debes seleccionar un cliente válido'
    });
    return;
  }

  // Validar fecha de nacimiento
  let fechaNacimientoValida;
  try {
    const fecha = new Date(data.fechaNacimiento);
    if (isNaN(fecha.getTime())) throw new Error('Fecha inválida');
    fechaNacimientoValida = fecha.toISOString();
  } catch (e) {
    Swal.fire({
      icon: 'error',
      title: 'Fecha inválida',e,
      text: 'La fecha de nacimiento no tiene un formato válido'
    });
    return;
  }

  // Construir payload final
  const {clienteId, ...rest} = data;
  const pacienteData = {
    ...rest,
    clienteId,
    fechaNacimiento: fechaNacimientoValida,
    comentarios: typeof data.comentarios === 'string'
      ? data.comentarios.replace(/<[^>]+>/g, '')
      : '',
    ofertas: Boolean(data.ofertas)
  };

  try {
    if (paciente && paciente._id) {
      await actualizarPaciente(paciente._id, pacienteData);
      Swal.fire('Actualizado', 'Paciente actualizado correctamente', 'success');
    } else {
      await crearPaciente(pacienteData);
      setEdad('');
      Swal.fire('Registrado', 'Paciente creado correctamente', 'success');
    }
    onClose();
  } catch (error) {
    const mensaje = error.response?.data?.error || error.response?.data?.message || 'Ocurrió un problema inesperado';
    Swal.fire({
      icon: 'error',
      title: 'Error al guardar',
      text: mensaje
    });
    console.error('Error al guardar paciente:', error);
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

  const calcularEdad = (fechaNacimiento) => {
  const hoy = new Date();
  const nacimiento = new Date(fechaNacimiento);

  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const mes = hoy.getMonth() - nacimiento.getMonth();
  const dia = hoy.getDate() - nacimiento.getDate();

  if (mes < 0 || (mes === 0 && dia < 0)) {
    edad--;
  }

  return edad;
};
 
    
// Cargar clientes solo cuando se abre el modal
useEffect(() => {
  if (isOpen) {
    cargarClientes();
  }
}, [isOpen]);

// Cargar datos del paciente solo cuando ya se tienen los clientes
useEffect(() => {
  if (isOpen && paciente && clientes.length > 0) {
    Object.entries(paciente).forEach(([key, value]) => {
      if (key === 'fechaNacimiento') {
        const fecha = new Date(value).toISOString().split('T')[0];
        setValue(key, fecha);
        const edadCalculada = calcularEdad(fecha);
        setEdad(edadCalculada);
      } else if (key === 'cliente') {
        const clienteId = value?.id || value;
        const existe = clientes.some((c) => c._id === clienteId);
        if (existe) setValue('clienteId', clienteId);
      } else {
        setValue(key, value);
      }
    });
  }
}, [isOpen, paciente, clientes, setValue]);

  if (!isOpen) return null;

return (
  <AnimatePresence>
    <Motion.div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50" variants={backdropVariants}>
      <Motion.div className="bg-white dark:bg-zinc-900 p-6 rounded-lg w-full max-w-xl shadow-lg"variants={modalVariants}>
        <h2 className="text-xl font-bold mb-4">
          {paciente ? 'Editar Paciente' : 'Registrar Paciente'}
        </h2>

        <Motion.form onSubmit={handleSubmit(capturarPaciente)} className="grid grid-cols-1 md:grid-cols-2 gap-4" variants={formVariants}  >
          {/* Cliente */}
          <div className="col-span-2">
            <select {...register('clienteId')} className="w-full border p-2 mb-2" required>
              <option value="">Seleccione un cliente</option>
              {clientes.map((c) => (
                <option key={c._id} value={c._id}>{c.nombre}</option>
              ))}
            </select>
            {errors.clienteId && <p className="text-red-600 text-sm">{errors.clienteId.message}</p>}
          </div>
            
          {/* Nombre y Apellido */}
          <input {...register('nombre')} placeholder="Nombre" className="input" />
          <input {...register('apellido')} placeholder="Apellido" className="input" />
          {errors.nombre && <p className="text-red-600 text-sm col-span-2">{errors.nombre.message}</p>}
          {errors.apellido && <p className="text-red-600 text-sm col-span-2">{errors.apellido.message}</p>}
            
          {/* Género y Fecha de nacimiento */}
          <select {...register('genero')} className="input">
            <option value="">Selecciona género</option>
            <option value="Masculino">Masculino</option>
            <option value="Femenino">Femenino</option>
            <option value="Otro">Otro</option>
          </select>
          <input type="number" value={isNaN(edad) ? '' : edad} onChange={(e) => {
              const nuevaEdad = parseInt(e.target.value);
              if (!isNaN(nuevaEdad)) 
              {
                setEdad(nuevaEdad);
                const hoy = new Date();
                const fechaNacimiento = new Date(hoy.getFullYear() - nuevaEdad, hoy.getMonth(), hoy.getDate());
                setValue('fechaNacimiento', fechaNacimiento.toISOString().split('T')[0]);
              }}}/>
          <input type="date" {...register('fechaNacimiento')} className="input" />
          {errors.fechaNacimiento && <p className="text-red-600 text-sm col-span-2">{errors.fechaNacimiento.message}</p>}
        
          {/* Teléfono y Dirección */}
          <input {...register('telefono')} placeholder="Teléfono" className="input" />
          <div className="col-span-2 grid grid-cols-1 md:grid-cols-3 gap-2">
            <input {...register('direccion')} placeholder="dirrecion" className="input" />
          </div>
          {errors.direccion && <p className="text-red-600 text-sm col-span-2">{errors.direccion.message}</p>}
        
          {/* Email y Padre/Tutor */}
          <input type="email" {...register('email')} placeholder="Email" className="input" />
          <input {...register('padreTutor')} placeholder="Padre/Tutor" className="input" />
          {errors.email && <p className="text-red-600 text-sm col-span-2">{errors.email.message}</p>}
          {errors.padreTutor && <p className="text-red-600 text-sm col-span-2">{errors.padreTutor.message}</p>}
        
          {/* Comentarios */}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Comentarios</label>
            <div className="border rounded-md shadow-sm bg-white p-2 min-h-[200px]">
              <CKEditor
                editor={ClassicEditor}
                data={comentarios || ''}
                config={{
                  toolbar: ['bold', 'italic', 'link', 'blockQuote', 'undo', 'redo'],
                  placeholder: 'Escribe observaciones, síntomas, notas clínicas...'
                }}
                onChange={(event, editor) => {  const data = editor.getData();  setValue('comentarios', data);}}/>
                {errors.comentarios && (<p className="text-red-600 text-sm">{errors.comentarios.message}</p>
              )}
            </div>
          </div>
            
          {/* Ofertas */}
          <div className="col-span-2 flex items-center gap-2 mt-2">
            <input type="checkbox" {...register('ofertas')} className="h-4 w-4" />
            <label className="text-sm text-gray-700">Recibir ofertas o promociones</label>
            {errors.ofertas && <p className="text-red-500 text-sm">{errors.ofertas.message}</p>}
          </div>
            
          {/* Botones */}
          <div className="col-span-2 flex justify-end gap-2 mt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400">
              Cancelar
            </button>
                <Motion.button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700" variants={buttonVariants} >
                  Guardar
                </Motion.button>
          </div>
        </Motion.form>
      </Motion.div>
    </Motion.div>
  </AnimatePresence>
);
};
        