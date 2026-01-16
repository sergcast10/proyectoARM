// hooks/CotizacionesHooks/useServicios.js
import { toast } from 'react-hot-toast';
import { listarPacientesPorCliente } from "../../../api/cotizaciones";
import { filtrarServiciosOrdenados } from "../../../api/ordenes";

export const useServicios = (state, updateState) => {
  const cargarPacientes = async (clienteSeleccionado) => {
    if (!clienteSeleccionado?.id) {
      updateState({ pacientes: [] });
      return;
    }

    try {
      const res = await listarPacientesPorCliente(clienteSeleccionado.id);
      updateState({ pacientes: res.data || [] });
    } catch (error) {
      console.error('❌ Error al cargar pacientes:', error);
      toast.error('Error al obtener pacientes del cliente');
      updateState({ pacientes: [] });
    }
  };

  const cargarServiciosDisponibles = async () => {
    const { clienteSeleccionado, medicoSeleccionado, ivaSeleccionado } = state;
    
    if (!clienteSeleccionado?.nombre || !medicoSeleccionado?.nombre) {
      updateState({ serviciosDisponibles: [] });
      return;
    }

    try {
      const res = await filtrarServiciosOrdenados({
        cliente: clienteSeleccionado.nombre,
        medico: medicoSeleccionado.nombre,
        iva: ivaSeleccionado
      });
      updateState({ serviciosDisponibles: res.data || [] });
    } catch (error) {
      console.error('❌ Error al cargar servicios:', error);
      toast.error('Error al cargar servicios');
      updateState({ serviciosDisponibles: [] });
    }
  };

  return {
    cargarPacientes,
    cargarServiciosDisponibles
  };
};