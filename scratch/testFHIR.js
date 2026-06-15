require('dotenv').config({ path: './backend/.env.development' });
const fhirService = require('./backend/services/fhirService');
const mongoose = require('mongoose');

// Mock data based on the new schema
const mockPaciente = {
    _id: new mongoose.Types.ObjectId(),
    nombre: "Juan",
    apellidoPaterno: "Pérez",
    apellidoMaterno: "García",
    curp: "PERJ800101HDFRRN01",
    genero: "Masculino",
    fechaNacimiento: new Date("1980-01-01"),
    telefono: "5512345678",
    email: "juan.perez@example.com",
    direccion: "Av. Insurgentes 123",
    municipio: "Cuauhtémoc",
    entidadFederativa: "Ciudad de México"
};

const mockMedico = {
    _id: new mongoose.Types.ObjectId(),
    nombre: "Ana",
    apellidoPaterno: "Sosa",
    apellidoMaterno: "Rodríguez",
    curp: "SORA850101MDFRRN02",
    cedulaProfesional: "12345678",
    especialidad: "Pediatría"
};

const mockReceta = {
    _id: new mongoose.Types.ObjectId(),
    fecha: new Date(),
    medicamentos: [
        {
            nombre: "Paracetamol",
            dosis: "500mg",
            frecuencia: "8h",
            duracion: "5 días",
            indicaciones: "Tomar después de los alimentos"
        }
    ]
};

console.log("--- GENERANDO BUNDLE FHIR R4 MÉXICO ---");
const bundle = fhirService.createClinicalBundle(mockReceta, mockPaciente, mockMedico);
console.log(JSON.stringify(bundle, null, 2));
console.log("--- VERIFICACIÓN COMPLETADA ---");
