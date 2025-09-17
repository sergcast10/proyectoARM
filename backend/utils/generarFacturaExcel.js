const ExcelJS = require('exceljs');

exports.generarFacturaExcel = async (factura, servicio = null) => {
  const workbook = new ExcelJS.Workbook();

  // Helper: num seguro
  const num = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  // Hoja principal: Factura
  const sheet = workbook.addWorksheet('Factura');
  sheet.columns = [
    { header: 'Campo', key: 'campo', width: 28 },
    { header: 'Valor', key: 'valor', width: 42 }
  ];

  // Encabezado básico con defensivas
  const rowsFactura = [
    { campo: 'Cliente No', valor: factura?.clienteNumero ?? 'N/A' },
    { campo: 'RFC', valor: factura?.rfc ?? 'N/A' },
    { campo: 'Descripción del Servicio', valor: factura?.descripcionServicio ?? 'N/A' },
    { campo: 'Régimen Fiscal', valor: factura?.regimenFiscal ?? 'N/A' },
    { campo: 'Dirección Fiscal', valor: factura?.direccionFiscal ?? 'N/A' },
    { campo: 'Serie', valor: factura?.serie ?? 'N/A' },
    { campo: 'Folio', valor: factura?.folio ?? 'N/A' },
    { campo: 'Lugar de Expedición', valor: factura?.lugarExpedicion ?? 'N/A' },
    { campo: 'Fecha de Emisión', valor: factura?.fechaEmision ? new Date(factura.fechaEmision).toLocaleString() : 'N/A' },
    { campo: 'Fecha de Certificación', valor: factura?.fechaCertificacion ? new Date(factura.fechaCertificacion).toLocaleString() : 'N/A' },
    { campo: 'No. Certificado', valor: factura?.noCertificado ?? 'N/A' },
    { campo: 'No. Certificado SAT', valor: factura?.noCertificadoSAT ?? 'N/A' },
  ];

  sheet.addRows(rowsFactura);

  // Separador
  sheet.addRow({ campo: '', valor: '' });
  sheet.addRow({ campo: 'Gracias por su preferencia', valor: '' });
  const gRow = sheet.lastRow;
  gRow.font = { italic: true };
  sheet.addRow({ campo: '', valor: '' });

  // Firma
  sheet.addRow({ campo: 'Firma', valor: '__________________________' });
  const fRow = sheet.lastRow;
  fRow.font = { italic: true };

  // Hoja de detalle (opcional)
  const detalleSheet = workbook.addWorksheet('Detalle');

  detalleSheet.columns = [
    { header: 'Código', key: 'codigo', width: 18 },
    { header: 'Descripción', key: 'descripcion', width: 36 },
    { header: 'Periodo', key: 'periodo', width: 18 },
    { header: 'Cantidad', key: 'cantidad', width: 16 },
    { header: 'Unidad', key: 'unidad', width: 12 },
    { header: 'Precio Unitario', key: 'precioUnitario', width: 18 },
    { header: 'IVA (%)', key: 'iva', width: 12 },
    { header: 'Subtotal', key: 'subtotal', width: 18 },
    { header: 'Total', key: 'total', width: 18 },
  ];

  // Si te pasan un servicio único
  if (servicio) {
    const s = {
      codigo: servicio.codigo ?? 'N/A',
      descripcion: servicio.descripcion ?? factura?.descripcionServicio ?? 'Servicio',
      periodo: servicio.periodo ?? '',
      cantidad: num(servicio.cantidad, 1),
      unidad: servicio.unidad ?? 'SERV',
      precioUnitario: num(servicio.precioUnitario, 0),
      iva: num(servicio.iva, 0),
      total: servicio.total !== undefined && servicio.total !== null ? num(servicio.total, NaN) : NaN
    };
    const subtotal = s.cantidad * s.precioUnitario;
    const totalCalc = Number.isFinite(s.total) ? s.total : subtotal * (1 + s.iva / 100);

    detalleSheet.addRow({
      codigo: s.codigo,
      descripcion: s.descripcion,
      periodo: s.periodo,
      cantidad: s.cantidad,
      unidad: s.unidad,
      precioUnitario: s.precioUnitario,
      iva: s.iva,
      subtotal,
      total: totalCalc
    });

    // Totales al pie
    detalleSheet.addRow({});
    detalleSheet.addRow({ descripcion: 'Subtotal', total: subtotal });
    detalleSheet.addRow({ descripcion: 'IVA', total: subtotal * (s.iva / 100) });
    detalleSheet.addRow({ descripcion: 'Total', total: totalCalc });
  }

  // Si prefieres manejar múltiples items (compatibilidad)
  if (!servicio && Array.isArray(factura?.items) && factura.items.length) {
    const rows = factura.items.map(item => {
      const cantidad = num(item.cantidad, 0);
      const precio = num(item.precio, 0);
      const iva = num(item.iva, 0);
      const subtotal = cantidad * precio;
      const total = subtotal * (1 + iva / 100);
      return {
        codigo: item.codigo ?? '',
        descripcion: item.descripcion ?? '',
        periodo: item.periodo ?? '',
        cantidad,
        unidad: item.unidad ?? '',
        precioUnitario: precio,
        iva,
        subtotal,
        total
      };
    });

    detalleSheet.addRows(rows);

    // Sumar totales
    const subtotalSum = rows.reduce((acc, r) => acc + num(r.subtotal, 0), 0);
    const totalSum = rows.reduce((acc, r) => acc + num(r.total, 0), 0);

    detalleSheet.addRow({});
    detalleSheet.addRow({ descripcion: 'Subtotal', total: subtotalSum });
    detalleSheet.addRow({ descripcion: 'Total', total: totalSum });
  }

  // Formatos: moneda y números
  const currencyFmt = '"$"#,##0.00;[Red]\\-"$"#,##0.00';
  const numberFmt = '#,##0.0000';

  detalleSheet.eachRow((row, rowNumber) => {
    row.eachCell((cell, colNumber) => {
      const header = detalleSheet.getCell(1, colNumber).value;
      if (rowNumber === 1) {
        cell.font = { bold: true };
        return;
      }
      if (header === 'Cantidad') cell.numFmt = numberFmt;
      if (['Precio Unitario', 'Subtotal', 'Total'].includes(header)) cell.numFmt = currencyFmt;
      if (header === 'IVA (%)') cell.numFmt = '0.00';
    });
  });

  detalleSheet.autoFilter = {
    from: 'A1',
    to: 'I1'
  };

  // Bordes ligeros en header
  detalleSheet.getRow(1).eachCell(c => {
    c.border = {
      bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } }
    };
    c.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF7F7F7' }
    };
  });

  // Buffer final
  const buffer = await workbook.xlsx.writeBuffer();
  return buffer;
};

