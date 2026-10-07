const ExcelJS = require('exceljs');

/**
 * Paleta de colores institucionales para Excel
 */
const PALETTE = {
  headerBg: '1E3A8A',       // Azul Marino profesional (Indigo-900 / Blue-900)
  headerFont: 'FFFFFF',     // Blanco
  stripeBg: 'F8FAFC',       // Slate-50 suave
  border: 'E2E8F0',         // Slate-200
  titleBg: '0F172A',        // Slate-900
  accent: '2563EB',         // Azul vivo
  successBg: 'DCFCE7',      // Verde claro
  successFont: '166534',
  textMain: '1E293B',
  subText: '64748B'
};

const BORDER_THIN = {
  top: { style: 'thin', color: { argb: PALETTE.border } },
  left: { style: 'thin', color: { argb: PALETTE.border } },
  bottom: { style: 'thin', color: { argb: PALETTE.border } },
  right: { style: 'thin', color: { argb: PALETTE.border } }
};

/**
 * 📊 EXPORTAR CLIENTES A EXCEL
 */
exports.generarExcelClientes = async (clientes = []) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema Clínico LabSys';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Cartera de Clientes', {
    views: [{ showGridLines: true }],
    properties: { defaultRowHeight: 22 }
  });

  // Título superior
  sheet.mergeCells('A1:L1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'DIRECTORIO Y CARTERA DE CLIENTES';
  titleCell.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.titleBg } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 34;

  // Subtítulo con fecha
  sheet.mergeCells('A2:L2');
  const subCell = sheet.getCell('A2');
  subCell.value = `Reporte generado el ${new Date().toLocaleDateString('es-MX')} a las ${new Date().toLocaleTimeString('es-MX')} - Total: ${clientes.length} cuentas`;
  subCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: PALETTE.subText } };
  subCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(2).height = 20;

  // Definición de columnas
  const headers = [
    { header: 'No. Cliente', key: 'clienteNumero', width: 14 },
    { header: 'Nombre / Razón Social', key: 'nombre', width: 34 },
    { header: 'RFC', key: 'rfc', width: 16 },
    { header: 'Correo Electrónico', key: 'email', width: 28 },
    { header: 'Teléfono', key: 'telefono', width: 16 },
    { header: 'Régimen Fiscal', key: 'regimenFiscal', width: 16 },
    { header: 'Uso CFDI', key: 'usoCFDI', width: 14 },
    { header: 'Tipo de Pago', key: 'tipoPago', width: 16 },
    { header: 'Código Postal', key: 'codigoPostal', width: 14 },
    { header: 'Calle y Número', key: 'calle', width: 30 },
    { header: 'Ciudad / Estado', key: 'ubicacion', width: 24 },
    { header: 'Estatus', key: 'estatus', width: 14 }
  ];

  const headerRow = sheet.getRow(4);
  headers.forEach((h, idx) => {
    const colNumber = idx + 1;
    sheet.getColumn(colNumber).width = h.width;
    const cell = headerRow.getCell(colNumber);
    cell.value = h.header;
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: PALETTE.headerFont } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.headerBg } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = BORDER_THIN;
  });
  headerRow.height = 26;

  // Insertar filas
  clientes.forEach((c, index) => {
    const rowNumber = index + 5;
    const row = sheet.getRow(rowNumber);
    const ubicacion = [c.ciudad, c.estado].filter(Boolean).join(', ') || 'N/A';

    row.getCell(1).value = c.clienteNumero || `A-${String(index + 1).padStart(3, '0')}`;
    row.getCell(2).value = c.nombre || '';
    row.getCell(3).value = (c.rfc || '').toUpperCase();
    row.getCell(4).value = c.email || '';
    row.getCell(5).value = c.telefono || '';
    row.getCell(6).value = c.regimenFiscal || '601';
    row.getCell(7).value = c.usoCFDI || 'G03';
    row.getCell(8).value = c.tipoPago || 'Contado';
    row.getCell(9).value = c.codigoPostal || '';
    row.getCell(10).value = c.calle || '';
    row.getCell(11).value = ubicacion;
    row.getCell(12).value = c.activo !== false ? 'ACTIVO' : 'INACTIVO';

    // Estilos de celda
    const isEven = index % 2 === 0;
    for (let col = 1; col <= 12; col++) {
      const cell = row.getCell(col);
      cell.font = { name: 'Arial', size: 9.5, color: { argb: PALETTE.textMain } };
      cell.border = BORDER_THIN;
      if (!isEven) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.stripeBg } };
      }

      // Alineación
      if ([1, 3, 5, 6, 7, 9, 12].includes(col)) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }

      // Estatus Badge Style
      if (col === 12) {
        cell.font = {
          name: 'Arial',
          size: 9,
          bold: true,
          color: { argb: c.activo !== false ? '15803D' : 'B91C1C' }
        };
      }
    }
    row.height = 20;
  });

  return await workbook.xlsx.writeBuffer();
};

