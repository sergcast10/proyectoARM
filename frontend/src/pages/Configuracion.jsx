import { actualizarConfiguracion, obtenerConfiguracion, obtenerConfiguracionTunel, actualizarConfiguracionTunel } from '@/api/configuracion';
import { vistaPreviaPDF as vistaPreviaCotizacion } from '@/api/cotizaciones';
import { listaFacturas, vistaPreviaPDF as vistaPreviaFactura } from '@/api/facturas';
import { obtenerEstado2FA, generarConfiguracion2FA, activar2FA, desactivar2FA } from '@/api/auth2fa';
import { obtenerEstadoSuscripcion, simularPagoMembresia, simularEstadoPrueba } from '@/api/suscripcion';
import { obtenerPinKiosco, actualizarPinKiosco, listarDispositivosKiosco, revocarDispositivoKiosco } from '@/api/turnos';
import VistaPreviaModal from '@/components/VistaPreviaModal';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Cog8ToothIcon, PhotoIcon, BuildingOfficeIcon, DocumentCheckIcon, ShieldCheckIcon, ArrowPathIcon, KeyIcon, DevicePhoneMobileIcon, DeviceTabletIcon, CreditCardIcon, SparklesIcon, CalendarDaysIcon, GlobeAltIcon, PlusIcon, TrashIcon, ClipboardDocumentIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { UIClasses } from '@/styles/UIClasses';
import { motion as Motion } from 'framer-motion';
import { UI } from '@/components/ui/UI';

