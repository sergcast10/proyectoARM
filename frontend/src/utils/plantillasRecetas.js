/**
 * Catálogo de Plantillas Médicas Frecuentes, Fármacos Comunes y Posología Rápida
 * Diseñado para agilizar la emisión de recetas médicas en HIS PRO / MediXtal
 */

export const CHIPS_FRECUENCIA = [
  'Cada 8 horas',
  'Cada 12 horas',
  'Cada 24 horas',
  'Cada 6 horas',
  'Antes de los alimentos',
  'En caso de dolor o fiebre'
];

export const CHIPS_DURACION = [
  '3 días',
  '5 días',
  '7 días',
  '10 días',
  '14 días',
  'Tratamiento continuo'
];

export const PLANTILLAS_FRECUENTES = [
  {
    id: 'infeccion_respiratoria',
    nombre: 'Infección Respiratoria / Gripe',
    icono: '🩺',
    diagnostico: 'Infección aguda de las vías respiratorias superiores',
    medicamentos: [
      {
        nombre: 'Paracetamol 500mg Tabletas',
        dosis: '1 tableta (500mg)',
        frecuencia: 'Cada 8 horas',
        duracion: '5 días',
        indicaciones: 'Tomar con abundante agua. En caso de fiebre mayor a 38°C o dolor de cabeza.'
      },
      {
        nombre: 'Loratadina 10mg Tabletas',
        dosis: '1 tableta (10mg)',
        frecuencia: 'Cada 24 horas',
        duracion: '5 días',
        indicaciones: 'Tomar por la noche para control de congestión y secreción nasal.'
      },
      {
        nombre: 'Ambroxol 30mg Jarabe',
        dosis: '10 ml',
        frecuencia: 'Cada 8 horas',
        duracion: '5 días',
        indicaciones: 'Vía oral después de los alimentos para fluidificar flemas.'
      }
    ]
  },
  {
    id: 'gastroenteritis',
    nombre: 'Gastroenteritis / Diarrea',
    icono: '💊',
    diagnostico: 'Gastroenteritis y colitis de origen infeccioso',
    medicamentos: [
      {
        nombre: 'Electrolitos Orales (Suero en polvo / solución)',
        dosis: '1 sobre diluido en 1 litro de agua',
        frecuencia: 'Antes de los alimentos',
        duracion: '3 días',
        indicaciones: 'Tomar a libre demanda tras cada evacuación líquida para prevenir deshidratación.'
      },
      {
        nombre: 'Butilhioscina 10mg Tabletas',
        dosis: '1 tableta (10mg)',
        frecuencia: 'Cada 8 horas',
        duracion: '3 días',
        indicaciones: 'Tomar solo en caso de presentar dolor tipo cólico abdominal severo.'
      },
      {
        nombre: 'Lactobacillus acidophilus (Probióticos cápsulas)',
        dosis: '1 cápsula',
        frecuencia: 'Cada 12 horas',
        duracion: '5 días',
        indicaciones: 'Vía oral con alimentos para restablecer la flora intestinal.'
      }
    ]
  },
  {
    id: 'analgesia_dolor',
    nombre: 'Analgesia / Dolor Agudo',
    icono: '🩹',
    diagnostico: 'Dolor agudo / Mialgia / Cefalea tensional',
    medicamentos: [
      {
        nombre: 'Ibuprofeno 400mg Cápsulas',
        dosis: '1 cápsula (400mg)',
        frecuencia: 'Cada 8 horas',
        duracion: '5 días',
        indicaciones: 'Tomar obligatoriamente junto con alimentos para evitar irritación gástrica.'
      },
      {
        nombre: 'Paracetamol 500mg Tabletas',
        dosis: '1 tableta (500mg)',
        frecuencia: 'Cada 8 horas',
        duracion: '5 días',
        indicaciones: 'Alternar con el analgésico antiinflamatorio en caso de persistir el dolor.'
      }
    ]
  },
  {
    id: 'amigdalitis_bacteriana',
    nombre: 'Faringoamigdalitis Bacteriana',
    icono: '🦠',
    diagnostico: 'Faringoamigdalitis bacteriana aguda',
    medicamentos: [
      {
        nombre: 'Amoxicilina / Ácido Clavulánico 500/125mg Tabletas',
        dosis: '1 tableta',
        frecuencia: 'Cada 8 horas',
        duracion: '7 días',
        indicaciones: 'Completar los 7 días ininterrumpidamente al inicio de los alimentos. *Verificar no alergia a penicilinas.*'
      },
      {
        nombre: 'Ibuprofeno 400mg Tabletas',
        dosis: '1 tableta (400mg)',
        frecuencia: 'Cada 8 horas',
        duracion: '4 días',
        indicaciones: 'Para desinflamación de garganta y alivio de dolor al deglutir.'
      }
    ]
  },
  {
    id: 'gastritis_reflujo',
    nombre: 'Gastritis / Reflujo Gastroesofágico',
    icono: '🔥',
    diagnostico: 'Gastritis aguda y enfermedad por reflujo gastroesofágico',
    medicamentos: [
      {
        nombre: 'Omeprazol 20mg Cápsulas',
        dosis: '1 cápsula (20mg)',
        frecuencia: 'Cada 24 horas',
        duracion: '14 días',
        indicaciones: 'Tomar en ayunas 30 minutos antes del desayuno con medio vaso de agua.'
      },
      {
        nombre: 'Magaldrato con Dimeticona Gel',
        dosis: '1 cucharada (10ml)',
        frecuencia: 'Antes de los alimentos',
        duracion: '7 días',
        indicaciones: 'Tomar 1 hora después de las comidas principales y antes de dormir si hay ardor.'
      }
    ]
  }
];

