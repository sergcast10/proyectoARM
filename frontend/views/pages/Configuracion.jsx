import { motion as Motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { actualizarConfiguracion, obtenerConfiguracion } from '../../api/configuracion';
import {
    buttonAdd,
    input,
    select,
    variantButton
} from '../../public/TailwindsTablas';

export default function Configuracion() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [file, setFile] = useState(null);

  useEffect(() => {
    async function cargar() {
      try {
        const res = await obtenerConfiguracion();
        setConfig(res.data);
        if (res.data?.logo?.data) {
          const blob = new Blob([new Uint8Array(res.data.logo.data.data)], { type: res.data.logo.contentType });
          setLogoPreview(URL.createObjectURL(blob));
        }
      } catch (error) {
        toast.error('Error al cargar la configuración');
      } finally {
        setLoading(false);
      }
    }
    cargar();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setConfig(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setLogoPreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const dataToSend = { ...config };
      if (file) dataToSend.logo = file;
      
      await actualizarConfiguracion(dataToSend);
      toast.success('Configuración guardada correctamente');
    } catch (error) {
      toast.error('Error al guardar');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div className="p-10 text-center animate-pulse">Cargando configuración...</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-800 mb-8 border-b pb-4 flex items-center gap-3">
        ⚙️ Configuración del Sistema
      </h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Logo Section */}
          <div className="md:col-span-2 flex flex-col items-center justify-center p-6 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <h3 className="text-lg font-bold text-gray-700 mb-4">Logo de la Clínica</h3>
            {logoPreview ? (
              <div className="relative group">
                <img src={logoPreview} alt="Logo Preview" className="h-32 w-auto object-contain bg-white p-2 rounded shadow-md border" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center cursor-pointer" onClick={() => document.getElementById('logoInput').click()}>
                  <span className="text-white text-xs font-bold">Cambiar Logo</span>
                </div>
              </div>
            ) : (
              <div className="h-32 w-48 flex items-center justify-center bg-white border rounded shadow-inner text-gray-400 text-center p-4">
                No hay logo cargado
              </div>
            )}
            <input 
              id="logoInput" 
              type="file" 
              accept="image/*" 
              onChange={handleLogoChange} 
              className="hidden" 
            />
            <button 
              type="button" 
              onClick={() => document.getElementById('logoInput').click()}
              className="mt-4 text-blue-600 hover:underline font-semibold"
            >
              Seleccionar Imagen
            </button>
          </div>

          {/* Datos Generales */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-blue-800 border-l-4 border-blue-600 pl-3">Datos Generales</h3>
            <div>
              <label className="text-sm font-semibold text-gray-600">Nombre de la Clínica</label>
              <input type="text" name="nombreClinica" value={config?.nombreClinica} onChange={handleChange} className={input} />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-600">RFC de la Clínica</label>
              <input type="text" name="rfc" value={config?.rfc} onChange={handleChange} className={input} />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-600">Dirección Fiscal</label>
              <textarea name="direccion" value={config?.direccion} onChange={handleChange} className={`${input} min-h-[100px] py-2`} />
            </div>
          </div>

          {/* Datos del SAT / Facturación */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-green-800 border-l-4 border-green-600 pl-3">Facturación & SAT</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-600">Serie Predet.</label>
                <input type="text" name="seriePredeterminada" value={config?.seriePredeterminada} onChange={handleChange} className={input} />
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-600">Folio Inicial</label>
                <input type="number" name="folioInicial" value={config?.folioInicial} onChange={handleChange} className={input} />
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-600">No. Certificado Emisor</label>
              <input type="text" name="noCertificado" value={config?.noCertificado} onChange={handleChange} className={input} />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-600">Lugar de Expedición (CP)</label>
              <input type="text" name="lugarExpedicion" value={config?.lugarExpedicion} onChange={handleChange} className={input} />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-600">Régimen Fiscal Predet.</label>
              <select name="regimenFiscalPredeterminado" value={config?.regimenFiscalPredeterminado} onChange={handleChange} className={select}>
                <option value="601">601 - General de Ley Personas Morales</option>
                <option value="603">603 - Personas Morales con Fines no Lucrativos</option>
                <option value="605">605 - Sueldos y Salarios</option>
                <option value="612">612 - Personas Físicas con Actividades Empresariales</option>
                <option value="626">626 - Régimen Simplificado de Confianza (RESICO)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-6 bg-gray-50 border-t flex justify-end">
          <Motion.button 
            variants={variantButton} 
            whileHover="hover" 
            whileTap="tap" 
            type="submit" 
            disabled={isSaving}
            className={`${buttonAdd} !w-auto px-10 py-3 shadow-lg`}
          >
            {isSaving ? 'Guardando cambios...' : 'Guardar Configuración'}
          </Motion.button>
        </div>
      </form>
    </div>
  );
}
