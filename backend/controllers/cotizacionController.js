// backend/controllers/cotizacionController.js
const Cotizacion = require('../models/cotizaciones'); // ruta correcta
const Cliente = require('../models/cliente');
const Paciente = require('../models/paciente');
const Medico = require('../models/medico');
const PDFDocument = require('pdfkit');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const cotizacioValidator = require('../validators/cotizacionValidator');
const Configuracion = require('../models/configuracion');

const generarCotizacionPDF = async (cotizacion, serviciosMapeados = {}, modoCaptura = 'cantidad') => {
  const config = await Configuracion.findOne() || {};
  return new Promise((resolve) => {
    const doc = new PDFDocument({ margin: 40 });
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));

    // ============================
    // ENCABEZADO CON LOGO Y TEXTO
    // ============================
    const headerHeight = 80;
    const headerY = 40;
    doc.rect(40, headerY, doc.page.width - 80, headerHeight).fill('#004080');

    // Logo dinámico
    if (config.logo?.data) {
      const logoSize = 60;
      const logoY = headerY + (headerHeight - logoSize) / 2;
      try {
        doc.image(config.logo.data, 50, logoY, { width: logoSize, height: logoSize });
      } catch (e) {}
    }

    const textX = 120;
    const textWidth = doc.page.width - textX - 60;
    doc.fillColor('white').fontSize(14).font('Helvetica-Bold')
       .text(config.nombreClinica || 'VIA SALUD CENTRO MÉDICO', textX, headerY + 20, {
         width: textWidth,
         align: 'left'
       });
    doc.fontSize(10).font('Helvetica').text(config.direccion || '', textX, headerY + 40, {
      width: textWidth,
      align: 'left'
    });
    doc.fillColor('black');
    doc.moveDown(6);

    // ============================
    // DATOS GENERALES
    // ============================
    const usableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const startX = doc.page.margins.left;

    doc.fontSize(11);
    doc.text(`Fecha de Cotización: ${formatDate(cotizacion.fechaCotizacion)}`, startX, doc.y, {
      width: usableWidth,
      align: 'left'
    });
    doc.text(`Cliente: ${cotizacion.cliente || cotizacion.clientes?.[0] || 'N/A'}`, startX, doc.y, {
      width: usableWidth,
      align: 'left'
    });
    if (cotizacion.medio) {
      doc.text(`Medio: ${cotizacion.medio}`, startX, doc.y, { width: usableWidth, align: 'left' });
    }
    if (cotizacion.usuario) {
      doc.text(`Usuario: ${cotizacion.usuario}`, startX, doc.y, { width: usableWidth, align: 'left' });
    }
    doc.moveDown();

    // ============================
    // VARIABLES COMUNES
    // ============================
    let totalGeneral = 0;
    let y = doc.y;

    // ============================
    // LÓGICA PARA AMBOS MODOS
    // ============================
    if (modoCaptura === 'paciente') {
      // ============================
      // MODO PACIENTE (AGRUPADO CON RECUADROS - TABLA EXPANDIDA)
      // ============================
      const productosAgrupados = {};
      
      if (Array.isArray(cotizacion.productos)) {
        cotizacion.productos.forEach((producto) => {
          const paciente = producto.paciente || 'Sin nombre';
          if (!productosAgrupados[paciente]) {
            productosAgrupados[paciente] = {
              fecha: producto.fecha || cotizacion.fechaCotizacion,
              servicios: [],
              totalPaciente: 0
            };
          }
          
          const nombreServicio = producto.servicio || serviciosMapeados[producto.servicio_id] || 'Servicio desconocido';
          const precioUnitario = Number(producto.precioUnitario || 0);
          const cantidad = Number(producto.cantidad || 1);
          const total = Number(producto.total || precioUnitario * cantidad);
          
          productosAgrupados[paciente].servicios.push({
            nombre: nombreServicio,
            precioUnitario: precioUnitario,
            cantidad: cantidad,
            total: total
          });
          
          productosAgrupados[paciente].totalPaciente += total;
        });
      }

      // CONFIGURACIÓN DE COLUMNAS EXPANDIDAS - MODO PACIENTE
      // Usar todo el ancho disponible menos márgenes
      const tableMargin = 10; // Margen interno de la tabla
      const tableStartX = doc.page.margins.left + tableMargin;
      const tableEndX = doc.page.width - doc.page.margins.right - tableMargin;
      const tableWidth = tableEndX - tableStartX;
      
      // Distribuir el ancho entre las columnas
      const colWidthPaciente = tableWidth * 0.35; // 35% para paciente
      const colWidthServicio = tableWidth * 0.45; // 45% para estudios
      const colWidthPrecio = tableWidth * 0.20;   // 20% para costo
      
      const colPacienteX = tableStartX;
      const colServicioX = colPacienteX + colWidthPaciente;
      const colPrecioX = colServicioX + colWidthServicio;
      
      const rowHeight = 20;
      const paddingRecuadro = 5;

      // ENCABEZADO DE LA TABLA - MODO PACIENTE
      doc.fontSize(11).font('Helvetica-Bold');
      doc.text('PACIENTE', colPacienteX, y, { width: colWidthPaciente, align: 'left' });
      doc.text('ESTUDIOS', colServicioX, y, { width: colWidthServicio, align: 'left' });
      doc.text('COSTO', colPrecioX, y, { width: colWidthPrecio, align: 'right' });

      y += rowHeight - 10;
      // LÍNEA DEL ENCABEZADO - EXPANDIDA
      doc.moveTo(tableStartX, y).lineTo(tableEndX, y).stroke();
      y += 10;

      // CUERPO DE LA TABLA - AGRUPADO POR PACIENTE CON RECUADROS
      doc.font('Helvetica');

      Object.keys(productosAgrupados).forEach((paciente, indexPaciente) => {
        const grupo = productosAgrupados[paciente];
        const servicios = grupo.servicios;
        
        // CALCULAR ALTURA DEL RECUADRO (incluyendo padding)
        const alturaRecuadro = (servicios.length * rowHeight) + (paddingRecuadro * 2);
        const startY = y - paddingRecuadro;
        
        // CALCULAR ANCHO TOTAL DEL RECUADRO (expandido)
        const anchoTotalRecuadro = tableWidth + (tableMargin * 2);
        
        // DIBUJAR RECUADRO PARA EL PACIENTE (PRIMERO EL FONDO)
        if (indexPaciente % 2 === 0) {
          doc.rect(tableStartX - tableMargin, startY, anchoTotalRecuadro, alturaRecuadro)
             .fill('#f8f9fa');
          doc.fillColor('black');
        }
        
        // LUEGO EL BORDE
        doc.rect(tableStartX - tableMargin, startY, anchoTotalRecuadro, alturaRecuadro)
           .stroke('#004080');

        // VARIABLE TEMPORAL PARA LA POSICIÓN Y DENTRO DEL GRUPO
        let yTemp = y;

        // ITERAR SOBRE TODOS LOS SERVICIOS DEL PACIENTE
        servicios.forEach((servicio, indexServicio) => {
          // PACIENTE (solo en el primer servicio y en negrita)
          if (indexServicio === 0) {
            doc.font('Helvetica-Bold')
               .text(paciente, colPacienteX, yTemp, { 
                 width: colWidthPaciente, 
                 align: 'left' 
               })
               .font('Helvetica');
          } else {
            doc.text('', colPacienteX, yTemp, { width: colWidthPaciente, align: 'left' });
          }

          // SERVICIO
          doc.text(servicio.nombre, colServicioX, yTemp, { 
            width: colWidthServicio, 
            align: 'left' 
          });

          // COSTO (ALINEADO A LA DERECHA)
          doc.text(`$${servicio.total.toFixed(2)}`, colPrecioX, yTemp, { 
            width: colWidthPrecio, 
            align: 'right' 
          });

          totalGeneral += servicio.total;
          yTemp += rowHeight;
        });

        // ACTUALIZAR LA POSICIÓN Y PRINCIPAL
        y = yTemp;
        
        // ESPACIO ENTRE GRUPOS DE PACIENTES
        y += 10;
      });

      doc.y = y + 5;

    } else {
      // ============================
      // MODO CANTIDAD (TABLA TRADICIONAL EXPANDIDA)
      // ============================
      const mostrarColumnaCantidad = cotizacion.productos?.some(p => Number(p.cantidad || 0) > 0);

      // CONFIGURACIÓN DE COLUMNAS EXPANDIDAS - MODO CANTIDAD
      const tableMargin = 10;
      const tableStartX = doc.page.margins.left + tableMargin;
      const tableEndX = doc.page.width - doc.page.margins.right - tableMargin;
      const tableWidth = tableEndX - tableStartX;
      
      // Distribuir el ancho según las columnas visibles
      let colWidthServicio, colWidthCantidad, colWidthPrecio, colWidthTotal;
      
      if (mostrarColumnaCantidad) {
        // Con columna cantidad
        colWidthServicio = tableWidth * 0.40; // 40%
        colWidthCantidad = tableWidth * 0.15; // 15%
        colWidthPrecio = tableWidth * 0.20;   // 20%
        colWidthTotal = tableWidth * 0.25;    // 25%
      } else {
        // Sin columna cantidad
        colWidthServicio = tableWidth * 0.55; // 55%
        colWidthPrecio = tableWidth * 0.20;   // 20%
        colWidthTotal = tableWidth * 0.25;    // 25%
      }
      
      const colServicioX = tableStartX;
      const colCantidadX = colServicioX + colWidthServicio;
      const colPrecioX = mostrarColumnaCantidad ? colCantidadX + colWidthCantidad : colServicioX + colWidthServicio;
      const colTotalX = colPrecioX + colWidthPrecio;
      
      const rowHeight = 20;

      // ENCABEZADO DE LA TABLA - MODO CANTIDAD
      doc.fontSize(11).font('Helvetica-Bold');
      doc.text('Servicio', colServicioX, y, { width: colWidthServicio, align: 'left' });
      
      if (mostrarColumnaCantidad) {
        doc.text('CANTIDAD', colCantidadX, y, { 
          width: colWidthCantidad, 
          align: 'center' 
        });
      }
      
      doc.text('Precio Unitario', colPrecioX, y, { width: colWidthPrecio, align: 'center' });
      doc.text('Total', colTotalX, y, { width: colWidthTotal, align: 'center' });

      y += rowHeight - 10;
      doc.moveTo(tableStartX, y).lineTo(tableEndX, y).stroke();
      y += 10;

      // CUERPO DE LA TABLA - MODO CANTIDAD
      doc.font('Helvetica');

      if (Array.isArray(cotizacion.productos)) {
        cotizacion.productos.forEach((p, index) => {
          const nombreServicio = p.servicio || serviciosMapeados[p.servicio_id] || 'Servicio desconocido';
          const cantidad = Number(p.cantidad || 1);
          const precioUnitario = Number(p.precioUnitario || 0);
          const total = Number(p.total || precioUnitario * cantidad);

          // Fondo alternado para filas
          if (index % 2 === 0) {
            doc.rect(tableStartX, y - 2, tableWidth, rowHeight)
               .fill('#f5f5f5');
            doc.fillColor('black');
          }

          // Servicio
          doc.text(nombreServicio, colServicioX, y, { 
            width: colWidthServicio, 
            align: 'left' 
          });

          // Columna cantidad
          if (mostrarColumnaCantidad) {
            doc.text(String(cantidad), colCantidadX, y, { 
              width: colWidthCantidad, 
              align: 'right' 
            });
          }

          // Precio y Total
          doc.text(`$${precioUnitario.toFixed(2)}`, colPrecioX, y, { 
            width: colWidthPrecio, 
            align: 'right' 
          });
          doc.text(`$${total.toFixed(2)}`, colTotalX, y, { 
            width: colWidthTotal, 
            align: 'right' 
          });

          y += rowHeight;
          totalGeneral += total;
        });
      }

      doc.y = y + 15;
    }

    // ============================
    // TOTALES (ALINEADOS A LA DERECHA)
    // ============================
    const subtotales = Number(cotizacion.subtotales || totalGeneral);
    const descuento = Number(cotizacion.descuento || 0);
    const iva = Number(cotizacion.iva || 0);
    const total = Number(cotizacion.total || totalGeneral);

    doc.fontSize(11).font('Helvetica');
    doc.text(`Subtotal: $${subtotales.toFixed(2)}`, { align: 'right' });
    if (descuento > 0) {
      doc.text(`Descuento: $${descuento.toFixed(2)}`, { align: 'right' });
    }
    doc.text(`IVA (16%): $${iva.toFixed(2)}`, { align: 'right' });
    doc.fontSize(14).font('Helvetica-Bold')
       .text(`Total: $${total.toFixed(2)}`, { align: 'right' });

    // ============================
    // BLOQUE DE FIRMA ANCLADO AL PIE
    // ============================
    const firmaPath = path.join(__dirname, '..', 'images', 'firma.png');
    if (fs.existsSync(firmaPath)) {
      const imageWidth = 340;
      const pageWidth = doc.page.width;
      const usableWidthFirma = pageWidth - doc.page.margins.left - doc.page.margins.right;
      const x = (usableWidthFirma - imageWidth) / 2 + doc.page.margins.left;
      const firmaY = doc.page.height - doc.page.margins.bottom - 160;

      doc.image(firmaPath, x, firmaY, { width: imageWidth });

      doc.fontSize(14).font('Helvetica-Bold');
      doc.text('_______________________________', x, firmaY - 55, { width: imageWidth, align: 'center' });
      doc.text(`${cotizacion.cliente}`, x, firmaY - 40, { width: imageWidth, align: 'center' });
      doc.text('SOCIO COMERCIAL', x, firmaY - 25, { width: imageWidth, align: 'center' });
    }

    doc.end();
  });
};

