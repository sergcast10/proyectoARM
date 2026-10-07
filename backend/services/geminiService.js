const { GoogleGenerativeAI } = require("@google/generative-ai");
const jarvisTools = require('./ia/jarvisTools');

const CANDIDATE_MODELS = [
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest"
];

// 📚 Diccionario Clínico CIE-11 (Guía de Práctica Clínica Local)
const GUIA_CLINICA_CIE11 = [
  {
    patron: /(faringitis|amigdalitis|infecci[oó]n respiratoria|garganta)/i,
    farmacoSugerido: "Amoxicilina 500mg",
    dosisSugerida: "1 cápsula cada 8 horas",
    duracionSugerida: "7 días",
    justificativa: "Guía Clínica CIE-11: Antibiótico de primera elección para infecciones bacterianas del tracto respiratorio superior.",
    advertencias: "Confirmar que el paciente no sea alérgico a la Penicilina o derivados Beta-lactámicos."
  },
  {
    patron: /(hipertensi[oó]n|presi[oó]n alta|presi[oó]n arterial)/i,
    farmacoSugerido: "Losartán 50mg",
    dosisSugerida: "1 tableta cada 24 horas",
    duracionSugerida: "Tratamiento continuo",
    justificativa: "Guía Clínica CIE-11: Antihipertensivo ARA-II para el control sistemático de la presión arterial.",
    advertencias: "Monitorizar niveles de potasio sérico y función renal en Tomas subsecuentes."
  },
  {
    patron: /(gastritis|reflujo|acidez|[uú]lcera|ardor de est[oó]mago)/i,
    farmacoSugerido: "Omeprazol 20mg",
    dosisSugerida: "1 cápsula cada 24 horas en ayunas",
    duracionSugerida: "14 a 28 días",
    justificativa: "Guía Clínica CIE-11: Inhibidor de la bomba de protones para la reducción de la secreción ácida gástrica.",
    advertencias: "Tomar preferentemente 30 minutos antes del primer alimento del día."
  },
  {
    patron: /(diabetes|glucosa|hiperglucemia|az[uú]car en sangre)/i,
    farmacoSugerido: "Metformina 850mg",
    dosisSugerida: "1 tableta cada 12 horas con alimentos",
    duracionSugerida: "Tratamiento continuo",
    justificativa: "Guía Clínica CIE-11: Biguanida estándar para el control glucémico en Diabetes Mellitus Tipo 2.",
    advertencias: "Suspender temporalmente antes de estudios radiológicos con medio de contraste iodado."
  },
  {
    patron: /(fiebre|cefalea|dolor de cabeza|malestar general|gripe)/i,
    farmacoSugerido: "Paracetamol 500mg",
    dosisSugerida: "1 a 2 tabletas cada 8 horas en caso de dolor o fiebre",
    duracionSugerida: "3 a 5 días",
    justificativa: "Guía Clínica CIE-11: Analgésico y antipirético de primera línea con amplio margen terapéutico.",
    advertencias: "No exceder la dosis máxima de 4g al día para evitar hepatotoxicidad."
  },
  {
    patron: /(asma|bronquitis|dificultad respiratoria|sibilancias)/i,
    farmacoSugerido: "Salbutamol Inhalador 100mcg",
    dosisSugerida: "2 disparos cada 8 horas o en rescate",
    duracionSugerida: "Según evolución clínica",
    justificativa: "Guía Clínica CIE-11: Broncodilatador agonista beta-2 de acción corta para el alivio del broncoespasmo.",
    advertencias: "Puede ocasionar temblor fino o taquicardia transitoria."
  },
  {
    patron: /(alergia|rinitis|urticaria|prurito|picaz[oó]n)/i,
    farmacoSugerido: "Loratadina 10mg",
    dosisSugerida: "1 tableta cada 24 horas",
    duracionSugerida: "7 a 10 días",
    justificativa: "Guía Clínica CIE-11: Antihistamínico H1 de segunda generación sin efecto sedante significativo.",
    advertencias: "Precaución en pacientes con insuficiencia hepática grave."
  },
  {
    patron: /(infecci[oó]n urinaria|cistitis|disuria)/i,
    farmacoSugerido: "Ciprofloxacino 500mg",
    dosisSugerida: "1 tableta cada 12 horas",
    duracionSugerida: "5 a 7 días",
    justificativa: "Guía Clínica CIE-11: Fluoroquinolona efectiva frente a enterobacterias en vías urinarias.",
    advertencias: "Evitar el consumo simultáneo de antiaácidos o suplementos con hierro o calcio."
  }
];

class GeminiService {
  constructor() {
    this.genAI = null;
    this.workingModelName = null;
    this.responseCache = new Map();
    this.lastRequestTime = 0;
    this.minIntervalMs = 4000; // Espaciado de 4s para respetar los 15 RPM de Google Free Tier
    this.queue = Promise.resolve();
  }