/**
 * 📥 PLANTILLA EXCEL OFICIAL PARA IMPORTAR CLIENTES
 */
exports.generarPlantillaClientesExcel = async () => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema Clínico LabSys';
  
  const sheet = workbook.addWorksheet('Plantilla Clientes', {
    views: [{ showGridLines: true }]
  });

  // Título e instrucciones
  sheet.mergeCells('A1:J1');
  const title = sheet.getCell('A1');
  title.value = 'PLANTILLA OFICIAL DE IMPORTACIÓN DE CLIENTES (CFDI 4.0)';
  title.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFF' } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.headerBg } };
  title.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 30;

  sheet.mergeCells('A2:J2');
  const instruc = sheet.getCell('A2');
  instruc.value = 'Llene las filas a partir de la fila 4. Los campos marcados con (*) son obligatorios. No modifique los encabezados.';
  instruc.font = { name: 'Arial', size: 9, italic: true, color: { argb: '475569' } };
  instruc.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(2).height = 20;

  // Encabezados
  const columnas = [
    { header: 'Nombre / Razón Social (*)', width: 32 },
    { header: 'RFC (*)', width: 16 },
    { header: 'Email (*)', width: 28 },
    { header: 'Teléfono (*)', width: 16 },
    { header: 'Código Postal (*)', width: 16 },
    { header: 'Calle (*)', width: 28 },
    { header: 'Colonia', width: 20 },
    { header: 'Ciudad', width: 18 },
    { header: 'Régimen Fiscal', width: 16 },
    { header: 'Uso CFDI', width: 14 }
  ];

  const headerRow = sheet.getRow(3);
  columnas.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    sheet.getColumn(idx + 1).width = col.width;
    cell.value = col.header;
    cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = BORDER_THIN;
  });
  headerRow.height = 28;

  // Filas de ejemplo instructivo
  const ejemplos = [
    [
      'Empresa de Diagnóstico Médico SA de CV',
      'EDM180315ABC',
      'facturacion@diagnostico.com',
      '5512345678',
      '06700',
      'Av. Álvaro Obregón 123',
      'Roma Norte',
      'Ciudad de México',
      '601',
      'G03'
    ],
    [
      'Dra. María Elena Gómez Silva',
      'GOSM850412XYZ',
      'dra.gomez@laboratorio.mx',
      '8183456789',
      '64000',
      'Hidalgo 450 Int 3B',
      'Centro',
      'Monterrey',
      '612',
      'D07'
    ]
  ];

  ejemplos.forEach((fila, i) => {
    const row = sheet.getRow(i + 4);
    fila.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: 'Arial', size: 9, color: { argb: '334155' } };
      cell.border = BORDER_THIN;
      if (cIdx === 1 || cIdx === 3 || cIdx === 4 || cIdx >= 8) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    });
    row.height = 20;
  });

  return await workbook.xlsx.writeBuffer();
};

/**
 * 📊 EXPORTAR ÓRDENES DE TRABAJO A EXCEL
 */
