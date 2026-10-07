const ProcesoMaquina = require('../models/procesoMaquina');
const Orden = require('../models/ordenes');
const equipoDetectorService = require('./equipoDetectorService');

/**
 * Catálogo inteligente de perfiles analíticos y sus parámetros de prueba para analizadores
 */
const CATALOGO_ANALITOS = {
  hematologia: {
    palabrasClave: ['biometría', 'biometria', 'hemática', 'hematica', 'hemograma', 'sangre', 'plaquetas', 'fórmula roja', 'leucocitos', 'cbc'],
    area: 'Hematología Automatizada (5-Partes)',
    analizadorDefecto: 'Mindray BC-5000',
    analitos: [
      { codigo: 'HB', nombre: 'Hemoglobina', unidad: 'g/dL', low: 12.0, high: 16.5 },
      { codigo: 'HCT', nombre: 'Hematocrito', unidad: '%', low: 36.0, high: 48.0 },
      { codigo: 'LEUC', nombre: 'Leucocitos Totales', unidad: '/µL', low: 4500, high: 10000 },
      { codigo: 'PLT', nombre: 'Plaquetas', unidad: '/µL', low: 150000, high: 450000 },
      { codigo: 'ERIT', nombre: 'Eritrocitos', unidad: 'millones/µL', low: 4.0, high: 5.5 },
      { codigo: 'VCM', nombre: 'Volumen Corpuscular Medio', unidad: 'fL', low: 80.0, high: 98.0 },
      { codigo: 'HCM', nombre: 'Hemoglobina Corpuscular Media', unidad: 'pg', low: 27.0, high: 32.0 },
      { codigo: 'LINF', nombre: 'Linfocitos', unidad: '%', low: 20.0, high: 40.0 },
      { codigo: 'NEUT', nombre: 'Neutrófilos', unidad: '%', low: 50.0, high: 70.0 }
    ]
  },
  quimica: {
    palabrasClave: ['química', 'quimica', 'glucosa', 'urea', 'creatinina', 'colesterol', 'triglicéridos', 'trigliceridos', 'ácido úrico', 'acido urico', 'perfil bioquímico', 'qs'],
    area: 'Química Clínica & Enzimática',
    analizadorDefecto: 'Roche Cobas c311',
    analitos: [
      { codigo: 'GLU', nombre: 'Glucosa en Suero', unidad: 'mg/dL', low: 70.0, high: 100.0 },
      { codigo: 'UREA', nombre: 'Urea', unidad: 'mg/dL', low: 15.0, high: 45.0 },
      { codigo: 'BUN', nombre: 'Nitrógeno Ureico (BUN)', unidad: 'mg/dL', low: 7.0, high: 20.0 },
      { codigo: 'CREA', nombre: 'Creatinina', unidad: 'mg/dL', low: 0.7, high: 1.3 },
      { codigo: 'ACU', nombre: 'Ácido Úrico', unidad: 'mg/dL', low: 3.5, high: 7.2 },
      { codigo: 'COL', nombre: 'Colesterol Total', unidad: 'mg/dL', low: 120.0, high: 200.0 },
      { codigo: 'TRIG', nombre: 'Triglicéridos', unidad: 'mg/dL', low: 40.0, high: 150.0 }
    ]
  },
  hepatico: {
    palabrasClave: ['hepático', 'hepatico', 'hígado', 'higado', 'transaminasas', 'tgp', 'tgo', 'alt', 'ast', 'bilirrubina'],
    area: 'Química Clínica & Enzimática',
    analizadorDefecto: 'Roche Cobas c311',
    analitos: [
      { codigo: 'TGO', nombre: 'TGO (AST)', unidad: 'U/L', low: 10.0, high: 40.0 },
      { codigo: 'TGP', nombre: 'TGP (ALT)', unidad: 'U/L', low: 10.0, high: 40.0 },
      { codigo: 'BT', nombre: 'Bilirrubina Total', unidad: 'mg/dL', low: 0.2, high: 1.2 },
      { codigo: 'BD', nombre: 'Bilirrubina Directa', unidad: 'mg/dL', low: 0.0, high: 0.3 },
      { codigo: 'BI', nombre: 'Bilirrubina Indirecta', unidad: 'mg/dL', low: 0.2, high: 0.9 },
      { codigo: 'FA', nombre: 'Fosfatasa Alcalina', unidad: 'U/L', low: 40.0, high: 129.0 },
      { codigo: 'GGT', nombre: 'Gammaglutamil Transferasa', unidad: 'U/L', low: 8.0, high: 61.0 }
    ]
  },
  orina: {
    palabrasClave: ['orina', 'ego', 'uroanálisis', 'uroanalisis', 'general de orina'],
    area: 'Uroanálisis Automatizado',
    analizadorDefecto: 'Sysmex XN-550',
    analitos: [
      { codigo: 'DENS', nombre: 'Densidad Específica', unidad: '', low: 1.005, high: 1.030 },
      { codigo: 'PH', nombre: 'pH Urinario', unidad: '', low: 5.0, high: 7.5 },
      { codigo: 'PROT', nombre: 'Proteínas', unidad: 'mg/dL', low: 0, high: 10 },
      { codigo: 'GLU_U', nombre: 'Glucosa Urinaria', unidad: 'mg/dL', low: 0, high: 15 },
      { codigo: 'LEUC_U', nombre: 'Leucocitos', unidad: '/campo', low: 0, high: 5 }
    ]
  }
};

