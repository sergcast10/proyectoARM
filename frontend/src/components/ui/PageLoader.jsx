import { motion } from 'framer-motion';

export default function PageLoader() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] w-full p-8 space-y-4">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full shadow-lg shadow-emerald-500/10"
      />
      <div className="flex flex-col items-center space-y-1">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 tracking-wide">
          Cargando módulo...
        </p>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Preparando interfaz optimizada
        </p>
      </div>
    </div>
  );
}