export const FARMACOS_PREDICTIVOS = [
  { nombre: 'Paracetamol 500mg Tabletas', dosis: '500mg', frecuencia: 'Cada 8 horas', duracion: '5 días' },
  { nombre: 'Paracetamol 1g Tabletas', dosis: '1g', frecuencia: 'Cada 8 horas', duracion: '3 días' },
  { nombre: 'Ibuprofeno 400mg Cápsulas', dosis: '400mg', frecuencia: 'Cada 8 horas', duracion: '5 días' },
  { nombre: 'Ibuprofeno 600mg Tabletas', dosis: '600mg', frecuencia: 'Cada 12 horas', duracion: '5 días' },
  { nombre: 'Ketorolaco 10mg Tabletas Sublinguales', dosis: '10mg sublingual', frecuencia: 'Cada 8 horas', duracion: '3 días' },
  { nombre: 'Ketorolaco / Trometamina 30mg/1ml Inyectable', dosis: '30mg I.M.', frecuencia: 'Cada 12 horas', duracion: '2 días' },
  { nombre: 'Amoxicilina 500mg Cápsulas', dosis: '500mg', frecuencia: 'Cada 8 horas', duracion: '7 días' },
  { nombre: 'Amoxicilina / Ác. Clavulánico 500/125mg', dosis: '1 tableta', frecuencia: 'Cada 8 horas', duracion: '7 días' },
  { nombre: 'Cefalexina 500mg Cápsulas', dosis: '500mg', frecuencia: 'Cada 6 horas', duracion: '7 días' },
  { nombre: 'Ciprofloxacino 500mg Tabletas', dosis: '500mg', frecuencia: 'Cada 12 horas', duracion: '7 días' },
  { nombre: 'Azitromicina 500mg Tabletas', dosis: '500mg', frecuencia: 'Cada 24 horas', duracion: '3 días' },
  { nombre: 'Omeprazol 20mg Cápsulas', dosis: '20mg', frecuencia: 'Cada 24 horas', duracion: '14 días' },
  { nombre: 'Pantoprazol 40mg Tabletas', dosis: '40mg', frecuencia: 'Cada 24 horas', duracion: '14 días' },
  { nombre: 'Loratadina 10mg Tabletas', dosis: '10mg', frecuencia: 'Cada 24 horas', duracion: '5 días' },
  { nombre: 'Cetirizina 10mg Tabletas', dosis: '10mg', frecuencia: 'Cada 24 horas', duracion: '7 días' },
  { nombre: 'Dexametasona 8mg/2ml Solución Inyectable', dosis: '8mg I.M. dosis única', frecuencia: 'En caso de dolor o fiebre', duracion: '1 día' },
  { nombre: 'Butilhioscina 10mg Tabletas', dosis: '10mg', frecuencia: 'Cada 8 horas', duracion: '3 días' },
  { nombre: 'Metoclopramida 10mg Tabletas', dosis: '10mg', frecuencia: 'Cada 8 horas', duracion: '3 días' },
  { nombre: 'Dextrometorfano 15mg/5ml Jarabe', dosis: '10ml', frecuencia: 'Cada 8 horas', duracion: '5 días' },
  { nombre: 'Ambroxol 30mg Tabletas', dosis: '30mg', frecuencia: 'Cada 8 horas', duracion: '5 días' },
  { nombre: 'Metformina 850mg Tabletas', dosis: '850mg', frecuencia: 'Cada 12 horas', duracion: 'Tratamiento continuo' },
  { nombre: 'Losartán 50mg Tabletas', dosis: '50mg', frecuencia: 'Cada 24 horas', duracion: 'Tratamiento continuo' },
  { nombre: 'Enalapril 10mg Tabletas', dosis: '10mg', frecuencia: 'Cada 12 horas', duracion: 'Tratamiento continuo' },
  { nombre: 'Electrolitos Orales Suero en Polvo', dosis: '1 sobre en 1L', frecuencia: 'Antes de los alimentos', duracion: '3 días' }
];