// Función auxiliar para formatear fechas
function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

const generarTextoTicket = (cotizacion) => {
  let texto = '';
  texto += `🧾 Cotización de Servicios Médicos\n\n`;

  const fechaCotizacion = formatDate(cotizacion.fechaCotizacion);
  const fechaVencimiento = formatDate(cotizacion.fechaVencimiento);
  const fechaPaciente = formatDate(cotizacion.fechaPaciente);

  texto += `Fecha de Cotización: ${fechaCotizacion}\n`;
  texto += `Fecha de Vencimiento: ${fechaVencimiento}\n`;
  texto += `Fecha del Paciente: ${fechaPaciente}\n\n`;

  texto += `Cliente: ${cotizacion.cliente || 'N/A'}\n`;
  texto += `Paciente: ${cotizacion.paciente || 'N/A'}\n`;
  texto += `Médico: ${cotizacion.medico || 'N/A'}\n\n`;

  texto += `Servicios:\n`;

  if (Array.isArray(cotizacion.productos)) {
    cotizacion.productos.forEach((p, i) => {
      const servicio = p.servicio || 'Servicio desconocido';
      const precioUnitario = Number(p.precioUnitario || 0);
      const total = Number(p.total || 0);
      texto += `  ${i + 1}. ${servicio} - $${precioUnitario.toFixed(2)} → $${total.toFixed(2)}\n`;
    });
  }

  const subtotales = Number(cotizacion.subtotales || 0);
  const iva = Number(cotizacion.iva || 0);
  const total = Number(cotizacion.total || 0);

  texto += `\nSubtotal: $${subtotales.toFixed(2)}\n`;
  texto += `IVA: $${iva.toFixed(2)}\n`;
  texto += `Total: $${total.toFixed(2)}\n`;
  texto += `\nGracias por confiar en Vía Salud.`;

  return texto;
};

