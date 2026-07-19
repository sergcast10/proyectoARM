const ExcelJS = require('exceljs');
const Configuracion = require('../models/configuracion');

/**
 * Genera un buffer de Excel para una factura con diseño premium.
 * @param {Object} factura - Documento de la factura de MongoDB.
 * @param {Object} [servicio] - Servicio opcional para compatibilidad legado.
 */
exports.generarFacturaExcel = async (factura, servicio = null) => {
  const config = await Configuracion.findOne() || {};
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Factura', {
    views: [{ showGridLines: false }] // 🎨 Quitar líneas de cuadrícula para un look limpio
  });

  // Colores corporativos (Indigo / Slate)
  const colors = {
    primary: '312E81', // Indigo
    secondary: '475569', // Slate
    light: 'F1F5F9',
    white: 'FFFFFF',
    border: 'E2E8F0',
    zebra: 'F8FAFC'
  };


  // Configurar columnas base
  sheet.columns = [
    { key: 'campo', width: 25 },
    { key: 'valor', width: 50 },
    { key: 'extra', width: 20 }
  ];

  // --- 🏥 ENCABEZADO FISCAL PREMIUM ---
  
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

  // 2. Información del Emisor (Columna Central)
  const emisorRow = sheet.getRow(1);
  emisorRow.getCell(2).value = config.razonSocial || config.nombreClinica || 'UNIDAD DE DIAGNÓSTICO';
  emisorRow.getCell(2).font = { bold: true, size: 14, color: { argb: colors.primary } };
  
  const emisorAddressRow = sheet.getRow(2);
  emisorAddressRow.getCell(2).value = config.direccion || '';
  emisorAddressRow.getCell(2).font = { size: 9, color: { argb: colors.secondary } };
  
  const emisorRfcRow = sheet.getRow(3);
  emisorRfcRow.getCell(2).value = `RFC: ${config.rfc || '---'} | TEL: ${config.telefono || ''}`;
  emisorRfcRow.getCell(2).font = { size: 9, color: { argb: colors.secondary } };

  // 3. Metadatos Factura (Columna Derecha)
  sheet.getCell(1, 3).value = 'FACTURA ELECTRÓNICA';
  sheet.getCell(1, 3).font = { bold: true, size: 12, color: { argb: colors.primary } };
  sheet.getCell(1, 3).alignment = { horizontal: 'right' };

  sheet.getCell(2, 3).value = `FOLIO: ${factura?.serie || 'A'}-${factura?.folio || '000'}`;
  sheet.getCell(2, 3).font = { bold: true, size: 10, color: { argb: colors.secondary } };
  sheet.getCell(2, 3).alignment = { horizontal: 'right' };

  sheet.getCell(3, 3).value = factura?.fechaEmision ? new Date(factura.fechaEmision).toLocaleDateString() : 'N/A';
  sheet.getCell(3, 3).font = { size: 9, color: { argb: colors.secondary } };
  sheet.getCell(3, 3).alignment = { horizontal: 'right' };

  sheet.addRow([]); // Espacio
  sheet.addRow([]); // Espacio
  sheet.addRow([]); // Espacio

  // --- 👤 DATOS DEL RECEPTOR ---
  const receptorHeader = sheet.addRow(['DATOS DEL RECEPTOR']);
  receptorHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } };
  receptorHeader.font = { bold: true, color: { argb: colors.primary } };
  sheet.mergeCells(`A${receptorHeader.number}:C${receptorHeader.number}`);

  sheet.addRow(['Nombre:', factura?.Nombre || 'PÚBLICO EN GENERAL']);
  sheet.addRow(['RFC:', factura?.rfc || '---']);
  sheet.addRow(['Régimen:', factura?.regimen || '---']);
  sheet.addRow(['Dirección:', `${factura?.Calle || ''} ${factura?.Colonia || ''}, ${factura?.CodigoPostal || ''}`]);
  
  sheet.addRow([]); // Espacio

  // --- 📄 INFORMACIÓN FISCAL ---
  const infoHeader = sheet.addRow(['INFORMACIÓN FISCAL']);
  infoHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } };
  infoHeader.font = { bold: true, color: { argb: colors.primary } };
  sheet.mergeCells(`A${infoHeader.number}:C${infoHeader.number}`);

  sheet.addRow(['Serie-Folio:', `${factura?.serie || 'A'}-${factura?.folio || '000'}`]);
  sheet.addRow(['Fecha Emisión:', factura?.fechaEmision ? new Date(factura.fechaEmision).toLocaleString() : 'N/A']);
  sheet.addRow(['UUID:', factura?.uuid || '---']);
  sheet.addRow(['Uso CFDI:', factura?.CFDI || 'G03']);
  sheet.addRow(['Método Pago:', factura?.metodoPago || 'PUE']);

  sheet.addRow([]); // Espacio

  // --- 🛒 CONCEPTOS (TABLA) ---
  const tableHeader = sheet.addRow(['CANT.', 'DESCRIPCIÓN', 'IMPORTE']);
  tableHeader.font = { bold: true, color: { argb: colors.white } };
  tableHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.primary } };
  tableHeader.alignment = { horizontal: 'center' };

  const items = Array.isArray(factura?.conceptos) && factura.conceptos.length > 0 
    ? factura.conceptos 
    : (servicio ? [servicio] : []);

  items.forEach((item, index) => {
    const row = sheet.addRow([
      item.cantidad || 1,
      `${item.servicio || item.descripcion || 'Servicio'}\nClave SAT: ${item.claveProdServ || '85121500'} | Unidad: ${item.claveUnidad || 'E48'}`,
      item.total || 0
    ]);

    // Zebra striping
    if (index % 2 !== 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.zebra } };
    }

    row.alignment = { wrapText: true, vertical: 'middle' };
    row.getCell(1).alignment = { horizontal: 'center' };
    row.getCell(3).numFmt = '"$"#,##0.00';
    row.getCell(3).alignment = { horizontal: 'right' };
  });

  sheet.addRow([]); // Espacio

  // --- 💰 TOTALES ---
  const addTotalRow = (label, value, isBold = false) => {
    const row = sheet.addRow(['', label, value]);
    row.getCell(2).alignment = { horizontal: 'right' };
    row.getCell(2).font = { bold: isBold };
    row.getCell(3).font = { bold: isBold };
    row.getCell(3).numFmt = '"$"#,##0.00';
    row.getCell(3).alignment = { horizontal: 'right' };
    
    if (isBold) {
      row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } };
      row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.light } };
    }
    return row;
  };

  addTotalRow('SUBTOTAL:', factura.subtotal || 0);
  addTotalRow('IVA (16%):', factura.ivaTotal || 0);
  addTotalRow('TOTAL NETO:', factura.totalFactura || 0, true);

  sheet.addRow([]);
  sheet.addRow([]);
  const footerRow = sheet.addRow(['Este documento es una representación impresa de un CFDI 4.0']);
  footerRow.font = { italic: true, size: 8, color: { argb: colors.secondary } };
  sheet.mergeCells(`A${footerRow.number}:C${footerRow.number}`);
  footerRow.alignment = { horizontal: 'center' };

  // Aplicar bordes suaves a todas las celdas de datos
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber > 0) {
      row.eachCell(cell => {
        cell.border = {
          bottom: { style: 'thin', color: { argb: colors.border } }
        };
      });
    }
  });

  return await workbook.xlsx.writeBuffer();
};
