import React, { useEffect, useState } from 'react';
import { ModalShell } from './ui/ModalShell';
import { 
  UserIcon, 
  ClipboardDocumentCheckIcon, 
  BeakerIcon, 
  CalendarIcon, 
  DocumentTextIcon,
  ExclamationCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { obtenerExpedienteCompleto } from '../api/paciente';
import { UIClasses } from '../styles/UIClasses';

export default function ExpedientePacienteModal({ isOpen, onClose, pacienteId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  const fetchFullHistory = async () => {
    if (!pacienteId) return;
    setLoading(true);
    try {
      const res = await obtenerExpedienteCompleto(pacienteId);
      setData(res.data.data);
    } catch (error) {
      console.error("Error al obtener expediente:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) fetchFullHistory();
  }, [isOpen, pacienteId]);

  const tabs = [
    { id: 'general', name: 'General', icon: UserIcon },
    { id: 'recetas', name: 'Recetas', icon: DocumentTextIcon },
    { id: 'citas', name: 'Citas', icon: CalendarIcon },
    { id: 'resultados', name: 'Laboratorio', icon: BeakerIcon },
  ];

  if (!isOpen) return null;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Portafolio Clínico 360°"
      subtitle={data?.paciente ? `Expediente de ${data.paciente.nombre} ${data.paciente.apellido}` : 'Cargando historial...'}
      icon={ClipboardDocumentCheckIcon}
      maxWidth="max-w-5xl"
    >
      {loading ? (
        <div className={UIClasses.expediente.loadingWrapper}>
           <ArrowPathIcon className={UIClasses.expediente.loadingIcon} />
           <p className={UIClasses.expediente.loadingText}>Consolidando historial médico...</p>
        </div>
      ) : data ? (
        <div className={UIClasses.utils.flexCol + " gap-6"}>
          
          {/* Navegación por Tabs */}
          <div className={UIClasses.expediente.tabsContainer}>
             {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`${UIClasses.expediente.tabButton} ${
                    activeTab === tab.id 
                    ? UIClasses.expediente.tabActive 
                    : UIClasses.expediente.tabInactive
                  }`}
                >
                   <tab.icon className={UIClasses.expediente.iconSmall} />
                   {tab.name}
                </button>
             ))}
          </div>

          <AnimatePresence mode="wait">
             {activeTab === 'general' && (
                <Motion.div 
                  key="general"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={UIClasses.expediente.grid}
                >
                   {/* Info Personal */}
                   <div className={UIClasses.expediente.card}>
                      <h5 className={UIClasses.expediente.sectionTitle}>
                        <UserIcon className={UIClasses.expediente.iconSmall} /> Perfil del Paciente
                      </h5>
                      <div className={UIClasses.expediente.spaceY4}>
                         <div className={UIClasses.expediente.infoRow}>
                            <span className={UIClasses.expediente.infoLabel}>Género</span>
                            <span className={UIClasses.expediente.infoValue}>{data.paciente.genero}</span>
                         </div>
                         <div className={UIClasses.expediente.infoRow}>
                            <span className={UIClasses.expediente.infoLabel}>Teléfono</span>
                            <span className={UIClasses.expediente.infoValueNormal}>{data.paciente.telefono}</span>
                         </div>
                         <div className={UIClasses.expediente.infoRow}>
                            <span className={UIClasses.expediente.infoLabel}>Correo</span>
                            <span className={UIClasses.expediente.infoValueMuted}>{data.paciente.email || 'N/A'}</span>
                         </div>
                      </div>
                   </div>

                   {/* Alergias y Riesgos - CRÍTICO */}
                   <div className={`${UIClasses.expediente.alertCard} ${data.expediente?.alergias && data.expediente.alergias !== 'Ninguna' ? UIClasses.expediente.alertDanger : UIClasses.expediente.alertSuccess}`}>
                      <h5 className={`${UIClasses.expediente.alertTitle} ${data.expediente?.alergias && data.expediente.alergias !== 'Ninguna' ? UIClasses.expediente.alertTitleDanger : UIClasses.expediente.alertTitleSuccess}`}>
                        <ExclamationCircleIcon className={UIClasses.expediente.iconSmall} /> Alergias y Advertencias
                      </h5>
                      <p className={UIClasses.expediente.alertText}>
                         {data.expediente?.alergias || 'Ninguna alergia registrada.'}
                      </p>
                      {data.expediente?.antecedentesPatologicos && (
                         <div className={UIClasses.expediente.divider}>
                            <p className={UIClasses.expediente.infoLabelTiny}>Antecedentes Patológicos</p>
                            <p className={UIClasses.expediente.infoValueMedium}>{data.expediente.antecedentesPatologicos}</p>
                         </div>
                      )}
                   </div>
                   
                   {/* Notas de Evolución */}
                   <div className={UIClasses.expediente.evolutionContainer}>
                      <h5 className={UIClasses.expediente.evolutionTitle}>Notas Médicas y Evolución</h5>
                      {data.expediente?.notasEvolucion?.length > 0 ? (
                         <div className={UIClasses.expediente.spaceY6}>
                            {data.expediente.notasEvolucion.map((nota, i) => (
                               <div key={i} className={UIClasses.expediente.evolutionCard}>
                                  <div className={UIClasses.expediente.evolutionHeader}>
                                     <span className={UIClasses.expediente.evolutionBadge}>Dr. {nota.medico?.nombre || 'General'}</span>
                                     <span className={UIClasses.expediente.evolutionDate}>{new Date(nota.fecha).toLocaleDateString()}</span>
                                  </div>
                                  <p className={UIClasses.expediente.evolutionText}>{nota.nota}</p>
                               </div>
                            ))}
                         </div>
                      ) : (
                         <p className={UIClasses.expediente.italicText}>No hay notas de evolución registradas en este expediente.</p>
                      )}
                   </div>
                </Motion.div>
             )}

             {activeTab === 'recetas' && (
                <Motion.div 
                   key="recetas"
                   initial={{ opacity: 0, x: 20 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, x: -20 }}
                   className={UIClasses.expediente.spaceY4}
                >
                   {data.recetas?.length > 0 ? (
                      data.recetas.map((r, i) => (
                         <div key={i} className={UIClasses.expediente.recetaCard}>
                            <div>
                               <p className={UIClasses.expediente.recetaFolio}>Folio #{r._id.substring(r._id.length - 6)}</p>
                               <h6 className={UIClasses.expediente.recetaDiagnostico}>{r.diagnostico}</h6>
                               <p className={UIClasses.expediente.recetaDate}>Prescrito el: {new Date(r.fecha).toLocaleDateString()}</p>
                            </div>
                            <div className={UIClasses.expediente.textRight}>
                               <p className={UIClasses.expediente.labelSmall}>Médico Atendió:</p>
                               <p className={UIClasses.expediente.valueBold}>Dr. {r.medico?.nombre}</p>
                            </div>
                         </div>
                      ))
                   ) : (
                      <p className={UIClasses.expediente.emptyState}>Sin recetas emitidas</p>
                   )}
                </Motion.div>
             )}

             {activeTab === 'citas' && (
                <Motion.div 
                   key="citas"
                   initial={{ opacity: 0, x: 20 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, x: -20 }}
                   className={UIClasses.expediente.spaceY4}
                >
                   {data.citas?.length > 0 ? (
                      data.citas.map((c, i) => (
                         <div key={i} className={UIClasses.expediente.citaCard}>
                            <div className={`${UIClasses.expediente.citaDateBox} ${c.estado === 'completada' ? UIClasses.expediente.citaDateSuccess : UIClasses.expediente.citaDateWarning}`}>
                               <span className={UIClasses.expediente.textTiny}>{new Date(c.fecha).toLocaleString('es-MX', { month: 'short' })}</span>
                               <span className={UIClasses.expediente.textXl}>{new Date(c.fecha).getDate()}</span>
                            </div>
                            <div className={UIClasses.expediente.flex1}>
                               <h6 className={UIClasses.expediente.titleBlack}>{c.motivo || 'Consulta General'}</h6>
                               <p className={UIClasses.expediente.labelMuted}>Dr. {c.medico?.nombre}</p>
                            </div>
                            <span className={`${UIClasses.expediente.citaBadge} ${c.estado === 'completada' ? UIClasses.expediente.citaBadgeSuccess : UIClasses.expediente.citaBadgeInfo}`}>
                               {c.estado}
                            </span>
                         </div>
                      ))
                   ) : (
                      <p className={UIClasses.expediente.emptyState}>Sin citas programadas</p>
                   )}
                </Motion.div>
             )}

             {activeTab === 'resultados' && (
                <Motion.div 
                   key="resultados"
                   initial={{ opacity: 0, x: 20 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, x: -20 }}
                   className={UIClasses.expediente.resultadoGrid}
                >
                   {data.resultados?.length > 0 ? (
                      data.resultados.map((res, i) => (
                         <div key={i} className={UIClasses.expediente.resultadoCard}>
                            <div className={UIClasses.expediente.evolutionHeader}>
                               <div className={UIClasses.expediente.resultadoIconBox}>
                                  <BeakerIcon className={UIClasses.expediente.iconMedium} />
                               </div>
                               <span className={UIClasses.expediente.monoTinyMuted}>{new Date(res.fecha).toLocaleDateString()}</span>
                            </div>
                            <h6 className={UIClasses.expediente.titleSmallBlack}>{res.titulo || 'Analítica de Sangre'}</h6>
                            <p className={UIClasses.expediente.captionItalic}>{res.hashValidacion?.substring(0, 10)}</p>
                         </div>
                      ))
                   ) : (
                      <div className={UIClasses.expediente.emptyState}>Sin resultados de laboratorio</div>
                   )}
                </Motion.div>
             )}
          </AnimatePresence>

        </div>
      ) : (
        <p className={UIClasses.expediente.footerError}>No se pudo recuperar la información del portafolio.</p>
      )}
    </ModalShell>
  );
}
