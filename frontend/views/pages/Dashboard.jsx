import { useEffect, useState } from 'react';
import { listaUsuarios } from '../../api/usuarios';
import { listaClientes } from '../../api/clientes';
import { listarCotizaciones } from '../../api/cotizaciones';
import { listaPacientes } from '../../api/paciente';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';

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
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">📊 Dashboard</h1>

      {/* Filtro de mes */}
      <div className="mb-6">
        <label className="block text-sm font-medium mb-2">Filtrar por mes</label>
        <select
          value={mesSeleccionado}
          onChange={(e) => setMesSeleccionado(e.target.value)}
          className="input w-64"
        >
          <option value="todos">Todos</option>
          {meses.map((mes, i) => (
            <option key={i} value={String(i)}>{mes}</option>
          ))}
        </select>
      </div>

      {/* Tarjetas resumen */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card title="Usuarios del mes" value={totalUsuarios} color="bg-blue-600" />
        <Card title="Clientes del mes" value={totalClientes} color="bg-green-600" />
        <Card title="Administradores del mes" value={totalAdmins} color="bg-purple-600" />
      </div>

      {/* Gráfica 1: Usuarios por rol */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-lg shadow mb-8">
        <h2 className="text-xl font-semibold mb-4">Distribución de usuarios</h2>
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

      {/* Gráfica 2: Totales del sistema */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Totales del sistema</h2>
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
    <div className={`p-4 rounded-lg shadow text-white ${color}`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}