exports.listarPacientesPorCliente = async (req, res) => {
  const { clienteId } = req.params; // Viene como el único parámetro de la ruta :clienteId

  let filtro = null;

  if (clienteId && mongoose.Types.ObjectId.isValid(clienteId)) {
    filtro = { 'cliente.id': clienteId };
  } else if (clienteId) {
    // Si no es un ID válido, asumimos que es el nombre del cliente
    filtro = { 'cliente.nombre': clienteId };
  } else {
    return res.status(400).json({ error: 'Debe proporcionar un cliente (ID o nombre)' });
  }

  try {
    const pacientes = await Paciente.find(filtro);
    res.json(pacientes);
  } catch (error) {
    console.error('Error al listar pacientes por cliente:', error);
    res.status(500).json({ error: 'Error al obtener pacientes' });
  }
};

exports.listarServiciosPorClienteMedico = async (req, res) => {
  const { clienteId, medicoId } = req.params;

  if (!clienteId || !mongoose.Types.ObjectId.isValid(clienteId)) {
    return res.status(400).json({ error: 'Debe proporcionar un cliente válido (ID)' });
  }

  try {
    // Construir filtro
    const filtro = { 'cliente.id': clienteId };
    if (medicoId && mongoose.Types.ObjectId.isValid(medicoId)) {
      filtro['medico.id'] = medicoId;
    }

    // Buscar órdenes que correspondan al cliente y médico
    const ordenes = await Orden.find(filtro).populate('servicios');

    // Mapear servicios con su precio + IVA
    const serviciosConIVA = ordenes.flatMap(orden =>
      orden.servicios.map(servicio => ({
        id: servicio._id,
        nombre: servicio.nombre,
        precioBase: servicio.precio,
        iva: orden.iva || 0,
        precioConIVA: servicio.precio + (servicio.precio * (orden.iva || 0))
      }))
    );

    res.json(serviciosConIVA);
  } catch (error) {
    console.error('Error al listar servicios por cliente y médico:', error);
    res.status(500).json({ error: 'Error al obtener servicios' });
  }
};


