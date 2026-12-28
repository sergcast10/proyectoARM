import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { 
  ShieldExclamationIcon, 
  CreditCardIcon, 
  BanknotesIcon, 
  SparklesIcon, 
  CheckCircleIcon,
  ArrowRightOnRectangleIcon,
  ArrowLeftIcon,
  BoltIcon,
  BuildingOffice2Icon
} from '@heroicons/react/24/outline';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { obtenerEstadoSuscripcion, simularPagoMembresia, cambiarPlanSuscripcion } from '@/api/suscripcion';
import { UI } from '@/components/ui/UI';

export default function MembresiaVencida() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [datosOrg, setDatosOrg] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState('profesional');
  const [ciclo, setCiclo] = useState('mensual'); // 'mensual' | 'anual'
  const [esActiva, setEsActiva] = useState(false);

  // Cargar información de la clínica y la suscripción (Solo permitido para superadmin)
  useEffect(() => {
    const rol = localStorage.getItem('rol');
    if (rol && rol !== 'superadmin') {
      navigate('/home', { replace: true });
      return;
    }

    const cargarDatos = async () => {
      try {
        // Intentar leer caché de la respuesta 402 si existe
        const cached = localStorage.getItem('datosMembresiaVencida');
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            setDatosOrg(parsed);
            if (parsed.plan) setSelectedPlan(parsed.plan);
            if (parsed.estado === 'activa') setEsActiva(true);
          } catch (e) {
            console.error('Error parseando datos cacheados:', e);
          }
        }

        // Consultar el estado más fresco del backend
        const res = await obtenerEstadoSuscripcion();
        if (res.data?.success && res.data?.data) {
          const info = res.data.data;
          setDatosOrg(info);
          if (info.suscripcion?.plan) {
            setSelectedPlan(info.suscripcion.plan);
          }
          if (info.suscripcion?.ciclo) {
            setCiclo(info.suscripcion.ciclo);
          }
          setEsActiva(info.estado === 'activa');
        }
      } catch (error) {
        console.warn('No se pudo cargar estado en vivo, usando datos locales:', error);
      }
    };

    cargarDatos();
  }, []);

  // Manejar el pago o renovación inmediata
  const handlePagar = async (metodo = 'simulacion') => {
    setLoading(true);
    try {
      const meses = ciclo === 'anual' ? 12 : 1;
      const res = await simularPagoMembresia({
        meses,
        plan: selectedPlan,
        metodoPago: metodo
      });

      if (res.data?.success) {
        localStorage.removeItem('datosMembresiaVencida');

        await Swal.fire({
          icon: 'success',
          title: '¡Operación Exitosa!',
          text: `La membresía ha sido procesada exitosamente (${meses} mes(es) en Plan ${selectedPlan.toUpperCase()}). Todas las funciones operativas están al 100%.`,
          confirmButtonColor: '#4f46e5',
          confirmButtonText: 'Continuar al Panel'
        });

        navigate('/configuracion');
      }
    } catch (error) {
      console.error('Error procesando pago:', error);
      toast.error('Ocurrió un error al procesar la renovación');
    } finally {
      setLoading(false);
    }
  };

  const handleCerrarSesion = () => {
    localStorage.clear();
    window.location.replace('/login');
  };

  const planes = [
    {
      id: 'basico',
      nombre: 'Plan Básico',
      mensual: 499,
      anual: 4990,
      desc: 'Ideal para consultorios individuales o clínicas pequeñas.',
      features: ['Hasta 5 Usuarios', 'Citas y Turnos Kiosco', 'Recetas Médicas Digitales', 'Soporte Estándar']
    },
    {
      id: 'profesional',
      nombre: 'Plan Profesional',
      mensual: 999,
      anual: 9990,
      popular: true,
      desc: 'Para policlínicas y centros médicos con alto flujo de pacientes.',
      features: ['Hasta 25 Usuarios', 'Módulo de Laboratorio Clínico', 'Facturación Electrónica SAT CFDI 4.0', 'Agente de WhatsApp 24/7', 'Soporte Prioritario']
    },
    {
      id: 'enterprise',
      nombre: 'Plan Enterprise',
      mensual: 1999,
      anual: 19990,
      desc: 'Para hospitales y redes de clínicas con analizadores automatizados.',
      features: ['Usuarios Ilimitados', 'Monitoreo LIS / HL7 en Tiempo Real', 'Asistente Médico IA Avanzado', 'Múltiples Sedes y Sucursales', 'SLA Garantizado 99.9%']
    }
  ];

  const planActual = planes.find(p => p.id === selectedPlan) || planes[1];
  const precioFinal = ciclo === 'anual' ? planActual.anual : planActual.mensual;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-slate-100 flex flex-col justify-between p-4 sm:p-8">
      
      {/* Barra superior con logo y botón de salir */}
      <div className="max-w-6xl mx-auto w-full flex items-center justify-between pb-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
            <BuildingOffice2Icon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-black tracking-wide text-white">
              {datosOrg?.clinicaNombre || 'Clínica Médica'}
            </h1>
            <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-widest">
              Portal de Membresía SaaS
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/configuracion')}
            className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border border-white/10"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Volver al Panel
          </button>

          <button
            type="button"
            onClick={handleCerrarSesion}
            className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border border-rose-500/20"
          >
            <ArrowRightOnRectangleIcon className="w-4 h-4" />
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Contenido Principal / Paywall & Selector de Planes */}
      <div className="max-w-4xl mx-auto w-full my-auto py-8">
        
        {/* Banner Central */}
        <Motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          {esActiva ? (
            <>
              <div className="inline-flex items-center justify-center p-4 rounded-3xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 mb-3 shadow-xl shadow-indigo-950/20">
                <SparklesIcon className="w-12 h-12" />
              </div>
              <div className="mb-2">
                <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Suscripción Vigente & Activa
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Portal de Planes & Facturación SaaS
              </h2>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto mt-2 leading-relaxed">
                Administra tu plan contratado, amplía licencias de usuarios o analizadores, o activa tu facturación recurrente.
              </p>
            </>
          ) : (
            <>
              <div className="inline-flex items-center justify-center p-4 rounded-3xl bg-rose-500/10 border border-rose-500/30 text-rose-400 mb-4 shadow-xl shadow-rose-950/20">
                <ShieldExclamationIcon className="w-12 h-12 animate-pulse" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Membresía Temporalmente Inactiva
              </h2>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto mt-2 leading-relaxed">
                El periodo de servicio de tu clínica ha expirado. Renueva tu suscripción para continuar utilizando las agendas, recetas, expediente clínico y laboratorio.
              </p>
            </>
          )}
        </Motion.div>

        {/* Conmutador de Ciclo (Mensual vs Anual con descuento) */}
        <div className="flex justify-center mb-6">
          <div className="bg-white/10 p-1 rounded-2xl flex items-center border border-white/10 backdrop-blur-md">
            <button
              onClick={() => setCiclo('mensual')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                ciclo === 'mensual' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
              }`}
            >
              Pago Mensual
            </button>
            <button
              onClick={() => setCiclo('anual')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                ciclo === 'anual' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-300 hover:text-white'
              }`}
            >
              Pago Anual
              <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-emerald-500 text-white font-black uppercase">
                Ahorra 17%
              </span>
            </button>
          </div>
        </div>

        {/* Selector de Planes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {planes.map(p => {
            const isSelected = selectedPlan === p.id;
            const precio = ciclo === 'anual' ? p.anual : p.mensual;

            return (
              <Motion.div
                key={p.id}
                whileHover={{ y: -4 }}
                onClick={() => setSelectedPlan(p.id)}
                className={`p-5 rounded-3xl border transition-all cursor-pointer flex flex-col justify-between relative ${
                  isSelected
                    ? 'bg-gradient-to-b from-indigo-900/80 to-indigo-950/90 border-indigo-400 shadow-xl shadow-indigo-950/50 ring-2 ring-indigo-400/50'
                    : 'bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-amber-400 to-amber-500 text-amber-950 shadow-md">
                    Más Popular
                  </span>
                )}

                <div>
                  <h3 className="font-black text-base text-white">{p.nombre}</h3>
                  <p className="text-xs text-slate-300 mt-1 min-h-[32px]">{p.desc}</p>

                  <div className="my-4 pb-4 border-b border-white/10">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black font-mono text-white">
                        ${precio.toLocaleString('es-MX')}
                      </span>
                      <span className="text-xs text-slate-300 font-bold">
                        MXN / {ciclo === 'anual' ? 'año' : 'mes'}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs text-slate-200">
                    {p.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-center gap-2">
                        <CheckCircleIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-3 border-t border-white/10">
                  <span className={`w-full block py-2 text-center rounded-xl text-xs font-black uppercase tracking-wider ${
                    isSelected ? 'bg-indigo-500 text-white shadow-md' : 'bg-white/10 text-slate-300'
                  }`}>
                    {isSelected ? 'Plan Seleccionado' : 'Seleccionar'}
                  </span>
                </div>
              </Motion.div>
            );
          })}
        </div>

        {/* Opciones y Métodos de Activación Inmediata */}
        <div className="bg-white/10 border border-white/15 rounded-3xl p-6 backdrop-blur-md shadow-2xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-xs font-black text-indigo-300 uppercase tracking-widest block">
                Total a Facturar:
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                  ${precioFinal.toLocaleString('es-MX')} MXN
                </span>
                <span className="text-xs text-slate-300">
                  (Plan {planActual.nombre} - {ciclo === 'anual' ? '12 meses' : '1 mes'})
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto justify-end">
              {/* Botón de Activación Rápida / Demostración */}
              <button
                disabled={loading}
                onClick={() => handlePagar('simulacion')}
                className="flex-1 sm:flex-initial px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-950/30 cursor-pointer"
                title="Activar inmediatamente sin ingresar tarjeta real (ideal para pruebas y demostraciones)"
              >
                <BoltIcon className="w-4 h-4 text-amber-200" />
                {loading ? 'Activando...' : 'Activar Renovación Inmediata'}
              </button>

              {/* Botón Pago con Tarjeta */}
              <button
                disabled={loading}
                onClick={() => handlePagar('tarjeta')}
                className="flex-1 sm:flex-initial px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-950/30 cursor-pointer"
              >
                <CreditCardIcon className="w-4 h-4" />
                Pagar con Tarjeta
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Footer con información de soporte */}
      <div className="max-w-6xl mx-auto w-full text-center text-xs text-slate-300 pt-6 border-t border-white/10">
        ¿Necesitas asistencia o pago por transferencia bancaria (SPEI)? Contáctanos al soporte institucional o envía tu comprobante.
      </div>

    </div>
  );
}
