const Factura = require('../models/factura'); // Asegúrate de que la ruta sea correcta
const { facturaValidator } = require('../validators/facturaValidator'); // ✅
const path = require('path');
const {generarFacturaPDF} = require('../utils/generarFacturaPDF');
const {generarFacturaExcel} = require('../utils/generarFacturaExcel');
const enviarArchivoGenerado = require('../utils/enviarArchivoGenerado');

const mongoose = require('mongoose');
const PDFDocument = require('pdfkit');

  exports.listarFacturas = async(req, res) =>{
    try 
    {
      const facturas = await Factura.find();
      res.json(facturas);
    } catch (error)
    {
      res.status(500).json({ error: 'Error al listar facturas' });
    }
  }

  exports.crearFactura = async (req, res) => {
    try {
      const numeroGenerado = `${req.body.serie}-${req.body.folio}`;
      const existeFactura = await Factura.findOne({ numero: numeroGenerado });
 
          console.log('Payload recibido:', req.body);
          const { error } = facturaValidator.validate(req.body, { abortEarly: false });

      if (error) 
      {
        console.log('Errores de Joi:', error.details.map(e => `${e.path.join('.')} → ${e.message}`));
        return res.status(400).json({ errores: error.details });
      }


      // 2️⃣ Chequeo de duplicado en clienteNumero
      if (existeFactura) 
      {
        return res.status(400).json({ error: 'Ya existe una factura con ese número' });
      }


      // 3️⃣ Crear instancia del modelo
      const nuevaFactura = new Factura(req.body);
      nuevaFactura.numero = numeroGenerado;

      // 4️⃣ Generar PDF y Excel
      const [pdfBuffer, excelBuffer] = await Promise.all([
        generarFacturaPDF(nuevaFactura), // no rompe si no envías servicio
        generarFacturaExcel(nuevaFactura)
      ]);

      nuevaFactura.pdf = { data: pdfBuffer, contentType: 'application/pdf' };
      nuevaFactura.excel = { data: excelBuffer, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
      // 5️⃣ Guardar en MongoDB
      await nuevaFactura.save();

      res.status(201).json({ message: 'Factura creada exitosamente' });
    } catch (error) {
      console.error('Error al guardar factura:', error.message || error);
      res.status(500).json({ error: 'Error al generar factura' });
    }
};


// Subir archivo
exports.subirArchivo = async (req, res) => {
  const archivo = req.file;

  console.log('Archivo recibido:', archivo.originalname);
  console.log('Buffer:', archivo.buffer); // si usas memoryStorage

  // Guardar en MongoDB
  const nuevaFactura = new Factura({
    numero: 'F-001',
    cliente: 'Juan',
    monto: 500,
    archivo: {
      data: archivo.buffer,
      contentType: archivo.mimetype
    }
  });

  await nuevaFactura.save();
  res.status(201).json({ message: 'Factura con archivo guardada' });
};

// Vista previa de la factura en PDF o excel
exports.vistaPreviaArchivo = async (req, res) => {
  try 
  {
    const { id } = req.params;
    const { tipo = 'pdf' } = req.query;

    const factura = await Factura.findById(id);
    if (!factura) {
      return res.status(404).json({ error: 'Factura no encontrada' });
    }

    let archivo;
    let nombreArchivo;
    if (tipo === 'pdf') {
      archivo = factura.pdf;
      nombreArchivo = 'factura.pdf';
    } else if (tipo === 'excel') {
      archivo = factura.excel;
      nombreArchivo = 'factura.xlsx';
    } else {
      return res.status(400).json({ error: 'Tipo de archivo no soportado' });
    }

    if (!archivo?.data) {
      return res.status(404).json({ error: `Archivo ${tipo.toUpperCase()} no disponible para esta factura` });
    }

    res.set({
      'Content-Type': archivo.contentType,
      'Content-Disposition': `inline; filename=${nombreArchivo}`,
    });

    res.send(Buffer.from(archivo.data));
  } 
  catch (error) 
  {
    console.error('Error en vista previa:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

//  Generar PDF de la factura


exports.descargarPDF = async (req, res) => {
  try {
    const factura = await Factura.findById(req.params.id);
    if (!factura || !factura.pdf?.data) {
      return res.status(404).json({ error: 'PDF no disponible' });
    }

    res.set({
      'Content-Type': factura.pdf.contentType,
      'Content-Disposition': 'inline; filename=factura.pdf'
    });

    res.send(factura.pdf.data);
  } 
  catch (error) 
  {
    console.error('Error al generar factura:', error); // 👈 imprime stack completo
    res.status(500).json({ error: 'Error al generar factura' });
  }
  
};

 exports.descargarExcel = async (req, res) => {
  try {
    const factura = await Factura.findById(req.params.id);
    if (!factura) return res.status(404).json({ error: 'Factura no encontrada' });

    const filePath = path.join(__dirname, `../excels/factura-${factura._id}.xlsx`);
    await enviarArchivoGenerado({
      generator: generarFacturaExcel,
      data: factura,
      filePath,
      res,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      download: true
    });
  } catch (error) {
    console.error('Error al descargar Excel:', error);
    res.status(500).json({ error: 'Error al descargar Excel' });
  }
};


  exports.actualizarFactura = async(req, res) =>{
    try 
    {
      const facturaActualizada = await Factura.findByIdAndUpdate(req.params.id, req.body, { new: true });
      res.json(facturaActualizada);
    } 
    catch (error) 
    {
      res.status(400).json({ error: 'Error al actualizar factura' });
    }
  }

  exports.eliminarFactura = async(req, res) =>{
    try 
    {
      const factura = await Factura.findByIdAndDelete(req.params.id);
      if (!factura) 
        {
        return res.status(404).json({ error: 'Factura no encontrada' });
      }
      res.status(204).send();
    } 
    catch (error) 
    {
      res.status(400).json({ error: 'Error al eliminar factura' });
    }
  }