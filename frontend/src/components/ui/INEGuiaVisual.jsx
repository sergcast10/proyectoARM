import React, { useState } from 'react';
import { SparklesIcon, CheckCircleIcon, XCircleIcon, IdentificationIcon } from '@heroicons/react/24/solid';

export default function INEGuiaVisual({ compact = false }) {
  const [lado, setLado] = useState('reverso'); // 'reverso' | 'frente'

  return (
    <div className="bg-slate-950/90 border border-cyan-500/30 rounded-2xl p-4 text-white shadow-xl">
      {/* Selector de Lado */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <IdentificationIcon className="w-5 h-5 text-cyan-400" />
          <span className="text-xs font-bold text-slate-200">Guía de Escaneo: Credencial INE</span>
        </div>
        <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-800 text-[11px]">
          <button
            type="button"
            onClick={() => setLado('reverso')}
            className={`px-2.5 py-1 rounded-md transition-all font-semibold ${lado === 'reverso' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Reverso (QR)
          </button>
          <button
            type="button"
            onClick={() => setLado('frente')}
            className={`px-2.5 py-1 rounded-md transition-all font-semibold ${lado === 'frente' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Frente (Foto)
          </button>
        </div>
      </div>

      {lado === 'reverso' ? (
        /* REVERSO DE LA INE */
        <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-2 border-slate-700 rounded-2xl p-4 overflow-hidden">
          {/* Marca de agua simulada */}
          <div className="absolute top-2 left-3 text-[9px] font-black uppercase tracking-widest text-slate-600">
            INSTITUTO NACIONAL ELECTORAL • REVERSO
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            {/* QR 1 (Izquierdo - No escanear) */}
            <div className="relative p-3 rounded-xl bg-slate-950/80 border border-slate-700/60 flex flex-col items-center justify-center opacity-50">
              <div className="w-16 h-16 bg-slate-800 rounded-lg border border-slate-700 grid grid-cols-4 gap-0.5 p-1 mb-1.5">
                {[...Array(16)].map((_, i) => (
                  <div key={i} className={`rounded-xs ${i % 3 === 0 ? 'bg-slate-500' : 'bg-slate-700'}`} />
                ))}
              </div>
              <span className="flex items-center gap-1 text-[10px] text-slate-400">
                <XCircleIcon className="w-3.5 h-3.5 text-red-400 inline" />
                Control Técnico
              </span>
            </div>

            {/* QR 2 (Derecho - ESTE ES EL CORRECTO) */}
            <div className="relative p-3 rounded-xl bg-emerald-950/40 border-2 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)] flex flex-col items-center justify-center animate-pulse">
              <div className="absolute -top-2.5 bg-emerald-500 text-slate-950 text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-md">
                ★ ESCANEAR ESTE
              </div>
              <div className="w-16 h-16 bg-emerald-950/80 rounded-lg border-2 border-emerald-400 grid grid-cols-4 gap-0.5 p-1 mb-1.5">
                {[...Array(16)].map((_, i) => (
                  <div key={i} className={`rounded-xs ${i % 2 === 0 ? 'bg-emerald-400' : 'bg-emerald-600'}`} />
                ))}
              </div>
              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
                DATOS DE PACIENTE
              </span>
              <span className="text-[9px] text-emerald-200/80">Nombre, CURP, Clave</span>
            </div>
          </div>

          {/* Franja PDF417 inferior */}
          <div className="mt-3.5 p-2 rounded-xl bg-slate-950/80 border border-slate-700/60 flex items-center justify-between opacity-50">
            <div className="flex gap-0.5 overflow-hidden h-4 w-3/4">
              {[...Array(40)].map((_, i) => (
                <div key={i} className={`h-full ${i % 2 === 0 ? 'w-1 bg-slate-600' : 'w-0.5 bg-slate-800'}`} />
              ))}
            </div>
            <span className="flex items-center gap-1 text-[9px] text-slate-400">
              <XCircleIcon className="w-3.5 h-3.5 text-red-400" />
              Huellas PDF417
            </span>
          </div>
        </div>
      ) : (
        /* FRENTE DE LA INE */
        <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-2 border-cyan-500/50 rounded-2xl p-4">
          <div className="text-[9px] font-black uppercase tracking-widest text-cyan-400 mb-2">
            MÉXICO • INSTITUTO NACIONAL ELECTORAL • FRENTE
          </div>
          <div className="flex gap-3 items-center">
            <div className="w-16 h-20 bg-slate-800 rounded-lg border border-slate-700 flex flex-col items-center justify-center text-slate-500">
              <span className="text-2xl">👤</span>
              <span className="text-[8px] text-slate-400">Foto</span>
            </div>
            <div className="flex-1 space-y-1 text-left">
              <div className="h-2.5 bg-cyan-400/40 rounded w-4/5" />
              <div className="h-2 bg-slate-600 rounded w-3/5" />
              <div className="h-2 bg-slate-600 rounded w-5/6" />
              <p className="text-[10px] text-cyan-300 font-semibold pt-1">
                ✓ Para usar con el botón "Subir Foto" (Lee Dirección, CURP y Nombres)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Explicación al pie */}
      <div className="mt-3 text-[11px] text-slate-300 text-center bg-slate-900/60 p-2 rounded-xl border border-slate-800">
        💡 <strong>Recomendación:</strong> Apunta la cámara directamente al <strong className="text-emerald-400">código QR del lado derecho</strong> en el reverso de la credencial.
      </div>
    </div>
  );
}
