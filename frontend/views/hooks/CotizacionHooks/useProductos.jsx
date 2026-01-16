// hooks/useProductos.js - VERSIÓN FINAL CORREGIDA
import { useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { filtrarServiciosOrdenados } from "../../../api/ordenes";

export const useProductos = (state, updateState) => {
  const { 
    clienteSeleccionado, 
    medicoSeleccionado, 
    ivaSeleccionado 
  } = state;

  // ✅ Cargar servicios para edición
  const cargarServiciosParaEdicion = useCallback(async (fila) => {
    try 
    {
      const filtros = {
        cliente: fila?.cliente || clienteSeleccionado?.nombre || '',
        medico: fila?.medico || medicoSeleccionado?.nombre || '',
        iva: fila?.iva ?? ivaSeleccionado ?? 16
      };

      if (!filtros.medico || filtros.medico === 'Selecciona médico') 
      {
        updateState({ serviciosPorFila: [] });
        return [];
      }

      const res = await filtrarServiciosOrdenados(filtros);
      const servicios = Array.isArray(res?.data) ? res.data : [];
      updateState({ serviciosPorFila: servicios });
      return servicios;
    }

    catch (error) 
    {
      console.error('❌ Error al cargar servicios para edición:', error);
      toast.error('Error al cargar servicios disponibles');
      updateState({ serviciosPorFila: [] });
      return [];
    }
  }, [clienteSeleccionado, medicoSeleccionado, ivaSeleccionado, updateState]);

  // Helper functions para crear items
  const crearItemCantidad = useCallback((precioFinal, cantidad, servicio) => ({
    modo: 'cantidad',
    cliente: clienteSeleccionado.nombre,
    paciente: 'N/A',
    medico: medicoSeleccionado.nombre,
    servicio,
    precioUnitario: precioFinal,
    cantidad,
    total: precioFinal * cantidad,
    iva: ivaSeleccionado,
  }), [clienteSeleccionado, medicoSeleccionado, ivaSeleccionado]);

  const crearItemPaciente = useCallback((precioFinal, paciente, servicio) => ({
    modo: 'paciente',
    cliente: clienteSeleccionado.nombre,
    paciente,
    medico: medicoSeleccionado.nombre,
    servicio,
    precioUnitario: precioFinal,
    cantidad: 1,
    total: precioFinal,
    iva: ivaSeleccionado,
  }), [clienteSeleccionado, medicoSeleccionado, ivaSeleccionado]);

  // ✅ Agregar servicio
  const agregarServicio = useCallback(() => {
    const { 
      servicioSeleccionado, 
      serviciosDisponibles, 
      modoCaptura, 
      cantidadCapturada, 
      pacientesSeleccionados,
      productos
    } = state;

    if (!servicioSeleccionado) 
    {
      toast.error('Selecciona un servicio');  
      return;
    }

    const servicio = serviciosDisponibles.find(s => s.servicio === servicioSeleccionado);
    if (!servicio) 
    {
      toast.error('Servicio no encontrado');
      return;
    }

    if (modoCaptura === 'cantidad' && (!cantidadCapturada || cantidadCapturada < 1)) 
    {
      toast.error('Ingresa una cantidad válida');
      return;
    }

    if (modoCaptura === 'paciente' && (!pacientesSeleccionados || pacientesSeleccionados.length === 0)) 
    {
      toast.error('Selecciona al menos un paciente');
      return;
    }

    const precioBase = Number(servicio.precio) || 0;
    const precioFinal = precioBase * (1 + (ivaSeleccionado || 0) / 100);

    const nuevosItems = modoCaptura === 'cantidad'
      ? [crearItemCantidad(precioFinal, cantidadCapturada, servicio.servicio)]
      : pacientesSeleccionados.map(paciente => crearItemPaciente(precioFinal, paciente, servicio.servicio));

    updateState({ productos: [...productos, ...nuevosItems], servicioSeleccionado: '', cantidadCapturada: 1});

    toast.success('Servicio agregado correctamente');
  }, [state, ivaSeleccionado, crearItemCantidad, crearItemPaciente, updateState]);

  // ✅ Actualizar campo de fila temporal - CORREGIDO
  const actualizarCampoFila = useCallback((key, valor) => {
    updateState(prev => {
      let actualizado = { ...prev.filaTemporal, [key]: valor };
      const modoOriginal = prev.productos[prev.filaEditando]?.modo || prev.filaTemporal.modo || prev.modoCaptura;
      actualizado.modo = modoOriginal;

      if (key === 'servicio' && valor) 
      {
        const listaServicios = (prev.filaEditando !== null) ? prev.serviciosPorFila : prev.serviciosDisponibles;
        const servicioEncontrado = listaServicios.find(
          s => s?.servicio?.toLowerCase() === valor?.toLowerCase()
        );
        if (servicioEncontrado) 
        {
          const precioBase = parseFloat(servicioEncontrado.precio || 0);
          const ivaAplicado = prev.filaTemporal.iva ?? prev.ivaSeleccionado ?? 0;
          const precioConIva = precioBase * (1 + ivaAplicado / 100);
          actualizado.precioUnitario = precioConIva;
          const cantidadVal = (modoOriginal === 'cantidad') ? Number(actualizado.cantidad || 1) : 1;
          actualizado.cantidad = cantidadVal;
          actualizado.total = precioConIva * cantidadVal;
        }
      }

      if (key === 'cantidad' && modoOriginal === 'cantidad') 
      {
        const cantidadNum = Number(valor) || 1;
        actualizado.cantidad = cantidadNum;
        actualizado.total = (parseFloat(actualizado.precioUnitario) || 0) * cantidadNum;
      }

      if (key === 'precioUnitario') 
      {
        const precio = parseFloat(valor) || 0;
        actualizado.precioUnitario = precio;
        const cantidadVal = (modoOriginal === 'cantidad') ? Number(actualizado.cantidad || 1) : 1;
        actualizado.total = precio * cantidadVal;
      }

      if (modoOriginal === 'paciente')
      {
        actualizado.cantidad = 1;
        actualizado.total = parseFloat(actualizado.precioUnitario) || 0;
      }

      return { ...prev, filaTemporal: actualizado };
    });

    if (key === 'medico') 
    {
      cargarServiciosParaEdicion({ medico: valor, cliente: clienteSeleccionado?.nombre || '' })
        .then(nuevosServicios => {
          updateState(prev => {
            const servicioValido = nuevosServicios.some(s => s?.servicio === prev.filaTemporal.servicio);
            return {
              ...prev,
              filaTemporal: {
                ...prev.filaTemporal,
                servicio: servicioValido ? prev.filaTemporal.servicio : '',
                precioUnitario: servicioValido ? prev.filaTemporal.precioUnitario : 0,
                total: servicioValido ? prev.filaTemporal.total : 0
              }
            };
          });
        })
        .catch(console.error);
    }
  }, [updateState, cargarServiciosParaEdicion, clienteSeleccionado]);

  // ✅ Guardar edición de fila - CORREGIDO
  const guardarEdicionFila = useCallback(() => {
    updateState(prev => {
      if (prev.filaEditando === null) return prev;
      
      const nuevos = [...prev.productos];
      const filaOriginal = prev.productos[prev.filaEditando];
      const modoOriginal = filaOriginal.modo;

      let filaActualizada = { ...prev.filaTemporal, modo: modoOriginal };

      if (modoOriginal === 'paciente') 
      {
        filaActualizada.cantidad = 1;
        const precio = parseFloat(filaActualizada.precioUnitario || 0);
        filaActualizada.total = precio;
        filaActualizada.paciente = prev.filaTemporal.paciente || filaOriginal.paciente;
      } 
      else if (modoOriginal === 'cantidad') 
      {
        const cantidadNum = Number(filaActualizada.cantidad) || 1;
        filaActualizada.cantidad = cantidadNum;
        const precio = parseFloat(filaActualizada.precioUnitario || 0);
        filaActualizada.total = precio * cantidadNum;
        filaActualizada.paciente = 'N/A';
      }

      filaActualizada.cliente = filaActualizada.cliente || prev.clienteSeleccionado.nombre;
      filaActualizada.medico = filaActualizada.medico || prev.medicoSeleccionado.nombre;
      filaActualizada.iva = filaActualizada.iva || prev.ivaSeleccionado;

      nuevos[prev.filaEditando] = filaActualizada;
      
      return { ...prev, productos: nuevos, filaEditando: null, filaTemporal: {}, serviciosPorFila: []};
    });

    toast.success('Fila actualizada correctamente');
  }, [updateState]);

  // ✅ Eliminar fila - CORREGIDO
  const eliminarFila = useCallback((index) => {
    updateState(prev => {
      const nuevos = [...prev.productos];
      nuevos.splice(index, 1);

      const updates = { productos: nuevos };
      if (prev.filaEditando === index) 
      {
        updates.filaEditando = null;
        updates.filaTemporal = {};
        updates.serviciosPorFila = [];
      }

      return { ...prev, ...updates };
    });

    toast.success('Fila eliminada');
  }, [updateState]);

  // ✅ Iniciar edición de fila
  const iniciarEdicionFila = useCallback(async (fila, index) => {
    try 
    {
      updateState({ filaEditando: index });
      await cargarServiciosParaEdicion(fila);

      const filaCompleta = { 
        ...fila,
        precioUnitario: parseFloat(fila.precioUnitario) || 0,
        cantidad: parseInt(fila.cantidad) || 1,
        total: parseFloat(fila.total) || 0
      };

      updateState({ filaTemporal: filaCompleta });
    } 
    catch (error) 
    {
      console.error('❌ Error al iniciar edición:', error);
      toast.error('Error al preparar edición');
    }
  }, [cargarServiciosParaEdicion, updateState]);

  // ✅ Cancelar edición
  const cancelarEdicionFila = useCallback(() => {
    updateState({ filaEditando: null, filaTemporal: {}, serviciosPorFila: []});
    toast.info('Edición cancelada');
  }, [updateState]);

  return {
    agregarServicio,
    actualizarCampoFila,
    guardarEdicionFila,
    eliminarFila,
    iniciarEdicionFila,
    cancelarEdicionFila,
    cargarServiciosParaEdicion
  };
};