import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { buttonAdd, scroll } from '../../public/TailwindsTablas';

import { listaClientes } from '../../api/clientes';
import { listarMedicos } from '../../api/medicos';
import ModalGeneral from '../functions/ModalGeneral';
import TablaGeneral from '../functions/ModalTabla';
export default function OrdenModal({ mostrar, setMostrar, orden, setOrden, capturarOrden, servicios = [] }) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting }
  } = useForm({
    defaultValues: orden
  });
  const [clientes, setClientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [serviciosCapturados, setServiciosCapturados] = useState([]);

  useEffect(() => {
    if (mostrar) reset(orden);
  }, [orden, mostrar, reset]);

 
useEffect(() => {
  const servicioSeleccionado = servicios.find(s => s.servicio === watch('servicio'));
  if (servicioSeleccionado) 
  {
    const precio = servicioSeleccionado.precio;
    const iva = precio * 0.16;
    const total = precio + iva;
    reset({ ...watch(), precio, iva, total });
  }
});

 
 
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

    const cargarMedicos = async () => {
      try 
      {
        const res = await listarMedicos();
        setMedicos(res.data);
      }
      catch (error) 
      {
        console.error('Error al cargar medicos:', error.message);
      }
    };
  
    useEffect(() => {
    cargarClientes();
    cargarMedicos();
    }, []);

useEffect(() => {
  if (mostrar && orden?.grupoServicio?.length > 0) {
    const listaFormateada = orden.grupoServicio.map(s => ({
      cliente: s.cliente,
      medico: s.medico,
      precio: `$${parseFloat(s.precio || 0).toFixed(2)}`,
      iva: `${s.iva}%`,
      total: `$${parseFloat(s.total || 0).toFixed(2)}`
    }));
    setServiciosCapturados(listaFormateada);
  }
}, [orden, mostrar]);

useEffect(() => {
  if (!mostrar) setServiciosCapturados([]);
}, [mostrar]);

  return (
    <ModalGeneral titulo="🧾 Registrar Orden" mostrar={mostrar} setMostrar={setMostrar} footer={
        <button type="submit" form="formOrden" className={buttonAdd} disabled={isSubmitting}>
          {isSubmitting ? 'Guardando...' : 'Guardar orden'}
        </button>}>
      <form id="formOrden" onSubmit={handleSubmit(() => {
            const DatosOrden = {_id: orden._id || undefined, servicio: watch('servicio'), grupoServicio: serviciosCapturados.map(s => {
                const precio = parseFloat((s.precio || '0').replace('$', ''));
                const ivaRaw = s.iva || '';
                const iva = ivaRaw === '16%' ? 16 : ivaRaw === '8%' ? 8 : 0;
                const total = precio + (precio * iva / 100);
              
                return {
                  cliente: s.cliente,
                  medico: s.medico,
                  precio,
                  iva,
                  total
                };
              })
            };
            if (typeof setOrden === 'function') setOrden(DatosOrden);
            if (typeof capturarOrden === 'function') capturarOrden(DatosOrden);
          })} className="space-y-6">
        <div className={scroll}>

          {/* 🧾 Captura de servicio personalizado */}
          <div className="border-t pt-4 space-y-4">
            <h3 className="text-lg font-semibold text-blue-700">Servicio</h3>

            <input type="text" placeholder="Nombre del servicio" {...register('servicio', { required: 'Este campo es obligatorio' })} className="w-full border rounded px-3 py-2"/>

              <div className="space-y-2">
             
             <TablaGeneral
                columnas={[
                  { label: 'Cliente', key: 'cliente' },
                  { label: 'Médico', key: 'medico' },
                  { label: 'Precio', key: 'precio' },
                  { label: 'IVA', key: 'iva' },
                  { label: 'Total', key: 'total' }
                ]}
                datos={serviciosCapturados}
                modoCaptura={true}
                camposCaptura={[
                  {
                    label: 'Cliente',
                    key: 'cliente',
                    tipo: 'select',
                    opciones: clientes.map(c => c.nombre)
                  },
                  {
                    label: 'Médico',
                    key: 'medico',
                    tipo: 'select',
                    opciones: medicos.map(m => m.nombre)
                  },
                  {
                    label: 'Precio',
                    key: 'precio',
                    tipo: 'number'
                  },
                  {
                    label: 'IVA',
                    key: 'iva',
                    tipo: 'select',
                    opciones: ['16%', '8%', '—']
                  }
                ]}
                onAgregar={(nuevo) => {
                  const precio = parseFloat(nuevo.precio || 0);
                  const iva = nuevo.iva === '16%' ? precio * 0.16
                            : nuevo.iva === '8%' ? precio * 0.08
                            : 0;
                  const total = precio + iva;
                  const registro = {
                    ...nuevo,
                    precio: `$${precio.toFixed(2)}`,
                    iva: nuevo.iva,
                    total: `$${total.toFixed(2)}`
                  };
                  setServiciosCapturados([...serviciosCapturados, registro]);
                }}
                onEliminar={(_, index) => {
                  const actualizados = [...serviciosCapturados];
                  actualizados.splice(index, 1);
                  setServiciosCapturados(actualizados);
                }} acciones={[{ label: 'Eliminar' }]}/>
              </div>
           
          </div>
        </div>
      </form>
    </ModalGeneral>
  );
}