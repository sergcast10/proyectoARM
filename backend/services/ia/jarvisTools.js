const { SchemaType } = require("@google/generative-ai");
const Farmaco = require('../../models/Farmaco');
const Cita = require('../../models/citas');
const Paciente = require('../../models/paciente');
const Medico = require('../../models/medico');
const Receta = require('../../models/receta');
const ReporteLaboratorio = require('../../models/ReporteLaboratorio');
const whatsappService = require('../whatsappService');

/**
 * 🛠️ Catálogo de Declaraciones de Herramientas para Gemini Function Calling
 */
const declaraciones = [
  {
    name: "consultarStockFarmacia",
    description: "Consulta el inventario y disponibilidad de medicamentos en farmacia por nombre o principio activo.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        medicamento: {
          type: SchemaType.STRING,
          description: "Nombre comercial o genérico del medicamento (ej: Paracetamol, Amoxicilina, Omeprazol)"
        }
      },
      required: ["medicamento"]
    }
  },
  {
    name: "agendarCitaMedica",
    description: "Agenda una cita médica para un paciente con un médico en una fecha y hora específicas.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        pacienteNombre: {
          type: SchemaType.STRING,
          description: "Nombre o apellidos del paciente (ej: Carlos Gómez, María)"
        },
        medicoNombre: {
          type: SchemaType.STRING,
          description: "Nombre del médico tratante (ej: Dr. Ramírez, Dra. Pérez)"
        },
        fecha: {
          type: SchemaType.STRING,
          description: "Fecha de la cita en formato YYYY-MM-DD (ej: 2026-08-25) o 'mañana', 'hoy'"
        },
        hora: {
          type: SchemaType.STRING,
          description: "Hora de la cita en formato HH:mm (ej: 10:00, 16:30)"
        },
        motivo: {
          type: SchemaType.STRING,
          description: "Motivo o razón de la consulta médica"
        }
      },
      required: ["pacienteNombre", "fecha", "hora"]
    }
  },
  {
    name: "consultarCitas",
    description: "Consulta y lista las citas médicas programadas para un día, un médico o un paciente.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        fecha: {
          type: SchemaType.STRING,
          description: "Fecha a consultar (YYYY-MM-DD, 'hoy', 'mañana') o dejar vacío para próximas citas."
        },
        medicoNombre: {
          type: SchemaType.STRING,
          description: "Filtrar por nombre del médico"
        },
        pacienteNombre: {
          type: SchemaType.STRING,
          description: "Filtrar por nombre del paciente"
        }
      }
    }
  },
  {
    name: "enviarMensajeWhatsApp",
    description: "Envía un mensaje de WhatsApp a un paciente o contacto a través del Agente de WhatsApp.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        destinatario: {
          type: SchemaType.STRING,
          description: "Nombre del paciente o número de teléfono a 10 dígitos (ej: Carlos Gómez o 5512345678)"
        },
        mensaje: {
          type: SchemaType.STRING,
          description: "Texto del mensaje que se enviará por WhatsApp"
        }
      },
      required: ["destinatario", "mensaje"]
    }
  },
  {
    name: "consultarExpedientePaciente",
    description: "Obtiene el expediente clínico de un paciente: datos generales, alergias, avisos médicos y últimas recetas.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        pacienteNombre: {
          type: SchemaType.STRING,
          description: "Nombre o folio del paciente a consultar"
        }
      },
      required: ["pacienteNombre"]
    }
  },
  {
    name: "consultarLaboratorio",
    description: "Consulta el estado de estudios y reportes de laboratorio de un paciente o folio de orden.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        pacienteNombre: {
          type: SchemaType.STRING,
          description: "Nombre del paciente"
        },
        folioOrden: {
          type: SchemaType.STRING,
          description: "Folio de la orden de laboratorio (ej: ORD-1024)"
        }
      }
    }
  },
  {
    name: "registrarPaciente",
    description: "Registra un nuevo paciente en el sistema hospitalario y da de alta su expediente clínico.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        nombreCompleto: {
          type: SchemaType.STRING,
          description: "Nombre completo con apellidos del paciente (ej: Carlos Gómez Pérez, María Fernanda)"
        },
        telefono: {
          type: SchemaType.STRING,
          description: "Teléfono de contacto a 10 dígitos (opcional)"
        },
        edad: {
          type: SchemaType.NUMBER,
          description: "Edad en años (opcional)"
        },
        genero: {
          type: SchemaType.STRING,
          description: "Masculino, Femenino u Otro (opcional)"
        },
        alergias: {
          type: SchemaType.STRING,
          description: "Alergias conocidas a medicamentos o alimentos (opcional)"
        },
        avisosMedicos: {
          type: SchemaType.STRING,
          description: "Avisos clínicos, antecedentes o enfermedades crónicas (opcional)"
        }
      },
      required: ["nombreCompleto"]
    }
  },
  {
    name: "navegarModulo",
    description: "Navega o abre un módulo del sistema hospitalario en la pantalla.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        modulo: {
          type: SchemaType.STRING,
          description: "Nombre del módulo (citas, facturas, pacientes, recetas, cotizaciones, laboratorio, inventario, dashboard)"
        }
      },
      required: ["modulo"]
    }
  }
];

