const ExcelJS = require('exceljs');
const Configuracion = require('../models/configuracion');

/**
 * Genera un buffer de Excel para una cotización con diseño premium.
 * @param {Object} cotizacion - Documento de la cotización de MongoDB.
 * @param {String} modoCaptura - 'cantidad' o 'paciente'.
 */
exports.generarCotizacionExcel = async (cotizacion, modoCaptura = 'cantidad') => {
  const config = await Configuracion.findOne() || {};
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Cotización', {
    views: [{ showGridLines: false }] // 🎨 Quitar líneas de cuadrícula para un look limpio
  });

  // Colores corporativos
  const colors = {
    primary: '312E81', // Indigo
    secondary: '475569', // Slate
    light: 'F8FAFC',
    accent: '6366F1', // Indigo claro
    white: 'FFFFFF',
    border: 'E2E8F0',
    zebra: 'F8FAFC'
  };


  // Configurar columnas según el modo
  if (modoCaptura === 'paciente') {
    sheet.columns = [
      { key: 'paciente', width: 30 },
      { key: 'servicio', width: 45 },
      { key: 'total', width: 20 }
    ];
  } else {
    sheet.columns = [
      { key: 'servicio', width: 40 },
      { key: 'cantidad', width: 15 },
      { key: 'unitario', width: 20 },
      { key: 'total', width: 20 }
    ];
  }

  const totalCols = modoCaptura === 'paciente' ? 3 : 4;
  const lastColChar = String.fromCharCode(64 + totalCols);

  // --- 🏥 ENCABEZADO PREMIUM (ESTILO PDF) ---
  
  // 1. Logo (Si existe)
  if (config.logo?.data) {
    try {
      // Detectar extensión correcta
      const mime = config.logo.contentType || 'image/png';
      const extension = mime.split('/')[1] === 'jpeg' ? 'jpeg' : (mime.split('/')[1] || 'png');
      
      const imageId = workbook.addImage({
        buffer: config.logo.data,
        extension: extension,
      });
      sheet.addImage(imageId, {
        tl: { col: 0, row: 0 },
        ext: { width: 100, height: 60 }
      });
    } catch (e) { 
      console.error('Error insertando logo Excel:', e.message); 
      // Si falla el logo, continuamos sin él para evitar crash 500
    }
  }

  // 2. Información de la Clínica (Columna Central)
  const clinicNameRow = sheet.getRow(1);
  clinicNameRow.getCell(2).value = config.nombreClinica || 'UNIDAD DE DIAGNÓSTICO';
  clinicNameRow.getCell(2).font = { bold: true, size: 14, color: { argb: colors.primary } };
  
  const addressRow = sheet.getRow(2);
  addressRow.getCell(2).value = config.direccion || '';
  addressRow.getCell(2).font = { size: 9, color: { argb: colors.secondary } };
  
  const contactRow = sheet.getRow(3);
  contactRow.getCell(2).value = `${config.telefono || ''} | ${config.correo || ''}`;
  contactRow.getCell(2).font = { size: 9, color: { argb: colors.secondary } };

  // 3. Metadatos Cotización (Columna Derecha)
  const metaCol = totalCols;
  sheet.getCell(1, metaCol).value = 'COTIZACIÓN';
  sheet.getCell(1, metaCol).font = { bold: true, size: 12, color: { argb: colors.primary } };
  sheet.getCell(1, metaCol).alignment = { horizontal: 'right' };

  sheet.getCell(2, metaCol).value = `FOLIO: ${cotizacion._id?.toString().substring(0, 8).toUpperCase() || 'REF-N/A'}`;
  sheet.getCell(2, metaCol).font = { bold: true, size: 10, color: { argb: colors.accent } };
  sheet.getCell(2, metaCol).alignment = { horizontal: 'right' };

  sheet.getCell(3, metaCol).value = `FECHA: ${cotizacion.fechaCotizacion ? new Date(cotizacion.fechaCotizacion).toLocaleDateString() : 'N/A'}`;
  sheet.getCell(3, metaCol).font = { size: 9, color: { argb: colors.secondary } };
  sheet.getCell(3, metaCol).alignment = { horizontal: 'right' };

  sheet.addRow([]); // Espacio debajo del header
  sheet.addRow([]); // Espacio debajo del header
  sheet.addRow([]); // Espacio debajo del header

  // --- 👤 DATOS DEL CLIENTE ---
  const clientHeader = sheet.addRow(['INFORMACIÓN DEL CLIENTE']);
  clientHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } };
  clientHeader.font = { bold: true, color: { argb: colors.primary } };
  sheet.mergeCells(`A${clientHeader.number}:${lastColChar}${clientHeader.number}`);

  sheet.addRow(['Folio:', cotizacion._id?.toString().substring(0, 8).toUpperCase() || 'REF-N/A']);
  sheet.addRow(['Cliente:', cotizacion.cliente || 'PÚBLICO EN GENERAL']);
  sheet.addRow(['Fecha:', cotizacion.fechaCotizacion ? new Date(cotizacion.fechaCotizacion).toLocaleDateString() : 'N/A']);
  sheet.addRow(['Vencimiento:', cotizacion.fechaVencimiento ? new Date(cotizacion.fechaVencimiento).toLocaleDateString() : '---']);

  sheet.addRow([]); // Espacio

  // --- 🛒 TABLA DE CONCEPTOS ---
  const tableHeaders = modoCaptura === 'paciente' 
    ? ['PACIENTE', 'ESTUDIO / SERVICIO', 'COSTO']
    : ['DESCRIPCIÓN DEL SERVICIO', 'CANT.', 'UNITARIO', 'TOTAL'];
    
  const tableHeaderRow = sheet.addRow(tableHeaders);
  tableHeaderRow.font = { bold: true, color: { argb: colors.white } };
  tableHeaderRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.primary } };
  tableHeaderRow.alignment = { horizontal: 'center' };

  const items = Array.isArray(cotizacion.productos) ? cotizacion.productos : [];

  items.forEach((item, index) => {
    let rowValues;
    if (modoCaptura === 'paciente') {
      rowValues = [item.paciente || 'S/N', item.servicio || 'Servicio', item.total || 0];
    } else {
      rowValues = [item.servicio || 'Servicio', item.cantidad || 1, item.precioUnitario || 0, item.total || 0];
    }
    
    const row = sheet.addRow(rowValues);
    
    // Zebra striping alternat rows
    if (index % 2 !== 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.zebra } };
    }

    row.getCell(totalCols).numFmt = '"$"#,##0.00';
    row.getCell(totalCols).alignment = { horizontal: 'right' };
    
    if (modoCaptura !== 'paciente') {
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '"$"#,##0.00';
      row.getCell(3).alignment = { horizontal: 'right' };
    }
  });

  sheet.addRow([]); // Espacio

  // --- 💰 TOTALES ---
  const addTotalRow = (label, value, isBold = false) => {
    const rowValues = new Array(totalCols).fill('');
    rowValues[totalCols - 2] = label;
    rowValues[totalCols - 1] = value;
    
    const row = sheet.addRow(rowValues);
    row.getCell(totalCols - 1).alignment = { horizontal: 'right' };
    row.getCell(totalCols - 1).font = { bold: isBold };
    row.getCell(totalCols).font = { bold: isBold };
    row.getCell(totalCols).numFmt = '"$"#,##0.00';
    row.getCell(totalCols).alignment = { horizontal: 'right' };
    
    if (isBold) {
      row.getCell(totalCols - 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } };
      row.getCell(totalCols).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } };
    }
    return row;
  };

  addTotalRow('Subtotal:', cotizacion.subtotales || 0);
  if (cotizacion.descuento > 0) {
    addTotalRow('Descuento:', -cotizacion.descuento);
  }
  const ivaPct = cotizacion.ivaPorcentaje !== undefined ? Number(cotizacion.ivaPorcentaje) : 16;
  addTotalRow(`IVA (${ivaPct}%):`, cotizacion.iva || 0);
  addTotalRow('TOTAL COMPROMISO:', cotizacion.total || 0, true);

  sheet.addRow([]);
  sheet.addRow(['Acepto cotización (Firma Cliente)']);
  sheet.lastRow.alignment = { horizontal: 'center' };
  sheet.mergeCells(`A${sheet.lastRow.number}:${lastColChar}${sheet.lastRow.number}`);
  
  sheet.addRow([]);
  sheet.addRow(['__________________________']);
  sheet.lastRow.alignment = { horizontal: 'center' };
  sheet.mergeCells(`A${sheet.lastRow.number}:${lastColChar}${sheet.lastRow.number}`);
  
  sheet.addRow([cotizacion.cliente?.toUpperCase() || '']);
  sheet.lastRow.alignment = { horizontal: 'center' };
  sheet.mergeCells(`A${sheet.lastRow.number}:${lastColChar}${sheet.lastRow.number}`);

  // Bordes
  sheet.eachRow(row => {
    row.eachCell(cell => {
      cell.border = { bottom: { style: 'thin', color: { argb: colors.border } } };
    });
  });

  return await workbook.xlsx.writeBuffer();
};
