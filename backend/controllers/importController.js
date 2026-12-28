const ExcelJS = require('exceljs');
const Cliente = require('../models/cliente');
const Paciente = require('../models/paciente');
const Orden = require('../models/ordenes');
const Medico = require('../models/medico');
const logAction = require('../utils/logAction');

/**
 * Helper to parse Excel file from buffer
 */
const parseExcel = async (buffer) => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const worksheet = workbook.worksheets[0];
    const data = [];
    
    // Get headers from first row (or row 3 if title occupies rows 1-2)
    let headerRowIdx = 1;
    let headers = [];

    // Search header row in first 5 rows
    for (let r = 1; r <= 5; r++) {
        const row = worksheet.getRow(r);
        const cellValues = [];
        row.eachCell((cell) => {
            if (cell.value) cellValues.push(cell.value.toString().trim().toLowerCase());
        });

        if (cellValues.some(val => val.includes('nombre') || val.includes('estudio') || val.includes('rfc'))) {
            headerRowIdx = r;
            row.eachCell((cell, colNumber) => {
                let text = cell.value ? cell.value.toString().trim().toLowerCase() : '';
                // Remove asterisk or extra notes
                text = text.replace(/\s*\(\*\)/g, '').replace(/[\r\n]+/g, ' ').trim();
                headers[colNumber] = text;
            });
            break;
        }
    }

    if (headers.length === 0) {
        worksheet.getRow(1).eachCell((cell, colNumber) => {
            headers[colNumber] = cell.value?.toString().trim().toLowerCase();
        });
    }

    // Parse rows
    worksheet.eachRow((row, rowNumber) => {
        if (rowNumber <= headerRowIdx) return; // Skip headers & titles
        const item = {};
        let hasContent = false;

        row.eachCell((cell, colNumber) => {
            const header = headers[colNumber];
            if (header) {
                let value = cell.value;
                if (value && typeof value === 'object') {
                    if (value.result !== undefined) value = value.result;
                    else if (value.text !== undefined) value = value.text;
                }
                if (value !== null && value !== undefined && String(value).trim() !== '') {
                    hasContent = true;
                    item[header] = typeof value === 'string' ? value.trim() : value;
                }
            }
        });

        if (hasContent) {
            data.push({ ...item, _rowNumber: rowNumber });
        }
    });
    
    return data;
};

// 📥 IMPORTAR CLIENTES
exports.importClientes = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo Excel' });
        }

        const data = await parseExcel(req.file.buffer);
        const results = { success: 0, errors: [] };

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNum = row._rowNumber || i + 2;

            try {
                // Mapeo flexible
                const getField = (keys) => {
                    for (const k of keys) {
                        const found = Object.keys(row).find(header => header.includes(k));
                        if (found && row[found] !== undefined) return row[found];
                    }
                    return '';
                };

                const nombre = getField(['nombre / razón social', 'nombre', 'razon social']);
                const email = String(getField(['email', 'correo'])).toLowerCase().trim();
                const telefono = String(getField(['teléfono', 'telefono'])).replace(/\D/g, '').slice(0, 10);
                const rfc = String(getField(['rfc'])).toUpperCase().replace(/[^A-Z0-9&Ñ]/g, '');
                const codigoPostal = String(getField(['código postal', 'codigo postal', 'cp'])).trim();
                const calle = String(getField(['calle'])).trim();
                const colonia = String(getField(['colonia'])).trim();
                const ciudad = String(getField(['ciudad'])).trim();
                const regimenFiscal = String(getField(['régimen fiscal', 'regimen fiscal', 'regimen'])).trim() || '601';
                const usoCFDI = String(getField(['uso cfdi', 'usocfdi', 'uso'])).toUpperCase().trim() || 'G03';

                // Validaciones mínimas requeridas
                if (!nombre) throw new Error('El campo Nombre / Razón Social es requerido');
                if (!rfc) throw new Error('El RFC es requerido');
                if (!email || !email.includes('@')) throw new Error('Correo electrónico inválido o ausente');
                if (!telefono || telefono.length !== 10) throw new Error('El teléfono debe contener 10 dígitos numéricos');
                if (!codigoPostal) throw new Error('El Código Postal es obligatorio para CFDI 4.0');
                if (!calle) throw new Error('La calle es requerida');

                // Evitar duplicados por RFC en el mismo tenant
                const tenantId = req.user?.tenantId || null;
                const filtroDuplicado = { rfc };
                if (tenantId) filtroDuplicado.tenantId = tenantId;

                const existente = await Cliente.findOne(filtroDuplicado);
                if (existente) {
                    throw new Error(`El RFC ${rfc} ya está registrado para: ${existente.nombre}`);
                }

                const clientData = {
                    nombre,
                    email,
                    telefono,
                    rfc,
                    codigoPostal,
                    calle,
                    colonia,
                    ciudad,
                    regimenFiscal,
                    usoCFDI,
                    tipoPago: 'Contado',
                    metodoEnvio: 'correo',
                    activo: true
                };

                if (tenantId) clientData.tenantId = tenantId;

                await Cliente.create(clientData);
                results.success++;
            } catch (err) {
                results.errors.push({ row: rowNum, error: err.message });
            }
        }

        await logAction({
            userId: req.user?.id || null,
            nickname: req.user?.nickname || 'Sistema',
            action: `Importación Excel de Clientes: ${results.success} agregados, ${results.errors.length} errores`,
            req,
            io: req.app.get('io')
        });

        res.json({
            message: `Importación finalizada: ${results.success} cliente(s) importados con éxito.`,
            results
        });
    } catch (err) {
        console.error('Error in importClientes:', err);
        res.status(500).json({ error: 'Error al procesar el archivo Excel de clientes' });
    }
};