/**
 * ⚡ Ejecutores de las Herramientas en MongoDB y Servicios
 */
const ejecutores = {
  async registrarPaciente({ nombreCompleto, telefono, genero, edad, alergias, avisosMedicos, curp, direccion }) {
    if (!nombreCompleto || nombreCompleto.trim().length === 0) {
      return { exito: false, error: "Debes proporcionar el nombre del paciente." };
    }

    const partes = nombreCompleto.trim().split(/\s+/);
    let nombre = partes[0] || 'Paciente';
    let apellidoPaterno = partes.length > 1 ? partes[1] : 'General';
    let apellidoMaterno = partes.length > 2 ? partes.slice(2).join(' ') : '';

    if (partes.length >= 3 && /^(de|del|la|los|san|santa)$/i.test(partes[1])) {
      nombre = partes[0];
      apellidoPaterno = `${partes[1]} ${partes[2]}`;
      apellidoMaterno = partes.slice(3).join(' ');
    }

    // Inferir fecha de nacimiento si dieron edad o usar default
    let fechaNacimiento = new Date(1990, 0, 1);
    if (edad && Number(edad) > 0) {
      const anio = new Date().getFullYear() - Number(edad);
      fechaNacimiento = new Date(anio, 5, 15);
    }

    let gen = genero || 'Otro';
    if (!genero) {
      if (/^(mar[ií]a|ana|laura|sof[ií]a|carmen|patricia|paola|daniela|claudia|luc[ií]a|elena|rosa|fernanda|valeria|camila|andrea|gabriela)/i.test(nombre)) {
        gen = 'Femenino';
      } else if (/^(juan|carlos|jos[eé]|luis|miguel|jorge|pedro|manuel|hugo|fernando|roberto|ricardo|alejandro|david|sergio|pablo)/i.test(nombre)) {
        gen = 'Masculino';
      }
    }

    const nuevo = await Paciente.create({
      nombre,
      apellidoPaterno,
      apellidoMaterno,
      genero: gen,
      fechaNacimiento,
      telefono: telefono ? telefono.replace(/\D/g, '').slice(-10) : undefined,
      curp: curp ? curp.toUpperCase().trim() : undefined,
      direccion: direccion || '',
      alergias: alergias || '',
      avisosMedicos: avisosMedicos || '',
      activo: true
    });

    return {
      exito: true,
      pacienteId: nuevo._id,
      nombreCompleto: `${nuevo.nombre} ${nuevo.apellidoPaterno} ${nuevo.apellidoMaterno || ''}`.trim(),
      telefono: nuevo.telefono || 'Sin teléfono',
      genero: nuevo.genero,
      mensaje: `Paciente "${nuevo.nombre} ${nuevo.apellidoPaterno}" registrado exitosamente en el sistema hospitalario.`
    };
  },

  async consultarStockFarmacia({ medicamento }) {
    if (!medicamento) return { error: "Debes especificar el nombre del medicamento." };

    const regex = new RegExp(medicamento.trim(), 'i');
    const farmacos = await Farmaco.find({
      $or: [{ nombreComercial: regex }, { nombreGenerico: regex }, { sustanciaActiva: regex }],
      activo: true
    }).limit(5).lean();

    if (!farmacos || farmacos.length === 0) {
      return {
        disponible: false,
        mensaje: `No se encontraron existencias del medicamento "${medicamento}" en el catálogo activo de farmacia.`
      };
    }

    return {
      disponible: true,
      totalResultados: farmacos.length,
      medicamentos: farmacos.map(f => ({
        nombreComercial: f.nombreComercial,
        nombreGenerico: f.nombreGenerico,
        presentacion: f.presentacion,
        categoria: f.categoria,
        requiereReceta: f.requiereReceta,
        enFarmacia: f.enFarmacia
      }))
    };
  },

  async agendarCitaMedica({ pacienteNombre, medicoNombre, fecha, hora, motivo, telefono }) {
    const regexPaciente = new RegExp(pacienteNombre.trim(), 'i');
    let paciente = await Paciente.findOne({
      $or: [
        { nombre: regexPaciente },
        { apellidoPaterno: regexPaciente },
        { curp: regexPaciente }
      ]
    }).lean();

    // ⚡ AUTO-REGISTRO ON-THE-FLY SI NO EXISTE
    let autoRegistrado = false;
    if (!paciente) {
      const reg = await ejecutores.registrarPaciente({ nombreCompleto: pacienteNombre, telefono });
      if (reg.exito) {
        paciente = await Paciente.findById(reg.pacienteId).lean();
        autoRegistrado = true;
      } else {
        return { exito: false, error: `No se pudo registrar al paciente "${pacienteNombre}".` };
      }
    }

    let medico = null;
    if (medicoNombre) {
      const regexMedico = new RegExp(medicoNombre.replace(/^(dr\.|dra\.)/i, '').trim(), 'i');
      medico = await Medico.findOne({ nombre: regexMedico }).lean();
    }
    if (!medico) {
      medico = await Medico.findOne().lean();
    }

    if (!medico) {
      return { exito: false, error: "No hay médicos registrados en el sistema para asignar la cita." };
    }

    let fechaObj = new Date();
    if (fecha === 'mañana') {
      fechaObj.setDate(fechaObj.getDate() + 1);
    } else if (fecha && fecha !== 'hoy') {
      const parseada = new Date(fecha);
      if (!isNaN(parseada)) fechaObj = parseada;
    }

    if (hora) {
      const [horas, minutos] = hora.split(':').map(Number);
      if (!isNaN(horas) && !isNaN(minutos)) {
        fechaObj.setHours(horas, minutos, 0, 0);
      }
    }

    const nuevaCita = await Cita.create({
      paciente: paciente._id,
      medico: medico._id,
      fechaHora: fechaObj,
      motivoVisita: motivo || 'Consulta general agendada por J.A.R.V.I.S.',
      estado: 'confirmada',
      creadaPor: medico.usuario || paciente._id
    });

    return {
      exito: true,
      citaId: nuevaCita._id,
      autoRegistrado: autoRegistrado,
      paciente: `${paciente.nombre} ${paciente.apellidoPaterno || ''}`.trim(),
      medico: medico.nombre,
      fechaHora: fechaObj.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }),
      motivo: nuevaCita.motivoVisita,
      mensaje: autoRegistrado 
        ? `Paciente "${paciente.nombre} ${paciente.apellidoPaterno || ''}" auto-registrado y cita agendada para ${fechaObj.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}.`
        : `Cita agendada para ${paciente.nombre} el ${fechaObj.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}.`
    };
  },

  async consultarCitas({ fecha, medicoNombre, pacienteNombre }) {
    const filtro = {};

    if (fecha) {
      let inicio = new Date();
      let fin = new Date();
      if (fecha === 'mañana') {
        inicio.setDate(inicio.getDate() + 1);
        fin.setDate(fin.getDate() + 1);
      } else if (fecha !== 'hoy') {
        const p = new Date(fecha);
        if (!isNaN(p)) { inicio = new Date(p); fin = new Date(p); }
      }
      inicio.setHours(0, 0, 0, 0);
      fin.setHours(23, 59, 59, 999);
      filtro.fechaHora = { $gte: inicio, $lte: fin };
    } else {
      filtro.fechaHora = { $gte: new Date() };
    }

    const citas = await Cita.find(filtro)
      .populate('paciente', 'nombre apellidoPaterno telefono')
      .populate('medico', 'nombre especialidad')
      .sort({ fechaHora: 1 })
      .limit(10)
      .lean();

    return {
      totalCitas: citas.length,
      citas: citas.map(c => ({
        id: c._id,
        paciente: c.paciente ? `${c.paciente.nombre} ${c.paciente.apellidoPaterno || ''}`.trim() : 'N/A',
        medico: c.medico ? c.medico.nombre : 'N/A',
        fechaHora: new Date(c.fechaHora).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }),
        motivo: c.motivoVisita,
        estado: c.estado
      }))
    };
  },

  async enviarMensajeWhatsApp({ destinatario, mensaje }) {
    let telefono = (destinatario || '').replace(/\D/g, '');

    if (telefono.length < 10) {
      const regex = new RegExp((destinatario || '').trim(), 'i');
      const paciente = await Paciente.findOne({
        $or: [{ nombre: regex }, { apellidoPaterno: regex }]
      }).lean();

      if (paciente && paciente.telefono) {
        telefono = paciente.telefono;
      }
    }

    if (!telefono || telefono.length < 10) {
      return {
        enviado: false,
        error: `No se pudo obtener un número de teléfono válido de 10 dígitos para "${destinatario}".`
      };
    }

    try {
      await whatsappService.enviarTexto(telefono, mensaje, 'jarvis');
      return {
        enviado: true,
        destinatario: destinatario,
        telefono: telefono.slice(-10),
        mensaje: mensaje
      };
    } catch (err) {
      return {
        enviado: false,
        error: `Aviso WhatsApp: ${err.message}`
      };
    }
  },

  async consultarExpedientePaciente({ pacienteNombre }) {
    const regex = new RegExp((pacienteNombre || '').trim(), 'i');
    const paciente = await Paciente.findOne({
      $or: [{ nombre: regex }, { apellidoPaterno: regex }, { curp: regex }]
    }).lean();

    if (!paciente) {
      return { encontrado: false, mensaje: `No se encontró el paciente "${pacienteNombre}".` };
    }

    const ultimasRecetas = await Receta.find({ paciente: paciente._id })
      .sort({ createdAt: -1 })
      .limit(3)
      .lean();

    return {
      encontrado: true,
      paciente: {
        id: paciente._id,
        nombre: `${paciente.nombre} ${paciente.apellidoPaterno || ''} ${paciente.apellidoMaterno || ''}`.trim(),
        edad: paciente.edad || 'N/A',
        telefono: paciente.telefono || 'N/A',
        alergias: paciente.alergias || 'Ninguna registrada',
        avisosMedicos: paciente.avisosMedicos || 'Ninguno',
        antecedentes: paciente.antecedentes || 'Sin antecedentes patológicos'
      },
      recetasRecientes: ultimasRecetas.map(r => ({
        folio: r.folio || r._id.toString().slice(-6).toUpperCase(),
        diagnostico: r.diagnostico,
        fecha: new Date(r.createdAt).toLocaleDateString()
      }))
    };
  },

  async consultarLaboratorio({ pacienteNombre, folioOrden }) {
    const filtro = {};
    if (folioOrden) {
      filtro.folioOrden = new RegExp(folioOrden.trim(), 'i');
    }
    if (pacienteNombre) {
      filtro.pacienteNombre = new RegExp(pacienteNombre.trim(), 'i');
    }

    const reportes = await ReporteLaboratorio.find(filtro)
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return {
      total: reportes.length,
      reportes: reportes.map(r => ({
        folio: r.folioOrden,
        paciente: r.pacienteNombre,
        estudios: r.estudios?.map(e => e.nombre).join(', ') || 'N/A',
        estado: r.estado,
        fecha: new Date(r.createdAt).toLocaleDateString()
      }))
    };
  },

  async navegarModulo({ modulo }) {
    const mapaRutas = {
      citas: '/citas',
      agenda: '/citas',
      facturas: '/facturas',
      facturacion: '/facturas',
      pacientes: '/pacientes',
      expedientes: '/pacientes',
      recetas: '/recetas',
      cotizaciones: '/cotizaciones',
      laboratorio: '/laboratorio',
      turnos: '/turnos',
      whatsapp: '/whatsapp',
      dashboard: '/dashboard',
      inicio: '/dashboard'
    };

    const modKey = (modulo || '').toLowerCase().trim();
    const ruta = mapaRutas[modKey] || '/dashboard';

    return {
      accion: 'NAVEGACION',
      modulo: modKey,
      ruta: ruta,
      mensaje: `Navegando al módulo de ${modKey}`
    };
  }
};

module.exports = {
  declaraciones,
  ejecutores
};