exports.generarExcelOrdenes = async (ordenes = [], options = {}) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema Clínico LabSys';
  workbook.created = new Date();

  const { filtroTipo = 'todos' } = options;

  // Clasificar órdenes
  const ordenesServicio = ordenes.filter(o => 
    o.tipo === 'servicio' || (!o.tipo && !o.resultadoId && !(o.servicio && o.servicio.toLowerCase().includes('lab')))
  );
  const ordenesLab = ordenes.filter(o => 
    o.tipo === 'laboratorio' || Boolean(o.resultadoId) || (o.servicio && o.servicio.toLowerCase().includes('lab'))
  );

  const incluirServicios = filtroTipo !== 'laboratorio' && (ordenesServicio.length > 0 || ordenes.length === 0 || filtroTipo === 'servicios');
  const incluirLab = filtroTipo !== 'servicios' && (ordenesLab.length > 0 || filtroTipo === 'laboratorio');

  // ==========================================
  // 🩺 HOJA 1: SERVICIOS MÉDICOS
  // ==========================================
  if (incluirServicios) {
    const sheetServicios = workbook.addWorksheet('🩺 Servicios Médicos', {
      views: [{ showGridLines: true }],
      properties: { defaultRowHeight: 22 }
    });

    // Título
    sheetServicios.mergeCells('A1:J1');
    const titleCell = sheetServicios.getCell('A1');
    titleCell.value = 'CONTROL Y REPORTE DE SERVICIOS MÉDICOS Y ÓRDENES';
    titleCell.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '065F46' } }; // Verde esmeralda corporativo
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    sheetServicios.getRow(1).height = 34;

    // Subtítulo
    sheetServicios.mergeCells('A2:J2');
    const subCell = sheetServicios.getCell('A2');
    subCell.value = `Emitido el ${new Date().toLocaleDateString('es-MX')} • Total Órdenes de Servicio: ${ordenesServicio.length}`;
    subCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: '334155' } };
    subCell.alignment = { vertical: 'middle', horizontal: 'center' };
    sheetServicios.getRow(2).height = 20;

    const columnasServicios = [
      { header: 'Folio', width: 16 },
      { header: 'Fecha', width: 14 },
      { header: 'Servicio / Concepto', width: 32 },
      { header: 'Cliente / Empresa', width: 26 },
      { header: 'Médico Tratante', width: 24 },
      { header: 'Paciente / Contacto', width: 26 },
      { header: 'Subtotal ($)', width: 16 },
      { header: 'IVA (%)', width: 12 },
      { header: 'Total ($)', width: 16 },
      { header: 'Estado', width: 14 }
    ];

    const headerRow = sheetServicios.getRow(4);
    columnasServicios.forEach((col, idx) => {
      sheetServicios.getColumn(idx + 1).width = col.width;
      const cell = headerRow.getCell(idx + 1);
      cell.value = col.header;
      cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F766E' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = BORDER_THIN;
    });
    headerRow.height = 26;

    let currentRow = 5;
    ordenesServicio.forEach((o, index) => {
      const fecha = o.createdAt ? new Date(o.createdAt).toLocaleDateString('es-MX') : 'N/A';
      const pacienteNombre = o.paciente?.nombre || o.cliente || 'Público General';
      const grupo = Array.isArray(o.grupoServicio) && o.grupoServicio.length > 0 
        ? o.grupoServicio 
        : [{
            cliente: o.cliente || 'Particular',
            medico: o.medico || 'Sin Asignar',
            precio: Number(o.precio || 0),
            iva: Number(o.iva || 16),
            total: Number(o.total || 0)
          }];

      grupo.forEach((item, itIdx) => {
        const row = sheetServicios.getRow(currentRow);
        const subtotal = Number(item.precio || 0);
        const ivaTasa = Number(item.iva !== undefined ? item.iva : 16);
        const total = Number(item.total || (subtotal * (1 + ivaTasa / 100)));
        const estadoTexto = (o.activo === false || o.estado === 'cancelado') ? 'CANCELADA' : 'ACTIVA';

        row.getCell(1).value = itIdx === 0 ? (o.folio || `ORD-${String(index + 1).padStart(4, '0')}`) : '';
        row.getCell(2).value = fecha;
        row.getCell(3).value = item.servicio || o.servicio || 'Servicio Médico';
        row.getCell(4).value = item.cliente || o.cliente || 'Particular';
        row.getCell(5).value = item.medico || o.medico || 'Sin Asignar';
        row.getCell(6).value = pacienteNombre;
        row.getCell(7).value = subtotal;
        row.getCell(7).numFmt = '"$"#,##0.00';
        row.getCell(8).value = `${ivaTasa}%`;
        row.getCell(9).value = total;
        row.getCell(9).numFmt = '"$"#,##0.00';
        row.getCell(10).value = estadoTexto;

        const isEven = currentRow % 2 === 0;
        for (let c = 1; c <= 10; c++) {
          const cell = row.getCell(c);
          cell.font = { name: 'Arial', size: 9, color: { argb: PALETTE.textMain } };
          cell.border = BORDER_THIN;
          if (!isEven) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.stripeBg } };
          }
          if ([1, 2, 8, 10].includes(c)) {
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          } else if ([7, 9].includes(c)) {
            cell.alignment = { vertical: 'middle', horizontal: 'right' };
          } else {
            cell.alignment = { vertical: 'middle', horizontal: 'left' };
          }
        }
        row.height = 20;
        currentRow++;
      });
    });

    // Fila de TOTALES GENERALES con fórmula nativa de Excel
    const startRow = 5;
    const endRow = currentRow - 1;
    const totalRow = sheetServicios.getRow(currentRow);

    sheetServicios.mergeCells(`A${currentRow}:F${currentRow}`);
    const labelTotal = totalRow.getCell(1);
    labelTotal.value = 'TOTAL SERVICIOS MÉDICOS:';
    labelTotal.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFF' } };
    labelTotal.alignment = { vertical: 'middle', horizontal: 'right' };
    labelTotal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '065F46' } };

    // Fórmula Subtotal
    const cellSubtotal = totalRow.getCell(7);
    cellSubtotal.value = endRow >= startRow ? { formula: `SUM(G${startRow}:G${endRow})` } : 0;
    cellSubtotal.numFmt = '"$"#,##0.00';
    cellSubtotal.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFF' } };
    cellSubtotal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '065F46' } };
    cellSubtotal.alignment = { vertical: 'middle', horizontal: 'right' };

    // Celda IVA vacía
    const cellIva = totalRow.getCell(8);
    cellIva.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '065F46' } };

    // Fórmula Total
    const cellTotal = totalRow.getCell(9);
    cellTotal.value = endRow >= startRow ? { formula: `SUM(I${startRow}:I${endRow})` } : 0;
    cellTotal.numFmt = '"$"#,##0.00';
    cellTotal.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFF' } };
    cellTotal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '065F46' } };
    cellTotal.alignment = { vertical: 'middle', horizontal: 'right' };

    const cellFin = totalRow.getCell(10);
    cellFin.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '065F46' } };

    for (let c = 1; c <= 10; c++) {
      totalRow.getCell(c).border = BORDER_THIN;
    }
    totalRow.height = 24;
  }

  // ==========================================
  // 🔬 HOJA 2: LABORATORIO CLÍNICO
  // ==========================================
  if (incluirLab) {
    const sheetLab = workbook.addWorksheet('🔬 Laboratorio Clínico', {
      views: [{ showGridLines: true }],
      properties: { defaultRowHeight: 22 }
    });

    // Título
    sheetLab.mergeCells('A1:I1');
    const titleCell = sheetLab.getCell('A1');
    titleCell.value = 'CONTROL CLÍNICO DE ÓRDENES Y ANÁLISIS DE LABORATORIO';
    titleCell.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.titleBg } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
    sheetLab.getRow(1).height = 34;

    // Subtítulo
    sheetLab.mergeCells('A2:I2');
    const subCell = sheetLab.getCell('A2');
    subCell.value = `Emitido el ${new Date().toLocaleDateString('es-MX')} • Total Órdenes de Laboratorio: ${ordenesLab.length}`;
    subCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: PALETTE.subText } };
    subCell.alignment = { vertical: 'middle', horizontal: 'center' };
    sheetLab.getRow(2).height = 20;

    const columnasLab = [
      { header: 'Folio LAB', width: 18 },
      { header: 'Fecha', width: 14 },
      { header: 'Estudio Solicitado', width: 32 },
      { header: 'Paciente', width: 28 },
      { header: 'Teléfono', width: 16 },
      { header: 'Médico Solicitante', width: 24 },
      { header: 'Importe ($)', width: 16 },
      { header: 'Estado Clínico', width: 18 },
      { header: 'Resultados HL7 / Analizador', width: 24 }
    ];

    const headerRow = sheetLab.getRow(4);
    columnasLab.forEach((col, idx) => {
      sheetLab.getColumn(idx + 1).width = col.width;
      const cell = headerRow.getCell(idx + 1);
      cell.value = col.header;
      cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.headerBg } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = BORDER_THIN;
    });
    headerRow.height = 26;

    let currentRow = 5;
    ordenesLab.forEach((o, index) => {
      const row = sheetLab.getRow(currentRow);
      const fecha = o.createdAt ? new Date(o.createdAt).toLocaleDateString('es-MX') : 'N/A';
      const pacienteNombre = o.paciente?.nombre || o.pacienteNombre || 'Público General';
      const pacienteTel = o.paciente?.telefono || '';
      const total = Number(o.total || 0);

      const estadoTexto = o.estado === 'validada' 
        ? 'VALIDADA' 
        : (o.estado === 'resultados_listos' || o.resultadoId) 
          ? 'RESULTADOS LISTOS' 
          : 'PENDIENTE MUESTRA';

      const hl7Texto = o.resultadoId ? 'RESULTADOS PROCESADOS' : 'EN ESPERA DE ANALIZADOR';

      row.getCell(1).value = o.folio || `LAB-${new Date().getFullYear().toString().slice(-2)}-${String(index + 1).padStart(4, '0')}`;
      row.getCell(2).value = fecha;
      row.getCell(3).value = o.servicio || 'Análisis Clínico';
      row.getCell(4).value = pacienteNombre;
      row.getCell(5).value = pacienteTel;
      row.getCell(6).value = o.medico || 'Dr. Solicitante';
      row.getCell(7).value = total;
      row.getCell(7).numFmt = '"$"#,##0.00';
      row.getCell(8).value = estadoTexto;
      row.getCell(9).value = hl7Texto;

      const isEven = currentRow % 2 === 0;
      for (let c = 1; c <= 9; c++) {
        const cell = row.getCell(c);
        cell.font = { name: 'Arial', size: 9, color: { argb: PALETTE.textMain } };
        cell.border = BORDER_THIN;
        if (!isEven) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.stripeBg } };
        }
        if ([1, 2, 5, 8, 9].includes(c)) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (c === 7) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        }
      }
      row.height = 20;
      currentRow++;
    });

    // Fila de TOTALES LABORATORIO
    const startRow = 5;
    const endRow = currentRow - 1;
    const totalRow = sheetLab.getRow(currentRow);

    sheetLab.mergeCells(`A${currentRow}:F${currentRow}`);
    const labelTotal = totalRow.getCell(1);
    labelTotal.value = 'TOTAL FACTURACIÓN LABORATORIO:';
    labelTotal.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFF' } };
    labelTotal.alignment = { vertical: 'middle', horizontal: 'right' };
    labelTotal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.titleBg } };

    const cellTotal = totalRow.getCell(7);
    cellTotal.value = endRow >= startRow ? { formula: `SUM(G${startRow}:G${endRow})` } : 0;
    cellTotal.numFmt = '"$"#,##0.00';
    cellTotal.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFF' } };
    cellTotal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.titleBg } };
    cellTotal.alignment = { vertical: 'middle', horizontal: 'right' };

    totalRow.getCell(8).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.titleBg } };
    totalRow.getCell(9).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.titleBg } };

    for (let c = 1; c <= 9; c++) {
      totalRow.getCell(c).border = BORDER_THIN;
    }
    totalRow.height = 24;
  }

  return await workbook.xlsx.writeBuffer();
};

