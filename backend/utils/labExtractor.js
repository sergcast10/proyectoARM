/**
 * LabExtractor - Engine for parsing laboratory results
 * Based on Biometría Hemática (CBC) standards
 */

const LAB_PARAMETERS = {
    // Erythrocytes
    'RBC': {
        name: 'Eritrocitos',
        aliases: ['glóbulos rojos', 'eritrocitos', 'rbc', 'red blood cells'],
        unit: 'mill/µL',
        refRange: {
            male: '4.5 - 5.9',
            female: '4.1 - 5.1'
        },
        type: 'numeric'
    },
    'HGB': {
        name: 'Hemoglobina',
        aliases: ['hb', 'hgb', 'hemoglobina'],
        unit: 'g/dL',
        refRange: {
            male: '14 - 18',
            female: '12 - 16'
        },
        type: 'numeric'
    },
    'HCT': {
        name: 'Hematocrito',
        aliases: ['ht', 'hct', 'hematocrito'],
        unit: '%',
        refRange: {
            male: '42 - 52',
            female: '37 - 47'
        },
        type: 'numeric'
    },
    // Wintrobe Indices
    'VCM': {
        name: 'Volumen Corpuscular Medio',
        aliases: ['vcm', 'mcv'],
        unit: 'fL',
        refRange: { male: '80 - 100', female: '80 - 100' },
        type: 'numeric'
    },
    'HCM': {
        name: 'Hemoglobina Corpuscular Media',
        aliases: ['hcm', 'mch'],
        unit: 'pg',
        refRange: { male: '27 - 31', female: '27 - 31' },
        type: 'numeric'
    },
    'CMHC': {
        name: 'Conc. Media de Hb Corpuscular',
        aliases: ['cmhc', 'mchc'],
        unit: 'g/dL',
        refRange: { male: '32 - 36', female: '32 - 36' },
        type: 'numeric'
    },
    'RDW': {
        name: 'Ancho de dist. eritrocitaria',
        aliases: ['rdw', 'rdw-cv', 'rdw-sd'],
        unit: '%',
        refRange: { male: '11.5 - 14.5', female: '11.5 - 14.5' },
        type: 'numeric'
    },
    // Platelets
    'PLT': {
        name: 'Plaquetas',
        aliases: ['plt', 'plaquetas', 'platelets'],
        unit: '/µL',
        refRange: { male: '150,000 - 450,000', female: '150,000 - 450,000' },
        type: 'numeric'
    },
    // Leukocytes
    'WBC': {
        name: 'Leucocitos',
        aliases: ['wbc', 'leucocitos', 'glóbulos blancos'],
        unit: '/µL',
        refRange: { male: '4,500 - 11,000', female: '4,500 - 11,000' },
        type: 'numeric'
    },
    'NEU': {
        name: 'Neutrófilos (Absolutos)',
        aliases: ['neu', 'neut', 'neutrófilos'],
        unit: '/µL',
        refRange: { male: '2,000 - 7,500', female: '2,000 - 7,500' },
        type: 'numeric'
    },
    'LYM': {
        name: 'Linfocitos (Absolutos)',
        aliases: ['lym', 'linf', 'linfocitos'],
        unit: '/µL',
        refRange: { male: '1,000 - 4,500', female: '1,000 - 4,500' },
        type: 'numeric'
    },
    'MON': {
        name: 'Monocitos (Absolutos)',
        aliases: ['mon', 'mono', 'monocitos'],
        unit: '/µL',
        refRange: { male: '200 - 800', female: '200 - 800' },
        type: 'numeric'
    },
    'EOS': {
        name: 'Eosinófilos (Absolutos)',
        aliases: ['eos', 'eosinófilos'],
        unit: '/µL',
        refRange: { male: '40 - 400', female: '40 - 400' },
        type: 'numeric'
    },
    'BAS': {
        name: 'Basófilos (Absolutos)',
        aliases: ['bas', 'baso', 'basófilos'],
        unit: '/µL',
        refRange: { male: '10 - 100', female: '10 - 100' },
        type: 'numeric'
    }
};

/**
 * Extracts parameters from raw text string
 */
function extractFromText(text) {
    const results = [];
    const lines = text.split('\n');

    for (const [code, meta] of Object.entries(LAB_PARAMETERS)) {
        // Create regex for each alias
        const aliasPattern = meta.aliases.map(a => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        // Look for: Alias followed by optional punctuation, space, and a number (with optional decimals)
        const regex = new RegExp(`(${aliasPattern})[:\\s-]+([\\d.,]+)`, 'i');

        const match = text.match(regex);
        if (match) {
            results.push({
                codigoPrueba: code,
                nombrePrueba: meta.name,
                valor: match[2].replace(',', ''),
                unidades: meta.unit,
                rangoReferencia: meta.refRange.female, // Default to female? Or detect?
                flag: 'Normal' // Placeholder for logic
            });
        }
    }

    return results;
}

module.exports = {
    extractFromText,
    LAB_PARAMETERS
};