/**
 * Servicio encargado de interpretar la orden de laboratorio y despachar automáticamente
 * las pruebas a la máquina o Worklist del LIS.
 */
class LaboratorioDespachoService {

  /**
   * Resuelve los analitos y el analizador correspondiente para un texto de estudio dado
   */
  identificarPerfilEstudio(textoEstudio = '') {
    const texto = String(textoEstudio).toLowerCase();

    for (const [clave, perfil] of Object.entries(CATALOGO_ANALITOS)) {
      if (perfil.palabrasClave.some(palabra => texto.includes(palabra))) {
        return {
          categoria: clave,
          area: perfil.area,
          analizadorDefecto: perfil.analizadorDefecto,
          analitos: perfil.analitos
        };
      }
    }

    // Perfil general por defecto si no coincide con uno específico
    return {
      categoria: 'general',
      area: 'Laboratorio Clínico',
      analizadorDefecto: 'Mindray BC-5000',
      analitos: [
        { codigo: 'GLU', nombre: 'Glucosa', unidad: 'mg/dL', low: 70, high: 100 },
        { codigo: 'COL', nombre: 'Colesterol', unidad: 'mg/dL', low: 120, high: 200 },
        { codigo: 'HB', nombre: 'Hemoglobina', unidad: 'g/dL', low: 12, high: 16 }
      ]
    };
  }

  /**
   * Encuentra el analizador físico o virtual más apropiado para el área requerida
   */
  seleccionarAnalizadorApropiado(areaRequerida, nombrePreferido) {
    const equiposActivos = equipoDetectorService.obtenerEquiposDetectados();

    if (equiposActivos.length > 0) {
      // 1. Buscar coincidencia exacta por área
      const porArea = equiposActivos.find(eq => 
        eq.area && areaRequerida && eq.area.toLowerCase().includes(areaRequerida.toLowerCase().split(' ')[0])
      );
      if (porArea) return porArea;

      // 2. Buscar por coincidencia de nombre
      const porNombre = equiposActivos.find(eq =>
        eq.nombre && nombrePreferido && eq.nombre.toLowerCase().includes(nombrePreferido.toLowerCase().split(' ')[0])
      );
      if (porNombre) return porNombre;

      // 3. Tomar el primer analizador activo disponible
      return equiposActivos[0];
    }

    // Si aún no hay equipos registrados, usar el default sugerido
    return {
      id: `EQ-${nombrePreferido.replace(/\s+/g, '-').toUpperCase()}`,
      nombre: nombrePreferido,
      area: areaRequerida
    };
  }

  /**
   * Despacha automáticamente una orden de laboratorio recién creada
   * hacia la lista de trabajo (worklist) y el analizador físico/virtual correspondiente
   */
  async despacharOrdenAutomatica(orden, io = null) {
    try {
      if (!orden) return null;

      const servicioNombre = orden.servicio || 
        (Array.isArray(orden.servicios) && orden.servicios[0]?.nombre) ||
        (Array.isArray(orden.grupoServicio) && orden.grupoServicio[0]?.servicio) || 
        'Estudio Clínico General';

      const nombrePaciente = typeof orden.paciente === 'string'
        ? orden.paciente
        : (orden.paciente?.nombre || orden.pacienteNombre || 'Paciente General');

      const folio = orden.folio || `ORD-${Date.now().toString().slice(-4)}`;

      // Verificar si ya existe un proceso activo para este folio para evitar duplicados
      const procesoExistente = await ProcesoMaquina.findOne({ 
        folioOrden: folio, 
        estado: { $in: ['PENDIENTE', 'INICIADO', 'ANALIZANDO'] } 
      });

      if (procesoExistente) {
        console.log(`ℹ️ [LIS Despacho] La orden ${folio} ya tiene un proceso activo en ${procesoExistente.idMaquina}`);
        return procesoExistente;
      }

      // Identificar los analitos solicitados según el nombre del estudio
      const perfil = this.identificarPerfilEstudio(servicioNombre);
      const equipo = this.seleccionarAnalizadorApropiado(perfil.area, perfil.analizadorDefecto);

      const tiempoEstimado = Math.max(10, perfil.analitos.length * 3);

      const nuevoProceso = new ProcesoMaquina({
        idMaquina: equipo.nombre || equipo.id,
        folioOrden: folio,
        paciente: nombrePaciente,
        analisis: servicioNombre,
        parametrosSolicitados: perfil.analitos,
        tiempoEstimado,
        estado: 'PENDIENTE',
        progreso: 0
      });

      await nuevoProceso.save();

      // Actualizar el estado de la orden a 'en_proceso' si estaba 'pendiente'
      if (orden._id && (!orden.estado || orden.estado === 'pendiente')) {
        await Orden.findByIdAndUpdate(orden._id, { estado: 'en_proceso' });
      }

      // Notificar por WebSockets a la pantalla de Monitoreo de Resultados
      if (io) {
        io.emit('laboratorio:proceso_inicio', nuevoProceso);
        io.emit('maquina:proceso_iniciado', nuevoProceso);
      }

      console.log(`🚀 [LIS Despacho Automático] Orden ${folio} (${servicioNombre}) despachada a analizador ${nuevoProceso.idMaquina} con ${perfil.analitos.length} parámetros`);

      return nuevoProceso;
    } catch (error) {
      console.error('❌ [LIS Despacho Error] Error al despachar orden a máquina:', error);
      return null;
    }
  }
}

module.exports = new LaboratorioDespachoService();
