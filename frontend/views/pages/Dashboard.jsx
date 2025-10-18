import { useEffect, useState } from 'react';
import { listaUsuarios } from "../../api/usuarios";
import { listaClientes } from "../../api/clientes";
import { listarCotizaciones } from "../../api/cotizaciones";
import { listaPacientes } from  "../../api/paciente";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid} from 'recharts';
import * as styles from '../../public/DachboardTailwind';
export default function Dashboard() {
  const [usuarios, setUsuarios] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [cotizaciones, setCotizaciones] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [mesSeleccionado, setMesSeleccionado] = useState(String(new Date().getMonth())); // ← como string

  useEffect(() => {
    async function fetchData() {
      const resUsuarios = await listaUsuarios();
      const resClientes = await listaClientes();
      const resCotizaciones = await listarCotizaciones();
      const resPacientes = await listaPacientes();

      setUsuarios(resUsuarios.data);
      setClientes(resClientes.data);
      setCotizaciones(resCotizaciones.data);
      setPacientes(resPacientes.data);
    }
    fetchData();
  }, []);

  // 🧠 Filtrar por mes o mostrar todos
  const filtrarPorMes = (lista) =>
    mesSeleccionado === 'todos'
      ? lista
      : lista.filter(item => {
          const fecha = new Date(item.createdAt);
          return String(fecha.getMonth()) === mesSeleccionado;
        });

  const usuariosMes = filtrarPorMes(usuarios);
  const clientesMes = filtrarPorMes(clientes);
  const cotizacionesMes = filtrarPorMes(cotizaciones);
  const pacientesMes = filtrarPorMes(pacientes);

  const totalUsuarios = usuariosMes.length;
  const totalClientes = clientesMes.length;
  const totalAdmins = usuariosMes.filter(u => u.rol === 'ADMIN').length;
  const totalCotizaciones = cotizacionesMes.length;
  const totalPacientes = pacientesMes.length;
  const totalMedicos = usuariosMes.filter(u => u.rol === 'MEDICO').length;

  const dataUsuarios = [
    { rol: 'Clientes', cantidad: totalClientes },
    { rol: 'Administradores', cantidad: totalAdmins },
    { rol: 'Total Usuarios', cantidad: totalUsuarios }
  ];

  const dataSistema = [
    { tipo: 'Cotizaciones', cantidad: totalCotizaciones },
    { tipo: 'Médicos', cantidad: totalMedicos },
    { tipo: 'Clientes', cantidad: totalClientes },
    { tipo: 'Pacientes', cantidad: totalPacientes }
  ];

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

 return (
  <div className={styles.container}>
    <h1 className={styles.title}>📊 Dashboard</h1>

    <div className="mb-6">
      <label className={styles.filtroLabel}>Filtrar por mes</label>
      <select
        value={mesSeleccionado}
        onChange={(e) => setMesSeleccionado(e.target.value)}
        className={styles.filtroSelect}
      >
        <option value="todos">Todos</option>
        {meses.map((mes, i) => (
          <option key={i} value={String(i)}>{mes}</option>
        ))}
      </select>
    </div>

    <div className={styles.resumenGrid}>
      <Card title="Usuarios del mes" value={totalUsuarios} color="bg-blue-600" />
      <Card title="Clientes del mes" value={totalClientes} color="bg-green-600" />
      <Card title="Administradores del mes" value={totalAdmins} color="bg-purple-600" />
    </div>

    <div className={styles.chartContainer}>
      <h2 className={styles.chartTitle}>Distribución de usuarios</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={dataUsuarios}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="rol" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="cantidad" fill="#3182ce" />
        </BarChart>
      </ResponsiveContainer>
    </div>

    <div className={styles.chartContainer}>
      <h2 className={styles.chartTitle}>Totales del sistema</h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={dataSistema}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="tipo" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="cantidad" fill="#10b981" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
);
}

function Card({ title, value, color }) {
  return (
    <div className={`${styles.cardBase} ${color}`}>
      <h2 className={styles.cardTitle}>{title}</h2>
      <p className={styles.cardValue}>{value}</p>
    </div>
  );
}
