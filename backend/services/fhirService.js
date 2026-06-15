const { v4: uuidv4 } = require('uuid');

/**
 * FHIRTranslator Service (R4 Mexico Core)
 * Encargado de convertir modelos internos a recursos FHIR estándar.
 */
class FHIRTranslator {
    constructor() {
        this.systemOid = process.env.SYSTEM_OID || 'urn:uuid:6c9c6498-8ec1-4e78-9f37-67c2e0b5030f';
    }

    /**
     * Traduce un Paciente a recurso FHIR Patient
     */
    generatePatientResource(paciente) {
        return {
            resourceType: "Patient",
            id: paciente._id.toString(),
            identifier: [
                {
                    system: this.systemOid,
                    value: paciente._id.toString(),
                    use: "official"
                },
                {
                    system: "http://registrocivil.gob.mx/curp",
                    value: paciente.curp,
                    use: "official"
                }
            ],
            name: [
                {
                    use: "official",
                    family: `${paciente.apellidoPaterno} ${paciente.apellidoMaterno || ''}`.trim(),
                    given: [paciente.nombre]
                }
            ],
            gender: paciente.genero === 'Masculino' ? 'male' : (paciente.genero === 'Femenino' ? 'female' : 'other'),
            birthDate: paciente.fechaNacimiento.toISOString().split('T')[0],
            telecom: [
                { system: "phone", value: paciente.telefono, use: "home" },
                { system: "email", value: paciente.email, use: "home" }
            ],
            address: [
                {
                    use: "home",
                    line: [paciente.direccion],
                    city: paciente.municipio,
                    state: paciente.entidadFederativa,
                    country: "MX"
                }
            ]
        };
    }

    /**
     * Traduce un Médico a recurso FHIR Practitioner
     */
    generatePractitionerResource(medico) {
        return {
            resourceType: "Practitioner",
            id: medico._id.toString(),
            identifier: [
                {
                    system: this.systemOid,
                    value: medico._id.toString()
                },
                {
                    system: "http://registrocivil.gob.mx/curp",
                    value: medico.curp
                },
                {
                    system: "http://pki.gob.mx/cedula",
                    value: medico.cedulaProfesional
                }
            ],
            name: [
                {
                    use: "official",
                    family: `${medico.apellidoPaterno} ${medico.apellidoMaterno || ''}`.trim(),
                    given: [medico.nombre]
                }
            ],
            address: [
                {
                    use: "work",
                    line: [
                        medico.calle ? `${medico.calle} ${medico.numeroExterior || ''} ${medico.numeroInterior ? 'Int ' + medico.numeroInterior : ''}`.trim() : (medico.direccionConsultorio || '')
                    ],
                    district: medico.colonia || '',
                    state: medico.claveEntidadFederativa || '',
                    postalCode: medico.codigoPostal || '',
                    country: "MX"
                }
            ],
            qualification: [
                {
                    code: {
                        text: medico.especialidad
                    }
                }
            ]
        };
    }

    /**
     * Traduce una Receta a recursos FHIR MedicationRequest separados
     */
    generateMedicationRequestResources(receta, pacienteRes, medicoRes) {
        return receta.medicamentos.map((m, idx) => {
            const valDosis = m.valorDosis || parseFloat(m.dosis) || 1;
            const uDosis = m.unidadDosis || m.dosis.replace(/[0-9.]/g, '').trim() || "unit";

            return {
                resourceType: "MedicationRequest",
                id: `${receta._id.toString()}-med-${idx}`,
                status: "active",
                intent: "order",
                subject: {
                    reference: `Patient/${pacienteRes.id}`,
                    display: `${pacienteRes.name[0].given[0]} ${pacienteRes.name[0].family}`
                },
                requester: {
                    reference: `Practitioner/${medicoRes.id}`,
                    display: `Dr. ${medicoRes.name[0].given[0]} ${medicoRes.name[0].family}`
                },
                authoredOn: receta.fecha.toISOString(),
                medicationCodeableConcept: m.claveInsumo ? {
                    coding: [{
                        system: "http://www.csg.gob.mx/descargas/pdf/priorizacion/cuadro-basico",
                        code: m.claveInsumo,
                        display: m.nombre
                    }],
                    text: m.nombre
                } : {
                    text: m.nombre
                },
                dosageInstruction: [
                    {
                        sequence: 1,
                        text: `${m.dosis} cada ${m.frecuencia} por ${m.duracion}`,
                        patientInstruction: m.indicaciones,
                        timing: {
                            repeat: {
                                frequency: 1,
                                period: m.periodoFrecuencia || parseInt(m.frecuencia) || 24,
                                periodUnit: m.unidadPeriodo || "h"
                            }
                        },
                        doseAndRate: [
                            {
                                type: {
                                    coding: [
                                        {
                                            system: "http://terminology.hl7.org/CodeSystem/dose-rate-type",
                                            code: "ordered",
                                            display: "Ordered"
                                        }
                                    ]
                                },
                                doseQuantity: {
                                    value: valDosis,
                                    unit: uDosis,
                                    system: "http://unitsofmeasure.org",
                                    code: uDosis
                                }
                            }
                        ]
                    }
                ]
            };
        });
    }

    /**
     * Crea un Bundle FHIR que contiene todo el encuentro clínico
     */
    createClinicalBundle(receta, paciente, medico) {
        const pRes = this.generatePatientResource(paciente);
        const mRes = this.generatePractitionerResource(medico);
        const medicationRequests = this.generateMedicationRequestResources(receta, pRes, mRes);

        return {
            resourceType: "Bundle",
            type: "collection",
            timestamp: new Date().toISOString(),
            entry: [
                { resource: pRes },
                { resource: mRes },
                ...medicationRequests.map(r => ({ resource: r }))
            ]
        };
    }
}

module.exports = new FHIRTranslator();
