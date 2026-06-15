const { GoogleGenerativeAI } = require("@google/generative-ai");

class GeminiService {
  constructor() {
    this.genAI = null;
    this.model = null;
  }

  _init() {
    if (!this.genAI) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) {
        let cleanKey = apiKey.trim();
        cleanKey = cleanKey.startsWith('tuAI') ? cleanKey.substring(2) : cleanKey;
        try {
          this.genAI = new GoogleGenerativeAI(cleanKey);
          // Usamos 2.0-flash por ser el más moderno y disponible según el escaneo previo
          this.model = this.genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
          console.log("🚀 GeminiService: Inicializado con modelo gemini-2.5-flash");
        } catch(error) {
          console.error("❌ GeminiService: Error crítico en inicialización:", error.message);
        }
      }
    }
  }

  /**
   * Ejecuta una llamada a Gemini de forma segura con reintentos y parsing robusto.
   * @private
   */
  async _safeGenerateJSON(prompt, fallbackData) {
    this._init();
    
    if (!this.model) {
      console.warn("⚠️ GeminiService: Sin API KEY o Modelo. Usando respaldo inmediato.");
      return { data: fallbackData, isFallback: true };
    }

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
      if (!jsonMatch) throw new Error("La respuesta no contiene un bloque JSON válido.");
      
      return { data: JSON.parse(jsonMatch[0].trim()), isFallback: false };
    } catch (error) {
      console.error(`⚠️ GeminiService: Fallo en la llamada (${error.message}). Activando motor de contingencia.`);
      return { data: fallbackData, isFallback: true };
    }
  }

  // --- MÉTODOS PÚBLICOS ---

  async recomendarTratamiento(datosPaciente, diagnosticoCIE11, farmacosDisponibles) {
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

  async extraerHistoriaClinicaAmbiental(textoTranscrito, datosPaciente = null) {
    const prompt = `
      Eres el Asistente Médico Inteligente Co-Piloto. Analiza este dictado médico literal:
      "${textoTranscrito}"
      
      TAREA:
      1. Genera la receta estructurada (datosExtraidos vs datosMejorados).
      2. OPTIMIZACIÓN FARMACOLÓGICA: Sugiere alternativas (económicas/clínicas).
      3. CÁLCULO DE DOSIS: Si el médico dice explícitamente "dosis" o "calcula la dosis" asociado a los gramos/mg del medicamento emparejado, pon requiereCalculoDosis en true.

      Retorna JSON ESTRICTO con este esquema exacto para las prescripciones:
      {
         "respuestaVoz": "Breve saludo y resumen",
         "datosExtraidos": { 
           "historialClinico": "Resumen literal", 
           "prescripciones": [
             { 
               "nombre": "Nombre del fármaco", 
               "claveInsumo": "Clave en cuadro básico (si se conoce)",
               "dosis": "Ej. 500mg (o 10mg por kilo)", 
               "cantidadDosis": 500,
               "unidadDosis": "mg" // Usa 'mg/kg' si el dictado dice 'por kilo' o 'por kg',
               "frecuencia": "Ej. Cada 8h",  
               "frecuenciaValor": 1,
               "periodoHoras": 8,
               "duracion": "Ej. 5 días", 
               "indicaciones": "Instrucciones",
               "requiereCalculoDosis": false 
             }
           ] 
         },
         "datosMejorados": { 
           "historialClinico": "Diagnóstico estructurado", 
           "prescripciones": [
             { 
               "nombre": "Nombre del fármaco", 
               "claveInsumo": "Clave en cuadro básico (si se conoce)",
               "dosis": "Ej. 500mg", 
               "cantidadDosis": 500,
               "unidadDosis": "mg" // Usa 'mg/kg' si es por peso,
               "frecuencia": "Ej. Cada 8h",  
               "frecuenciaValor": 1,
               "periodoHoras": 8,
               "duracion": "Ej. 5 días", 
               "indicaciones": "Instrucciones optimizadas",
               "requiereCalculoDosis": false 
             }
           ] 
         },
         "optimizacionFarmacologica": [
            { "original": "Nombre dictado", "sugerida": "Nombre alternativa", "razon": "Justificación breve", "tipo": "economica" | "clinica" }
         ]
      }
    `;

    // El motor de contingencia para dictado
    const mockRespuesta = {
      respuestaVoz: "Doctor, he procesado su dictado. He incluido sugerencias de optimización para su revisión.",
      datosExtraidos: {
        historialClinico: textoTranscrito || "No se detectó texto claro.",
        prescripciones: []
      },
      datosMejorados: {
        historialClinico: "Paciente evaluado durante consulta. " + (textoTranscrito ? `Resumen: ${textoTranscrito.substring(0, 100)}` : ""),
        prescripciones: []
      },
      optimizacionFarmacologica: []
    };

    // Intento básico de extraer medicamentos y sugerir si la IA falla (Mock de emergencia optimizado)
    const palabras = textoTranscrito ? textoTranscrito.split(' ') : [];
    const probablesMedicos = palabras.filter(p => p.length > 4 && /^[A-Z]/.test(p)); // Palabras que empiezan con Mayúscula

    if (probablesMedicos.length > 0 || (textoTranscrito && textoTranscrito.toLowerCase().includes('paracetamol'))) {
      const nombreMed = probablesMedicos[0] || "Paracetamol";
      const presc = { 
        nombre: nombreMed, 
        dosis: "Según dictado", 
        frecuencia: "Cada 8h", 
        duracion: "5 días", 
        indicaciones: "Vía oral. (Extracción por Modo de Contingencia)" 
      };
      mockRespuesta.datosExtraidos.prescripciones.push(presc);
      mockRespuesta.optimizacionFarmacologica.push({
        original: nombreMed,
        sugerida: `${nombreMed} Genérico`,
        razon: "Sugerencia automática de respaldo clínico.",
        tipo: "economica"
      });
    }

    const { data, isFallback } = await this._safeGenerateJSON(prompt, mockRespuesta);
    return {
      analisis: data,
      isFallback: isFallback
    };
  }

  // --- MÉTODOS DE AGENTE ADMINISTRATIVO (J.A.R.V.I.S.) ---

  async procesarComandoAdministrativo(comandoDeTexto, historial = []) {
    this._init();
    
    // Construir el bloque de historial si existe
    let historialTexto = '';
    if (historial && historial.length > 0) {
      historialTexto = `\n--- CONTEXTO RECIENTE DE LA CONVERSACION ---\n`;
      historial.forEach((msg) => {
        const autor = msg.rol === 'user' ? 'Usuario' : 'Jarvis';
        historialTexto += `[${autor}]: ${msg.texto}\n`;
      });
      historialTexto += `--------------------------------------------\n`;
      historialTexto += `Usa este contexto para inferir el significado del comando actual si el usuario omite nombres, fechas o detalles clave.\n\n`;
    }

    const prompt = `
      Eres J.A.R.V.I.S., un asistente administrativo inteligente de un sistema médico hospitalario.
      El usuario te dará una orden en lenguaje natural. Tu objetivo es convertir esa orden en una intención (Intent) estructurada para que el sistema informático pueda ejecutarla automáticamente.
      
      Los módulos principales son Pacientes y Clientes (Corporativos).
      ${historialTexto}
      Instrucción NUEVA del usuario: "${comandoDeTexto}"
      
      Reglas:
      1. Extrae los datos relevantes si es una orden administrativa. 
      2. Si falta un dato obligatorio, pon "No especificado" o invéntalo si tiene sentido.
      3. Genera una "respuestaVoz" muy al estilo de J.A.R.V.I.S. (formal, elegante, servicial y leal). Si el usuario solo te saluda o hace un comentario conversacional, responde amablemente.
      4. Si el usuario te saluda, bromea, o hace preguntas generales, usa la accion "CONVERSACION".

      Retorna JSON ESTRICTO sin comentarios, sin formato markdown, solo el objeto JSON puro con esta estructura exacta:
      {
        "accion": "CREAR_PACIENTE" o "BUSCAR_PACIENTE" o "CREAR_CLIENTE" o "BUSCAR_CLIENTE" o "BUSCAR_RECETAS" o "BUSCAR_COTIZACIONES" o "BUSCAR_LABORATORIO" o "BUSCAR_FACTURAS" o "REPORTE_FINANCIERO" o "NAVEGACION" o "CONVERSACION" o "DESCONOCIDO",
        "datos": {
          "nombre": "valor o vacio",
          "apellidoPaterno": "valor o vacio",
          "sexo": "Masculino, Femenino, Otro o vacio",
          "fechaNacimiento": "YYYY-MM-DD o vacio",
          "correo": "valor o vacio",
          "telefono": "valor o vacio",
          "rfc": "valor o vacio"
        },
        "busqueda": "término a buscar, o lugar al que navegar (ej: 'facturas', 'citas', 'configuracion', 'pacientes', 'inicio'), o vacio",
        "respuestaVoz": "Una respuesta natural, formal y servicial que leerá el asistente. MÁXIMO 2 ORACIONES."
      }

      REGLAS CLAVE:
      - Si el usuario dice "llévame a...", "abre la pantalla de...", "quiero ver...", usa "NAVEGACION" y en "busqueda" pon el destino clave (ej: facturas, citas, inicio).
      - Si el usuario pregunta "cuánto dinero...", "cuánto llevamos facturado...", "reporte de ventas", usa "REPORTE_FINANCIERO".
      - Para REPORTE_FINANCIERO deja respuestaVoz vacío o con una frase genérica, ya que el sistema inyectará la cifra exacta después.
      - Para CREAR o BUSCAR entidades, rellena "datos" o "busqueda" según corresponda.
      - MUY IMPORTANTE: Si el usuario usa pronombres (ej. "sus", "él", "ella", "ese", "imprímelo", "su receta") o no menciona un nombre explícitamente, OBLIGATORIAMENTE debes leer el "CONTEXTO RECIENTE" para deducir de qué o de quién está hablando, y colocar ese nombre deducido en el campo "busqueda" o en "datos". No dejes las búsquedas vacías si el sujeto se mencionó en el contexto anterior.
    `;

    const fallback = {
      accion: "DESCONOCIDO",
      datos: {},
      busqueda: "",
      respuestaVoz: "Lo siento, mis sistemas de comprensión profunda están temporalmente desconectados. Por favor, realiza la acción manualmente."
    };

    const result = await this._safeGenerateJSON(prompt, fallback);
    return result.data;
  }
}

module.exports = new GeminiService();
