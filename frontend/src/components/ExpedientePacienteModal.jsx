import React, { useEffect, useState } from 'react';
import { UI } from '@/components/ui/UI';
import { 
  UserIcon, 
  ClipboardDocumentCheckIcon, 
  BeakerIcon, 
  CalendarIcon, 
  DocumentTextIcon,
  ExclamationCircleIcon
} from '@heroicons/react/24/outline';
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
    { id: 'general', label: 'General', icon: UserIcon },
    { id: 'recetas', label: 'Recetas', icon: DocumentTextIcon },
    { id: 'citas', label: 'Citas', icon: CalendarIcon },
    { id: 'reportes', label: 'Laboratorio', icon: BeakerIcon }
  ];

  return (
    <UI.ModalGeneral
      mostrar={isOpen}
      onClose={onClose}
      titulo="Portafolio Clínico 360°"
      tamano="5xl"
      footer={
        <div className="flex justify-end w-full">
          <UI.Btn variant="secondary" onClick={onClose}>
            Cerrar Portafolio
          </UI.Btn>
        </div>
      }
    >
      {loading ? (
        <UI.LoadingState text="Consolidando historial médico..." />
      ) : data ? (
        <UI.Stack gap={6}>
          {/* Navegación por Tabs */}
          <UI.NavTabs 
            tabs={tabs} 
            active={activeTab} 
            onChange={setActiveTab} 
          />

          <UI.AnimatePresence mode="wait">
            {activeTab === 'general' && (
              <UI.AnimatedBox key="general" animation="entrance">
                <UI.Grid cols={1} md={2} gap={6}>
                  {/* Info Personal */}
                  <UI.Card className={UIClasses.expediente.card}>
                    <h5 className={UIClasses.expediente.sectionTitle}>
                      <UserIcon className={UIClasses.expediente.iconSmall} /> Perfil del Paciente
                    </h5>
                    <UI.Stack gap={3}>
                      <UI.ItemRow title="Género" value={data.paciente.genero} />
                      <UI.ItemRow title="Teléfono" value={data.paciente.telefono} />
                      <UI.ItemRow title="Correo" value={data.paciente.email || 'N/A'} />
                    </UI.Stack>
                  </UI.Card>

                  {/* Alergias y Riesgos - CRÍTICO */}
                  <UI.Alert
                    variant={data.expediente?.alergias && data.expediente.alergias !== 'Ninguna' ? 'danger' : 'success'}
                    icon={ExclamationCircleIcon}
                    title="Alergias y Advertencias Críticas"
                    description={data.expediente?.alergias || 'Ninguna alergia registrada.'}
                  >
                    {data.expediente?.antecedentesPatologicos && (
                      <div className="mt-3 pt-3 border-t border-red-200/60">
                        <p className="text-[10px] font-black uppercase tracking-wider text-red-900">Antecedentes Patológicos</p>
                        <p className="text-xs font-semibold text-red-950 mt-0.5">{data.expediente.antecedentesPatologicos}</p>
                      </div>
                    )}
                  </UI.Alert>
                  
                  {/* Notas de Evolución */}
                  <UI.Card className="col-span-full">
                    <h5 className={UIClasses.expediente.evolutionTitle}>Notas Médicas y Evolución</h5>
                    {data.expediente?.notasEvolucion?.length > 0 ? (
                      <UI.Stack gap={4} className="mt-4">
                        {data.expediente.notasEvolucion.map((nota, i) => (
                          <div key={i} className={UIClasses.expediente.evolutionCard}>
                            <div className={UIClasses.expediente.evolutionHeader}>
                              <span className={UIClasses.expediente.evolutionBadge}>Dr. {nota.medico?.nombre || 'General'}</span>
                              <span className={UIClasses.expediente.evolutionDate}>{new Date(nota.fecha).toLocaleDateString()}</span>
                            </div>
                            <p className={UIClasses.expediente.evolutionText}>{nota.nota}</p>
                          </div>
                        ))}
                      </UI.Stack>
                    ) : (
                      <UI.EmptyState 
                        title="Sin notas de evolución" 
                        subtitle="No hay notas médicas registradas en este expediente"
                        className="mt-4"
                      />
                    )}
                  </UI.Card>
                </UI.Grid>
              </UI.AnimatedBox>
            )}

            {activeTab === 'recetas' && (
              <UI.AnimatedBox key="recetas" animation="entrance">
                <UI.Stack gap={4}>
                  {data.recetas?.length > 0 ? (
                    data.recetas.map((r, i) => (
                      <UI.Card key={i} className={UIClasses.expediente.recetaCard}>
                        <div>
                          <p className={UIClasses.expediente.recetaFolio}>Folio #{r._id.substring(r._id.length - 6)}</p>
                          <h6 className={UIClasses.expediente.recetaDiagnostico}>{r.diagnostico}</h6>
                          <p className={UIClasses.expediente.recetaDate}>Prescrito el: {new Date(r.fecha).toLocaleDateString()}</p>
                        </div>
                        <div className={UIClasses.expediente.textRight}>
                          <p className={UIClasses.expediente.labelSmall}>Médico Atendió:</p>
                          <p className={UIClasses.expediente.valueBold}>Dr. {r.medico?.nombre}</p>
                        </div>
                      </UI.Card>
                    ))
                  ) : (
                    <UI.EmptyState 
                      icon={DocumentTextIcon}
                      title="Sin recetas emitidas"
                      subtitle="El paciente aún no cuenta con prescripciones registradas"
                    />
                  )}
                </UI.Stack>
              </UI.AnimatedBox>
            )}

            {activeTab === 'citas' && (
              <UI.AnimatedBox key="citas" animation="entrance">
                <UI.Stack gap={4}>
                  {data.citas?.length > 0 ? (
                    data.citas.map((c, i) => {
                      const fechaRaw = c.fechaHora || c.fecha;
                      const fechaObj = fechaRaw ? new Date(fechaRaw) : null;
                      const esFechaValida = fechaObj && !isNaN(fechaObj.getTime());
                      const mesTexto = esFechaValida ? fechaObj.toLocaleString('es-MX', { month: 'short' }).toUpperCase() : '---';
                      const diaNumero = esFechaValida ? fechaObj.getDate() : '--';
                      const motivoTexto = c.motivoVisita || c.motivo || 'Consulta General';
                      const esExitosa = c.estado === 'completada' || c.estado === 'atendida';

                      return (
                        <UI.Card key={i} className={UIClasses.expediente.citaCard}>
                          <div className={`${UIClasses.expediente.citaDateBox} ${esExitosa ? UIClasses.expediente.citaDateSuccess : UIClasses.expediente.citaDateWarning}`}>
                            <span className={UIClasses.expediente.textTiny}>{mesTexto}</span>
                            <span className={UIClasses.expediente.textXl}>{diaNumero}</span>
                          </div>
                          <div className={UIClasses.expediente.flex1}>
                            <h6 className={UIClasses.expediente.titleBlack}>{motivoTexto}</h6>
                            <p className={UIClasses.expediente.labelMuted}>Dr. {c.medico?.nombre || 'General'}</p>
                          </div>
                          <UI.Badge 
                            text={c.estado}
                            variant={esExitosa ? 'success' : 'warning'}
                          />
                        </UI.Card>
                      );
                    })
                  ) : (
                    <UI.EmptyState 
                      icon={CalendarIcon}
                      title="Sin citas programadas"
                      subtitle="No hay historial de citas para este paciente"
                    />
                  )}
                </UI.Stack>
              </UI.AnimatedBox>
            )}

            {activeTab === 'reportes' && (
              <UI.AnimatedBox key="reportes" animation="entrance">
                {data.resultados?.length > 0 ? (
                  <UI.Grid cols={1} md={2} gap={4}>
                    {data.resultados.map((res, i) => (
                      <UI.Card key={i} className={UIClasses.expediente.resultadoCard}>
                        <div className={UIClasses.expediente.evolutionHeader}>
                          <div className={UIClasses.expediente.resultadoIconBox}>
                            <BeakerIcon className={UIClasses.expediente.iconMedium} />
                          </div>
                          <span className={UIClasses.expediente.monoTinyMuted}>{new Date(res.fecha).toLocaleDateString()}</span>
                        </div>
                        <h6 className={UIClasses.expediente.titleSmallBlack}>{res.titulo || 'Analítica de Sangre'}</h6>
                        <p className={UIClasses.expediente.captionItalic}>{res.hashValidacion?.substring(0, 10)}</p>
                      </UI.Card>
                    ))}
                  </UI.Grid>
                ) : (
                  <UI.EmptyState 
                    icon={BeakerIcon}
                    title="Sin resultados de laboratorio"
                    subtitle="Aún no se han procesado pruebas clínicas para este paciente"
                  />
                )}
              </UI.AnimatedBox>
            )}
          </UI.AnimatePresence>
        </UI.Stack>
      ) : (
        <UI.Alert 
          variant="danger"
          title="Error de Consulta"
          description="No se pudo recuperar la información del portafolio clínico."
        />
      )}
    </UI.ModalGeneral>
  );
}