// 📥 IMPORTAR PACIENTES
exports.importPacientes = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo' });
        }

        const data = await parseExcel(req.file.buffer);
        const results = { success: 0, errors: [] };

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNum = row._rowNumber || i + 2;

            try {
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

                const clienteNombre = row['cliente'];
                if (clienteNombre) {
                    const cliente = await Cliente.findOne({ nombre: new RegExp(`^${clienteNombre}$`, 'i') });
                    if (cliente) {
                        pacienteData.cliente = { id: cliente._id, nombre: cliente.nombre };
                    } else {
                        pacienteData.cliente = { nombre: clienteNombre };
                    }
                }

                if (pacienteData.genero) {
                    if (pacienteData.genero.toLowerCase().startsWith('m')) pacienteData.genero = 'Masculino';
                    else if (pacienteData.genero.toLowerCase().startsWith('f')) pacienteData.genero = 'Femenino';
                    else pacienteData.genero = 'Otro';
                }

                if (!pacienteData.nombre || !pacienteData.apellido || !pacienteData.fechaNacimiento) {
                    throw new Error('Faltan campos requeridos (Nombre, Apellido, Fecha Nacimiento)');
                }

                if (req.user?.tenantId) pacienteData.tenantId = req.user.tenantId;

                await Paciente.create(pacienteData);
                results.success++;
            } catch (err) {
                results.errors.push({ row: rowNum, error: err.message });
            }
        }

        res.json({
            message: `Importación finalizada: ${results.success} paciente(s) guardados`,
            results
        });
    } catch (err) {
        console.error('Error in importPacientes:', err);
        res.status(500).json({ error: 'Error al procesar el archivo Excel' });
    }
};

