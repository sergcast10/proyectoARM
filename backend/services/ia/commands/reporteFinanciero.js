const Factura = require('../../../models/factura');

module.exports = {
  accion: 'REPORTE_FINANCIERO',
  execute: async (intencion) => {
    const resultado = await Factura.aggregate([
      { $group: { _id: null, total: { $sum: '$totalFactura' } } }
    ]);
    const suma = resultado.length > 0 ? resultado[0].total : 0;
    const montoFormateado = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(suma);
    const respuestaVoz = `El total de ingresos facturados y registrados en el sistema es de ${montoFormateado}.`;
    
    return { data: null, respuestaVoz };
  }
};
