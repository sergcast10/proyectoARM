import ModalTabla from '../functions/ModalTabla';

export const TablaProductos = ({ state, productosManager }) => {
  const { 
    productos, 
    filaEditando, 
    filaTemporal, 
    modoCaptura,
    pacientes,
    medicos,
    serviciosPorFila 
  } = state;

  const {
    actualizarCampoFila,
    guardarEdicionFila,
    cancelarEdicionFila,
    eliminarFila,
    iniciarEdicionFila
  } = productosManager;

  const columnasPaciente = [
    { 
      label: 'Paciente', 
      key: 'paciente', 
      tipo: 'select', 
      opciones: pacientes.map(p => p.nombre),
      className: 'min-w-40'
    },
    { 
      label: 'Médico', 
      key: 'medico', 
      tipo: 'select', 
      opciones: medicos.map(m => m.nombre),
      className: 'min-w-40'
    },
    { 
      label: 'Servicio', 
      key: 'servicio', 
      tipo: 'select', 
      opciones: serviciosPorFila.map(s => s.servicio),
      className: 'min-w-60'
    },
    { 
      label: 'Precio Unitario', 
      key: 'precioUnitario', 
      tipo: 'number',
      className: 'min-w-32 text-right'
    },
    { 
      label: 'Total', 
      key: 'total', 
      tipo: 'number', 
      readonly: true,
      className: 'min-w-32 text-right font-semibold'
    }
  ];

  const columnasCantidad = [
    { 
      label: 'Cantidad', 
      key: 'cantidad', 
      tipo: 'number',
      className: 'min-w-24 text-center'
    },
    { 
      label: 'Médico', 
      key: 'medico', 
      tipo: 'select', 
      opciones: medicos.map(m => m.nombre),
      className: 'min-w-40'
    },
    { 
      label: 'Servicio', 
      key: 'servicio', 
      tipo: 'select', 
      opciones: serviciosPorFila.map(s => s.servicio),
      className: 'min-w-60'
    },
    { 
      label: 'Precio Unitario', 
      key: 'precioUnitario', 
      tipo: 'number',
      className: 'min-w-32 text-right'
    },
    { 
      label: 'Total', 
      key: 'total', 
      tipo: 'number', 
      readonly: true,
      className: 'min-w-32 text-right font-semibold'
    }
  ];

  const determinarColumnas = () => {
    if (filaEditando !== null) {
      const filaActual = productos[filaEditando];
      const modoFila = filaActual?.modo || modoCaptura;
      return modoFila === 'paciente' ? columnasPaciente : columnasCantidad;
    }
    return modoCaptura === 'paciente' ? columnasPaciente : columnasCantidad;
  };

  const columnas = determinarColumnas();

  // Formateadores para valores numéricos
  const formateadores = {
    precioUnitario: (valor) => `$${parseFloat(valor || 0).toFixed(2)}`,
    total: (valor) => `$${parseFloat(valor || 0).toFixed(2)}`
  };

  return (
    <ModalTabla
      columnas={columnas}
      datos={productos}
      filaEditando={filaEditando}
      filaTemporal={filaTemporal}
      actualizarCampoFila={actualizarCampoFila}
      guardarEdicionFila={guardarEdicionFila}
      cancelarEdicionFila={cancelarEdicionFila}
      onEliminar={eliminarFila}
      handleEditarFila={iniciarEdicionFila}
      formateadores={formateadores}
      clasesPersonalizadas={{
        precioUnitario: 'text-right',
        total: 'text-right font-semibold',
        cantidad: 'text-center'
      }}
    />
  );
};