/**
 * 📥 PLANTILLA EXCEL OFICIAL PARA IMPORTAR ÓRDENES
 */
exports.generarPlantillaOrdenesExcel = async () => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema Clínico LabSys';

  const sheet = workbook.addWorksheet('Plantilla Órdenes', {
    views: [{ showGridLines: true }]
  });

  sheet.mergeCells('A1:H1');
  const title = sheet.getCell('A1');
  title.value = 'PLANTILLA OFICIAL DE IMPORTACIÓN DE ÓRDENES Y SERVICIOS';
  title.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFF' } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.headerBg } };
  title.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 30;

  sheet.mergeCells('A2:H2');
  const instruc = sheet.getCell('A2');
  instruc.value = 'Llene los servicios u órdenes a partir de la fila 4. Los campos con (*) son obligatorios.';
  instruc.font = { name: 'Arial', size: 9, italic: true, color: { argb: '475569' } };
  instruc.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(2).height = 20;

  const columnas = [
    { header: 'Estudio / Servicio (*)', width: 32 },
    { header: 'Nombre del Paciente / Contacto', width: 28 },
    { header: 'Teléfono', width: 16 },
    { header: 'Email', width: 24 },
    { header: 'Cliente / Empresa (*)', width: 24 },
    { header: 'Médico Solicitante (*)', width: 24 },
    { header: 'Precio ($) (*)', width: 14 },
    { header: 'IVA (0, 7, 8 o 16)', width: 14 }
  ];

  const headerRow = sheet.getRow(3);
  columnas.forEach((col, idx) => {
    sheet.getColumn(idx + 1).width = col.width;
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = BORDER_THIN;
  });
  headerRow.height = 28;

  const ejemplos = [
    [
      'Consulta Medicina General',
      'Carlos Mendoza García',
      '5512345678',
      'carlos@empresa.com',
      'Transportes del Norte',
      'Dr. Roberto Morales',
      500,
      16
    ],
    [
      'Certificado Médico Laboral',
      'Público General',
      '8671122334',
      '',
      'Particular',
      'Dra. Sofía Herrera',
      350,
      8
    ],
    [
      'Biometría Hemática Completa',
      'Juan Carlos Pérez Rodríguez',
      '5511223344',
      'juan.perez@gmail.com',
      'Particular',
      'Dr. Roberto Morales',
      280,
      16
    ]
  ];

  ejemplos.forEach((fila, i) => {
    const row = sheet.getRow(i + 4);
    fila.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: 'Arial', size: 9, color: { argb: '334155' } };
      cell.border = BORDER_THIN;
      if (cIdx === 6) {
        cell.numFmt = '"$"#,##0.00';
      }
      if ([2, 6, 7].includes(cIdx)) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    });
    row.height = 20;
  });

  return await workbook.xlsx.writeBuffer();
};