// 📥 IMPORTAR ÓRDENES
exports.importOrdenes = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo' });
        }

        const data = await parseExcel(req.file.buffer);
        const results = { success: 0, duplicatesSkipped: 0, errors: [] };

        // Helper para extraer campos
        const getField = (row, keys) => {
            for (const k of keys) {
                const found = Object.keys(row).find(header => header.includes(k));
                if (found && row[found] !== undefined) return row[found];
            }
            return '';
        };

        // Procesar y agrupar filas consecutivas que tengan mismo paciente/cliente y médico
        const ordenesAgrupadas = [];
        let ordenActual = null;

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNum = row._rowNumber || i + 2;

            try {
                const servicio = String(getField(row, ['estudio', 'servicio', 'concepto'])).trim();
                const pacienteNombre = String(getField(row, ['nombre del paciente', 'paciente', 'contacto'])).trim();
                const telefono = String(getField(row, ['teléfono', 'telefono', 'celular'])).trim();
                const email = String(getField(row, ['email', 'correo'])).trim();
                const cliente = String(getField(row, ['cliente / empresa', 'cliente', 'empresa'])).trim() || 'Particular';
                const medico = String(getField(row, ['médico', 'medico', 'doctor'])).trim() || 'Dr. Solicitante';
                const precio = parseFloat(getField(row, ['precio', 'costo', 'importe'])) || 0;
                const ivaVal = parseInt(getField(row, ['iva']));
                const iva = [0, 7, 8, 16].includes(ivaVal) ? ivaVal : 16;
                const total = Math.round((precio * (1 + (iva / 100))) * 100) / 100;

                if (!servicio) throw new Error('El campo Servicio / Estudio está vacío');
                if (precio <= 0) throw new Error(`El precio (${precio}) debe ser un número positivo`);

                const nombreFinal = pacienteNombre || cliente || 'Público General';
                const conceptoItem = {
                    servicio,
                    cliente,
                    medico,
                    precio,
                    iva,
                    total
                };

                // Verificar si pertenece a la misma orden previa (mismo paciente y médico consecutivos)
                if (
                    ordenActual && 
                    ordenActual.pacienteNombre === nombreFinal && 
                    ordenActual.cliente === cliente &&
                    ordenActual.medico === medico
                ) {
                    ordenActual.grupoServicio.push(conceptoItem);
                    ordenActual.servicio = `${ordenActual.servicio} + ${servicio}`;
                } else {
                    if (ordenActual) ordenesAgrupadas.push(ordenActual);
                    ordenActual = {
                        rowNum,
                        servicio,
                        pacienteNombre: nombreFinal,
                        telefono,
                        email,
                        cliente,
                        medico,
                        grupoServicio: [conceptoItem]
                    };
                }
            } catch (err) {
                results.errors.push({ row: rowNum, error: err.message });
            }
        }
        if (ordenActual) ordenesAgrupadas.push(ordenActual);

        // Guardar cada orden agrupada en base de datos
        for (const ordenItem of ordenesAgrupadas) {
            try {
                // Vincular paciente existente si existe
                let pacienteObj = {
                    nombre: ordenItem.pacienteNombre,
                    telefono: ordenItem.telefono || '',
                    email: ordenItem.email || ''
                };

                const pacienteExistente = await Paciente.findOne({
                    $or: [
                        { nombre: new RegExp(`^${ordenItem.pacienteNombre}$`, 'i') },
                        ...(ordenItem.telefono ? [{ telefono: ordenItem.telefono }] : [])
                    ]
                });

                if (pacienteExistente) {
                    pacienteObj._id = pacienteExistente._id;
                    pacienteObj.nombre = `${pacienteExistente.nombre} ${pacienteExistente.apellido || ''}`.trim();
                    if (!pacienteObj.telefono) pacienteObj.telefono = pacienteExistente.telefono || '';
                }

                const totalOrden = ordenItem.grupoServicio.reduce((acc, s) => acc + Number(s.total || 0), 0);
                const esLab = ordenItem.servicio.toLowerCase().includes('lab') || 
                              ordenItem.servicio.toLowerCase().includes('sangre') || 
                              ordenItem.servicio.toLowerCase().includes('perfil') || 
                              ordenItem.servicio.toLowerCase().includes('biometria') || 
                              ordenItem.servicio.toLowerCase().includes('analisis');

                const nuevaOrdenData = {
                    tipo: esLab ? 'laboratorio' : 'servicio',
                    servicio: ordenItem.servicio,
                    paciente: pacienteObj,
                    cliente: ordenItem.cliente,
                    medico: ordenItem.medico,
                    total: totalOrden,
                    estado: 'pendiente',
                    grupoServicio: ordenItem.grupoServicio
                };

                if (req.user?.tenantId) nuevaOrdenData.tenantId = req.user.tenantId;

                const ordenCreada = await Orden.create(nuevaOrdenData);

                // Si es estudio de laboratorio, despachar a lista de trabajo de analizadores
                if (esLab) {
                    try {
                        const laboratorioDespachoService = require('../services/laboratorioDespachoService');
                        await laboratorioDespachoService.despacharOrdenAutomatica(ordenCreada, req.app.get('io'));
                    } catch (despachoErr) {
                        console.error('⚠️ Error no bloqueante en despacho automático:', despachoErr.message);
                    }
                }

                const io = req.app.get('io');
                if (io) io.emit('orden:creada', ordenCreada);

                results.success++;
            } catch (err) {
                results.errors.push({ row: ordenItem.rowNum, error: `Error guardando orden: ${err.message}` });
            }
        }

        await logAction({
            userId: req.user?.id || null,
            nickname: req.user?.nickname || 'Sistema',
            action: `Importación Excel de Órdenes: ${results.success} órdenes creadas, ${results.errors.length} errores`,
            req,
            io: req.app.get('io')
        });

        res.json({
            message: `Importación finalizada: ${results.success} orden(es) creadas con éxito.`,
            results
        });
    } catch (err) {
        console.error('Error in importOrdenes:', err);
        res.status(500).json({ error: 'Error al procesar el archivo Excel de órdenes' });
    }
};