  _init() {
    if (!this.genAI) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) {
        let cleanKey = apiKey.trim();
        cleanKey = cleanKey.startsWith('tuAI') ? cleanKey.substring(2) : cleanKey;
        try {
          this.genAI = new GoogleGenerativeAI(cleanKey);
          console.log("🚀 GeminiService: Inicializado SDK de GoogleGenerativeAI con Rate Limiter Queue (4s)");
        } catch(error) {
          console.error("❌ GeminiService: Error crítico en inicialización:", error.message);
        }
      }
    }
  }

  /**
   * Busca en el Diccionario Guía Clínica CIE-11 Local.
   * @private
   */
  _buscarEnGuiaClinica(diagnosticoCIE11) {
    if (!diagnosticoCIE11) return null;
    const diagNorm = String(diagnosticoCIE11).toLowerCase();
    for (const guia of GUIA_CLINICA_CIE11) {
      if (guia.patron.test(diagNorm)) {
        return {
          farmacoSugerido: guia.farmacoSugerido,
          dosisSugerida: guia.dosisSugerida,
          duracionSugerida: guia.duracionSugerida,
          justificativa: guia.justificativa,
          advertencias: guia.advertencias
        };
      }
    }
    return null;
  }

  limpiarCache() {
    this.responseCache.clear();
    console.log("🧹 GeminiService: Caché en memoria limpiada.");
  }

  /**
   * Ejecuta llamadas con encolado inteligente y pausado para no saturar la cuota de la API.
   * @private
   */
  async _safeGenerateJSON(promptOrParts, fallbackData, options = {}) {
    this._init();

    const isMultimodal = Array.isArray(promptOrParts) || 
      (typeof promptOrParts === 'object' && promptOrParts !== null && !Array.isArray(promptOrParts) && promptOrParts.inlineData);
    const allowCache = !options.noCache && !isMultimodal && typeof promptOrParts === 'string';

    // 0. Revisar Caché en Memoria ÚNICAMENTE para consultas de texto deterministas
    let cacheKey = null;
    if (allowCache) {
      const crypto = require('crypto');
      cacheKey = crypto.createHash('sha256').update(promptOrParts.trim()).digest('hex');
      if (this.responseCache.has(cacheKey)) {
        console.log("⚡ GeminiService: Respuesta entregada desde Caché en Memoria (0 Tokens)");
        return { data: JSON.parse(JSON.stringify(this.responseCache.get(cacheKey))), isFallback: false };
      }
    }
    
    if (!this.genAI) {
      console.warn("⚠️ GeminiService: Sin API KEY. Usando respaldo inmediato.");
      return { data: JSON.parse(JSON.stringify(fallbackData)), isFallback: true };
    }

    // ⏳ Encolar petición con espaciado de 4 segundos
    return new Promise((resolve) => {
      this.queue = this.queue.then(async () => {
        const now = Date.now();
        const elapsed = now - this.lastRequestTime;
        if (elapsed < this.minIntervalMs) {
          const waitMs = this.minIntervalMs - elapsed;
          console.log(`⏳ GeminiService Throttler: Pausando ${waitMs}ms para proteger cuota de API...`);
          await new Promise(r => setTimeout(r, waitMs));
        }
        this.lastRequestTime = Date.now();

        const res = await this._executeGenerativeCall(promptOrParts, fallbackData, cacheKey);
        resolve(res);
      }).catch(err => {
        resolve({ data: JSON.parse(JSON.stringify(fallbackData)), isFallback: true });
      });
    });
  }

  /**
   * Intenta generar contenido probando los modelos candidatos.
   * @private
   */
  async _executeGenerativeCall(promptOrParts, fallbackData, cacheKey) {
    const modelsToTry = [
      "gemini-3.6-flash",
      "gemini-3.1-flash-lite",
      "gemini-3.7-flash",
      "gemini-3.5-flash",
      "gemini-flash-latest"
    ];

    for (const modelName of modelsToTry) {
      try {
        const modelInstance = this.genAI.getGenerativeModel({ model: modelName });
        const result = await modelInstance.generateContent(promptOrParts);
        const response = await result.response;
        const text = response.text();
        
        const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
        if (!jsonMatch) throw new Error("La respuesta no contiene un bloque JSON válido.");
        
        const parsed = JSON.parse(jsonMatch[0].trim());
        this.workingModelName = modelName;
        if (cacheKey) {
          this.responseCache.set(cacheKey, JSON.parse(JSON.stringify(parsed)));
        }
        return { data: JSON.parse(JSON.stringify(parsed)), isFallback: false };
      } catch (error) {
        console.warn(`⚠️ GeminiService: Modelo ${modelName} no disponible o con límite (${error.message?.slice(0, 80)}...). Intentando siguiente modelo...`);
      }
    }

    console.warn("💡 GeminiService: Todos los modelos de API ocupados. Usando motor de contingencia.");
    return { data: JSON.parse(JSON.stringify(fallbackData)), isFallback: true };
  }

  // --- MÉTODOS PÚBLICOS ---

  async recomendarTratamiento(datosPaciente, diagnosticoCIE11, farmacosDisponibles) {
    // 💡 PASO 1: Consultar Guía Clínica Local CIE-11 (Cero consumo de tokens de API)
    const guiaLocal = this._buscarEnGuiaClinica(diagnosticoCIE11);
    if (guiaLocal) {
      console.log(`🩺 GeminiService: Recomendación servida mediante Guía Clínica CIE-11 Local (0 Tokens) para "${diagnosticoCIE11}"`);
      return {
        recomendacion: guiaLocal,
        isFallback: false,
        source: 'guiaclinica_cie11'
      };
    }

    // 💡 PASO 2: Si no está en el catálogo local, consultar Gemini AI
    const farmacosPrompt = farmacosDisponibles.map(f => `- ${f.nombreComercial} (${f.nombreGenerico}): ${f.presentacion}`).join('\n');
    
    const prompt = `
      Eres un médico experto. Sugiere un tratamiento para:
      - Paciente: ${datosPaciente.edad || 'N/A'}, ${datosPaciente.sexo || 'N/A'}, Alergias: ${datosPaciente.alergias || 'Ninguna'}.
      - Diagnóstico (CIE-11): ${diagnosticoCIE11}
      - Disponibles: ${farmacosPrompt}
      
      Retorna JSON: {"farmacoSugerido": "", "dosisSugerida": "", "duracionSugerida": "", "justificativa": "", "advertencias": ""}
    `;

    const fallback = {
      farmacoSugerido: "Tratamiento Sintomático Básico",
      dosisSugerida: "Según indicación médica",
      duracionSugerida: "A valorar por el clínico",
      justificativa: "Recomendación de contingencia por indisponibilidad temporal del motor IA profundo.",
      advertencias: "Verificar alergias del paciente antes de administrar cualquier fármaco."
    };

    const result = await this._safeGenerateJSON(prompt, fallback);
    return {
      recomendacion: result.data,
      isFallback: result.isFallback
    };
  }

  async sincronizarFarmacosGlobales() {
    const prompt = `
      Genera 5 fármacos innovadores en formato JSON bajo la clave "farmacos". 
      Formato: {"nombreComercial":"", "nombreGenerico":"", "presentacion":"", "categoria":"", "descripcion":"", "contraindicaciones":[], "indicacionesIA":"", "requiereReceta":true, "enFarmacia":false, "origenGlobal":true}
      Categorías: 'antivirales', 'antibioticos', 'analgesicos', 'neurologicos', 'cardiovasculares', 'otros'.
    `;

    const fallback = [
      {
        nombreComercial: "Paxlovid",
        nombreGenerico: "Nirmatrelvir/Ritonavir",
        presentacion: "Tabletas 150mg/100mg",
        categoria: "antivirales",
        descripcion: "Antiviral de alta eficacia para casos severos.",
        contraindicaciones: ["Insuficiencia renal"],
        indicacionesIA: "Uso en adultos de alto riesgo.",
        requiereReceta: true,
        enFarmacia: false,
        origenGlobal: true
      },
      {
        nombreComercial: "Wegovy",
        nombreGenerico: "Semaglutida",
        presentacion: "Inyección 2.4mg",
        categoria: "endocrinos",
        descripcion: "Tratamiento para control de peso crónico.",
        contraindicaciones: ["Embarazo"],
        indicacionesIA: "Pacientes con obesidad.",
        requiereReceta: true,
        enFarmacia: false,
        origenGlobal: true
      }
    ];

    const result = await this._safeGenerateJSON(prompt, { farmacos: fallback });
    return {
      farmacos: result.data.farmacos || result.data,
      isFallback: result.isFallback
    };
  }

  /**
   * Audita medicamentos existentes y completa contraindicaciones, fracciones y fichas clínicas
   */
  async auditarYEnriquecerCatalogo(farmacos = []) {
    if (!farmacos || farmacos.length === 0) return { farmacosEnriquecidos: [], isFallback: false };

    const listaFormateada = farmacos.map((f, i) => 
      `${i + 1}. ID: ${f._id} | Comercial: ${f.nombreComercial || 'N/A'} | Genérico: ${f.nombreGenerico || 'N/A'} | Presentación: ${f.presentacion || 'N/A'}`
    ).join('\n');

    const prompt = `
      Eres un Farmacólogo Clínico Especialista en regulación mexicana (COFEPRIS) y farmacopea internacional.
      Audita y completa las fichas técnicas para los siguientes medicamentos de la clínica:
      ${listaFormateada}

      Para CADA medicamento, genera un objeto JSON en el arreglo "farmacosEnriquecidos" con:
      - "_id": el ID exacto proporcionado.
      - "descripcion": resumen claro de mecanismo de acción e indicación principal (máx 20 palabras).
      - "sustanciaActiva": principio activo químico normalizado.
      - "contraindicaciones": arreglo de strings con 2 a 4 contraindicaciones clínicas críticas (ej. "Embarazo", "Insuficiencia renal", "Hipersensibilidad a betalactámicos").
      - "indicacionesIA": recomendación clínica breve sobre cuándo prescribir.
      - "fraccionControl": fracción legal COFEPRIS ('libre_venta' | 'receta' | 'antibiotico' | 'controlado_f1' | 'controlado_f2' | 'controlado_f3').
      - "requiereReceta": booleano según corresponda.

      Retorna JSON: { "farmacosEnriquecidos": [ ... ] }
    `;

    const fallback = farmacos.map(f => ({
      _id: f._id,
      descripcion: `Fármaco de uso clínico: ${f.nombreGenerico || f.nombreComercial}.`,
      sustanciaActiva: f.nombreGenerico || f.nombreComercial,
      contraindicaciones: ['Hipersensibilidad a los componentes de la fórmula'],
      indicacionesIA: 'Administrar según prescripción médica.',
      fraccionControl: 'libre_venta',
      requiereReceta: false
    }));

    const result = await this._safeGenerateJSON(prompt, { farmacosEnriquecidos: fallback });
    return {
      farmacosEnriquecidos: result.data.farmacosEnriquecidos || result.data || fallback,
      isFallback: result.isFallback
    };
  }

  /**
   * Predice necesidades de reabastecimiento y estima precios de compra/venta en México
   */
  async predecirReabastecimiento(farmacosCriticos = []) {
    const listaCritica = farmacosCriticos.slice(0, 30).map(f => 
      `- ${f.nombreComercial} (${f.nombreGenerico}): Stock actual: ${f.stockActual}, Stock mínimo: ${f.stockMinimo || 5}, Costo actual: $${f.precioCosto || 0}`
    ).join('\n');

    const prompt = `
      Eres el Director de Suministro Farmacéutico y Cadena de Suministro Clínico en México.
      Analiza los siguientes medicamentos en nivel crítico o agotados en la clínica:
      ${listaCritica || 'Varios medicamentos de alta rotación agotados.'}

      Genera una predicción y plan de compra inteligente para los próximos 30 días en formato JSON con la clave "planReabastecimiento":
      [
        {
          "nombreComercial": "Nombre",
          "nombreGenerico": "Genérico",
          "prioridad": "critica" | "alta" | "media",
          "cantidadSugeridaPedir": número entero de unidades a pedir,
          "costoEstimadoUnitarioMXN": estimación de costo mayorista en México,
          "precioVentaSugeridoMXN": precio de venta al público sugerido con margen ético (30-45%),
          "justificacion": "Por qué es prioritario (ej. alta rotación en recetas, antibiótico de temporada, analgésico base)",
          "alertaDesabasto": "Comentario si hay escasez conocida en el mercado mexicano o 'Normal'"
        }
      ]

      Retorna JSON: { "planReabastecimiento": [ ... ], "resumenGeneral": "Breve diagnóstico del inventario" }
    `;

    const fallback = farmacosCriticos.map(f => ({
      nombreComercial: f.nombreComercial,
      nombreGenerico: f.nombreGenerico,
      prioridad: f.stockActual === 0 ? 'critica' : 'alta',
      cantidadSugeridaPedir: (f.stockMinimo || 5) * 3,
      costoEstimadoUnitarioMXN: f.precioCosto || 50,
      precioVentaSugeridoMXN: f.precioVenta || (f.precioCosto ? Math.round(f.precioCosto * 1.35) : 75),
      justificacion: 'Reabastecimiento necesario para alcanzar el nivel óptimo de stock de seguridad.',
      alertaDesabasto: 'Disponibilidad comercial estándar.'
    }));

    const result = await this._safeGenerateJSON(prompt, { 
      planReabastecimiento: fallback, 
      resumenGeneral: "Auditoría de inventario crítico completada con parámetros de seguridad." 
    });

    return {
      reporte: result.data,
      isFallback: result.isFallback
    };
  }

  /**
   * Análisis de mercado, equivalencias (patente vs genérico) y enlaces a farmacias externas
   */
  async analizarDisponibilidadYMercado(nombreFarmaco, sustanciaActiva) {
    const prompt = `
      Eres un Farmacólogo Clínico y Consultor de Salud en México.
      El paciente o médico busca el medicamento: "${nombreFarmaco}" (Principio activo: "${sustanciaActiva || nombreFarmaco}").
      Actualmente NO está en stock en la farmacia de la clínica.

      Genera un análisis de búsqueda y localización en farmacias comerciales de México en formato JSON:
      {
        "nombreConsultado": "${nombreFarmaco}",
        "principioActivo": "Nombre genérico normalizado",
        "marcaLiderPatente": {
          "nombre": "Nombre de marca líder/patente en México",
          "presentacion": "Presentación habitual (ej. Caja con 20 tabletas 500mg)",
          "precioAproximadoMXN": "Rango estimado en México (ej. $180 - $240 MXN)",
          "laboratorio": "Laboratorio fabricante"
        },
        "opcionGenericaEconomica": {
          "nombre": "Nombre genérico (ej. Paracetamol Genérico Intercambiable)",
          "presentacion": "Presentación económica",
          "precioAproximadoMXN": "Rango estimado económico (ej. $35 - $60 MXN)",
          "ahorroEstimadoPorcentaje": "60% - 75%"
        },
        "regulacionCOFEPRIS": {
          "requiereReceta": true,
          "fraccion": "libre_venta" | "receta" | "antibiotico" | "controlado",
          "avisoPaciente": "Advertencia legal si es antibiótico (receta retenida) o de venta libre"
        },
        "cadenasRecomendadas": [
          { "cadena": "Farmacias del Ahorro", "ventaja": "Servicio a domicilio y programa de lealtad" },
          { "cadena": "Farmacias San Pablo", "ventaja": "Amplio catálogo de patentes y medicamentos de especialidad" },
          { "cadena": "Farmacias Similares", "ventaja": "Máximo ahorro en genéricos intercambiables" },
          { "cadena": "Farmacias Guadalajara", "ventaja": "Disponibilidad 24 horas y autoservicio" }
        ],
        "consejoParaElPaciente": "Consejo clínico útil sobre cómo solicitarlo y conservarlo."
      }
    `;

    const fallback = {
      nombreConsultado: nombreFarmaco,
      principioActivo: sustanciaActiva || nombreFarmaco,
      marcaLiderPatente: {
        nombre: nombreFarmaco,
        presentacion: "Presentación comercial habitual",
        precioAproximadoMXN: "$120 - $220 MXN",
        laboratorio: "Laboratorio farmacéutico certificado"
      },
      opcionGenericaEconomica: {
        nombre: `${sustanciaActiva || nombreFarmaco} Genérico`,
        presentacion: "Genérico Intercambiable (GI)",
        precioAproximadoMXN: "$40 - $70 MXN",
        ahorroEstimadoPorcentaje: "50% - 65%"
      },
      regulacionCOFEPRIS: {
        requiereReceta: true,
        fraccion: "receta",
        avisoPaciente: "Presentar la receta médica emitida al momento de la compra."
      },
      cadenasRecomendadas: [
        { cadena: "Farmacias del Ahorro", ventaja: "Servicio a domicilio y cobertura nacional" },
        { cadena: "Farmacias San Pablo", ventaja: "Inventario en tiempo real de patentes y especialidades" },
        { cadena: "Farmacias Similares", ventaja: "Alternativa económica garantizada en genéricos" },
        { cadena: "Farmacias Guadalajara", ventaja: "Sucursales 24 horas" }
      ],
      consejoParaElPaciente: `Solicite "${sustanciaActiva || nombreFarmaco}" en la farmacia más cercana verificando la misma concentración y forma farmacéutica.`
    };

    const result = await this._safeGenerateJSON(prompt, fallback);
    return {
      analisis: result.data,
      isFallback: result.isFallback
    };
  }

  async extraerHistoriaClinicaAmbiental(textoTranscrito, datosPaciente = null, audioData = null, farmacosDisponibles = []) {
    const tieneAudio = audioData && audioData.base64;

    const resumenInventario = Array.isArray(farmacosDisponibles) && farmacosDisponibles.length > 0
      ? farmacosDisponibles
          .filter(f => (f.stockActual || 0) > 0)
          .slice(0, 45)
          .map(f => `- ${f.nombreComercial || f.nombreGenerico} (${f.sustanciaActiva || f.nombreGenerico}): ${f.presentacion || ''} [Stock: ${f.stockActual}]`)
          .join('\n')
      : '';

    const prompt = `
      Eres el Asistente Médico Inteligente Co-Piloto Clínico.
      ${tieneAudio ? 'Escucha con máxima fidelidad el audio clínico adjunto dictado por el médico.' : ''}
      ${textoTranscrito ? `Dictado clínico transcrito: "${textoTranscrito}"` : ''}
      ${datosPaciente ? `\nInformación del paciente en consulta: Nombre: ${datosPaciente.nombre || ''}, Alergias: ${datosPaciente.alergias || 'Ninguna'}, Avisos médicos: ${datosPaciente.avisosMedicos || 'Ninguno'}` : ''}
      ${resumenInventario ? `\nCATÁLOGO CON STOCK EN FARMACIA DE LA CLÍNICA (Prioriza preferentemente estos medicamentos si son clínicamente apropiados):\n${resumenInventario}\n` : ''}

      TAREA CLÍNICA OBLIGATORIA:
      1. TRANSCRIPCIÓN LITERAL: En "datosExtraidos.historialClinico", escribe la transcripción textual y completa de lo dictado por el profesional de salud.
      2. ESTRUCTURACIÓN: Extrae las prescripciones literales mencionadas por el médico (si dictó alguna).
      3. SUGERENCIA CLÍNICA Y PROACTIVIDAD:
         - Si el médico dictó síntomas o un diagnóstico pero NO especificó medicamentos, DEBES sugerir en "datosMejorados.prescripciones" el tratamiento farmacológico de primera línea estándar según guías de práctica clínica (fármaco, dosis, frecuencia y duración), priorizando los disponibles en el inventario de la clínica.
         - Si el médico dictó medicamentos, optimízalos con pautas de dosificación correctas en "datosMejorados.prescripciones".
         - Si el dictado es únicamente un saludo (ej. "Hola"), en "respuestaVoz" saluda amablemente y orienta: "Hola doctor, he activado el co-piloto clínico. Puede dictar los síntomas del paciente o medicamentos para estructurar la receta." y en "datosMejorados.historialClinico" sugiere un ejemplo de dictado clínico.
         - Si el audio no contiene voz perceptible, está en silencio, o el dictado no contiene información médica comprensible, en "respuestaVoz" indica: "Doctor, no se captó audio clínico con claridad. Por favor presione el micrófono y mencione los síntomas o fármacos del paciente.", y deja las listas de prescripciones vacías [].
      4. OPTIMIZACIÓN FARMACOLÓGICA: Sugiere alternativas genéricas seguras o de menor costo en "optimizacionFarmacologica".
      5. CÁLCULO DE DOSIS: Si el médico solicita calcular dosis pediátrica o por peso, marca requiereCalculoDosis en true.
      6. ESCUDO CLÍNICO Y SEGURIDAD FARMACOLÓGICA (ALERGIAS):
         - Si el paciente presenta alergias registradas ("${datosPaciente?.alergias || 'Ninguna'}"):
           Verifica exhaustivamente si alguno de los fármacos dictados o sugeridos entra en conflicto directo, pertenece a la misma familia o presenta reactividad cruzada (ejemplo: Penicilinas / Amoxicilina / Cefalosporinas; AINEs / Ibuprofeno / Ketorolaco / Aspirina; Sulfonamidas / Trimetoprim).
         - Retorna en "alertaAlergia" si se detecta riesgo:
           {
             "detectada": true o false,
             "farmacoRiesgo": "Nombre del medicamento con riesgo",
             "alergiaPaciente": "Alergia registrada del paciente",
             "mensaje": "Explicación médica de la contraindicación",
             "gravedad": "critica" o "moderada",
             "alternativaSegura": "Fármaco alternativo de distinta familia farmacológica"
           }
      7. DETECCIÓN DE INTERACCIONES MEDICAMENTOSAS (DROGA-DROGA):
         - Analiza la combinación de todos los medicamentos prescritos.
         - Detecta duplicidades peligrosas (ej: dos AINEs juntos como Ketorolaco + Ibuprofeno), AINE + Anticoagulante, ISRS + Tramadol, etc.
         - Retorna en "interaccionesMedicamentosas": [
           {
             "farmacoA": "Fármaco 1",
             "farmacoB": "Fármaco 2",
             "gravedad": "critica" | "alta" | "moderada",
             "mensaje": "Explicación clara del riesgo fisiopatológico o clínico"
           }
         ]

      Retorna JSON ESTRICTO con este esquema exacto:
      {
         "respuestaVoz": "Breve confirmación clínica del dictado procesado (máximo 2 oraciones)",
         "datosExtraidos": { 
           "historialClinico": "Transcripción textual del dictado del médico", 
           "prescripciones": [
             { 
               "nombre": "Nombre del fármaco", 
               "claveInsumo": "",
               "dosis": "500mg", 
               "cantidadDosis": 500,
               "unidadDosis": "mg",
               "frecuencia": "Cada 8 horas",  
               "frecuenciaValor": 1,
               "periodoHoras": 8,
               "duracion": "5 días", 
               "indicaciones": "Instrucciones de administración",
               "requiereCalculoDosis": false 
             }
           ] 
         },
         "datosMejorados": { 
           "historialClinico": "Diagnóstico y evolución estructurados formalmente", 
           "prescripciones": [
             { 
               "nombre": "Nombre del fármaco", 
               "claveInsumo": "",
               "dosis": "500mg", 
               "cantidadDosis": 500,
               "unidadDosis": "mg",
               "frecuencia": "Cada 8 horas",  
               "frecuenciaValor": 1,
               "periodoHoras": 8,
               "duracion": "5 días", 
               "indicaciones": "Instrucciones optimizadas",
               "requiereCalculoDosis": false 
             }
           ] 
         },
         "optimizacionFarmacologica": [
            { "original": "Nombre dictado", "sugerida": "Nombre alternativa", "razon": "Justificación clínica o económica", "tipo": "clinica" }
         ],
         "alertaAlergia": {
            "detectada": false,
            "farmacoRiesgo": null,
            "alergiaPaciente": null,
            "mensaje": null,
            "gravedad": null,
            "alternativaSegura": null
         },
         "interaccionesMedicamentosas": []
      }
    `;

    const mockRespuesta = {
      respuestaVoz: textoTranscrito 
        ? "Doctor, he procesado su dictado clínico. He estructurado la receta para su revisión."
        : "Doctor, no se captó audio clínico con claridad. Por favor presione el micrófono para dictar nuevamente.",
      datosExtraidos: {
        historialClinico: textoTranscrito || "",
        prescripciones: []
      },
      datosMejorados: {
        historialClinico: textoTranscrito ? `Resumen clínico: ${textoTranscrito}` : "",
        prescripciones: []
      },
      optimizacionFarmacologica: [],
      alertaAlergia: {
        detectada: false,
        farmacoRiesgo: null,
        alergiaPaciente: null,
        mensaje: null,
        gravedad: null,
        alternativaSegura: null
      },
      interaccionesMedicamentosas: []
    };

    let promptOrParts = prompt;
    if (tieneAudio) {
      promptOrParts = [
        {
          inlineData: {
            mimeType: audioData.mimeType || 'audio/webm',
            data: audioData.base64
          }
        },
        prompt
      ];
    }

    const { data, isFallback } = await this._safeGenerateJSON(promptOrParts, mockRespuesta, { noCache: true });

    // Sanitizar y garantizar estructura limpia del asistente clínico
    let alertaAlergia = data?.alertaAlergia && typeof data.alertaAlergia === 'object' && data.alertaAlergia.detectada
      ? data.alertaAlergia
      : null;

    // Capa de doble verificación determinista de alergias si el paciente tiene antecedentes
    const todasPrescripciones = [
      ...(Array.isArray(data?.datosExtraidos?.prescripciones) ? data.datosExtraidos.prescripciones : []),
      ...(Array.isArray(data?.datosMejorados?.prescripciones) ? data.datosMejorados.prescripciones : [])
    ];

    if (datosPaciente && datosPaciente.alergias) {
      const a = String(datosPaciente.alergias).toLowerCase();
      const penicilinas = ['penicilina', 'amoxicilina', 'ampicilina', 'cefalexina', 'ceftriaxona', 'clavulánico', 'clavulanico', 'piperacilina', 'meropenem', 'ampicil'];
      const aines = ['ibuprofeno', 'aspirina', 'naproxeno', 'ketorolaco', 'diclofenaco', 'meloxicam', 'piroxicam', 'aines', 'acido acetilsalicilico', 'indometacina'];
      const sulfas = ['sulfametoxazol', 'trimetoprim', 'sulfa', 'sulfas', 'bactrim'];

      for (const p of todasPrescripciones) {
        const med = (p.nombre || '').toLowerCase();
        if (!med) continue;

        let conflictoDetectado = false;
        let razon = '';
        let alt = '';

        if (a.includes('penicil') && penicilinas.some(pen => med.includes(pen))) {
          conflictoDetectado = true;
          razon = `El paciente presenta alergia a Penicilinas / Betalactámicos y se detectó prescripción de ${p.nombre}. Riesgo severo de hipersensibilidad o anafilaxia.`;
          alt = 'Macrólidos (ej. Azitromicina, Claritromicina) o Lincosamidas previa valoración clínica.';
        } else if ((a.includes('aine') || a.includes('aspirina') || a.includes('ibuprofeno')) && aines.some(ain => med.includes(ain))) {
          conflictoDetectado = true;
          razon = `El paciente presenta antecedente de alergia/intolerancia a AINEs y se prescribió ${p.nombre}.`;
          alt = 'Paracetamol / Acetaminofén a dosis controlada o analgésico no-AINE.';
        } else if (a.includes('sulfa') && sulfas.some(s => med.includes(s))) {
          conflictoDetectado = true;
          razon = `El paciente tiene alergia a Sulfas y se detectó prescripción de ${p.nombre}.`;
          alt = 'Antimicrobiano de familia distinta (ej. Macrólido o Quinolona según antibiograma).';
        }

        if (conflictoDetectado) {
          alertaAlergia = {
            detectada: true,
            farmacoRiesgo: p.nombre,
            alergiaPaciente: datosPaciente.alergias,
            mensaje: razon,
            gravedad: 'critica',
            alternativaSegura: alt
          };
          break;
        }
      }
    }

    // Capa de doble verificación determinista de interacciones farmacológicas
    let interacciones = Array.isArray(data?.interaccionesMedicamentosas) ? [...data.interaccionesMedicamentosas] : [];
    const listaPrescCheck = data?.datosMejorados?.prescripciones?.length 
      ? data.datosMejorados.prescripciones 
      : (data?.datosExtraidos?.prescripciones || []);

    if (listaPrescCheck.length >= 2) {
      const aines = ['ibuprofeno', 'ketorolaco', 'diclofenaco', 'naproxeno', 'meloxicam', 'aspirina', 'ácido acetilsalicílico', 'indometacina', 'celecoxib', 'piroxicam'];
      const anticoagulantes = ['warfarina', 'acenocumarol', 'rivaroxaban', 'apixaban', 'dabigatran', 'enoxaparina', 'heparina', 'clopidogrel'];
      const ieca_ara2 = ['enalapril', 'captopril', 'losartan', 'losartán', 'valsartan', 'valsartán', 'lisinopril', 'telmisartan'];
      const ahorradores_k = ['espironolactona', 'amilorida', 'eplerenona'];
      const serotoninergicos = ['fluoxetina', 'sertralina', 'escitalopram', 'paroxetina', 'duloxetina', 'venlafaxina'];
      const opioides = ['tramadol', 'codeina', 'codeína', 'morfina', 'buprenorfina'];

      // Duplicidad de AINEs
      const ainesDetectados = listaPrescCheck.filter(p => aines.some(a => (p.nombre || '').toLowerCase().includes(a)));
      if (ainesDetectados.length >= 2 && !interacciones.some(i => i.mensaje && i.mensaje.toLowerCase().includes('aine'))) {
        interacciones.push({
          farmacoA: ainesDetectados[0].nombre,
          farmacoB: ainesDetectados[1].nombre,
          gravedad: 'alta',
          mensaje: `Duplicidad de AINEs (${ainesDetectados[0].nombre} + ${ainesDetectados[1].nombre}). Aumenta significativamente el riesgo de sangrado gastrointestinal y daño renal agudo sin aportar mayor analgesia.`
        });
      }

      // AINE + Anticoagulante
      const antiCoag = listaPrescCheck.find(p => anticoagulantes.some(a => (p.nombre || '').toLowerCase().includes(a)));
      const aine = listaPrescCheck.find(p => aines.some(a => (p.nombre || '').toLowerCase().includes(a)));
      if (antiCoag && aine && !interacciones.some(i => i.gravedad === 'critica')) {
        interacciones.push({
          farmacoA: antiCoag.nombre,
          farmacoB: aine.nombre,
          gravedad: 'critica',
          mensaje: `Interacción Crítica: Combinación de anticoagulante (${antiCoag.nombre}) con AINE (${aine.nombre}). Elevado riesgo de sangrado digestivo o sistémico.`
        });
      }

      // IECA/ARA2 + Espironolactona
      const ieca = listaPrescCheck.find(p => ieca_ara2.some(a => (p.nombre || '').toLowerCase().includes(a)));
      const espiro = listaPrescCheck.find(p => ahorradores_k.some(a => (p.nombre || '').toLowerCase().includes(a)));
      if (ieca && espiro && !interacciones.some(i => i.mensaje && i.mensaje.includes('hiperpotasemia'))) {
        interacciones.push({
          farmacoA: ieca.nombre,
          farmacoB: espiro.nombre,
          gravedad: 'moderada',
          mensaje: `Riesgo de hiperpotasemia severa entre ${ieca.nombre} y ${espiro.nombre}. Monitorear niveles de potasio y función renal.`
        });
      }

      // ISRS + Opioide
      const isrs = listaPrescCheck.find(p => serotoninergicos.some(a => (p.nombre || '').toLowerCase().includes(a)));
      const opio = listaPrescCheck.find(p => opioides.some(a => (p.nombre || '').toLowerCase().includes(a)));
      if (isrs && opio && !interacciones.some(i => i.mensaje && i.mensaje.includes('serotonin'))) {
        interacciones.push({
          farmacoA: isrs.nombre,
          farmacoB: opio.nombre,
          gravedad: 'alta',
          mensaje: `Riesgo de Síndrome Serotoninérgico por coadministración de ${isrs.nombre} con ${opio.nombre}.`
        });
      }
    }

    let respuestaVozFinal = typeof data?.respuestaVoz === 'string' && data.respuestaVoz.length > 0 
      ? data.respuestaVoz 
      : (textoTranscrito ? "Dictado procesado correctamente." : "Doctor, no se captó audio clínico con claridad.");

    if (alertaAlergia && alertaAlergia.detectada) {
      respuestaVozFinal = `¡Atención Doctor! El paciente tiene registrado riesgo de alergia a ${alertaAlergia.farmacoRiesgo}. ${respuestaVozFinal}`;
    }

    const resultadoLimpio = {
      respuestaVoz: respuestaVozFinal,
      datosExtraidos: {
        historialClinico: data?.datosExtraidos?.historialClinico || textoTranscrito || "",
        prescripciones: Array.isArray(data?.datosExtraidos?.prescripciones) ? data.datosExtraidos.prescripciones : []
      },
      datosMejorados: {
        historialClinico: data?.datosMejorados?.historialClinico || data?.datosExtraidos?.historialClinico || textoTranscrito || "",
        prescripciones: Array.isArray(data?.datosMejorados?.prescripciones) ? data.datosMejorados.prescripciones : []
      },
      optimizacionFarmacologica: Array.isArray(data?.optimizacionFarmacologica) ? data.optimizacionFarmacologica : [],
      alertaAlergia: alertaAlergia || {
        detectada: false,
        farmacoRiesgo: null,
        alergiaPaciente: null,
        mensaje: null,
        gravedad: null,
        alternativaSegura: null
      },
      interaccionesMedicamentosas: interacciones
    };

    return {
      analisis: resultadoLimpio,
      isFallback: isFallback
    };
  }

  // --- MÉTODOS DE AGENTE ADMINISTRATIVO (J.A.R.V.I.S.) ---

  async procesarComandoAdministrativo(comandoDeTexto, historial = [], audioData = null, imageData = null) {
    this._init();
    
    const tieneAudio = audioData && audioData.base64;
    const tieneImagen = imageData && imageData.base64;
    const cmdLower = (comandoDeTexto || '').toLowerCase().trim();

    // 1. Detección Rápida por Patrones de Respaldo Clínico/Conversacional (Fallback)
    let intencionPattern = null;

    if (/^(hola|buenos días|buenas tardes|buenas noches|saludos|hey|jarvis)/i.test(cmdLower) && !tieneImagen) {
      intencionPattern = {
        accion: "CONVERSACION",
        datos: {},
        busqueda: "",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Hola. Soy J.A.R.V.I.S., su asistente de gestión médica e inteligencia hospitalaria. ¿En qué le puedo asistir hoy?"
      };
    } else if (/(ir a|abrir|abre|pantalla|módulo|ver|mostrar)\s+(citas|agenda|calendario)/i.test(cmdLower) || cmdLower === 'citas') {
      intencionPattern = {
        accion: "NAVEGACION",
        datos: { ruta: "/citas" },
        busqueda: "citas",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Abriendo el módulo de Agenda y Citas Médicas."
      };
    } else if (/(ir a|abrir|abre|pantalla|módulo|ver|mostrar)\s+(facturas|facturación)/i.test(cmdLower) || cmdLower === 'facturas') {
      intencionPattern = {
        accion: "NAVEGACION",
        datos: { ruta: "/facturas" },
        busqueda: "facturas",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Dirigiéndome al módulo de Facturación Comercial."
      };
    } else if (/(ir a|abrir|abre|pantalla|módulo|ver|mostrar)\s+(pacientes|expedientes)/i.test(cmdLower) || cmdLower === 'pacientes') {
      intencionPattern = {
        accion: "NAVEGACION",
        datos: { ruta: "/pacientes" },
        busqueda: "pacientes",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Abriendo la cartera de Expedientes de Pacientes."
      };
    } else if (/(ir a|abrir|abre|pantalla|módulo|ver|mostrar)\s+(recetas|recetario)/i.test(cmdLower) || cmdLower === 'recetas') {
      intencionPattern = {
        accion: "NAVEGACION",
        datos: { ruta: "/recetas" },
        busqueda: "recetas",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Abriendo el historial de Recetas Médicas."
      };
    } else if (/(ir a|abrir|abre|pantalla|módulo|ver|mostrar)\s+(cotizaciones|presupuestos)/i.test(cmdLower) || cmdLower === 'cotizaciones') {
      intencionPattern = {
        accion: "NAVEGACION",
        datos: { ruta: "/cotizaciones" },
        busqueda: "cotizaciones",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Dirigiéndome al módulo de Cotizaciones."
      };
    } else if (/(ir a|abrir|abre|pantalla|módulo|ver|mostrar)\s+(laboratorio|estudios)/i.test(cmdLower) || cmdLower === 'laboratorio') {
      intencionPattern = {
        accion: "NAVEGACION",
        datos: { ruta: "/laboratorio" },
        busqueda: "laboratorio",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Accediendo al panel de Laboratorio Clínico."
      };
    } else if (/(ir a|abrir|abre|pantalla|módulo|ver|mostrar)\s+(inicio|dashboard|home)/i.test(cmdLower) || cmdLower === 'inicio') {
      intencionPattern = {
        accion: "NAVEGACION",
        datos: { ruta: "/dashboard" },
        busqueda: "inicio",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Navegando al centro de inteligencia y métricas principales."
      };
    } else if (/^(quién eres|qué puedes hacer|ayuda)/i.test(cmdLower)) {
      intencionPattern = {
        accion: "CONVERSACION",
        datos: {},
        busqueda: "",
        comandoTranscrito: comandoDeTexto || "",
        respuestaVoz: "Puedo auto-registrar pacientes por voz, texto o foto de credencial INE, consultar stock en farmacia, agendar citas y enviar WhatsApps."
      };
    }

    // 2. Ejecución Agéntica con Gemini Function Calling (Tools)
    if (this.genAI) {
      try {
        const modelInstance = this.genAI.getGenerativeModel({
          model: this.workingModelName || "gemini-3.6-flash",
          tools: [{ functionDeclarations: jarvisTools.declaraciones }]
        });

        let historialTexto = '';
        if (historial && historial.length > 0) {
          historialTexto = `\nContexto previo:\n` + historial.map(m => `[${m.rol === 'user' ? 'Usuario' : 'Jarvis'}]: ${m.texto}`).join('\n') + `\n`;
        }

        const promptInstruccion = `
          Eres J.A.R.V.I.S., el Agente Autónomo de Inteligencia Hospitalaria.
          ${historialTexto}
          ${tieneImagen ? 'Escanea minuciosamente el documento o credencial (INE / Identificación) adjunto. Extrae el nombre, apellidos, CURP, fecha de nacimiento, sexo y dirección, e invoca "registrarPaciente" para darlo de alta.' : tieneAudio ? 'Escucha la orden médica en el audio adjunto.' : `Orden del usuario: "${comandoDeTexto}"`}

          Tienes a tu disposición herramientas clínicas para interactuar con la Base de Datos en tiempo real.
          Si la orden requiere acciones (registrar pacientes, consultar medicamentos, agendar citas, enviar WhatsApp, ver pacientes), invoca las herramientas apropiadas.
          Puedes encadenar múltiples herramientas si la orden lo solicita.
        `;

        let contentParts = promptInstruccion;
        if (tieneImagen) {
          contentParts = [
            {
              inlineData: {
                mimeType: imageData.mimeType || 'image/jpeg',
                data: imageData.base64
              }
            },
            promptInstruccion
          ];
        } else if (tieneAudio) {
          contentParts = [
            {
              inlineData: {
                mimeType: audioData.mimeType || 'audio/webm',
                data: audioData.base64
              }
            },
            promptInstruccion
          ];
        }

        const result = await modelInstance.generateContent(contentParts);
        const response = await result.response;
        const functionCalls = response.functionCalls();

        // 🛠️ Si Gemini decidió llamar a una o más herramientas:
        if (functionCalls && functionCalls.length > 0) {
          console.log(`🤖 Jarvis ejecutando ${functionCalls.length} herramientas en MongoDB...`, functionCalls.map(f => f.name));
          
          const accionesEjecutadas = [];
          for (const call of functionCalls) {
            const ejecutor = jarvisTools.ejecutores[call.name];
            if (ejecutor) {
              const resTool = await ejecutor(call.args);
              accionesEjecutadas.push({
                herramienta: call.name,
                parametros: call.args,
                resultado: resTool
              });
            }
          }

          // Enviar los resultados a Gemini para generar la locución final sintetizada
          const promptSintesis = `
            Eres J.A.R.V.I.S. El usuario ordenó: "${comandoDeTexto || 'orden por voz'}".
            Se ejecutaron con éxito las siguientes herramientas en el hospital:
            ${JSON.stringify(accionesEjecutadas, null, 2)}

            Genera una respuesta formal, servicial, leal y concisa (máximo 2 oraciones) informando al usuario el resultado de lo realizado.
          `;

          let respuestaVoz = "He completado las acciones solicitadas en el sistema hospitalario.";
          try {
            const sintesisResult = await this.genAI.getGenerativeModel({ model: "gemini-3.6-flash" }).generateContent(promptSintesis);
            respuestaVoz = (await sintesisResult.response).text().trim();
          } catch(sintesisErr){}

          // Determinar si alguna acción fue de navegación
          const accionNav = accionesEjecutadas.find(a => a.herramienta === 'navegarModulo');
          const rutaNav = accionNav?.resultado?.ruta || null;

          return {
            accion: 'MULTITAREA',
            comandoTranscrito: comandoDeTexto || "Comando de voz procesado",
            accionesEjecutadas: accionesEjecutadas,
            respuestaVoz: respuestaVoz,
            data: {
              ruta: rutaNav,
              acciones: accionesEjecutadas
            }
          };
        }
      } catch (agentErr) {
        console.warn("⚠️ Gemini Agent Function Calling aviso:", agentErr.message);
      }
    }

    // 3. Fallback a Prompt Clásico Estructurado o Patrón
    const promptFallback = `
      Eres J.A.R.V.I.S., asistente administrativo hospitalario.
      ${tieneAudio ? 'Escucha el audio adjunto.' : `Instrucción: "${comandoDeTexto}"`}

      Retorna JSON ESTRICTO:
      {
        "accion": "CREAR_PACIENTE" | "BUSCAR_PACIENTE" | "CREAR_CLIENTE" | "BUSCAR_CLIENTE" | "BUSCAR_RECETAS" | "BUSCAR_COTIZACIONES" | "BUSCAR_LABORATORIO" | "BUSCAR_FACTURAS" | "REPORTE_FINANCIERO" | "NAVEGACION" | "CONVERSACION" | "DESCONOCIDO",
        "datos": {},
        "busqueda": "",
        "comandoTranscrito": "Transcripción literal",
        "respuestaVoz": "Respuesta formal y servicial (máximo 2 oraciones)"
      }
    `;

    const fallback = intencionPattern || {
      accion: "CONVERSACION",
      datos: {},
      busqueda: "",
      comandoTranscrito: comandoDeTexto || "",
      respuestaVoz: `A sus órdenes. He recibido su instrucción. ¿En qué módulo o búsqueda desea que le asista?`
    };

    let promptOrParts = promptFallback;
    if (tieneAudio) {
      promptOrParts = [
        {
          inlineData: {
            mimeType: audioData.mimeType || 'audio/webm',
            data: audioData.base64
          }
        },
        promptFallback
      ];
    }

    const result = await this._safeGenerateJSON(promptOrParts, fallback, { noCache: true });
    return result.data;
  }

  // --- EXTRACCIÓN DE DATOS DE CREDENCIAL / INE (OCR VISIÓN) ---
  async extraerDatosINE(imageBase64, mimeType = 'image/jpeg') {
    this._init();
    if (!this.genAI) {
      return {
        success: false,
        error: "Servicio de IA no disponible"
      };
    }

    const prompt = `
      Eres un experto en reconocimiento óptico y extracción de datos de credenciales oficiales mexicanas (INE, IFE, Licencia de Conducir, Pasaporte o Documentos de Identidad).
      Analiza minuciosamente la imagen adjunta y extrae los campos personales con máxima precisión.

      Retorna ÚNICAMENTE un JSON con este formato estricto:
      {
        "nombre": "Nombre(s) de pila",
        "apellidoPaterno": "Primer apellido",
        "apellidoMaterno": "Segundo apellido (si existe)",
        "curp": "CURP a 18 caracteres en mayúsculas (si es legible)",
        "fechaNacimiento": "YYYY-MM-DD",
        "genero": "Masculino" | "Femenino" | "Otro",
        "direccion": "Dirección completa legible (calle, número, colonia, código postal)",
        "entidadFederativa": "Estado (ej: Ciudad de México, Jalisco, Puebla)",
        "municipio": "Municipio o Alcaldía"
      }
    `;

    const contentParts = [
      {
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: imageBase64
        }
      },
      prompt
    ];

    const fallback = {
      nombre: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      curp: '',
      fechaNacimiento: '',
      genero: 'Otro',
      direccion: ''
    };

    const { data } = await this._safeGenerateJSON(contentParts, fallback);

    // ⚡ Post-procesamiento Inteligente y Normalización
    const resultado = { ...data };

    // 1. Normalizar Género a Enum estricto ('Masculino', 'Femenino', 'Otro')
    const g = (resultado.genero || '').toUpperCase();
    if (g.startsWith('MASC') || g === 'H' || g === 'HOMBRE' || g === 'M') {
      resultado.genero = 'Masculino';
    } else if (g.startsWith('FEM') || g === 'F' || g === 'MUJER') {
      resultado.genero = 'Femenino';
    } else {
      resultado.genero = 'Otro';
    }

    // 2. Extraer y formatear Fecha de Nacimiento a YYYY-MM-DD
    if (resultado.fechaNacimiento) {
      const matchFecha = String(resultado.fechaNacimiento).match(/(\d{4})[-/](\d{2})[-/](\d{2})/);
      if (matchFecha) {
        resultado.fechaNacimiento = `${matchFecha[1]}-${matchFecha[2]}-${matchFecha[3]}`;
      } else {
        const d = new Date(resultado.fechaNacimiento);
        if (!isNaN(d.getTime())) {
          resultado.fechaNacimiento = d.toISOString().split('T')[0];
        }
      }
    }

    // 3. Inferencia desde CURP si faltó fecha o género
    const curpLimpio = (resultado.curp || '').toUpperCase().trim();
    if (curpLimpio && curpLimpio.length >= 10) {
      resultado.curp = curpLimpio;
      const anioDigitos = parseInt(curpLimpio.slice(4, 6), 10);
      const mes = curpLimpio.slice(6, 8);
      const dia = curpLimpio.slice(8, 10);
      const sexoLetra = curpLimpio.charAt(10);

      if (!resultado.fechaNacimiento || resultado.fechaNacimiento.length < 10) {
        const anioFull = anioDigitos > 30 ? `19${curpLimpio.slice(4, 6)}` : `20${curpLimpio.slice(4, 6)}`;
        resultado.fechaNacimiento = `${anioFull}-${mes}-${dia}`;
      }

      if (resultado.genero === 'Otro') {
        if (sexoLetra === 'H') resultado.genero = 'Masculino';
        if (sexoLetra === 'M') resultado.genero = 'Femenino';
      }
    }

    return resultado;
  }

  // --- INTERPRETACIÓN INTELIGENTE DE CÓDIGOS QR / PDF417 ---
  async interpretarTextoQR(contenidoQR) {
    this._init();
    if (!this.genAI) {
      return {
        nombre: '',
        apellidoPaterno: '',
        curp: ''
      };
    }

    const prompt = `
      Eres un analizador inteligente de datos codificados en códigos QR y de barras (Credenciales INE México, Carnets IMSS/ISSSTE, Cédulas de Identificación Fiscal SAT o Recetas Médicas).
      Texto o datos contenidos en el código QR:
      """
      ${contenidoQR}
      """

      Interpreta la cadena y extrae los datos de la persona o paciente.
      Retorna ÚNICAMENTE un JSON con esta estructura exacta:
      {
        "nombre": "Nombre(s)",
        "apellidoPaterno": "Primer apellido",
        "apellidoMaterno": "Segundo apellido (si existe)",
        "curp": "CURP a 18 caracteres (si existe)",
        "fechaNacimiento": "YYYY-MM-DD (si se puede determinar)",
        "genero": "Masculino" | "Femenino" | "Otro",
        "direccion": "Dirección completa (si existe)",
        "telefono": "Teléfono (si existe)",
        "entidadFederativa": "Estado (si existe)",
        "municipio": "Municipio (si existe)"
      }
    `;

    const fallback = {
      nombre: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      curp: '',
      fechaNacimiento: '',
      genero: 'Otro'
    };

    const { data } = await this._safeGenerateJSON(prompt, fallback);
    return data;
  }

  // 🎙️ Transcripción inteligente de notas de voz de WhatsApp con Gemini Multimodal
  async transcribirAudioWhatsApp(audioBase64, mimeType = 'audio/ogg') {
    this._init();
    if (!this.genAI) {
      return { transcripcion: '', intencionPrincipal: 'otro' };
    }

    const cleanMime = (mimeType || 'audio/ogg').split(';')[0].trim();
    const prompt = `
      Escucha atentamente el audio adjunto de un paciente que se comunica por WhatsApp con una clínica y laboratorio médico.
      Transcribe de manera exacta, clara y literal lo que dice la persona en español.
      Si el audio contiene errores de pronunciación o modismos cotidianos, transcríbelos de forma coherente.
      
      Retorna ÚNICAMENTE un objeto JSON:
      {
        "transcripcion": "Texto transcrito aquí...",
        "intencionPrincipal": "consulta_turno" | "consulta_resultados" | "agendar_cita" | "duda_medica" | "saludo" | "otro"
      }
    `;

    const parts = [
      {
        inlineData: {
          mimeType: cleanMime,
          data: audioBase64
        }
      },
      prompt
    ];

    const fallback = {
      transcripcion: '',
      intencionPrincipal: 'otro'
    };

    const { data } = await this._safeGenerateJSON(parts, fallback);
    return data;
  }

  // 🖼️ Análisis visual inteligente de imágenes de WhatsApp (INE / Recetas / Consultas)
  async analizarImagenWhatsApp(imageBase64, mimeType = 'image/jpeg') {
    this._init();
    if (!this.genAI) {
      return {
        tipoDocumento: 'otro',
        datosExtraidos: {},
        resumenVisual: 'Imagen adjunta recibida',
        mensajeRespuestaSugerido: 'Hemos recibido tu imagen. Un asesor de recepción la revisará en breve.'
      };
    }

    const cleanMime = (mimeType || 'image/jpeg').split(';')[0].trim();
    const prompt = `
      Eres un asistente médico inteligente para WhatsApp en una clínica y laboratorio médico.
      Analiza la imagen adjunta enviada por el paciente:
      
      1. Si es una IDENTIFICACIÓN OFICIAL de México (INE / IFE / Cédula Profesional / Pasaporte / Licencia):
         - Extrae: curp (18 caracteres), nombre, apellidoPaterno, apellidoMaterno, fechaNacimiento (YYYY-MM-DD), genero ('Masculino'|'Femenino'|'Otro'), direccion.
         - tipoDocumento: "ine"
      2. Si es una RECETA MÉDICA o SOLICITUD DE ANÁLISIS CLÍNICOS:
         - Extrae: medico, institucion, medicamentos (array de strings), estudiosSolicitados (array de strings), indicaciones.
         - tipoDocumento: "receta"
      3. Si es una FOTO CLÍNICA o de ESTUDIO / RESULTADO PREVIO:
         - Describe brevemente y da una sugerencia empática de valoración presencial.
         - tipoDocumento: "foto_clinica"
      4. Si es otro tipo de imagen:
         - tipoDocumento: "otro"
         
      Retorna ÚNICAMENTE un JSON con este esquema:
      {
        "tipoDocumento": "ine" | "receta" | "foto_clinica" | "otro",
        "datosExtraidos": {
          "nombre": "",
          "apellidoPaterno": "",
          "apellidoMaterno": "",
          "curp": "",
          "fechaNacimiento": "",
          "genero": "Masculino" | "Femenino" | "Otro",
          "direccion": "",
          "medico": "",
          "medicamentos": [],
          "estudiosSolicitados": []
        },
        "resumenVisual": "Descripción concisa en 1 línea de lo detectado",
        "mensajeRespuestaSugerido": "Mensaje amable y empático para responder al paciente por WhatsApp."
      }
    `;

    const parts = [
      {
        inlineData: {
          mimeType: cleanMime,
          data: imageBase64
        }
      },
      prompt
    ];

    const fallback = {
      tipoDocumento: 'otro',
      datosExtraidos: {},
      resumenVisual: 'Imagen adjunta recibida',
      mensajeRespuestaSugerido: 'Hemos recibido tu imagen. Un asesor de recepción la revisará en breve.'
    };

    const { data } = await this._safeGenerateJSON(parts, fallback);
    return data;
  }
}

module.exports = new GeminiService();