/**
 * 📊 EXPORTAR MÉDICOS A EXCEL
 */
exports.generarExcelMedicos = async (medicos = []) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema Clínico LabSys';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Médicos y Especialistas', {
    views: [{ showGridLines: true }],
    properties: { defaultRowHeight: 22 }
  });

  // Título
  sheet.mergeCells('A1:J1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'DIRECTORIO DE MÉDICOS Y ESPECIALISTAS';
  titleCell.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E3A8A' } }; // Azul marino médico
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 34;

  // Subtítulo
  sheet.mergeCells('A2:J2');
  const subCell = sheet.getCell('A2');
  subCell.value = `Exportado el ${new Date().toLocaleDateString('es-MX')} • Total de Médicos: ${medicos.length}`;
  subCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: '475569' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(2).height = 20;

  const columnas = [
    { header: 'Nombre Completo', width: 28 },
    { header: 'Especialidad', width: 24 },
    { header: 'Cédula Profesional', width: 18 },
    { header: 'Teléfono', width: 16 },
    { header: 'Email', width: 26 },
    { header: 'Comisión (%)', width: 14 },
    { header: 'Consultorio / Ubicación', width: 26 },
    { header: 'RFC', width: 16 },
    { header: 'e.Firma SAT', width: 16 },
    { header: 'Estado', width: 14 }
  ];

  const headerRow = sheet.getRow(4);
  columnas.forEach((col, idx) => {
    sheet.getColumn(idx + 1).width = col.width;
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '2563EB' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = BORDER_THIN;
  });
  headerRow.height = 26;

  medicos.forEach((m, index) => {
    const row = sheet.getRow(index + 5);
    const nombreCompleto = `Dr(a). ${m.nombre || ''} ${m.apellidoPaterno || ''} ${m.apellidoMaterno || ''}`.trim();

    row.getCell(1).value = nombreCompleto;
    row.getCell(2).value = m.especialidad || 'Medicina General';
    row.getCell(3).value = m.cedulaProfesional || 'Sin Cédula';
    row.getCell(4).value = m.telefono || '';
    row.getCell(5).value = m.email || '';
    row.getCell(6).value = `${m.porcentajeComision || 0}%`;
    row.getCell(7).value = m.direccionConsultorio || m.calle || 'Principal';
    row.getCell(8).value = m.rfc || m.curp || '';
    row.getCell(9).value = m.eFirmaVinculada ? 'VINCULADA' : 'PENDIENTE';
    row.getCell(10).value = m.activo !== false ? 'ACTIVO' : 'INACTIVO';

    const isEven = index % 2 === 0;
    for (let c = 1; c <= 10; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Arial', size: 9, color: { argb: PALETTE.textMain } };
      cell.border = BORDER_THIN;
      if (!isEven) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.stripeBg } };
      }
      if ([3, 4, 6, 8, 9, 10].includes(c)) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    }
    row.height = 20;
  });

  return await workbook.xlsx.writeBuffer();
};

