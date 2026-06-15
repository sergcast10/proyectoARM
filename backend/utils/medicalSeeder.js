const Farmaco = require('../models/Farmaco');
const CIE11 = require('../models/CIE11');

const farmacosIniciales = [
  { nombreComercial: 'Amoxicilina 500mg', nombreGenerico: 'Amoxicilina', presentacion: '20 Cápsulas', categoria: 'antibioticos', descripcion: 'Antibiótico de amplio espectro para infecciones bacterianas.' },
  { nombreComercial: 'Ibuprofeno 400mg', nombreGenerico: 'Ibuprofeno', presentacion: '10 Tabletas', categoria: 'antiinflamatorios', descripcion: 'Alivia dolor e inflamación de intensidad leve a moderada.' },
  { nombreComercial: 'Paracetamol 500mg', nombreGenerico: 'Acetaminofén', presentacion: '20 Tabletas', categoria: 'analgesicos', descripcion: 'Analgésico y antipirético para fiebre y dolor.' },
  { nombreComercial: 'Loratadina 10mg', nombreGenerico: 'Loratadina', presentacion: '10 Tabletas', categoria: 'antihistaminicos', descripcion: 'Antihistamínico para alergias y rinitis.' },
  { nombreComercial: 'Oseltamivir 75mg', nombreGenerico: 'Oseltamivir', presentacion: '10 Cápsulas', categoria: 'antivirales', descripcion: 'Tratamiento y prevención de la gripa (Influenza).' },
  { nombreComercial: 'Diclofenaco 100mg', nombreGenerico: 'Diclofenaco Sódico', presentacion: '20 Tabletas LP', categoria: 'antiinflamatorios', descripcion: 'Potente antiinflamatorio para articulaciones y dolores fuertes.' }
];

const enfermedadesIniciales = [
  { idEnfermedad: '1A00', nombre: 'Cólera', categoriaPrincipal: 'Infecciones' },
  { idEnfermedad: '1E30', nombre: 'Influenza (Gripe)', categoriaPrincipal: 'Infecciones Virales' },
  { idEnfermedad: '5A11', nombre: 'Diabetes Mellitus Tipo 2', categoriaPrincipal: 'Endócrinas' },
  { idEnfermedad: 'BA00', nombre: 'Hipertensión Esencial', categoriaPrincipal: 'Cardiovasculares' },
  { idEnfermedad: 'CA01', nombre: 'Asma Bronquial', categoriaPrincipal: 'Respiratorias' },
  { idEnfermedad: 'FA02', nombre: 'Depresión Mayor', categoriaPrincipal: 'Salud Mental' }
];

exports.seedMedicalData = async () => {
  try {
    // Solo sembrar si la base está vacía
    const countFarmacos = await Farmaco.countDocuments();
    if (countFarmacos === 0) {
      await Farmaco.insertMany(farmacosIniciales);
      console.log('✅ Sembrado de Fármacos completado');
    }

    const countCIE11 = await CIE11.countDocuments();
    if (countCIE11 === 0) {
      await CIE11.insertMany(enfermedadesIniciales);
      console.log('✅ Sembrado de CIE-11 completado');
    }

    return { farmacos: countFarmacos === 0, cie11: countCIE11 === 0 };
  } catch (error) {
    console.error('❌ Error en seeder:', error);
    throw error;
  }
};
