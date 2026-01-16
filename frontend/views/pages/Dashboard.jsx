import {
    ArrowPathIcon,
    ArrowTrendingUpIcon,
    BanknotesIcon,
    ClipboardDocumentCheckIcon,
    PresentationChartLineIcon,
    StarIcon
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
import { listaClientes } from "../../api/clientes";
import { listarCotizaciones } from "../../api/cotizaciones";
import { listaPacientes } from "../../api/paciente";
import { listaUsuarios } from "../../api/usuarios";
import * as styles from '../../public/DachboardTailwind';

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

  // 🧠 Analítica Avanzada
  const analytics = useMemo(() => {
    const filtrar = (lista) => 
      mesSeleccionado === 'todos' 
        ? lista 
        : lista.filter(item => new Date(item.createdAt || item.fechaCreacion).getMonth() === Number(mesSeleccionado));

    const u = filtrar(data.usuarios);
    const c = filtrar(data.clientes);
    const cotAll = data.cotizaciones; // Para comparativas anuales
    const cotMes = filtrar(data.cotizaciones);
    const p = filtrar(data.pacientes);

    // 1. Finanzas del Mes
    const ingresosTotales = cotMes.reduce((acc, curr) => acc + (curr.total || 0), 0);
    const ticketPromedio = cotMes.length > 0 ? ingresosTotales / cotMes.length : 0;

    // 2. Ranking de Servicios (Top 5)
    const serviciosCount = {};
    cotMes.forEach(ct => {
      ct.productos?.forEach(prod => {
        serviciosCount[prod.servicio] = (serviciosCount[prod.servicio] || 0) + 1;
      });
    });
    const topServicios = Object.entries(serviciosCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 3. Tasa de Retención (Pacientes con >1 cotización)
    const pacientesFreq = {};
    data.cotizaciones.forEach(ct => {
      // Usamos el cliente/paciente como identificador (dependiendo del modo de captura)
      const id = ct.cliente; 
      pacientesFreq[id] = (pacientesFreq[id] || 0) + 1;
    });
    const totalPacientesConCot = Object.keys(pacientesFreq).length;
    const recurrentes = Object.values(pacientesFreq).filter(count => count > 1).length;
    const tasaRetencion = totalPacientesConCot > 0 ? (recurrentes / totalPacientesConCot) * 100 : 0;

    // 4. Comparativa Anual (Ventas por Mes)
    const ventasAnuales = Array(12).fill(0).map((_, i) => ({ mes: i, total: 0 }));
    data.cotizaciones.forEach(ct => {
      const fecha = new Date(ct.createdAt || ct.fechaCreacion);
      if (fecha.getFullYear() === new Date().getFullYear()) {
        ventasAnuales[fecha.getMonth()].total += (ct.total || 0);
      }
    });
    const chartVentasAnuales = ventasAnuales.map(v => ({ 
      mes: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][v.mes],
      ventas: v.total
    }));

    return { u, c, cotMes, p, ingresosTotales, ticketPromedio, topServicios, tasaRetencion, chartVentasAnuales };
  }, [data, mesSeleccionado]);

  // 📊 Datos para Gráfico de Tendencia Diaria
  const chartDataTrend = useMemo(() => {
    const daily = analytics.cotMes.reduce((acc, curr) => {
      const day = new Date(curr.createdAt || curr.fechaCreacion).getDate();
      acc[day] = (acc[day] || 0) + (curr.total || 0);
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
    <div className="flex flex-col items-center justify-center h-screen space-y-4">
      <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-500 font-medium animate-pulse">Sincronizando analítica del laboratorio...</p>
    </div>
  );

  return (
    <div className={styles.container}>
      {/* Header Interactivo */}
      <Motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6"
      >
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-xl shadow-indigo-200">
            <PresentationChartLineIcon className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight dark:text-white">Inteligencia de Negocio</h1>
            <p className="text-gray-500 text-sm font-medium">Análisis en tiempo real de tu desempeño clínico.</p>
          </div>
        </div>

        <div className="flex bg-white dark:bg-zinc-900 p-1 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
          <select
            value={mesSeleccionado}
            onChange={(e) => setMesSeleccionado(e.target.value)}
            className="bg-transparent px-4 py-2 outline-none text-sm font-bold text-gray-700 dark:text-gray-200"
          >
            <option value="todos">Resumen Anual</option>
            {meses.map((mes, i) => (
              <option key={i} value={String(i)}>{mes}</option>
            ))}
          </select>
        </div>
      </Motion.div>

      {/* Grid de Métricas Estratégicas */}
      <div className={styles.resumenGrid}>
        <MetricCard 
          title="Ingresos del Período" 
          value={`$${analytics.ingresosTotales.toLocaleString()}`} 
          color="from-indigo-600 to-blue-700" 
          icon={BanknotesIcon}
          delay={0}
        />
        <MetricCard 
          title="Ticket Promedio" 
          value={`$${analytics.ticketPromedio.toFixed(2)}`} 
          color="from-emerald-500 to-teal-700" 
          icon={ArrowTrendingUpIcon}
          delay={0.1}
        />
        <MetricCard 
          title="Tasa de Retención" 
          value={`${analytics.tasaRetencion.toFixed(1)}%`} 
          color="from-amber-500 to-orange-600" 
          icon={ArrowPathIcon}
          delay={0.2}
          subtitle="Pacientes que vuelven"
        />
        <MetricCard 
          title="Eficiencia Operativa" 
          value={analytics.cotMes.length} 
          color="from-rose-500 to-red-700" 
          icon={ClipboardDocumentCheckIcon}
          delay={0.3}
          subtitle="Cotizaciones generadas"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Gráfico de Crecimiento Anual */}
        <div className={`${styles.chartContainer} lg:col-span-2`}>
          <div className={styles.chartTitle}>
            <span>📊 Comparativa Anual de Ingresos</span>
            <span className="text-xs font-normal text-gray-400">Año {new Date().getFullYear()}</span>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.chartVentasAnuales}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{fontSize: 11, fontWeight: 'bold'}} />
              <YAxis axisLine={false} tickLine={false} tick={{fontSize: 11}} />
              <Tooltip 
                cursor={{fill: '#f8fafc'}}
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}
              />
              <Bar dataKey="ventas" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={35} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Servicios / Estudios */}
        <div className={styles.chartContainer}>
          <h2 className={styles.chartTitle}>
            <span>🏆 Estudios más Solicitados</span>
            <StarIcon className="w-5 h-5 text-yellow-500" />
          </h2>
          <div className="space-y-5 mt-4">
            {analytics.topServicios.map((s, i) => (
              <div key={i} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs font-black text-gray-600 dark:text-gray-400 uppercase tracking-tighter">
                  <span className="truncate max-w-[180px]">{s.name}</span>
                  <span>{s.count} veces</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <Motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(s.count / analytics.topServicios[0].count) * 100}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full"
                  />
                </div>
              </div>
            ))}
            {analytics.topServicios.length === 0 && (
              <p className="text-center text-gray-400 py-10 text-sm italic">Sin datos de estudios este mes</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tendencia Diaria (AreaChart) */}
        <div className={styles.chartContainer}>
          <div className={styles.chartTitle}>
            <span>📈 Flujo Diario (Económico)</span>
            <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded uppercase">Periodo Actual</span>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartDataTrend}>
              <defs>
                <linearGradient id="areaColor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="name" hide />
              <YAxis hide />
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
              />
              <Area type="monotone" dataKey="ventas" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#areaColor)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Actividad Reciente Mejorada */}
        <div className={styles.recentContainer}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <ClipboardDocumentCheckIcon className="w-5 h-5 text-indigo-500" />
              Últimos Movimientos
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className={styles.tableBase}>
              <thead>
                <tr className="bg-gray-50/50 dark:bg-zinc-800/20">
                  <th className={styles.tableTh}>Referencia</th>
                  <th className={styles.tableTh}>Entidad</th>
                  <th className={styles.tableTh}>Monto</th>
                  <th className={styles.tableTh}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                {data.cotizaciones.slice(0, 4).map((cot, i) => (
                  <tr key={i} className="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors group">
                    <td className={`${styles.tableTd} font-black text-indigo-600`}>#{cot.folio || 'CT-REF'}</td>
                    <td className={styles.tableTd}>
                      <p className="font-bold text-gray-800 dark:text-gray-200">{cot.cliente}</p>
                      <p className="text-[10px] text-gray-400">{new Date(cot.createdAt || cot.fechaCreacion).toLocaleDateString()}</p>
                    </td>
                    <td className={`${styles.tableTd} font-black`}>${cot.total?.toLocaleString()}</td>
                    <td className={styles.tableTd}>
                      <span className={`${styles.badge} bg-blue-100 text-blue-700`}>Recibido</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, color, icon: Icon, delay, subtitle }) {
  return (
    <Motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay }}
      className={`${styles.cardBase} bg-gradient-to-br ${color} text-white`}
    >
      <div className="relative z-10 flex flex-col justify-between h-full">
        <div>
          <h2 className={styles.cardTitle}>{title}</h2>
          <p className={styles.cardValue}>{value}</p>
        </div>
        {subtitle && <p className="text-[10px] mt-2 font-medium opacity-70 italic">{subtitle}</p>}
      </div>
      <Icon className={styles.cardIcon} />
    </Motion.div>
  );
}
