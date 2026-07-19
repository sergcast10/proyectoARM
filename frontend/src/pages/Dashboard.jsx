import { listaClientes } from "@/api/clientes";
import { listarCotizaciones } from "@/api/cotizaciones";
import { listaPacientes } from "@/api/paciente";
import { listaUsuarios } from "@/api/usuarios";
import CustomSelect from '@/components/ui/CustomSelect';
import {
    ArrowPathIcon,
    ArrowTrendingUpIcon,
    BanknotesIcon,
    ClipboardDocumentCheckIcon,
    PresentationChartLineIcon,
    StarIcon,
    ClockIcon
} from '@heroicons/react/24/outline';
import { motion as Motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis, YAxis
} from 'recharts';
import { UIClasses } from '../styles/UIClasses';import { UI } from '@/components/ui/UI';



const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Dashboard() {
  const [data, setData] = useState({
    usuarios: [],
    clientes: [],
    cotizaciones: [],
    pacientes: []
  });
  const [loading, setLoading] = useState(true);
  const [mesSeleccionado, setMesSeleccionado] = useState(String(new Date().getMonth()));

  useEffect(() => {
    async function fetchData() {
      try {
        const [u, c, cot, p] = await Promise.all([
          listaUsuarios(),
          listaClientes(),
          listarCotizaciones(),
          listaPacientes()
        ]);
        setData({
          usuarios: u.data || [],
          clientes: c.data || [],
          cotizaciones: cot.data || [],
          pacientes: p.data || []
        });
      } catch (err) {
        console.error("Error al cargar datos del dashboard:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // 🧠 Analítica Avanzada con Guardas
  const analytics = useMemo(() => {
    const listadoCotizaciones = data.cotizaciones || [];

    const filtrar = (lista = []) => 
      mesSeleccionado === 'todos' 
        ? lista 
        : lista.filter(item => {
            const fecha = item.createdAt || item.fechaCreacion;
            return fecha && new Date(fecha).getMonth() === Number(mesSeleccionado);
          });

    const cotMes = filtrar(listadoCotizaciones);

    // 1. Finanzas del Mes
    const ingresosTotales = cotMes.reduce((acc, curr) => acc + (curr.total || 0), 0);
    const ticketPromedio = cotMes.length > 0 ? ingresosTotales / cotMes.length : 0;

    // 2. Ranking de Servicios (Top 5)
    const serviciosCount = {};
    cotMes.forEach(ct => {
      ct.productos?.forEach(prod => {
        if (prod.servicio) {
          serviciosCount[prod.servicio] = (serviciosCount[prod.servicio] || 0) + 1;
        }
      });
    });
    const topServicios = Object.entries(serviciosCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 3. Tasa de Retención
    const pacientesFreq = {};
    listadoCotizaciones.forEach(ct => {
      const id = ct.cliente; 
      if (id) pacientesFreq[id] = (pacientesFreq[id] || 0) + 1;
    });
    const totalPacientesConCot = Object.keys(pacientesFreq).length;
    const recurrentes = Object.values(pacientesFreq).filter(count => count > 1).length;
    const tasaRetencion = totalPacientesConCot > 0 ? (recurrentes / totalPacientesConCot) * 100 : 0;

    // 4. Comparativa Anual
    const ventasAnuales = Array(12).fill(0).map((_, i) => ({ mes: i, total: 0 }));
    listadoCotizaciones.forEach(ct => {
      const fechaRaw = ct.createdAt || ct.fechaCreacion;
      if (fechaRaw) {
        const fecha = new Date(fechaRaw);
        if (fecha.getFullYear() === new Date().getFullYear()) {
          ventasAnuales[fecha.getMonth()].total += (ct.total || 0);
        }
      }
    });

    const chartVentasAnuales = ventasAnuales.map(v => ({ 
      mes: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][v.mes],
      ventas: v.total
    }));

    return { cotMes, ingresosTotales, ticketPromedio, topServicios, tasaRetencion, chartVentasAnuales };
  }, [data, mesSeleccionado]);

  // 📊 Datos para Gráfico de Tendencia Diaria
  const chartDataTrend = useMemo(() => {
    if (!analytics.cotMes.length) return [];
    
    const daily = analytics.cotMes.reduce((acc, curr) => {
      const fechaRaw = curr.createdAt || curr.fechaCreacion;
      if (fechaRaw) {
        const day = new Date(fechaRaw).getDate();
        acc[day] = (acc[day] || 0) + (curr.total || 0);
      }
      return acc;
    }, {});
    
    return Object.keys(daily).map(day => ({ 
      name: `Día ${day}`, 
      ventas: daily[day] 
    })).sort((a, b) => parseInt(a.name.split(' ')[1]) - parseInt(b.name.split(' ')[1]));
  }, [analytics.cotMes]);

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  if (loading) return (
    <div className={UIClasses.utils.loadingFull}>
      <div className={UIClasses.utils.spinner}></div>
      <p className={UIClasses.text.sectionTitle + " animate-pulse"}>
        Sincronizando analítica del laboratorio...
      </p>
    </div>
  );

  return (
    <div className={UIClasses.dashboard.container}>
      {/* Header Interactivo */}
      <Motion.div 
        {...UIClasses.motion.page}
        className={UIClasses.layout.pageHeader}
      >
        <div className="flex items-center gap-6">
          <div className={UIClasses.modals.headerIconWrapper + " bg-indigo-600 text-white shadow-2xl shadow-indigo-200 p-4"}>
            <PresentationChartLineIcon className="w-10 h-10" />
          </div>
          <div>
            <h1 className={UIClasses.dashboard.title}>Inteligencia de Negocio</h1>
            <p className={UIClasses.layout.headerSubtitle}>Panel de control estratégico y monitoreo clínico</p>
          </div>
        </div>

        <div className={UIClasses.layout.filterBox}>
          <CustomSelect
            value={mesSeleccionado}
            onChange={(val) => setMesSeleccionado(val)}
            options={[
                { value: "todos", label: "Resumen Anual" },
                ...meses.map((mes, i) => ({ value: String(i), label: mes }))
            ]}
            className={UIClasses.forms.modernInputBase + " border-none w-full shadow-none bg-transparent"}
          />
        </div>
      </Motion.div>

      {/* Grid de Métricas Estratégicas */}
      <div className={UIClasses.dashboard.grid}>
        <MetricCard 
          title="Ingresos del Período" 
          value={`$${analytics.ingresosTotales.toLocaleString()}`} 
          color="from-indigo-600 to-indigo-700 font-heading" 
          icon={BanknotesIcon}
          delay={0.1}
        />
        <MetricCard 
          title="Ticket Promedio" 
          value={`$${analytics.ticketPromedio.toFixed(2)}`} 
          color="from-emerald-500 to-emerald-600" 
          icon={ArrowTrendingUpIcon}
          delay={0.2}
        />
        <MetricCard 
          title="Tasa de Retención" 
          value={`${analytics.tasaRetencion.toFixed(1)}%`} 
          color="from-amber-500 to-orange-600" 
          icon={ArrowPathIcon}
          delay={0.3}
          subtitle="Pacientes recurrentes"
        />
        <MetricCard 
          title="Total Operaciones" 
          value={analytics.cotMes.length} 
          color="from-slate-700 to-slate-900" 
          icon={ClipboardDocumentCheckIcon}
          delay={0.4}
          subtitle="Registros procesados"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Gráfico de Crecimiento Anual */}
        <div className={UIClasses.utils.cardWhite + " lg:col-span-2 relative overflow-hidden"}>
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className={UIClasses.text.title}>
                Evolución de Ingresos
              </h2>
              <p className={UIClasses.text.sectionTitle + " mt-1"}>Comparativa por mes actual</p>
            </div>
            <div className={UIClasses.modals.headerIconWrapper + " p-2"}>
               <ArrowTrendingUpIcon className={UIClasses.utils.iconSmall || "w-4 h-4"} />
            </div>
          </div>
          
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={analytics.chartVentasAnuales}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="mes" 
                axisLine={false} 
                tickLine={false} 
                tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}} 
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{fontSize: 10, fontWeight: 900, fill: '#94a3b8'}}
                tickFormatter={(val) => `$${val/1000}k`}
              />
              <Tooltip 
                cursor={{fill: '#f8fafc'}}
                contentStyle={{ 
                  borderRadius: '1.5rem', 
                  border: 'none', 
                  boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)',
                  fontSize: '11px',
                  fontWeight: 900,
                  textTransform: 'uppercase'
                }}
              />
              <Bar dataKey="ventas" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Servicios */}
        <div className={UIClasses.utils.cardWhite + " flex flex-col"}>
          <div className="flex items-center justify-between mb-10">
            <h2 className={UIClasses.text.title}>
              Carga Analítica
            </h2>
            <StarIcon className="w-5 h-5 text-amber-400 fill-amber-400" />
          </div>
          <div className="space-y-8 flex-1">
            {analytics.topServicios.map((s, i) => (
              <div key={i} className="space-y-3">
                <div className="flex justify-between items-end">
                  <span className={UIClasses.text.sectionTitle + " mb-0 truncate max-w-[140px] block"}>
                    {s.name}
                  </span>
                  <span className={UIClasses.text.badge + " border-none text-indigo-600"}>{s.count} OPS</span>
                </div>
                <div className={UIClasses.dashboard.loadBarContainer}>
                  <Motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(s.count / analytics.topServicios[0].count) * 100}%` }}
                    transition={{ duration: 1.5, ease: 'circOut' }}
                    className={UIClasses.dashboard.loadBarFill}
                  />
                </div>
              </div>
            ))}
            {analytics.topServicios.length === 0 && (
              <div className={UIClasses.expediente.loadingWrapper}>
                <ClipboardDocumentCheckIcon className={UIClasses.expediente.loadingIcon + " opacity-20"} />
                <p className={UIClasses.expediente.loadingText + " opacity-50"}>Sin datos este mes</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Tendencia Flujo Diario */}
        <div className={UIClasses.utils.cardWhite}>
          <div className="flex items-center justify-between mb-8">
            <h2 className={UIClasses.text.title}>
              Flujo Transaccional
            </h2>
            <div className={UIClasses.status.success}>
              Real-time
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartDataTrend}>
              <defs>
                <linearGradient id="areaColor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" hide />
              <YAxis hide />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: '1rem', 
                  border: 'none', 
                  boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
                  fontSize: '10px',
                  fontWeight: 900
                }}
              />
              <Area type="monotone" dataKey="ventas" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#areaColor)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Últimos Movimientos - Refactorizados a PremiumTable */}
        <div className={UIClasses.dashboard.analyticCard}>
           <div className="p-10 border-b border-slate-50 flex items-center justify-between">
              <h2 className={UIClasses.text.title}>Últimos Movimientos</h2>
              <div className={UIClasses.modals.headerIconWrapper + " p-2"}>
                 <ClockIcon className={UIClasses.utils.iconSmall || "w-4 h-4"} />
              </div>
           </div>
           
           <div className="flex-1">
              <UI.Table 
                headers={['Folio', 'Cliente', 'Monto', 'Status']}
                isEmpty={analytics.cotMes.length === 0}
                emptyMessage="Sin movimientos en este periodo"
              >
                {analytics.cotMes.slice(0, 5).map((cot, i) => (
                  <UI.Row key={i} index={i}>
                    <UI.Col className={UIClasses.expediente.infoValue + " text-indigo-600 tracking-tighter"}>
                       #{cot.folio || 'REF'}
                    </UI.Col>
                    <UI.Col>
                      <p className={UIClasses.text.label + " mb-0"}>{cot.cliente}</p>
                      <p className={UIClasses.text.captionItalic}>
                        {new Date(cot.createdAt).toLocaleDateString([], { day: '2-digit', month: 'short' })}
                      </p>
                    </UI.Col>
                    <UI.Col className={UIClasses.text.price + " text-sm"}>
                       ${(cot.total || 0).toLocaleString()}
                    </UI.Col>
                    <UI.Col>
                      <span className={UIClasses.status.info}>
                        Procesado
                      </span>
                    </UI.Col>
                  </UI.Row>
                ))}
              </UI.Table>
           </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, color, icon: Icon, delay, subtitle }) {
  return (
    <Motion.div 
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay }}
      whileHover={UIClasses.motion.hover}
      whileTap={UIClasses.motion.tap}
      className={`${UIClasses.dashboard.metricCard} bg-gradient-to-br ${color}`}
    >
      <div className="relative z-10 flex flex-col justify-between h-full">
        <div className="space-y-4">
          <div className={UIClasses.dashboard.metricIconWrapper}>
             <Icon className={UIClasses.utils.iconMd} />
          </div>
          <div>
            <h2 className={UIClasses.dashboard.cardTitle}>{title}</h2>
            <p className={`${UIClasses.dashboard.cardValue} font-heading`}>{value}</p>
          </div>
        </div>
        {subtitle && (
          <div className={UIClasses.expediente.alertText + " text-[9px] mt-6 uppercase tracking-[0.3em] opacity-60 flex items-center gap-1.5 border-t border-white/10 pt-4"}>
            <div className="w-1 h-1 bg-white rounded-full animate-pulse" />
            {subtitle}
          </div>
        )}
      </div>
      <Icon className={UIClasses.dashboard.cardIcon} />
    </Motion.div>
  );
}