export default function Configuracion() {
  const navigate = useNavigate();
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

  // Estados para 2FA
  const [estado2FA, setEstado2FA] = useState({ twoFactorEnabled: false, backupCodesRestantes: 0 });
  const [cargando2FA, setCargando2FA] = useState(false);
  const [showModal2FA, setShowModal2FA] = useState(false);
  const [showDesactivarModal2FA, setShowDesactivarModal2FA] = useState(false);
  const [datosGenerados2FA, setDatosGenerados2FA] = useState(null);
  const [codigoConfirmacion2FA, setCodigoConfirmacion2FA] = useState('');
  const [passwordDesactivacion, setPasswordDesactivacion] = useState('');
  const [tokenDesactivacion, setTokenDesactivacion] = useState('');

  // Estados para Acceso Remoto Cloudflare
  const [tunelData, setTunelData] = useState({
    modo: 'protegido',
    correos: [],
    urlActiva: '',
    estaActivo: false
  });
  const [nuevoCorreoTunel, setNuevoCorreoTunel] = useState('');
  const [guardandoTunel, setGuardandoTunel] = useState(false);

  const cargarTunel = async () => {
    try {
      const res = await obtenerConfiguracionTunel();
      if (res.data?.success && res.data?.data) {
        setTunelData(res.data.data);
      }
    } catch (e) {
      console.warn('No se pudo cargar configuración de túnel:', e);
    }
  };

  const handleAgregarCorreoTunel = () => {
    const email = nuevoCorreoTunel.trim().toLowerCase();
    if (!email) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return toast.warning('Por favor ingresa un correo electrónico válido');
    }
    if (tunelData.correos.includes(email)) {
      return toast.info('Este correo ya está en la lista autorizada');
    }
    setTunelData(prev => ({
      ...prev,
      correos: [...prev.correos, email]
    }));
    setNuevoCorreoTunel('');
  };

  const handleEliminarCorreoTunel = (emailToRemove) => {
    setTunelData(prev => ({
      ...prev,
      correos: prev.correos.filter(c => c !== emailToRemove)
    }));
  };

  const handleGuardarTunel = async () => {
    setGuardandoTunel(true);
    try {
      const res = await actualizarConfiguracionTunel({
        modo: tunelData.modo,
        correos: tunelData.correos
      });
      if (res.data?.success) {
        toast.success(res.data.message || 'Configuración de acceso remoto guardada');
        cargarTunel();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al guardar configuración de acceso remoto');
    } finally {
      setGuardandoTunel(false);
    }
  };

  // 📱 Estados para Terminales Kiosco y Tabletas Autorizadas
  const [pinKiosco, setPinKiosco] = useState('1234');
  const [nuevoPinInput, setNuevoPinInput] = useState('1234');
  const [dispositivosKiosco, setDispositivosKiosco] = useState([]);
  const [guardandoPin, setGuardandoPin] = useState(false);
  const [cargandoKioscos, setCargandoKioscos] = useState(false);

  const cargarKioscosYPin = async () => {
    try {
      setCargandoKioscos(true);
      const [resPin, resDisp] = await Promise.allSettled([
        obtenerPinKiosco(),
        listarDispositivosKiosco()
      ]);
      if (resPin.status === 'fulfilled') {
        const val = resPin.value.data?.pin || '1234';
        setPinKiosco(val);
        setNuevoPinInput(val);
      }
      if (resDisp.status === 'fulfilled') {
        setDispositivosKiosco(resDisp.value.data?.data || []);
      }
    } catch (e) {
      console.warn('No se pudo cargar datos de kiosco:', e);
    } finally {
      setCargandoKioscos(false);
    }
  };

  const handleGuardarPinKiosco = async () => {
    if (!nuevoPinInput || nuevoPinInput.trim().length < 4) {
      toast.warning('El PIN debe tener al menos 4 caracteres');
      return;
    }
    setGuardandoPin(true);
    try {
      await actualizarPinKiosco(nuevoPinInput.trim());
      setPinKiosco(nuevoPinInput.trim());
      toast.success('¡PIN maestro de activación de Kiosco actualizado!');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Error al actualizar PIN');
    } finally {
      setGuardandoPin(false);
    }
  };

  const handleRevocarKiosco = async (id, nombre) => {
    if (!window.confirm(`¿Revocar acceso al dispositivo "${nombre}"? La tableta volverá a solicitar el PIN para poder emitir turnos.`)) return;
    try {
      await revocarDispositivoKiosco(id);
      toast.success(`Dispositivo "${nombre}" revocado exitosamente`);
      cargarKioscosYPin();
    } catch (e) {
      toast.error('Error al revocar dispositivo');
    }
  };


  // Estados para Membresía SaaS
  const [datosSuscripcion, setDatosSuscripcion] = useState(null);
  const [renovandoSaaS, setRenovandoSaaS] = useState(false);

  const cargarSuscripcion = async () => {
    try {
      const res = await obtenerEstadoSuscripcion();
      if (res.data?.success) {
        setDatosSuscripcion(res.data.data);
      }
    } catch (e) {
      console.warn('No se pudo cargar estado de suscripción:', e);
    }
  };

  const handleExtenderPruebaSaaS = async () => {
    setRenovandoSaaS(true);
    try {
      const res = await simularPagoMembresia({ meses: 1, metodoPago: 'simulacion' });
      if (res.data?.success) {
        toast.success('¡Membresía extendida +30 días con éxito!');
        cargarSuscripcion();
      }
    } catch (e) {
      toast.error('Error al extender membresía');
    } finally {
      setRenovandoSaaS(false);
    }
  };

  const cargarEstado2FA = async () => {
    try {
      const res = await obtenerEstado2FA();
      if (res.data?.data) {
        setEstado2FA(res.data.data);
      }
    } catch (e) {
      console.warn('No se pudo obtener estado 2FA:', e);
    }
  };

  const handleIniciarActivacion2FA = async () => {
    setCargando2FA(true);
    try {
      const res = await generarConfiguracion2FA();
      if (res.data?.data) {
        setDatosGenerados2FA(res.data.data);
        setCodigoConfirmacion2FA('');
        setShowModal2FA(true);
      }
    } catch (err) {
      toast.error('Error al generar código QR para 2FA');
    } finally {
      setCargando2FA(false);
    }
  };

  const handleConfirmarActivacion2FA = async (e) => {
    e.preventDefault();
    if (!codigoConfirmacion2FA || codigoConfirmacion2FA.length !== 6) {
      toast.warning('Ingresa el código de 6 dígitos de tu app de autenticación.');
      return;
    }
    try {
      await activar2FA({
        secret: datosGenerados2FA.secret,
        token2FA: codigoConfirmacion2FA,
        backupCodesHashes: datosGenerados2FA.backupCodesHashes
      });
      toast.success('🎉 ¡Autenticación de Dos Factores (2FA) activada con éxito!');
      setShowModal2FA(false);
      setDatosGenerados2FA(null);
      cargarEstado2FA();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Código incorrecto. Intenta de nuevo.');
    }
  };

  const handleConfirmarDesactivacion2FA = async (e) => {
    e.preventDefault();
    if (!passwordDesactivacion || !tokenDesactivacion) {
      toast.warning('Ingresa tu contraseña y el código de seguridad.');
      return;
    }
    try {
      await desactivar2FA({
        password: passwordDesactivacion,
        token2FA: tokenDesactivacion
      });
      toast.success('Autenticación de dos factores desactivada.');
      setShowDesactivarModal2FA(false);
      setPasswordDesactivacion('');
      setTokenDesactivacion('');
      cargarEstado2FA();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al desactivar 2FA.');
    }
  };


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
    cargarEstado2FA();
    cargarTunel();
    cargarKioscosYPin();
    if (localStorage.getItem('rol') === 'superadmin') {
      cargarSuscripcion();
    }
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
                  className={UIClasses.config.changeLogoBtn}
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
                      onChange={handleChange}
                      className={UIClasses.forms.input}
                    />
                  </div>
                  <div>
                    <label className={UIClasses.forms.label}>RFC Emisor</label>
                    <input 
                      type="text" 
                      name="rfc"
                      value={config?.rfc || ''}
                      onChange={handleChange}
                      className={UIClasses.forms.input}
                    />
                  </div>
                  <div>
                    <label className={UIClasses.forms.label}>Domicilio Fiscal Completo</label>
                    <textarea 
                      name="direccion"
                      value={config?.direccion || ''}
                      onChange={handleChange}
                      className={UIClasses.forms.input + " h-24 resize-none"}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card: Parámetros de Facturación */}
            <div className={UIClasses.config.sectionCard + " flex flex-col"}>
              <div className={UIClasses.config.sectionHeader}>
                <div className={UIClasses.config.sectionIcon}>
                  <DocumentCheckIcon className={UIClasses.utils.iconSmall} />
                </div>
                <div>
                  <h3 className={UIClasses.text.titleSmallBlack}>Facturación CFDI 4.0</h3>
                  <p className={UIClasses.text.sectionTitle}>Folios y series por defecto</p>
                </div>
              </div>
              
              <div className="p-8 space-y-6 flex-1">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={UIClasses.forms.label}>Serie Facturas</label>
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
                      value={config?.folioInicial || 1}
                      onChange={handleChange}
                      className={UIClasses.forms.input}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className={UIClasses.forms.label}>Código Postal (Lugar Expedición)</label>
                    <input 
                      type="text" 
                      name="lugarExpedicion"
                      value={config?.lugarExpedicion || ''}
                      onChange={handleChange}
                      className={UIClasses.forms.input}
                    />
                  </div>
                  <div>
                    <label className={UIClasses.forms.label}>Régimen Fiscal Predeterminado</label>
                    <input 
                      type="text" 
                      name="regimenFiscalPredeterminado"
                      value={config?.regimenFiscalPredeterminado || ''}
                      onChange={handleChange}
                      className={UIClasses.forms.input}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-4">
                  <UI.Btn 
                    type="button" 
                    onClick={() => handlePreview('cotizacion')} 
                    variant="info"
                    size="sm"
                    className="flex-1"
                  >
                    Ver Vista Previa Cotización
                  </UI.Btn>
                  <UI.Btn 
                    type="button" 
                    onClick={() => handlePreview('factura')} 
                    variant="primary"
                    size="sm"
                    className="flex-1"
                  >
                    Ver Vista Previa Factura
                  </UI.Btn>
                </div>
              </div>
            </div>
          </div>

          {/* 🖨️ SECCIÓN: PERIFÉRICOS E IMPRESORAS TÉRMICAS DE TICKETS */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden mb-8">
            <div className="bg-slate-900 p-6 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center">
                  <span className="text-xl">🖨️</span>
                </div>
                <div>
                  <h3 className="font-black text-base tracking-wide">Impresora Térmica de Tickets & Kiosco</h3>
                  <p className="text-xs text-slate-400">Configuración multicanal (Red/IP, Bluetooth, USB y Modo Navegador)</p>
                </div>
              </div>
              <UI.Badge 
                variant={config?.modoImpresion === 'red' ? 'success' : (config?.modoImpresion === 'bluetooth' ? 'info' : 'warning')} 
                text={`Modo: ${(config?.modoImpresion || 'navegador').toUpperCase()}`} 
              />
            </div>

            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className={UIClasses.forms.label}>Modo de Conexión de Impresora</label>
                  <UI.Select
                    value={config?.modoImpresion || 'navegador'}
                    onChange={(e) => setConfig(prev => ({ ...prev, modoImpresion: e?.target?.value ?? e }))}
                    options={[
                      { value: "navegador", label: "🌐 Modo Navegador (Silencioso window.print)" },
                      { value: "red", label: "🔌 Red Ethernet / Wi-Fi (IP Socket 9100 ESC/POS)" },
                      { value: "bluetooth", label: "📶 Bluetooth Inalámbrico (Web Bluetooth BLE)" },
                      { value: "usb", label: "🔌 USB Directo (WebUSB / Serie)" }
                    ]}
                  />
                </div>

                <div>
                  <label className={UIClasses.forms.label}>Ancho de Papel Térmico</label>
                  <UI.Select
                    value={config?.anchoPapel || '80mm'}
                    onChange={(e) => setConfig(prev => ({ ...prev, anchoPapel: e?.target?.value ?? e }))}
                    options={[
                      { value: "80mm", label: "80 mm (Estándar Punto de Venta)" },
                      { value: "58mm", label: "58 mm (Mini Térmica Portátil)" }
                    ]}
                  />
                </div>

                <div className="flex items-center pt-6">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="autoImprimirKiosco"
                      checked={config?.autoImprimirKiosco !== false}
                      onChange={(e) => setConfig(prev => ({ ...prev, autoImprimirKiosco: e.target.checked }))}
                      className="w-5 h-5 text-indigo-600 rounded-lg border-slate-300 focus:ring-indigo-500"
                    />
                    <span className="text-xs font-bold text-slate-700">Impresión automática inmediata al tocar el Kiosco</span>
                  </label>
                </div>
              </div>

              {/* Opciones Específicas según el modo */}
              {config?.modoImpresion === 'red' && (
                <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={UIClasses.forms.label}>Dirección IP de la Impresora en Red</label>
                    <input
                      type="text"
                      name="ipImpresora"
                      placeholder="Ej. 192.168.1.200"
                      value={config?.ipImpresora || ''}
                      onChange={handleChange}
                      className={UIClasses.forms.input + " font-mono"}
                    />
                  </div>
                  <div>
                    <label className={UIClasses.forms.label}>Puerto de Impresión TCP (Estándar: 9100)</label>
                    <input
                      type="number"
                      name="puertoImpresora"
                      placeholder="9100"
                      value={config?.puertoImpresora || 9100}
                      onChange={handleChange}
                      className={UIClasses.forms.input + " font-mono"}
                    />
                  </div>
                </div>
              )}

              {config?.modoImpresion === 'bluetooth' && (
                <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-100 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-bold text-blue-950">Conexión por Web Bluetooth</h4>
                    <p className="text-[11px] text-blue-700">Permite emparejar tabletas Android o navegadores Chrome directamente con la impresora térmica portátil.</p>
                  </div>
                  <UI.Btn
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      try {
                        const { conectarImpresoraBluetooth } = await import('@/utils/thermalPrinter');
                        const res = await conectarImpresoraBluetooth();
                        toast.success(`Impresora Bluetooth conectada: ${res.name}`);
                      } catch (err) {
                        toast.error(err.message || 'Error al conectar por Bluetooth');
                      }
                    }}
                  >
                    Vincular Impresora Bluetooth
                  </UI.Btn>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-4">
                <p className="text-xs text-slate-500 font-medium">
                  Presiona el botón para verificar que el ticket salga impreso con el formato correcto.
                </p>
                <UI.Btn
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    try {
                      const { testImpresionBackend } = await import('@/utils/thermalPrinter');
                      await testImpresionBackend({
                        modo: config?.modoImpresion || 'navegador',
                        ip: config?.ipImpresora,
                        puerto: config?.puertoImpresora
                      });
                      toast.success('Prueba de impresión ejecutada correctamente');
                    } catch (err) {
                      toast.error(err.response?.data?.message || err.message || 'Error en prueba de impresión');
                    }
                  }}
                >
                  🧪 Enviar Ticket de Prueba
                </UI.Btn>
              </div>
            </div>
          </div>

          {/* 🌐 5. ACCESO REMOTO SEGURO & CLOUDFLARE ZERO TRUST */}
          <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                  <GlobeAltIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    Acceso Remoto Seguro (Cloudflare Zero Trust)
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      ADMIN
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Controla el túnel público, la dirección URL y los correos que pueden ingresar con PIN de verificación.
                  </p>
                </div>
              </div>

              {tunelData.estaActivo ? (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Túnel en Línea
                </span>
              ) : (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase bg-slate-100 text-slate-600 border border-slate-200 inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  Túnel en Espera
                </span>
              )}
            </div>

            {/* Enlace Activo si existe */}
            {tunelData.urlActiva && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-800">
                    Enlace Público HTTPS Activo
                  </span>
                  <div className="font-mono text-xs font-bold text-sky-950 select-all">
                    {tunelData.urlActiva}
                  </div>
                </div>
                <div className="flex gap-2">
                  <UI.Btn
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(tunelData.urlActiva);
                      toast.success('¡Enlace copiado al portapapeles!');
                    }}
                  >
                    <ClipboardDocumentIcon className="w-4 h-4" />
                    Copiar Enlace
                  </UI.Btn>
                  <UI.Btn
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(`${tunelData.urlActiva}/turnos-kiosco`);
                      toast.success('¡Enlace de Kiosco copiado!');
                    }}
                  >
                    Copiar Kiosco
                  </UI.Btn>
                </div>
              </div>
            )}

            {/* Selector de Modo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div 
                onClick={() => setTunelData(prev => ({ ...prev, modo: 'protegido' }))}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  tunelData.modo === 'protegido'
                    ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 hover:border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                    🔒 Modo Protegido (PIN por Correo)
                  </h4>
                  {tunelData.modo === 'protegido' && (
                    <CheckCircleIcon className="w-4 h-4 text-indigo-600" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Cloudflare envía un código de 6 dígitos al correo del usuario antes de darle acceso. Ideal para doctores y administradores desde fuera.
                </p>
              </div>

              <div 
                onClick={() => setTunelData(prev => ({ ...prev, modo: 'abierto' }))}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  tunelData.modo === 'abierto'
                    ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 shadow-sm'
                    : 'border-slate-100 bg-slate-50/50 hover:border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                    🌐 Modo Abierto (Kiosco / Sala de Espera)
                  </h4>
                  {tunelData.modo === 'abierto' && (
                    <CheckCircleIcon className="w-4 h-4 text-indigo-600" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Sin PIN previo. Permite que pacientes en sala de espera abran su ticket digital o que una tablet funcione como Kiosco de turnos.
                </p>
              </div>
            </div>

            {/* Lista de Correos Autorizados (Visible en Modo Protegido) */}
            {tunelData.modo === 'protegido' && (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Correos Autorizados para Acceso Remoto
                  </h4>
                  <p className="text-xs text-slate-500">
                    Solo estas direcciones recibirán el PIN de verificación para ingresar por el túnel público.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    type="email"
                    value={nuevoCorreoTunel}
                    onChange={(e) => setNuevoCorreoTunel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAgregarCorreoTunel();
                      }
                    }}
                    placeholder="ejemplo.doctor@gmail.com"
                    className="flex-1 text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <UI.Btn
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleAgregarCorreoTunel}
                  >
                    <PlusIcon className="w-4 h-4" />
                    Agregar
                  </UI.Btn>
                </div>

                {tunelData.correos.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {tunelData.correos.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white text-slate-800 border border-slate-200 shadow-2xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                        {email}
                        <button
                          type="button"
                          onClick={() => handleEliminarCorreoTunel(email)}
                          className="text-slate-400 hover:text-rose-600 ml-1 transition-colors"
                          title="Revocar acceso"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    ⚠️ <strong>Atención:</strong> Tienes el modo protegido activo pero no has agregado correos. Añade al menos uno para que tú o los doctores puedan recibir el PIN y entrar.
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <UI.Btn
                type="button"
                variant="primary"
                size="sm"
                disabled={guardandoTunel}
                onClick={handleGuardarTunel}
              >
                {guardandoTunel ? 'Guardando...' : '💾 Guardar Configuración de Acceso Remoto'}
              </UI.Btn>
            </div>
          </div>

          {/* 📱 6. SEGURIDAD DE TERMINALES KIOSCO & TABLETAS AUTORIZADAS */}
          <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <DeviceTabletIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    Seguridad de Tabletas & Kioscos de Autoservicio
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                      DISPOSITIVOS
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Controla qué tabletas físicas pueden emitir turnos y tickets. Los pacientes que escanean el QR del ticket no necesitan PIN.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <UI.Btn
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={cargarKioscosYPin}
                  disabled={cargandoKioscos}
                >
                  <ArrowPathIcon className={`w-4 h-4 ${cargandoKioscos ? 'animate-spin' : ''}`} />
                  Actualizar
                </UI.Btn>
              </div>
            </div>

            {/* PIN Maestro de Activación */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-50/50 to-orange-50/50 border border-amber-200/60 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    🔑 PIN Maestro de Activación de Tableta
                  </h4>
                  <p className="text-xs text-slate-600">
                    Ingresa este PIN una sola vez en la tableta en <span className="font-mono font-bold text-slate-800">/turnos-kiosco</span> para autorizarla.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={10}
                    value={nuevoPinInput}
                    onChange={(e) => setNuevoPinInput(e.target.value)}
                    placeholder="Ej: 1234"
                    className="w-32 bg-white border border-amber-300 rounded-xl px-3 py-1.5 text-center font-mono font-black text-sm tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <UI.Btn
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={guardandoPin}
                    onClick={handleGuardarPinKiosco}
                  >
                    {guardandoPin ? 'Guardando...' : 'Guardar PIN'}
                  </UI.Btn>
                </div>
              </div>
            </div>

            {/* Lista de Tabletas y Dispositivos Vinculados */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Tabletas y Tótems Autorizados ({dispositivosKiosco.length})
                </h4>
                <span className="text-[11px] text-slate-400">
                  Solo estos dispositivos tienen permiso para generar nuevos turnos
                </span>
              </div>

              {dispositivosKiosco.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-600">No hay tabletas registradas actualmente</p>
                  <p className="text-[11px] text-slate-400">
                    Abre la dirección del kiosco en tu tableta e ingresa el PIN maestro para vincularla.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {dispositivosKiosco.map((disp) => (
                    <div
                      key={disp._id}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                          <DeviceTabletIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-bold text-xs text-slate-800 truncate">{disp.nombre}</h5>
                          <p className="text-[10px] text-slate-500">
                            Último uso: {new Date(disp.ultimoUso || disp.createdAt).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })}
                          </p>
                          {disp.ip && (
                            <span className="text-[9px] font-mono text-slate-400">IP: {disp.ip}</span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRevocarKiosco(disp._id, disp.nombre)}
                        className="p-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0"
                        title="Revocar acceso a esta tableta"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 🛡️ 4. SEGURIDAD DE LA CUENTA & AUTENTICACIÓN DE DOS FACTORES (2FA) */}
          <div className="p-8 rounded-3xl bg-white border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ShieldCheckIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                    Seguridad & Autenticación de Dos Factores (2FA)
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Protege tu acceso médico con Aegis Authenticator, Google Authenticator o Microsoft Authenticator.
                  </p>
                </div>
              </div>

              {estado2FA.twoFactorEnabled ? (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  2FA Activo
                </span>
              ) : (
                <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase bg-slate-100 text-slate-600 border border-slate-200">
                  2FA Inactivo
                </span>
              )}
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-xs font-black text-slate-800">
                  {estado2FA.twoFactorEnabled ? 'Tu cuenta está protegida con Autenticación de Dos Factores' : 'Añade una capa extra de seguridad a tu cuenta'}
                </h4>
                <p className="text-xs text-slate-500">
                  {estado2FA.twoFactorEnabled 
                    ? `Te quedan ${estado2FA.backupCodesRestantes || 0} códigos de respaldo de emergencia disponibles.`
                    : 'Podrás iniciar sesión con tu app (Aegis / Google Auth), o recibir códigos por Correo y WhatsApp.'
                  }
                </p>
                {estado2FA.twoFactorEnabled && (
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <span className="text-[11px] px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 font-medium inline-flex items-center gap-1">
                      📧 Correo: <strong>{estado2FA.emailEnmascarado || 'Configurado'}</strong>
                    </span>
                    <span className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 font-medium inline-flex items-center gap-1">
                      💬 WhatsApp: <strong>{estado2FA.telefonoEnmascarado || 'Configurado'}</strong>
                    </span>
                  </div>
                )}
              </div>

              {estado2FA.twoFactorEnabled ? (
                <UI.Btn
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => setShowDesactivarModal2FA(true)}
                >
                  Desactivar 2FA
                </UI.Btn>
              ) : (
                <UI.Btn
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={cargando2FA}
                  onClick={handleIniciarActivacion2FA}
                >
                  {cargando2FA ? 'Generando QR...' : '📱 Configurar 2FA con Aegis / Google Auth'}
                </UI.Btn>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <UI.Btn 
              type="submit" 
              variant="primary"
              disabled={isSaving}
              className="px-12 py-4"
            >
              <ShieldCheckIcon className="w-5 h-5" />
              {isSaving ? 'Guardando Ajustes...' : 'Guardar Configuración'}
            </UI.Btn>
          </div>
        </form>
      </div>

      {/* 📱 MODAL ACTIVAR 2FA (QR + CÓDIGOS DE RESPALDO) */}
      <UI.AnimatePresence>
        {showModal2FA && datosGenerados2FA && (
          <div className={UIClasses.modals.overlay}>
            <UI.AnimatedBox animation="modal" className={UIClasses.modals.container + " max-w-xl"}>
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <ShieldCheckIcon className="w-5 h-5 text-indigo-400" />
                    Configurar Autenticación de Dos Factores (2FA)
                  </h2>
                  <p className="text-xs text-slate-400">Compatible con Aegis, Google Authenticator, Authy y 2FAS</p>
                </div>
                <button onClick={() => setShowModal2FA(false)} className="text-slate-400 hover:text-white">
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                {/* Paso 1: Escanear QR */}
                <div className="text-center space-y-3">
                  <p className="text-xs font-bold text-slate-700">
                    1. Abre <strong className="text-indigo-600">Aegis Authenticator</strong> (o Google Auth) y escanea este código:
                  </p>
                  
                  <div className="w-52 h-52 mx-auto bg-white p-3 rounded-3xl border-2 border-indigo-100 shadow-md flex items-center justify-center">
                    <img 
                      src={datosGenerados2FA.qrCode} 
                      alt="Código QR 2FA" 
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 inline-block text-left">
                    <p className="text-[9px] font-black uppercase text-slate-400">Clave de configuración manual:</p>
                    <code className="text-xs font-mono font-bold text-indigo-700 select-all">{datosGenerados2FA.secret}</code>
                  </div>
                </div>

                {/* Paso 2: Códigos de Respaldo */}
                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase text-amber-900 tracking-wider">
                      2. Códigos de Respaldo de Emergencia
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(datosGenerados2FA.backupCodes.join('\n'));
                        toast.success('Códigos de respaldo copiados al portapapeles');
                      }}
                      className="text-[10px] font-bold text-amber-800 underline hover:text-amber-950"
                    >
                      Copiar todos
                    </button>
                  </div>
                  <p className="text-[10px] text-amber-800">
                    Guarda estos códigos en un lugar seguro. Si pierdes tu celular, podrás usarlos una sola vez para ingresar.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {datosGenerados2FA.backupCodes.map((code, idx) => (
                      <div key={idx} className="bg-white px-2.5 py-1.5 rounded-lg border border-amber-200 font-mono text-center text-xs font-bold text-slate-800 shadow-2xs">
                        {code}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Paso 3: Confirmar con código de 6 dígitos */}
                <form onSubmit={handleConfirmarActivacion2FA} className="space-y-4 pt-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 text-center">
                      3. Ingresa el código de 6 dígitos que muestra tu app para confirmar:
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={codigoConfirmacion2FA}
                      onChange={(e) => setCodigoConfirmacion2FA(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full text-center tracking-[0.4em] text-2xl font-black font-mono py-3 px-4 rounded-2xl bg-slate-50 border-2 border-indigo-200 focus:bg-white focus:outline-none focus:border-indigo-600 text-slate-800"
                      autoFocus
                    />
                  </div>

                  <div className="flex gap-3">
                    <UI.Btn variant="secondary" onClick={() => setShowModal2FA(false)} className="flex-1">
                      Cancelar
                    </UI.Btn>
                    <UI.Btn 
                      type="submit" 
                      variant="primary" 
                      disabled={codigoConfirmacion2FA.length !== 6}
                      className="flex-1"
                    >
                      Verificar y Activar 2FA
                    </UI.Btn>
                  </div>
                </form>
              </div>
            </UI.AnimatedBox>
          </div>
        )}
      </UI.AnimatePresence>

      {/* 🔴 MODAL DESACTIVAR 2FA */}
      <UI.AnimatePresence>
        {showDesactivarModal2FA && (
          <div className={UIClasses.modals.overlay}>
            <UI.AnimatedBox animation="modal" className={UIClasses.modals.container + " max-w-md"}>
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-white">Desactivar Autenticación 2FA</h2>
                  <p className="text-xs text-slate-400">Confirma tu identidad para remover el doble factor</p>
                </div>
                <button onClick={() => setShowDesactivarModal2FA(false)} className="text-slate-400 hover:text-white">
                  ✕
                </button>
              </div>

              <form onSubmit={handleConfirmarDesactivacion2FA} className="p-6 space-y-4">
                <UI.Input 
                  label="Contraseña Actual"
                  type="password"
                  required
                  value={passwordDesactivacion}
                  onChange={(e) => setPasswordDesactivacion(e.target.value)}
                  placeholder="••••••••"
                />

                <UI.Input 
                  label="Código 2FA de tu App (o Código de Respaldo)"
                  required
                  value={tokenDesactivacion}
                  onChange={(e) => setTokenDesactivacion(e.target.value)}
                  placeholder="Ej. 123456 o A8F9-2K11"
                />

                <div className="flex gap-3 pt-2">
                  <UI.Btn variant="secondary" onClick={() => setShowDesactivarModal2FA(false)} className="flex-1">
                    Cancelar
                  </UI.Btn>
                  <UI.Btn type="submit" variant="danger" className="flex-1">
                    Confirmar Desactivación
                  </UI.Btn>
                </div>
              </form>
            </UI.AnimatedBox>
          </div>
        )}
      </UI.AnimatePresence>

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

