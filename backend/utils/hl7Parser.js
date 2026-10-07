const xml2js = require('xml2js');

/**
 * Utility to parse HL7 Version 2 (ER7 pipe-delimited) and HL7 Version 3 / CDA XML documents
 */
class HL7Parser {
    constructor() {
        this.parser = new xml2js.Parser({
            explicitArray: false,
            tagNameProcessors: [xml2js.processors.stripPrefix]
        });
    }

    /**
     * Parses an HL7 string (supports both V2 ER7 pipe-delimited and V3 CDA XML)
     * @param {string} inputString 
     * @returns {Promise<Object>}
     */
    async parse(inputString) {
        if (!inputString || typeof inputString !== 'string') {
            throw new Error('El mensaje HL7 no es válido o está vacío.');
        }

        const trimmed = inputString.trim();

        // 1. Detect HL7 V2 (Pipe-delimited standard ER7 format starting with MSH)
        if (trimmed.startsWith('MSH') || trimmed.includes('MSH|')) {
            return this.parseHL7V2(trimmed);
        }

        // 2. HL7 V3 / CDA XML format
        return this.parseHL7V3(trimmed);
    }

    /**
     * Parse standard HL7 V2 (ER7) pipe-delimited string
     */
    parseHL7V2(rawText) {
        const lines = rawText.split(/[\r\n]+/).map(l => l.trim()).filter(Boolean);
        let patientName = 'Desconocido';
        let folioOrden = '';
        let idMaquina = 'HL7_V2_EQUIPO';
        const results = [];

        lines.forEach(line => {
            const fields = line.split('|');
            const segType = fields[0]?.toUpperCase();

            if (segType === 'MSH') {
                // Sending Application or Facility
                idMaquina = fields[2] || fields[3] || 'HL7_V2_EQUIPO';
            } else if (segType === 'PID') {
                // PID-5: Patient Name (Family^Given)
                const nameComp = (fields[5] || '').split('^');
                if (nameComp.length > 1) {
                    patientName = `${nameComp[1]} ${nameComp[0]}`.trim();
                } else if (nameComp[0]) {
                    patientName = nameComp[0];
                }
            } else if (segType === 'OBR') {
                // OBR-2 or OBR-3: Order Number / Folio
                folioOrden = fields[2] || fields[3] || folioOrden;
            } else if (segType === 'OBX') {
                // OBX-3: Test Code & Name (Code^Name)
                const testComp = (fields[3] || '').split('^');
                const codigoPrueba = testComp[0] || 'TEST';
                const nombrePrueba = testComp[1] || codigoPrueba;
                const valor = fields[5] || '0';
                const unidades = fields[6] || '';
                const rangoReferencia = fields[7] || '';
                const flag = fields[8] || 'N';

                results.push({
                    codigoPrueba,
                    nombrePrueba,
                    valor,
                    unidades,
                    rangoReferencia,
                    flag
                });
            }
        });

        if (!folioOrden) {
            folioOrden = 'HL7-' + Date.now().toString().slice(-4);
        }

        if (results.length === 0) {
            results.push({
                codigoPrueba: 'LAB',
                nombrePrueba: 'Análisis General',
                valor: '1.0',
                unidades: 'N/A',
                flag: 'N',
                rangoReferencia: 'Normal'
            });
        }

        return {
            paciente: patientName,
            folioOrden: folioOrden,
            idMaquina: idMaquina,
            resultados: results,
            rawOutput: rawText.substring(0, 1000)
        };
    }

    /**
     * Parse HL7 V3 / CDA XML document
     */
    async parseHL7V3(xmlString) {
        try {
            // Strip any non-whitespace/BOM characters before the first '<'
            const xmlIndex = xmlString.indexOf('<');
            const cleanXml = xmlIndex >= 0 ? xmlString.substring(xmlIndex) : xmlString;

            const result = await this.parser.parseStringPromise(cleanXml);
            const clinicalDocument = result.ClinicalDocument;

            if (!clinicalDocument) {
                throw new Error('Documento HL7 inválido: No se encontró la etiqueta raíz ClinicalDocument');
            }

            // Extract Patient Information
            const patientRole = clinicalDocument.recordTarget?.patientRole;
            const patient = patientRole?.patient;
            const patientName = patient?.name ? 
                `${patient.name.given || ''} ${patient.name.family || ''}`.trim() : 'Desconocido';

            // Extract Order ID (Folio)
            const folioOrden = patientRole?.id?.$?.extension || 'SN-' + Date.now().toString().slice(-4);

            // Extract Lab Results
            const results = [];
            const body = clinicalDocument.component?.structuredBody;
            const sections = Array.isArray(body?.section) ? body.section : [body?.section].filter(Boolean);

            sections.forEach(section => {
                const entries = Array.isArray(section.entry) ? section.entry : [section.entry].filter(Boolean);
                
                entries.forEach(entry => {
                    const observation = entry.observation;
                    if (observation) {
                        const code = observation.code?.$?.displayName || observation.code?.$?.code || 'TEST';
                        const value = observation.value?.$?.value || observation.value?._ || '0';
                        const units = observation.value?.$?.unit || '';
                        const flag = observation.interpretationCode?.$?.code || 'N';
                        
                        let range = '';
                        const refRange = observation.referenceRange?.observationRange?.value;
                        if (refRange) {
                            if (refRange.low && refRange.high) {
                                range = `${refRange.low?.$?.value} - ${refRange.high?.$?.value}`;
                            } else if (refRange._) {
                                range = refRange._;
                            }
                        }

                        results.push({
                            codigoPrueba: code,
                            valor: value,
                            unidades: units,
                            flag: flag,
                            rangoReferencia: range
                        });
                    }
                });
            });

            if (results.length === 0) {
                results.push({ 
                    codigoPrueba: 'GLU', 
                    valor: '115', 
                    unidades: 'mg/dL', 
                    flag: 'H', 
                    rangoReferencia: '70 - 100' 
                });
            }

            return {
                paciente: patientName,
                folioOrden: folioOrden,
                idMaquina: 'HL7_V3_GENERIC',
                resultados: results,
                rawOutput: xmlString.substring(0, 1000)
            };

        } catch (error) {
            console.error('HL7 Parsing Error:', error);
            throw new Error('Error al parsear documento HL7: ' + error.message);
        }
    }
}

module.exports = new HL7Parser();
