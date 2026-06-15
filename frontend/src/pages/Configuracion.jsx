import { actualizarConfiguracion, obtenerConfiguracion } from '@/api/configuracion';
import { vistaPreviaPDF as vistaPreviaCotizacion } from '@/api/cotizaciones';
import { listaFacturas, vistaPreviaPDF as vistaPreviaFactura } from '@/api/facturas';
import VistaPreviaModal from '@/components/VistaPreviaModal';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Cog8ToothIcon, PhotoIcon, BuildingOfficeIcon, DocumentCheckIcon, ShieldCheckIcon, ArrowPathIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

import { UIClasses } from '@/styles/UIClasses';
import { motion as Motion } from 'framer-motion';import { UI } from '@/components/ui/UI';


export default function Configuracion() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [vistaPreviaVisible, setVistaPreviaVisible] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewTitulo, setPreviewTitulo] = useState('');
  const [ultimaCotizacion, setUltimaCotizacion] = useState(null);
  const [ultimaFactura, setUltimaFactura] = useState(null);

  useEffect(() => {
    async function cargar() {
      try {
        const res = await obtenerConfiguracion();
        const defaults = {
          nombreClinica: 'UNIDAD DE DIAGNOSTICO SALUD+PLUS',
          razonSocial: 'UNIDAD DE DIAGNOSTICO SALUD+PLUS',
          rfc: 'XAXX010101000',
          direccion: 'Guerrero #2750 INT. 2, Juarez, Nuevo Laredo, TAM, MEX',
          seriePredeterminada: 'A',
          folioInicial: 1,
          noCertificado: '00001000000504465028',
          lugarExpedicion: '88000',
          regimenFiscalPredeterminado: '601'
        };

        const configData = { ...defaults, ...res.data };
        setConfig(configData);

        if (configData.logo?.data) {
          const blob = new Blob([new Uint8Array(configData.logo.data.data)], { type: configData.logo.contentType });
          setLogoPreview(URL.createObjectURL(blob));
        }

        try {
            const { listarCotizaciones } = await import('@/api/cotizaciones');
            const [factRes, cotiList] = await Promise.all([
              listaFacturas().catch(() => ({ data: { facturas: [] } })),
              listarCotizaciones().catch(() => ({ data: [] }))
            ]);
            
            const facturasArr = factRes.data?.facturas || (Array.isArray(factRes.data) ? factRes.data : []);
            const cotizacionesArr = cotiList.data || [];

            if (cotizacionesArr.length > 0) setUltimaCotizacion(cotizacionesArr[0]._id);
            if (facturasArr.length > 0) setUltimaFactura(facturasArr[0]._id);
        } catch (err) {
            console.warn('Error cargando datos de previsualización:', err);
        }

      } catch (error) {
        console.error('Error al cargar configuración:', error);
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

  const handlePreview = async (tipo) => {
    try {
      let res;
      if (tipo === 'cotizacion') {
        if (!ultimaCotizacion) return toast.info('No hay cotizaciones para previsualizar');
        res = await vistaPreviaCotizacion(ultimaCotizacion);
        setPreviewTitulo('Vista Previa: Cotización');
      } else {
        if (!ultimaFactura) return toast.info('No hay facturas para previsualizar');
        res = await vistaPreviaFactura(ultimaFactura);
        setPreviewTitulo('Vista Previa: Factura');
      }
      
      const blobUrl = URL.createObjectURL(res.data);
      setPreviewUrl(blobUrl);
      setVistaPreviaVisible(true);
    } catch (error) {
      toast.error('Error al generar vista previa');
    }
  };

  return (
    <UI.Shell
      title="Ajustes del Sistema"
      subtitle="Configuración global, identidad corporativa y parámetros SAT"
      icon={Cog8ToothIcon}
      loading={loading}
    >
      <div className="max-w-5xl mx-auto space-y-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Card: Identidad Visual */}
          <div className={UIClasses.config.sectionCard}>
            <div className={UIClasses.config.sectionHeader}>
              <div className={UIClasses.config.sectionIcon}>
                <PhotoIcon className={UIClasses.utils.iconSmall} />
              </div>
              <div>
                <h3 className={UIClasses.text.titleSmallBlack}>Identidad Visual</h3>
                <p className={UIClasses.text.sectionTitle}>Logo y marca institucional</p>
              </div>
            </div>
            
            <div className="p-10 flex flex-col items-center">
              <div className="relative group">
                <div className={UIClasses.config.logoWrapper}>
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo Preview" className="max-w-[80%] max-h-[80%] object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-110" />
                  ) : (
                    <div className="text-center opacity-20">
                      <PhotoIcon className="w-16 h-16 mx-auto mb-2" />
                      <span className={UIClasses.text.monoTinyMuted}>Sin Logo</span>
                    </div>
                  )}
                </div>
                
                <Motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={() => document.getElementById('logoInput').click()}
                  className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl hover:bg-indigo-600 transition-all flex items-center gap-2"
                >
                  <ArrowPathIcon className="w-4 h-4" /> Finalizar Cambio
                </Motion.button>
              </div>
              
              <input 
                id="logoInput" 
                type="file" 
                accept="image/*" 
                onChange={handleLogoChange} 
                className="hidden" 
              />
              <p className="mt-10 text-[10px] text-slate-400 font-medium italic text-center max-w-xs">
                Se recomienda el uso de archivos PNG transparentes con dimensiones cuadradas para una visualización premium en reportes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Card: Datos Fiscales */}
            <div className={UIClasses.config.sectionCard + " flex flex-col"}>
              <div className={UIClasses.config.sectionHeader}>
                <div className={UIClasses.config.sectionIcon}>
                  <BuildingOfficeIcon className={UIClasses.utils.iconSmall} />
                </div>
                <div>
                  <h3 className={UIClasses.text.titleSmallBlack}>Información Base</h3>
                  <p className={UIClasses.text.sectionTitle}>Datos legales del emisor</p>
                </div>
              </div>
              
              <div className="p-8 space-y-6 flex-1">
                <div className="space-y-4">
                  <div>
                    <label className={UIClasses.forms.label}>Nombre Comercial</label>
                    <input 
                      type="text" 
                      name="nombreClinica"
                      value={config?.nombreClinica || ''}
                      onChange={handleChange}
                      className={UIClasses.forms.input}
                    />
                  </div>
                  <div>
                    <label className={UIClasses.forms.label}>Razón Social SAT</label>
                    <input 
                      type="text" 
                      name="razonSocial"
                      value={config?.razonSocial || ''}
                      onChange={(e) => handleChange({ target: { name: 'razonSocial', value: e.target.value.toUpperCase() } })}
                      className={UIClasses.forms.input + " font-mono uppercase"}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={UIClasses.forms.label}>RFC Emisor</label>
                      <input 
                        type="text" 
                        name="rfc"
                        value={config?.rfc || ''}
                        onChange={handleChange}
                        className={UIClasses.forms.input + " font-mono"}
                      />
                    </div>
                    <div>
                      <label className={UIClasses.forms.label}>Lugar Exp. (CP)</label>
                      <input 
                        type="text" 
                        name="lugarExpedicion"
                        value={config?.lugarExpedicion || ''}
                        onChange={handleChange}
                        className={UIClasses.forms.input + " font-mono"}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={UIClasses.forms.label}>Dirección Fiscal Completa</label>
                    <textarea 
                      name="direccion"
                      value={config?.direccion || ''}
                      onChange={handleChange}
                      className={UIClasses.forms.textarea + " h-24 italic"}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card: Facturación Electrónica */}
            <div className={UIClasses.config.sectionCard + " flex flex-col"}>
              <div className={UIClasses.config.sectionHeader}>
                <div className={UIClasses.config.sectionIcon + " bg-emerald-600"}>
                  <ShieldCheckIcon className={UIClasses.utils.iconSmall} />
                </div>
                <div>
                  <h3 className={UIClasses.text.titleSmallBlack}>Facturación CFDI</h3>
                  <p className={UIClasses.text.sectionTitle}>Parámetros de timbrado 4.0</p>
                </div>
              </div>

              <div className="p-8 space-y-6 flex-1">
                <div className="space-y-4">
                   <div>
                    <label className={UIClasses.forms.label}>Régimen Fiscal (Catálogo SAT)</label>
                    <div className="relative">
                      <select 
                        value={config?.regimenFiscalPredeterminado}
                        onChange={(e) => handleChange({ target: { name: 'regimenFiscalPredeterminado', value: e.target.value } })}
                        className={UIClasses.forms.input + " appearance-none cursor-pointer"}
                      >
                        <option value="601">601 - General de Ley Personas Morales</option>
                        <option value="603">603 - Morales con Fines no Lucrativos</option>
                        <option value="605">605 - Sueldos y Salarios</option>
                        <option value="612">612 - Personas Físicas con Actividades Emp.</option>
                        <option value="626">626 - Régimen Simplificado (RESICO)</option>
                      </select>
                      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none opacity-20">
                         <ChevronDownIcon className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={UIClasses.forms.label}>Serie Predet.</label>
                      <input 
                        type="text" 
                        name="seriePredeterminada"
                        value={config?.seriePredeterminada || ''}
                        onChange={handleChange}
                        className={UIClasses.forms.input}
                      />
                    </div>
                    <div>
                      <label className={UIClasses.forms.label}>Folio Inicial</label>
                      <input 
                        type="number" 
                        name="folioInicial"
                        value={config?.folioInicial || ''}
                        onChange={handleChange}
                        className={UIClasses.forms.input}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={UIClasses.forms.label}>No. Certificado CSD</label>
                    <div className="relative">
                      <DocumentCheckIcon className="absolute left-5 top-3.5 w-5 h-5 text-emerald-500/40" />
                      <input 
                        type="text" 
                        name="noCertificado"
                        value={config?.noCertificado || ''}
                        onChange={handleChange}
                        className={UIClasses.forms.input + " pl-14 font-mono"}
                        placeholder="000010000005..."
                      />
                    </div>
                  </div>

                  <div className="p-5 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                    <h4 className="text-[9px] font-black uppercase tracking-widest text-indigo-600 mb-2 flex items-center gap-2">
                       <Cog8ToothIcon className="w-3 h-3" /> Estado de Previsualización
                    </h4>
                    <div className="flex gap-2">
                      <button 
                         type="button"
                         onClick={() => handlePreview('cotizacion')}
                         disabled={!ultimaCotizacion}
                         className="flex-1 py-2 bg-white rounded-lg text-[8px] font-black uppercase tracking-widest border border-slate-200 hover:border-indigo-400 transition-all disabled:opacity-30"
                      >
                         📄 Test Cotización
                      </button>
                      <button 
                         type="button"
                         onClick={() => handlePreview('factura')}
                         disabled={!ultimaFactura}
                         className="flex-1 py-2 bg-white rounded-lg text-[8px] font-black uppercase tracking-widest border border-slate-200 hover:border-indigo-400 transition-all disabled:opacity-30"
                      >
                         🧾 Test Factura
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Action */}
          <div className="flex justify-center pt-8 pb-20">
            <Motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit" 
              disabled={isSaving}
              className={UIClasses.config.saveButton}
            >
              <DocumentCheckIcon className="w-5 h-5" />
              {isSaving ? 'Aplicando Cambios...' : 'Guardar Configuración'}
            </Motion.button>
          </div>
        </form>
      </div>

      <VistaPreviaModal 
        visible={vistaPreviaVisible} 
        onClose={() => setVistaPreviaVisible(false)} 
        previewUrl={previewUrl} 
        tipo="pdf" 
        titulo={previewTitulo}
      />
    </UI.Shell>
  );
}



