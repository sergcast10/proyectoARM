import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

/**
 * Tour Interactivo para la Sección de Laboratorio y Conexión de Máquinas LIS
 */
export const iniciarTourLaboratorio = (onComplete) => {
  const driverObj = driver({
    showProgress: true,
    animate: true,
    allowClose: true,
    doneBtnText: '¡Entendido!',
    nextBtnText: 'Siguiente ▶',
    prevBtnText: '◀ Anterior',
    onDestroyed: () => {
      if (onComplete) onComplete();
    },
    steps: [
      {
        element: '#tour-tab-catalogo',
        popover: {
          title: '🧪 Catálogo de Estudios',
          description: 'Aquí puedes dar de alta análisis clínicos (Biometría, Química Sanguínea, Examen General de Orina) con sus precios y rangos de referencia.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '#tour-tab-portafolio',
        popover: {
          title: '📂 Portafolio de Pacientes',
          description: 'Consulta los historiales acumulados de cada paciente para ver la evolución de sus análisis clínicos en una sola vista.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '#tour-tab-reportes',
        popover: {
          title: '📝 Módulo de Reportes de Laboratorio',
          description: 'En esta sección registras los resultados de las muestras, los conectas a las máquinas automatizadas o imprimes el PDF con firma digital.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        element: '#tour-btn-despachar',
        popover: {
          title: '🚀 Despachar Equipo / Máquina LIS',
          description: 'Envía órdenes de trabajo directamente a los analizadores automatizados conectados por puerto serie RS-232 o red LAN.',
          side: 'left',
          align: 'center'
        }
      }
    ]
  });

  driverObj.drive();
};
