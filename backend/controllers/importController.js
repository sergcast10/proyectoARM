const ExcelJS = require('exceljs');
const Cliente = require('../models/cliente');
const Paciente = require('../models/paciente');

/**
 * Helper to parse Excel file from buffer
 */
const parseExcel = async (buffer) => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const worksheet = workbook.worksheets[0];
    const data = [];
    
    // Get headers from first row
    const headers = [];
    worksheet.getRow(1).eachCell((cell, colNumber) => {
        headers[colNumber] = cell.value?.toString().trim().toLowerCase();
    });

    // Parse rows
    worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return; // Skip header
        const item = {};
        row.eachCell((cell, colNumber) => {
            const header = headers[colNumber];
            if (header) {
                // Handle complex cell values (like dates or hyperlinked text)
                let value = cell.value;
                if (value && typeof value === 'object') {
                    if (value.result) value = value.result;
                    else if (value.text) value = value.text;
                }
                item[header] = value;
            }
        });
        data.push(item);
    });
    
    return data;
};

exports.importClientes = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo' });
        }

        const data = await parseExcel(req.file.buffer);
        const results = { success: 0, errors: [] };

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            try {
                // Map fields (smart mapping)
                const clientData = {
                    nombre: row['nombre'],
                    email: row['email'] || row['correo'],
                    telefono: row['teléfono'] || row['telefono'],
                    calle: row['calle'],
                    codigoPostal: row['código postal'] || row['codigo postal'] || row['cp'] || row['codigopostal'],
                    rfc: (row['rfc'] || '').toUpperCase(),
                    regimenFiscal: row['régimen fiscal'] || row['regimen fiscal'] || row['regimenfiscal'] || '601',
                    usoCFDI: row['uso cfdi'] || row['usocfdi'] || 'G03',
                    metodoEnvio: row['método envío'] || row['metodo envio'] || row['metodoenvio'] || 'Digital',
                    tipoPago: row['tipo pago'] || row['tipopago'] || 'Contado',
                    ciudad: row['ciudad'],
                    pais: row['país'] || row['pais'] || 'México',
                    colonia: row['colonia'],
                    estado: row['estado']
                };

                // Basic validation
                if (!clientData.nombre || !clientData.rfc || !clientData.email) {
                    throw new Error('Faltan campos requeridos (Nombre, RFC, Email)');
                }

                await Cliente.create(clientData);
                results.success++;
            } catch (err) {
                results.errors.push({ row: i + 2, error: err.message });
            }
        }

        res.json({
            message: `Importación finalizada: ${results.success} éxitos, ${results.errors.length} errores`,
            results
        });
    } catch (err) {
        console.error('Error in importClientes:', err);
        res.status(500).json({ error: 'Error al procesar el archivo Excel' });
    }
};

exports.importPacientes = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo' });
        }

        const data = await parseExcel(req.file.buffer);
        const results = { success: 0, errors: [] };

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            try {
                // Map fields
                const pacienteData = {
                    nombre: row['nombre'],
                    apellido: row['apellido'],
                    genero: row['género'] || row['genero'],
                    fechaNacimiento: row['fecha nacimiento'] || row['fechanacimiento'],
                    telefono: row['teléfono'] || row['telefono'],
                    email: row['email'] || row['correo'],
                    padreTutor: row['padre/tutor'] || row['padre tutor'] || row['padretutor'],
                    direccion: row['dirección'] || row['direccion'],
                    comentarios: row['comentarios']
                };

                // Linking to client if provided
                const clienteNombre = row['cliente'];
                if (clienteNombre) {
                    const cliente = await Cliente.findOne({ nombre: new RegExp(`^${clienteNombre}$`, 'i') });
                    if (cliente) {
                        pacienteData.cliente = { id: cliente._id, nombre: cliente.nombre };
                    } else {
                        // Just set the name if client id not found
                        pacienteData.cliente = { nombre: clienteNombre };
                    }
                }

                // Normalization/Validation
                if (pacienteData.genero) {
                  if (pacienteData.genero.toLowerCase().startsWith('m')) pacienteData.genero = 'Masculino';
                  else if (pacienteData.genero.toLowerCase().startsWith('f')) pacienteData.genero = 'Femenino';
                  else pacienteData.genero = 'Otro';
                }

                if (!pacienteData.nombre || !pacienteData.apellido || !pacienteData.fechaNacimiento) {
                    throw new Error('Faltan campos requeridos (Nombre, Apellido, Fecha Nacimiento)');
                }

                await Paciente.create(pacienteData);
                results.success++;
            } catch (err) {
                results.errors.push({ row: i + 2, error: err.message });
            }
        }

        res.json({
            message: `Importación finalizada: ${results.success} éxitos, ${results.errors.length} errores`,
            results
        });
    } catch (err) {
        console.error('Error in importPacientes:', err);
        res.status(500).json({ error: 'Error al procesar el archivo Excel' });
    }
};

exports.validateColumns = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo' });
        }

        const { type } = req.body; // 'clientes' or 'pacientes'
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(req.file.buffer);
        const worksheet = workbook.worksheets[0];
        
        const headersFound = [];
        worksheet.getRow(1).eachCell((cell) => {
            headersFound.push(cell.value?.toString().trim().toLowerCase());
        });

        let required = [];
        if (type === 'clientes') {
            required = ['nombre', 'email', 'teléfono', 'rfc', 'código postal', 'calle'];
        } else {
            required = ['nombre', 'apellido', 'género', 'fecha nacimiento'];
        }

        const missing = required.filter(h => !headersFound.includes(h));
        const present = required.filter(h => headersFound.includes(h));

        res.json({
            isValid: missing.length === 0,
            missing,
            present,
            totalFound: headersFound.length
        });
    } catch (err) {
        console.error('Error in validateColumns:', err);
        res.status(500).json({ error: 'Error al validar el archivo' });
    }
};