// 📋 Listar cotizaciones
exports.listarCotizaciones = async (req, res) => {
  try {
    const cotizaciones = await Cotizacion.find();
    res.json(cotizaciones);
  } catch (error) {
    res.status(500).json({ error: 'Error al listar cotizaciones' });
  }
};

// 👁️ Vista previa del PDF
exports.vistaPreviaPDF = async (req, res) => {
  try {
    const cotizacion = await Cotizacion.findById(req.params.id);
    if (!cotizacion || !cotizacion.pdf?.data) {
      return res.status(404).json({ error: 'PDF no disponible' });
    }

    res.set({
      'Content-Type': cotizacion.pdf.contentType,
      'Content-Disposition': 'inline; filename=cotizacion.pdf'
    });

    res.send(cotizacion.pdf.data);
  } catch (error) {
    console.error('Error en vista previa:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// 📥 Descargar PDF
exports.descargarPDF = async (req, res) => {
  try {
    const cotizacion = await Cotizacion.findById(req.params.id);
    if (!cotizacion || !cotizacion.pdf?.data) {
      return res.status(404).json({ error: 'PDF no disponible' });
    }

    res.set({
      'Content-Type': cotizacion.pdf.contentType,
      'Content-Disposition': 'attachment; filename=cotizacion.pdf'
    });

    res.send(cotizacion.pdf.data);
  } catch (error) {
    console.error('Error al descargar PDF:', error);
    res.status(500).json({ error: 'Error al descargar PDF' });
  }
};

// ✏️ Actualizar cotización - VERSIÓN CORREGIDA
exports.actualizarCotizacion = async (req, res) => {
  try {
    const { error } = cotizacioValidator.cotizacionSchemaJoi.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    // MEJOR MANEJO DE modoCaptura
    let { modoCaptura } = req.body;
    
    // Si modoCaptura es undefined, intenta determinarlo automáticamente
    if (!modoCaptura) {
      // Verifica si hay datos de pacientes en los productos
      const tienePacientes = req.body.productos?.some(p => p.paciente && p.paciente.trim() !== '');
      modoCaptura = tienePacientes ? 'paciente' : 'cantidad';
      console.log('Tipo de columna determinado automáticamente:', modoCaptura);
    } else {
      console.log('Tipo de columna recibido en actualizar:', modoCaptura);
    }

    // 1. BUSCAR LA COTIZACIÓN EXISTENTE
    const cotizacionExistente = await Cotizacion.findById(req.params.id);
    if (!cotizacionExistente) {
      return res.status(404).json({ error: 'Cotización no encontrada' });
    }

    // 2. COMBINAR DATOS EXISTENTES CON LOS NUEVOS
    const datosActualizados = {
      ...cotizacionExistente.toObject(),
      ...req.body,
      fechaActualizacion: new Date(),
      // Guardar modoCaptura para futuras referencias
      modoCaptura: modoCaptura
    };

    // 3. GENERAR NUEVO PDF CON LOS DATOS ACTUALIZADOS
    const pdfBuffer = await generarCotizacionPDF(datosActualizados, {}, modoCaptura);
    const ticketTexto = generarTextoTicket(datosActualizados, modoCaptura);

    // 4. ACTUALIZAR EN LA BASE DE DATOS
    const cotizacionActualizada = await Cotizacion.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
        pdf: { 
          data: pdfBuffer, 
          contentType: 'application/pdf' 
        },
        ticket: ticketTexto,
        fechaActualizacion: new Date(),
        modoCaptura: modoCaptura // Guardar en la BD
      },
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Cotización actualizada exitosamente',
      cotizacion: cotizacionActualizada,
      modoCapturaUsado: modoCaptura
    });

  } catch (error) {
    console.error('Error al actualizar cotización:', error);
    res.status(400).json({ error: 'Error al actualizar cotización: ' + error.message });
  }
};

