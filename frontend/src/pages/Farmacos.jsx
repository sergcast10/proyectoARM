import { 
  PlusIcon, 
  PencilSquareIcon, 
  TrashIcon, 
  BeakerIcon, 
  SparklesIcon,
  MapPinIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-toastify';
import axiosInstance from '@/api/axiosInstance';
import { listarFarmacos, crearFarmaco, actualizarFarmaco, syncFarmacosGlobalesIA } from '@/api/farmacos';
import { UI } from '@/components/ui/UI';
import { UIClasses } from '@/styles/UIClasses';

export default function Farmacos() {
  const [farmacos, setFarmacos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSyncingIA, setIsSyncingIA] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncText, setSyncText] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [tipoFilter, setTipoFilter] = useState("todos");
  const [recetaFilter, setRecetaFilter] = useState("todos");

  const [formData, setFormData] = useState({
    nombreComercial: '',
    nombreGenerico: '',
    presentacion: '',
    categoria: 'otros',
    descripcion: '',
    activo: true,
    requiereReceta: false,
    enFarmacia: true
  });

  const fetchFarmacos = async () => {
    setLoading(true);
    try {
      const res = await listarFarmacos();
      setFarmacos(res.data.data || []);
    } catch (error) {
      toast.error("Error al cargar fármacos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarmacos();
  }, []);

  const handleEdit = (f) => {
    setEditItem(f);
    setFormData(f);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editItem) {
        await actualizarFarmaco(editItem._id, formData);
        toast.success("Fármaco actualizado");
      } else {
        await crearFarmaco(formData);
        toast.success("Fármaco añadido al catálogo");
      }
      setShowModal(false);
      setEditItem(null);
      setFormData({ nombreComercial: '', nombreGenerico: '', presentacion: '', categoria: 'otros', descripcion: '', activo: true, requiereReceta: false, enFarmacia: true });
      fetchFarmacos();
    } catch (error) {
      toast.error("Error al guardar");
    }
  };

  const handleSyncIA = async () => {
    try {
      setIsSyncingIA(true);
      setSyncProgress(5);
      setSyncText("Estableciendo enlace neuronal con IA Global...");

      const phases = [
        { progress: 25, text: "Analizando repositorios médicos (OMS, FDA)...", time: 1500 },
        { progress: 55, text: "Extrayendo estructuras moleculares recientes...", time: 3500 },
        { progress: 85, text: "Validando seguridad química y contraindicaciones...", time: 6000 },
        { progress: 95, text: "Clasificando posologías al catálogo local...", time: 8000 }
      ];

      const timers = phases.map(phase => 
        setTimeout(() => {
          setSyncProgress(phase.progress);
          setSyncText(phase.text);
        }, phase.time)
      );

      const res = await syncFarmacosGlobalesIA();
      
      timers.forEach(t => clearTimeout(t));
      setSyncProgress(100);
      setSyncText("¡Catálogo sincronizado exitosamente!");

      setTimeout(() => {
        setIsSyncingIA(false);
        toast.success(`Se sincronizaron ${res.data.results} fármacos globales exitosamente.`);
        fetchFarmacos();
      }, 700);

    } catch (error) {
      setIsSyncingIA(false);
      toast.error("Error al sincronizar con la IA global.");
      fetchFarmacos();
    }
  };

  const filteredItems = useMemo(() => {
    return farmacos.filter(f => {
      const matchSearch = f.nombreComercial?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          f.nombreGenerico?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          f.categoria?.toLowerCase().includes(searchTerm.toLowerCase());
                          
      const matchTipo = tipoFilter === "todos" || f.categoria === tipoFilter;
      const matchReceta = recetaFilter === "todos" 
                          ? true 
                          : recetaFilter === "si" ? f.requiereReceta : !f.requiereReceta;

      return matchSearch && matchTipo && matchReceta;
    });
  }, [farmacos, searchTerm, tipoFilter, recetaFilter]);

  return (
    <UI.Shell
      title="Vademécum Digital"
      subtitle="Catálogo inteligente de medicamentos y prescripciones clínicas con IA"
      icon={SparklesIcon}
      searchValue={searchTerm}
      onSearchChange={(e) => setSearchTerm(e.target.value)}
      actions={
        <div className="flex gap-4">
          <UI.Btn 
            onClick={handleSyncIA}
            variant="magic"
            icon={SparklesIcon}
            title="Sincronizar Vademécum Global mediante IA"
          >
            Sincronizar Global IA
          </UI.Btn>
          <UI.Btn 
            onClick={() => { setEditItem(null); setShowModal(true); }}
            variant="primary"
            icon={PlusIcon}
          >
            Nuevo Fármaco
          </UI.Btn>
        </div>
      }
    >
      <div className="flex flex-wrap gap-4 mb-8 bg-slate-50/50 p-5 rounded-3xl border border-slate-100 items-end">
        <div className="flex-1 min-w-[200px]">
          <UI.Select 
            label="Categoría Terapéutica"
            value={tipoFilter}
            onChange={(e) => setTipoFilter(e.target.value)}
            options={[
              { id: 'todos', nombre: 'Todas las Categorías' },
              { id: 'analgesicos', nombre: 'Analgésicos' },
              { id: 'antibioticos', nombre: 'Antibióticos' },
              { id: 'antiinflamatorios', nombre: 'Antiinflamatorios' },
              { id: 'antihistaminicos', nombre: 'Antihistamínicos' },
              { id: 'antivirales', nombre: 'Antivirales' },
              { id: 'cardiovasculares', nombre: 'Cardiovasculares' },
              { id: 'neurologicos', nombre: 'Neurológicos' },
              { id: 'endocrinos', nombre: 'Endocrinos' },
              { id: 'gastrointestinales', nombre: 'Gastrointestinales' },
              { id: 'oncologicos', nombre: 'Oncológicos' },
              { id: 'inmunosupresores', nombre: 'Inmunosupresores' },
              { id: 'vacunas', nombre: 'Vacunas' },
              { id: 'otros', nombre: 'Otros' }
            ]}
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <UI.Select 
            label="Tipo de Receta"
            value={recetaFilter}
            onChange={(e) => setRecetaFilter(e.target.value)}
            options={[
              { id: 'todos', nombre: 'Todos los Tipos' },
              { id: 'si', nombre: 'Requiere Receta (🚨)' },
              { id: 'no', nombre: 'Venta Libre (OTC ✅)' }
            ]}
          />
        </div>
        <div className="flex-shrink-0">
          <UI.Btn 
            variant="secondary" 
            onClick={() => { setTipoFilter('todos'); setRecetaFilter('todos'); setSearchTerm(''); }}
            className="h-[42px]"
          >
            Restablecer
          </UI.Btn>
        </div>
      </div>

      <UI.AnimatePresence mode="wait">
        {isSyncingIA ? (
          <UI.AnimatedBox key="syncing" animation="entrance" className={UIClasses.farmacos.syncWrapper}>
             <div className={UIClasses.farmacos.syncCard}>
                <div className="absolute top-[-20%] right-[-10%] p-8 opacity-[0.03]">
                   <SparklesIcon className="w-64 h-64 text-indigo-600" />
                </div>
                
                <h3 className={UIClasses.farmacos.syncTitle}>
                  <span>Motor Vademécum IA <span className="inline-block animate-pulse text-indigo-500 ml-2">●</span></span>
                  <span className="text-indigo-600 font-bold tracking-tight text-lg">{syncProgress}%</span>
                </h3>
                <p className={UIClasses.text.sectionTitle + " text-indigo-400 mb-8 min-h-[16px]"}>
                  {syncText}
                </p>

                <div className={UIClasses.farmacos.syncProgressTrack}>
                   <Motion.div 
                     className={UIClasses.farmacos.syncProgressBar}
                     initial={{ width: "0%" }}
                     animate={{ width: `${syncProgress}%` }}
                     transition={{ duration: 0.8, ease: "easeOut" }}
                   >
                      <div className="absolute top-0 right-0 bottom-0 w-20 bg-gradient-to-r from-transparent to-white/40 animate-[shimmer_2s_infinite]"></div>
                   </Motion.div>
                </div>
             </div>
          </UI.AnimatedBox>
        ) : loading ? (
          <UI.AnimatedBox key="loading" animation="entrance" className="flex flex-col items-center justify-center py-40 text-slate-300">
             <div className={UIClasses.utils.spinner}></div>
             <p className="mt-4 font-black uppercase tracking-widest text-[10px]">Consultando inventario farmacéutico...</p>
          </UI.AnimatedBox>
        ) : (
          <UI.Grid key="grid" md={2} lg={3} gap={8} animation="entrance">
            {filteredItems.map((f) => (
              <Motion.div 
                key={f._id}
                whileHover={{ y: -8, boxShadow: '0 25px 50px -12px rgba(99, 102, 241, 0.15)' }}
                className={UIClasses.farmacos.drugCard}
              >
                <div className="flex justify-between items-start mb-6">
                  <div className={UIClasses.farmacos.drugIconBox}>
                    <BeakerIcon className={UIClasses.utils.iconLargeInner} />
                  </div>
                  <UI.Btn 
                    variant="action"
                    icon={PencilSquareIcon}
                    onClick={() => handleEdit(f)}
                    size="sm"
                  />
                </div>

                <div className="space-y-2">
                  <h3 className={UIClasses.text.title}>{f.nombreComercial}</h3>
                  <p className={UIClasses.text.captionItalic + " text-indigo-600"}>{f.nombreGenerico}</p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                  <UI.Badge text={f.categoria} variant="gray" />
                  <UI.Badge text={f.presentacion} variant="info" />
                  {f.enFarmacia ? (
                     <UI.Badge text="🏥 En Farmacia" variant="success" />
                  ) : (
                     <UI.Badge text="🌍 Global (IA)" variant="warning" />
                  )}
                </div>

                <div className="mt-6 pt-6 border-t border-slate-50">
                  <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-3">
                    {f.descripcion || 'Sin descripción clínica disponible en el sistema.'}
                  </p>
                </div>

                <div className={`${UIClasses.farmacos.drugBadgeAlert} ${f.requiereReceta ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                   <p className="py-2 text-[10px] font-black uppercase tracking-widest">
                     {f.requiereReceta ? '🚨 Requiere Receta' : '✅ Venta Libre'}
                   </p>
                </div>

                {f.disponibilidadLocal && f.disponibilidadLocal.length > 0 && (
                   <div className="mt-4 space-y-2">
                     <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest pl-1">Puntos de Venta Sugeridos:</p>
                     <div className="flex flex-col gap-2">
                        {f.disponibilidadLocal.map((loc, idx) => (
                           <Motion.a
                             key={idx}
                             href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.tienda + ' ' + loc.sucursal)}`}
                             target="_blank"
                             rel="noopener noreferrer"
                             whileHover={{ x: 4, backgroundColor: '#f1f5f9' }}
                             className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/50 border border-slate-100 transition-all text-left group"
                           >
                              <div className="flex items-center gap-3">
                                 <div className="p-1.5 bg-white rounded-lg shadow-sm border border-slate-100">
                                    <MapPinIcon className="w-3.5 h-3.5 text-indigo-500" />
                                 </div>
                                 <div>
                                    <p className="text-[10px] font-black text-slate-700 uppercase tracking-tight leading-none">{loc.tienda}</p>
                                    <p className="text-[9px] font-medium text-slate-400 mt-1">{loc.sucursal}</p>
                                 </div>
                              </div>
                              <span className="text-[8px] font-black text-indigo-500 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Ver Mapa</span>
                           </Motion.a>
                        ))}
                     </div>
                   </div>
                )}
              </Motion.div>
            ))}
            {filteredItems.length === 0 && !loading && (
              <div className="col-span-full py-32 text-center text-slate-300">
                 <MagnifyingGlassIcon className="w-16 h-16 mx-auto mb-6 opacity-10" />
                 <p className="font-black uppercase tracking-[0.2em] text-sm">No se encontraron medicamentos</p>
              </div>
            )}
          </UI.Grid>
        )}
      </UI.AnimatePresence>

      <UI.AnimatePresence>
        {showModal && (
          <div className={UIClasses.modals.overlay}>
            <UI.AnimatedBox animation="modal" className={UIClasses.modals.container + " max-w-xl"}>
              <div className="p-8 bg-slate-900 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                   <BeakerIcon className="w-32 h-32" />
                </div>
                <div className="relative z-10">
                   <h2 className={UIClasses.text.pageTitle + " text-white"}>
                     {editItem ? 'Editar Registro' : 'Nuevo Medicamento'}
                   </h2>
                   <p className={UIClasses.text.sectionTitle + " text-slate-400 mt-2"}>Vademécum HIS PRO v2.4</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <UI.Input 
                      label="Nombre Comercial"
                      required
                      value={formData.nombreComercial}
                      onChange={(e) => setFormData({...formData, nombreComercial: e.target.value})}
                      placeholder="Ej. Tempra"
                    />
                    <UI.Input 
                      label="Presentación"
                      required
                      value={formData.presentacion}
                      onChange={(e) => setFormData({...formData, presentacion: e.target.value})}
                      placeholder="Ej. 10 Tabletas 500mg"
                    />
                  </div>

                  <div className="space-y-4">
                    <UI.Input 
                      label="Nombre Genérico"
                      required
                      value={formData.nombreGenerico}
                      onChange={(e) => setFormData({...formData, nombreGenerico: e.target.value})}
                      placeholder="Ej. Paracetamol"
                    />
                    <div>
                      <UI.Label variant="small">Categoría Terapéutica</UI.Label>
                      <select 
                        value={formData.categoria}
                        onChange={(e) => setFormData({...formData, categoria: e.target.value})}
                        className={UIClasses.forms.input + " appearance-none cursor-pointer"}
                      >
                        <option value="antivirales">Antiviral</option>
                        <option value="antibioticos">Antibiótico</option>
                        <option value="antiinflamatorios">Antiinflamatorio</option>
                        <option value="analgesicos">Analgésico</option>
                        <option value="antihistaminicos">Antihistamínico</option>
                        <option value="neurologicos">Neurológico</option>
                        <option value="cardiovasculares">Cardiovascular</option>
                        <option value="oncologicos">Oncológico</option>
                        <option value="endocrinos">Endocrinológico</option>
                        <option value="antidepresivos">Antidepresivo</option>
                        <option value="gastrointestinales">Gastrointestinal</option>
                        <option value="vacunas">Vacuna / Biológico</option>
                        <option value="inmunosupresores">Inmunosupresor</option>
                        <option value="otros">Otros / Especialidad</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <UI.Label variant="small">Descripción y Propiedades</UI.Label>
                  <textarea 
                    value={formData.descripcion}
                    onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                    className={UIClasses.forms.textarea}
                    placeholder="Descripción clínica del fármaco..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-black text-slate-700">Requiere Receta Médica</h4>
                      <p className="text-[10px] text-slate-400 font-bold mt-1">Control de venta estricta</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={formData.requiereReceta}
                        onChange={(e) => setFormData({...formData, requiereReceta: e.target.checked})}
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-500"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-black text-slate-700">Disponible en Inventario</h4>
                      <p className="text-[10px] text-slate-400 font-bold mt-1">Existencia local asegurada</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={formData.enFarmacia}
                        onChange={(e) => setFormData({...formData, enFarmacia: e.target.checked})}
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                    </label>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <UI.Btn onClick={() => setShowModal(false)} variant="secondary" className="flex-1 py-4">
                    Regresar
                  </UI.Btn>
                  <UI.Btn type="submit" variant="primary" className="flex-1 py-4 shadow-xl shadow-indigo-100">
                    Guardar Cambios
                  </UI.Btn>
                </div>
              </form>
            </UI.AnimatedBox>
          </div>
        )}
      </UI.AnimatePresence>
    </UI.Shell>
  );
}
