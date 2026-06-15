
import { HomeIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { UIClasses } from '@/styles/UIClasses';import { UI } from '@/components/ui/UI';


export default function Inicio() {
  const nickname = localStorage.getItem('nickname') || 'Usuario';

  return (
    <UI.Shell
      title={`Bienvenido, ${nickname}`}
      subtitle="Sistema Integral de Gestión de Laboratorio y Facturación"
      icon={HomeIcon}
    >
      <Motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-20 bg-white/40 backdrop-blur-xl rounded-[3rem] border border-white/60 shadow-2xl shadow-indigo-500/5 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-50" />
        
        <div className="bg-indigo-600/10 p-6 rounded-[2rem] mb-6 relative">
          <SparklesIcon className="w-16 h-16 text-indigo-600 animate-pulse" />
          <div className="absolute -top-2 -right-2 w-4 h-4 bg-indigo-500 rounded-full animate-ping" />
        </div>

        <h2 className="text-4xl font-black text-slate-800 tracking-tight text-center max-w-2xl px-8 leading-tight">
          Estamos listos para <span className="text-indigo-600 underline decoration-indigo-200 decoration-8 underline-offset-4">optimizar</span> tu operación clínica hoy.
        </h2>
        
        <p className="mt-6 text-slate-500 font-bold text-center max-w-md uppercase tracking-widest text-[10px]">
          Selecciona un módulo en el panel lateral para comenzar a trabajar.
        </p>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl px-12">
          {[
            { label: 'Gestión Rápida', desc: 'Acceso a citas y expedientes' },
            { label: 'Facturación 4.0', desc: 'Emisión de CFDI oficial' },
            { label: 'Resultados (IA)', desc: 'Monitoreo y análisis clínico' }
          ].map((item, i) => (
            <div key={i} className="p-6 bg-slate-50/50 rounded-3xl border border-white shadow-sm flex flex-col items-center text-center">
              <span className="text-xs font-black text-slate-800 mb-1">{item.label}</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase">{item.desc}</span>
            </div>
          ))}
        </div>
      </Motion.div>
    </UI.Shell>
  );
}