// 🗑️ Eliminar cotización
exports.eliminarCotizacion = async (req, res) => {
  try 
  {
    const cotizacion = await Cotizacion.findByIdAndDelete(req.params.id);
    if (!cotizacion) 
    {
      return res.status(404).json({ error: 'Cotización no encontrada' });
    }
    res.status(204).send();
  } catch (error) 
  {
    res.status(400).json({ error: 'Error al eliminar cotización' });
  }
};

// 📄 Crear cotización con PDF y ticket
exports.crearCotizacion = async (req, res) => {
  try 
  {
    const { error } = cotizacioValidator.cotizacionSchemaJoi.validate(req.body);
    if (error) 
    {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { modoCaptura } = req.body; // 👈 radiobutton
    console.log('Tipo de columna recibido en crear:', modoCaptura);

    const nuevaCotizacion = new Cotizacion(req.body);

    // Generar PDF con columna dinámica
    const pdfBuffer = await generarCotizacionPDF(nuevaCotizacion, {}, modoCaptura || 'cantidad');
    nuevaCotizacion.pdf = { data: pdfBuffer, contentType: 'application/pdf' };

    nuevaCotizacion.ticket = generarTextoTicket(nuevaCotizacion);

    await nuevaCotizacion.save();
    res.status(201).json({ message: 'Cotización creada exitosamente' });
  } 
  catch (error) 
  {
    console.error('Error al guardar cotización:', error);
    res.status(500).json({ error: 'Error al generar cotización' });
  }
};

 