// 📥 IMPORTAR MÉDICOS
exports.importMedicos = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo' });
        }

        const data = await parseExcel(req.file.buffer);
        const results = { success: 0, errors: [] };

        const getField = (row, keys) => {
            for (const k of keys) {
                const found = Object.keys(row).find(header => header.includes(k));
                if (found && row[found] !== undefined) return row[found];
            }
            return '';
        };

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNum = row._rowNumber || i + 2;

            try {
                const nombre = String(getField(row, ['nombre', 'nombres'])).trim();
                const apellidoPaterno = String(getField(row, ['apellido paterno', 'primer apellido', 'paterno'])).trim();
                const apellidoMaterno = String(getField(row, ['apellido materno', 'segundo apellido', 'materno'])).trim();
                const especialidad = String(getField(row, ['especialidad', 'area', 'profesion'])).trim();
                const cedulaProfesional = String(getField(row, ['cédula', 'cedula profesional', 'cedula'])).trim();
                const telefono = String(getField(row, ['teléfono', 'telefono', 'celular', 'movil'])).trim();
                const email = String(getField(row, ['email', 'correo'])).trim().toLowerCase();
                const porcentajeComision = parseFloat(getField(row, ['comisión', 'comision', 'porcentaje'])) || 0;
                const direccionConsultorio = String(getField(row, ['consultorio', 'dirección', 'direccion', 'ubicacion'])).trim();
                const rfc = String(getField(row, ['rfc'])).trim().toUpperCase();
                const curp = String(getField(row, ['curp'])).trim().toUpperCase();

                if (!nombre) throw new Error('El Nombre es obligatorio');
                if (!apellidoPaterno) throw new Error('El Apellido Paterno es obligatorio');
                if (!especialidad) throw new Error('La Especialidad es obligatoria');

                // Validar CURP solo si se provee con formato oficial
                let curpValido = null;
                if (curp && /^[A-Z]{4}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z\d]\d$/.test(curp)) {
                    curpValido = curp;
                }

                const medicoData = {
                    nombre,
                    apellidoPaterno,
                    apellidoMaterno: apellidoMaterno || '',
                    especialidad,
                    cedulaProfesional: cedulaProfesional || '',
                    telefono: telefono || '',
                    email: email || '',
                    porcentajeComision: Math.min(100, Math.max(0, porcentajeComision)),
                    direccionConsultorio: direccionConsultorio || '',
                    rfc: rfc || '',
                    activo: true
                };

                if (curpValido) medicoData.curp = curpValido;
                if (req.user?.tenantId) medicoData.tenantId = req.user.tenantId;

                // Evitar duplicados por cédula (si existe) o por nombre y apellido paterno
                let medicoExistente = null;
                if (cedulaProfesional) {
                    medicoExistente = await Medico.findOne({ cedulaProfesional });
                }
                if (!medicoExistente) {
                    medicoExistente = await Medico.findOne({
                        nombre: new RegExp(`^${nombre}$`, 'i'),
                        apellidoPaterno: new RegExp(`^${apellidoPaterno}$`, 'i'),
                        ...(apellidoMaterno ? { apellidoMaterno: new RegExp(`^${apellidoMaterno}$`, 'i') } : {})
                    });
                }

                if (medicoExistente) {
                    Object.assign(medicoExistente, medicoData);
                    medicoExistente.fechaActualizacion = new Date();
                    await medicoExistente.save();
                } else {
                    await Medico.create(medicoData);
                }

                results.success++;
            } catch (err) {
                results.errors.push({ row: rowNum, error: `Fila ${rowNum}: ${err.message}` });
            }
        }

        await logAction({
            userId: req.user?.id || null,
            nickname: req.user?.nickname || 'Sistema',
            action: `Importación Excel de Médicos: ${results.success} procesados, ${results.errors.length} errores`,
            req,
            io: req.app.get('io')
        });

        res.json({
            message: `Importación finalizada: ${results.success} médico(s) guardados con éxito.`,
            results
        });
    } catch (err) {
        console.error('Error in importMedicos:', err);
        res.status(500).json({ error: 'Error al procesar el archivo Excel de médicos' });
    }
};

