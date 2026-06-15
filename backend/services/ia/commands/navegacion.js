module.exports = {
  accion: 'NAVEGACION',
  execute: async (intencion) => {
    let ruta = '/';
    const destino = intencion.busqueda ? intencion.busqueda.toLowerCase() : '';
    
    if (destino.includes('factura') || destino.includes('venta')) ruta = '/facturas';
    else if (destino.includes('cita') || destino.includes('agenda')) ruta = '/citas'; // Nota: En App.jsx está como /citas
    else if (destino.includes('configuracion') || destino.includes('ajuste')) ruta = '/config'; // En App.jsx está como /config
    else if (destino.includes('paciente') || destino.includes('expediente')) ruta = '/pacientes';
    else if (destino.includes('receta') || destino.includes('prescrip')) ruta = '/recetas';
    else if (destino.includes('cotiza') || destino.includes('presupuesto')) ruta = '/cotizaciones';
    else if (destino.includes('laboratorio') || destino.includes('resultado')) ruta = '/laboratorio'; // En App.jsx es /laboratorio
    else if (destino.includes('farmaco') || destino.includes('medicina')) ruta = '/farmacos';
    else if (destino.includes('inicio') || destino.includes('dashboard')) ruta = '/';
    
    const respuestaVoz = "De acuerdo, redirigiendo a la pantalla solicitada.";
    return { data: { ruta }, respuestaVoz };
  }
};
