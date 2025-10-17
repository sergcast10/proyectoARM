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
import { XMarkIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/solid';
 import {
  VariantModalCompletoInterno,
  VariantModalCompletoExterno,
  divModalInterno,
  divModalExterno,
  input,
  select,
  buttonAdd,
  variantButton,
  formVariants,Icon,
  buttonDelete,
  alertError,
  form
} from '../../public/TailwindsTablas';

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
      if (key === 'fechaNacimiento') 
      {
        const fecha = new Date(value).toISOString().split('T')[0];
        setValue(key, fecha);
        const edadCalculada = calcularEdad(fecha);
        setEdad(edadCalculada);
      } 
      else if (key === 'cliente') 
      {
        const clienteId = value?.id || value;
        const existe = clientes.some((c) => c._id === clienteId);
        if (existe) setValue('clienteId', clienteId);
      } 
      
      else 
      {
        setValue(key, value);
      }
    });
  }
}, [isOpen, paciente, clientes, setValue]);

  if (!isOpen) return null;

return (
  <AnimatePresence>
    <Motion.div className={divModalExterno} variants={VariantModalCompletoExterno} initial="initial" animate="animate" exit="exit" onClick={onClose}>
      <Motion.div className={divModalInterno} variants={VariantModalCompletoInterno} onClick={(e) => e.stopPropagation()}>
        <Motion.button type="button" onClick={onClose} className={buttonDelete} whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
          <XMarkIcon className= {Icon}/>
        </Motion.button>
        <h2 className="text-xl font-bold mb-4">{paciente ? 'Editar Paciente' : 'Registrar Paciente'}</h2>
        <Motion.form onSubmit={handleSubmit(capturarPaciente)}  className={form} variants={formVariants} initial="hidden" animate="visible">
          {/* Cliente */}
          <div className="col-span-2">
            <label className="block text-sm font-semibold mb-1">Cliente</label>
            <select {...register('clienteId')} className={select} required>
              <option value="">Seleccione un cliente</option>
              {clientes.map((c) => (
                <option key={c._id} value={c._id}>{c.nombre}</option>
              ))}
            </select>
            {errors.clienteId && <p className={alertError}>{errors.clienteId.message}</p>}
          </div>
            
          {/* Campos principales */}
          {[
            { name: 'nombre', placeholder: 'Nombre' },
            { name: 'apellido', placeholder: 'Apellido' },
            { name: 'telefono', placeholder: 'Teléfono' },
            { name: 'direccion', placeholder: 'Dirección' },
            { name: 'email', placeholder: 'Email', type: 'email' },
            { name: 'padreTutor', placeholder: 'Padre/Tutor' }
          ].map(({ name, placeholder, type = 'text' }) => (
            <div key={name}>
              <input {...register(name)} placeholder={placeholder} type={type} className={input} />
              {errors[name] && <p className={alertError}>{errors[name].message}</p>}
            </div>
          ))}
        
          {/* Género */}
          <div>
            <label className="block text-sm font-semibold mb-1">Género</label>
            <select {...register('genero')} className={select}>
              <option value="">Selecciona género</option>
              <option value="Masculino">Masculino</option>
              <option value="Femenino">Femenino</option>
              <option value="Otro">Otro</option>
            </select>
            {errors.genero && <p className={alertError}>{errors.genero.message}</p>}
          </div>
        
          {/* Edad */}
          <div>
            <label className="block text-sm font-semibold mb-1">Edad</label>
            <input type="number" value={isNaN(edad) ? '' : edad} placeholder="Edad" onChange={(e) => {
                const nuevaEdad = parseInt(e.target.value);
                if (!isNaN(nuevaEdad)) 
                {
                  setEdad(nuevaEdad);
                  const hoy = new Date();
                  const fechaNacimiento = new Date(hoy.getFullYear() - nuevaEdad, hoy.getMonth(), hoy.getDate());
                  setValue('fechaNacimiento', fechaNacimiento.toISOString().split('T')[0]);
                }}}className={input}/>
          </div>
              
          {/* Fecha de nacimiento */}
          <div>
            <label className="block text-sm font-semibold mb-1">Fecha de nacimiento</label>
            <input type="date" {...register('fechaNacimiento')} className={input} />
            {errors.fechaNacimiento && <p className={alertError}>{errors.fechaNacimiento.message}</p>}
          </div>
              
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
                onChange={(event, editor) => {
                  const data = editor.getData();
                  setValue('comentarios', data);
                }}
              />
              {errors.comentarios && <p className={alertError}>{errors.comentarios.message}</p>}
            </div>
          </div>
              
          {/* Ofertas */}
          <div className="col-span-2 flex items-center gap-2 mt-2">
            <input type="checkbox" {...register('ofertas')} className="h-4 w-4" />
            <label className="text-sm text-gray-700">Recibir ofertas o promociones</label>
            {errors.ofertas && <p className={alertError}>{errors.ofertas.message}</p>}
          </div>
              
          {/* Botones */}
          <div className="col-span-2 flex justify-end gap-2 mt-4">
            <Motion.button type="submit" className={buttonAdd} whileHover="whileHover" whileTap="whileTap" variants={variantButton}>
              Guardar
            </Motion.button>
          </div>
        </Motion.form>
      </Motion.div>
    </Motion.div>
  </AnimatePresence>
);
};
        