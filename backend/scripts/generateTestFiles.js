const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

async function generateSampleFiles() {
    const testDir = path.join(__dirname, 'test_files');
    if (!fs.existsSync(testDir)) fs.mkdirSync(testDir);

    // 1. Valid Clientes File
    const validWorkbook = new ExcelJS.Workbook();
    const sheet1 = validWorkbook.addWorksheet('Clientes');
    sheet1.addRow(['Nombre', 'Email', 'Teléfono', 'RFC', 'Código Postal', 'Calle']);
    sheet1.addRow(['Juan Perez', 'juan@example.com', '5551234567', 'PEJU800101XXX', '01000', 'Av. Siempre Viva 123']);
    sheet1.addRow(['Empresa Tech', 'contacto@tech.com', '5559876543', 'ETE101010YYY', '02000', 'Calle Falsa 456']);
    
    await validWorkbook.xlsx.writeFile(path.join(testDir, 'clientes_valido.xlsx'));

    // 2. Invalid Clientes File (Missing RFC)
    const invalidWorkbook = new ExcelJS.Workbook();
    const sheet2 = invalidWorkbook.addWorksheet('Clientes');
    sheet2.addRow(['Nombre', 'Email', 'Teléfono', 'Código Postal', 'Calle']); // RFC missing
    sheet2.addRow(['Error User', 'error@example.com', '123', '00000', 'No RFC Street']);
    
    await invalidWorkbook.xlsx.writeFile(path.join(testDir, 'clientes_invalido.xlsx'));

    console.log('✅ Archivos de prueba generados en: ' + testDir);
}

generateSampleFiles().catch(console.error);
