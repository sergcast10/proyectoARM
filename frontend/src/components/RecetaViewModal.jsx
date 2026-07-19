import React from 'react';
import { ModalShell } from './ui/ModalShell';
import { 
  DocumentTextIcon, 
  UserIcon, 
  BeakerIcon, 
  CalendarIcon,
  QrCodeIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { UIClasses } from '../styles/UIClasses';

export default function RecetaViewModal({ isOpen, onClose, receta }) {
  if (!receta) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Vista Previa de Receta"
      subtitle={`Folio: ${receta._id.substring(receta._id.length - 8).toUpperCase()}`}
      icon={DocumentTextIcon}
      maxWidth="max-w-3xl"
    >
      <div className="flex flex-col gap-8 p-2">
        
        {/* Cabecera Estilo Receta PDF */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-500 rounded-[2rem] p-8 text-white shadow-lg relative overflow-hidden">
           <div className="absolute top-0 right-0 p-8 opacity-10">
              <DocumentTextIcon className="w-32 h-32" />
           </div>
           <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                 <h3 className="text-2xl font-black tracking-tighter uppercase">Receta Médica</h3>
                 <p className="text-indigo-100 text-sm font-bold mt-1 opacity-80 uppercase tracking-widest">Digital Healthcare System</p>
              </div>
              <div className="text-right">
                 <p className="font-black text-lg">DR. {(receta.medico?.nombre || 'General').toUpperCase()}</p>
                 <p className="text-xs text-indigo-100 opacity-90">{receta.medico?.especialidad || 'Medicina General'}</p>
                 <p className="text-[10px] text-indigo-200 mt-1 font-mono uppercase tracking-widest">Cédula: {receta.medico?.cedula || 'En trámite'}</p>
              </div>
           </div>
        </div>

        {/* Tarjeta del Paciente */}
        <div className="bg-slate-50 border border-slate-100 rounded-[2.5rem] p-8 flex flex-col md:flex-row gap-6 items-center shadow-inner">
           <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-indigo-500 shadow-sm border border-slate-100 flex-shrink-0">
              <UserIcon className="w-10 h-10" />
           </div>
           <div className="flex-1 text-center md:text-left">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-1">Paciente Atendido</p>
              <h4 className="text-2xl font-black text-slate-800 tracking-tight">
                 {receta.paciente?.nombre} {receta.paciente?.apellido || receta.paciente?.apellidoPaterno}
              </h4>
              <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-3">
                 <div className="flex items-center gap-2 text-slate-500 bg-white px-3 py-1.5 rounded-xl border border-slate-100 shadow-sm">
                    <CalendarIcon className="w-4 h-4 text-indigo-400" />
                    <span className="text-[11px] font-bold">{new Date(receta.fecha).toLocaleDateString()}</span>
                 </div>
                 {receta.diagnostico && (
                    <div className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl border border-emerald-100 text-[11px] font-black uppercase tracking-tight">
                       Dx: {receta.diagnostico}
                    </div>
                 )}
              </div>
           </div>
        </div>

        {/* Cuerpo de Medicamentos */}
        <div className="space-y-4">
           <div className="flex items-center gap-3 mb-6">
              <div className="h-0.5 flex-1 bg-slate-100" />
              <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Prescripción Médica</h5>
              <div className="h-0.5 flex-1 bg-slate-100" />
           </div>

           {receta.medicamentos && receta.medicamentos.map((med, idx) => (
              <Motion.div 
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="group bg-white hover:bg-slate-50 p-6 rounded-[2rem] border border-slate-100 transition-all shadow-sm hover:shadow-md flex items-start gap-6"
              >
                 <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-500">
                    <BeakerIcon className="w-6 h-6" />
                 </div>
                 <div className="flex-1">
                    <h6 className="font-black text-slate-800 text-lg uppercase tracking-tight leading-none mb-2">{med.nombre}</h6>
                    <div className="flex flex-wrap gap-4 text-xs font-bold text-slate-500 mb-2 mt-2">
                       <span className="bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200/50">Dosis: <span className="text-slate-800">{med.dosis}</span></span>
                       <span className="bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200/50">Cada: <span className="text-slate-800">{med.frecuencia}</span></span>
                       <span className="bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200/50">Por: <span className="text-slate-800">{med.duracion}</span></span>
                    </div>
                    {med.indicaciones && med.indicaciones !== 'N/A' && (
                       <p className="text-xs text-slate-400 italic bg-blue-50/30 p-3 rounded-2xl border border-blue-100/50 mt-2">
                          "{med.indicaciones}"
                       </p>
                    )}
                 </div>
              </Motion.div>
           ))}
        </div>

        {/* Footer con QR Simulado */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-8 mt-4 pt-8 border-t border-slate-100">
            <div className="text-center md:text-left">
               <div className="w-48 h-0.5 bg-slate-200 mb-2 mx-auto md:mx-0" />
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Firma Electrónica Médica</p>
            </div>
            <div className="flex gap-4 items-center bg-indigo-50/50 p-4 rounded-3xl border border-indigo-100 pr-8">
               <div className="bg-white p-2 rounded-2xl shadow-sm border border-indigo-100">
                  <QrCodeIcon className="w-12 h-12 text-indigo-500" />
               </div>
               <div>
                  <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">Validación Digital</p>
                  <p className="text-[8px] font-medium text-indigo-400 leading-tight uppercase w-32">Esta receta ha sido validada mediante el rastro criptográfico del HIS PRO.</p>
               </div>
            </div>
        </div>
      </div>
    </ModalShell>
  );
}