// 🔍 VALIDAR COLUMNAS Y PREVISUALIZAR ANTES DE SUBIR
exports.validateColumns = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo' });
        }

        const { type } = req.body; // 'clientes', 'pacientes', 'ordenes', 'medicos'
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(req.file.buffer);
        const worksheet = workbook.worksheets[0];
        
        // Find header row in first 5 rows
        let headersFound = [];
        for (let r = 1; r <= 5; r++) {
            const row = worksheet.getRow(r);
            const foundInRow = [];
            row.eachCell((cell) => {
                if (cell.value) {
                    let text = cell.value.toString().trim().toLowerCase();
                    text = text.replace(/\s*\(\*\)/g, '').replace(/[\r\n]+/g, ' ').trim();
                    foundInRow.push(text);
                }
            });
            if (foundInRow.some(val => val.includes('nombre') || val.includes('estudio') || val.includes('rfc') || val.includes('servicio') || val.includes('especialidad'))) {
                headersFound = foundInRow;
                break;
            }
        }

        if (headersFound.length === 0) {
            worksheet.getRow(1).eachCell((cell) => {
                headersFound.push(cell.value?.toString().trim().toLowerCase());
            });
        }

        let required = [];
        if (type === 'clientes') {
            required = [
                { key: 'nombre', aliases: ['nombre', 'cliente', 'razon social', 'empresa'] },
                { key: 'email', aliases: ['email', 'correo'] },
                { key: 'teléfono', aliases: ['telefono', 'celular', 'movil'] },
                { key: 'rfc', aliases: ['rfc'] },
                { key: 'código postal', aliases: ['codigo postal', 'cp'] },
                { key: 'calle', aliases: ['calle', 'direccion'] }
            ];
        } else if (type === 'ordenes') {
            required = [
                { key: 'estudio / servicio', aliases: ['estudio', 'servicio', 'concepto'] },
                { key: 'médico solicitante', aliases: ['medico', 'doctor', 'medico solicitante'] },
                { key: 'precio', aliases: ['precio', 'costo', 'importe'] }
            ];
        } else if (type === 'medicos') {
            required = [
                { key: 'nombre', aliases: ['nombre', 'nombres'] },
                { key: 'apellido paterno', aliases: ['apellido paterno', 'primer apellido', 'paterno', 'apellido'] },
                { key: 'especialidad', aliases: ['especialidad', 'area', 'profesion'] }
            ];
        } else {
            required = [
                { key: 'nombre', aliases: ['nombre'] },
                { key: 'apellido', aliases: ['apellido'] },
                { key: 'género', aliases: ['genero', 'sexo'] },
                { key: 'fecha nacimiento', aliases: ['fecha nacimiento', 'nacimiento'] }
            ];
        }

        // Búsqueda inteligente de encabezados
        const missing = [];
        const present = [];

        required.forEach(item => {
            const match = headersFound.some(h => {
                const norm = h.replace(/[áàäâ]/g, 'a').replace(/[éèëê]/g, 'e').replace(/[íìïî]/g, 'i').replace(/[óòöô]/g, 'o').replace(/[úùüû]/g, 'u');
                return item.aliases.some(alias => norm.includes(alias));
            });
            if (match) present.push(item.key);
            else missing.push(item.key);
        });

        // 👁️ Extraer datos de previsualización (primeras 5 filas)
        let preview = [];
        let totalRows = 0;
        try {
            const data = await parseExcel(req.file.buffer);
            totalRows = data.length;

            const getField = (row, keys) => {
                for (const k of keys) {
                    const found = Object.keys(row).find(header => header.includes(k));
                    if (found && row[found] !== undefined) return row[found];
                }
                return '';
            };

            preview = data.slice(0, 5).map(row => {
                if (type === 'ordenes') {
                    const precio = parseFloat(getField(row, ['precio', 'costo', 'importe'])) || 0;
                    const ivaVal = parseInt(getField(row, ['iva']));
                    const iva = [0, 7, 8, 16].includes(ivaVal) ? ivaVal : 16;
                    return {
                        col1: String(getField(row, ['estudio', 'servicio', 'concepto']) || 'Sin servicio'),
                        col2: String(getField(row, ['nombre del paciente', 'paciente', 'contacto']) || getField(row, ['cliente / empresa', 'cliente']) || 'Público General'),
                        col3: String(getField(row, ['cliente / empresa', 'cliente', 'empresa']) || 'Particular'),
                        col4: String(getField(row, ['médico', 'medico', 'doctor']) || 'Dr. Solicitante'),
                        col5: `$${precio.toFixed(2)} (${iva}% IVA)`
                    };
                } else if (type === 'clientes') {
                    return {
                        col1: String(getField(row, ['nombre', 'cliente', 'empresa']) || 'Sin nombre'),
                        col2: String(getField(row, ['rfc']) || 'XAXX010101000'),
                        col3: String(getField(row, ['email', 'correo']) || 'Sin email'),
                        col4: String(getField(row, ['teléfono', 'telefono']) || 'Sin teléfono'),
                        col5: String(getField(row, ['calle', 'direccion']) || 'Sin dirección')
                    };
                } else if (type === 'medicos') {
                    const nombre = String(getField(row, ['nombre', 'nombres']) || 'Sin nombre');
                    const apellido = String(getField(row, ['apellido paterno', 'primer apellido', 'paterno']) || '');
                    const esp = String(getField(row, ['especialidad', 'area', 'profesion']) || 'Medicina General');
                    const ced = String(getField(row, ['cédula', 'cedula profesional', 'cedula']) || 'Sin cédula');
                    const tel = String(getField(row, ['teléfono', 'telefono', 'celular']) || 'Sin teléfono');
                    const email = String(getField(row, ['email', 'correo']) || 'Sin email');
                    return {
                        col1: `Dr(a). ${nombre} ${apellido}`.trim(),
                        col2: esp,
                        col3: ced,
                        col4: tel,
                        col5: email
                    };
                } else {
                    return {
                        col1: `${getField(row, ['nombre'])} ${getField(row, ['apellido'])}`.trim() || 'Sin nombre',
                        col2: String(getField(row, ['género', 'genero', 'sexo']) || 'No especificado'),
                        col3: String(getField(row, ['fecha nacimiento', 'nacimiento']) || 'N/A'),
                        col4: String(getField(row, ['teléfono', 'telefono']) || 'Sin teléfono'),
                        col5: String(getField(row, ['email', 'correo']) || 'Sin email')
                    };
                }
            });
        } catch (e) {
            console.warn('No se pudo generar previsualización de datos:', e.message);
        }

        res.json({
            isValid: missing.length === 0,
            missing,
            present,
            totalRows,
            preview,
            totalFound: headersFound.length
        });
    } catch (err) {
        console.error('Error in validateColumns:', err);
        res.status(500).json({ error: 'Error al validar el archivo' });
    }
};
