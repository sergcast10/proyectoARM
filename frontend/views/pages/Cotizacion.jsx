import { useEffect, useState } from 'react';
import { listarCotizaciones, eliminarCotizacion, vistaPreviaPDF  } from '@/api/cotizaciones';
import VistaPreviaModal from '../components/VistaPreviaModal';
import CotizacionModal from '../components/CotizacionModal';
import { motion as Motion } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { buttonAdd, buttonDelete, buttonEdit, trhead, tbody, thlist, trlist, tdlist, table, variantButton, generarVariantes ,Icon } from '../../public/TailwindsTablas';
import { TrashIcon, PencilSquareIcon,XMarkIcon,CheckIcon, PlusIcon } from '@heroicons/react/24/solid';
import  VistaPrevia  from '../src/assets/icons/VistaPrevia.svg?react';

export default function Cotizaciones() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cotizacionSeleccionado, setCotizacionSeleccionado] = useState(null);
  const [vistaPreviaVisible, setVistaPreviaVisible] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const cargarCotizaciones = async () => {
    try {
      const res = await listarCotizaciones();
      setCotizaciones(res.data);
    } catch (err) {
      console.error('Error al cargar cotizaciones:', err);
    }
  };

const mostrarVistaPrevia = async (cotizacionId) => {
  console.log('Abriendo vista previa para:', cotizacionId);
  try {
    const res = await vistaPreviaPDF(cotizacionId);
    const blobUrl = URL.createObjectURL(res.data);
    setPreviewUrl(blobUrl);
    setVistaPreviaVisible(true);
  } catch (error) {
    console.error('Error al cargar vista previa:', error);
  }
};
  const eliminarCotizacionBoton = async (cotizacion) => {
    const result = await Swal.fire(
    {
      title: '¿Eliminar cotizacion?',
      text: `Seguro de eliminar la cotizacion? Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) 
    {
      try 
      {
        await eliminarCotizacion(cotizacion._id);
        toast.success('Paciente eliminado correctamente');
        cargarCotizaciones();
      } 
      catch (error) 
      {
        toast.error('Error al eliminar paciente');
        console.error(error);
      }
    }
  };

    const handleModalClose = () => {
    setIsModalOpen(false);
    setCotizacionSeleccionado(null);
    cargarCotizaciones();
  };
  

   const mostrarClienteModalSeleccionado = (cotizacion) => {
    setCotizacionSeleccionado(cotizacion);
    setIsModalOpen(true);
  }

  useEffect(() => {
    cargarCotizaciones();
  }, []);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">📄 Cotizaciones</h1>

      <div className="flex justify-between items-center mb-4">
        <Motion.button variants={variantButton} onClick={() => setIsModalOpen(true)}  className={buttonAdd}>
          <PlusIcon className={Icon} />
        </Motion.button>
      </div>
      <VistaPreviaModal visible={vistaPreviaVisible} onClose={() => setVistaPreviaVisible(false)} previewUrl={previewUrl} tipo="pdf" titulo="Cotización"/>
      <CotizacionModal isOpen={isModalOpen} onClose={handleModalClose} cotizacion={cotizacionSeleccionado} loading={false}/>
      <div className= "shadow rounded-lg border border-gray-200">
        <table className= {table}>
          <thead className= {trhead}>
            <tr>
              <th className={thlist}>Médico</th>
              <th className={thlist}>Cliente</th>
              <th className={thlist}>Paciente</th>
              <th className={thlist}>Fecha</th>
              <th className={thlist}>Total</th>
              <th className={thlist}></th>
            </tr>
          </thead>
          <tbody className={tbody}  >
            {cotizaciones.map((cot, index) => (
              <Motion.tr key={cot._id} {...generarVariantes(index)} layout="position" className={trlist}>
                <td className= {tdlist}>{cot.medico}</td>
                <td className= {tdlist}>{cot.cliente}</td>
                <td className= {tdlist}>{cot.paciente}</td>
                <td className= {tdlist}>{new Date(cot.fechaCotizacion).toLocaleDateString()}</td>
                <td className= {tdlist}>${cot.total}</td>
                <td className= {tdlist}>
                      <Motion.button  variants={variantButton} className= {buttonAdd} onClick={() => mostrarVistaPrevia(cot._id)}>
                        <VistaPrevia className= {Icon}/>
                      </Motion.button>
 
                      <Motion.button  variants={variantButton} onClick={() => mostrarClienteModalSeleccionado(cot)} className={buttonEdit}>
                        <PencilSquareIcon className= {Icon}/>
                      </Motion.button>
                      
                      <Motion.button  variants={variantButton} onClick={() => eliminarCotizacionBoton(cot)} className={buttonDelete}>
                        <TrashIcon className= {Icon}/>
                      </Motion.button>
                </td>
              </ Motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}