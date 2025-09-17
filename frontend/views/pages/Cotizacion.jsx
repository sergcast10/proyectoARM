import { useEffect, useState } from 'react';
import { listarCotizaciones, eliminarCotizacion, vistaPreviaPDF  } from '../../api/cotizaciones';
import VistaPreviaModal from '../components/VistaPreviaModal';
import CotizacionModal from '../components/CotizacionModal';
import { motion as Motion } from 'framer-motion';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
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
        <Motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setIsModalOpen(true)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          + Nueva Cotización
        </Motion.button>
      </div>
      <VistaPreviaModal visible={vistaPreviaVisible} onClose={() => setVistaPreviaVisible(false)} previewUrl={previewUrl} tipo="pdf" titulo="Cotización"/>
      <CotizacionModal isOpen={isModalOpen} onClose={handleModalClose} cotizacion={cotizacionSeleccionado} loading={false}/>
      <div className="overflow-x-auto shadow rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm">
            <tr>
              <th className="px-4 py-3">Médico</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Paciente</th>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100 dark:bg-zinc-900 dark:divide-gray-800">
            {cotizaciones.map((cot) => (
              <tr key={cot._id}>
                <td className="px-4 py-3">{cot.medico}</td>
                <td className="px-4 py-3">{cot.cliente}</td>
                <td className="px-4 py-3">{cot.paciente}</td>
                <td className="px-4 py-3">{new Date(cot.fechaCotizacion).toLocaleDateString()}</td>
                <td className="px-4 py-3">${cot.total}</td>
                <td className="px-4 py-3">
                      <Motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="text-blue-600 hover:underline" onClick={() => mostrarVistaPrevia(cot._id)}>
                        Ver Ticket
                      </Motion.button>
                  <button className="text-green-600 hover:underline ml-2" onClick={() => alert(`Ticket:\n\n${cot.ticket}`)}>Imprimir</button>
                      <Motion.button whileHover={{ scale: 1.05, backgroundColor: '#facc15' }} whileTap={{ scale: 0.95 }} onClick={() => mostrarClienteModalSeleccionado(cot)} className="bg-yellow-400 text-white px-4 py-2 rounded hover:bg-yellow-700">
                        Editar
                      </Motion.button>
                      
                      <Motion.button whileHover={{ scale: 1.05, backgroundColor: '#dc2626' }} whileTap={{ scale: 0.95 }} onClick={() => eliminarCotizacionBoton(cot)} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                        Eliminar
                      </Motion.button>
                </td>

              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}