/**
 * 📥 PLANTILLA EXCEL OFICIAL PARA IMPORTAR MÉDICOS
 */
exports.generarPlantillaMedicosExcel = async () => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistema Clínico LabSys';

  const sheet = workbook.addWorksheet('Plantilla Médicos', {
    views: [{ showGridLines: true }]
  });

  sheet.mergeCells('A1:I1');
  const title = sheet.getCell('A1');
  title.value = 'PLANTILLA OFICIAL DE IMPORTACIÓN DE MÉDICOS Y ESPECIALISTAS';
  title.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FFFFFF' } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E3A8A' } };
  title.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(1).height = 30;

  sheet.mergeCells('A2:I2');
  const instruc = sheet.getCell('A2');
  instruc.value = 'Llene los médicos a partir de la fila 4. Los campos marcados con (*) son obligatorios.';
  instruc.font = { name: 'Arial', size: 9, italic: true, color: { argb: '475569' } };
  instruc.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(2).height = 20;

  const columnas = [
    { header: 'Nombre (*)', width: 22 },
    { header: 'Apellido Paterno (*)', width: 22 },
    { header: 'Apellido Materno', width: 22 },
    { header: 'Especialidad (*)', width: 26 },
    { header: 'Cédula Profesional', width: 20 },
    { header: 'Teléfono', width: 16 },
    { header: 'Email', width: 26 },
    { header: 'Comisión (%) (0-100)', width: 18 },
    { header: 'Consultorio / Dirección', width: 28 }
  ];

  const headerRow = sheet.getRow(3);
  columnas.forEach((col, idx) => {
    sheet.getColumn(idx + 1).width = col.width;
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = BORDER_THIN;
  });
  headerRow.height = 28;

  const ejemplos = [
    [
      'Roberto',
      'Morales',
      'Vázquez',
      'Medicina General',
      '78945612',
      '8671234567',
      'dr.morales@viasalud.com',
      10,
      'Consultorio 101'
    ],
    [
      'Sofía',
      'Herrera',
      'Gómez',
      'Cardiología',
      '45612378',
      '8679876543',
      'dra.herrera@viasalud.com',
      15,
      'Consultorio 204'
    ],
    [
      'Alejandro',
      'Torres',
      'Peña',
      'Pediatría',
      '12378945',
      '8675544332',
      'dr.torres@viasalud.com',
      0,
      'Consultorio 105'
    ]
  ];

  ejemplos.forEach((fila, i) => {
    const row = sheet.getRow(i + 4);
    fila.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: 'Arial', size: 9, color: { argb: '334155' } };
      cell.border = BORDER_THIN;
      if ([4, 5, 7].includes(cIdx)) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      }
    });
    row.height = 20;
  });

  return await workbook.xlsx.writeBuffer();
};
