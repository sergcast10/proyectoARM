import { useEffect, useState } from 'react';
import {listaUsuarios, eliminarUsuario } from "../../api/usuarios";
import UsuarioModal from "../components/UsuarioModal";
import { motion as Motion  } from 'framer-motion';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
export default function ListaUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  // const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  // const [usuarioEliminar, setUsuarioEliminar] = useState(null);
  const [loading, setLoading] = useState(false);
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
  async function cargarUsuarios() {
    setLoading(true);
    try 
    {
      const res = await listaUsuarios();
      setUsuarios(res.data);
      
    }
    catch (err) 
    {
      console.error('Error al cargar usuarios:', err);
    }
    finally 
    {
      setLoading(false);
    }
  }

  useEffect(() => {
  cargarUsuarios();
  }, []);
  
function generarVariantes(index = 0) {
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
    transition: {
      delay: index * 0.05,
      duration: 0.3,
      ease: 'easeOut'
    }
  };
}
    
  const variantbutton = {
    whileHover:{ scale: 1.05}, 
    whileTap:{ scale: 0.95 },
    transition:{ type: 'spring', stiffness: 400, damping: 17 }
  }

    const mostrarPacienteModalSeleccionado = (usuario) => {
    setUsuarioSeleccionado(usuario);
    setIsModalOpen(true);
  }
  
 
  const handleModalClose = () => {
    setIsModalOpen(false);
    setUsuarioSeleccionado(null);
    cargarUsuarios();
  };
  const eliminarUsuarioBoton = async (cliente) => {
    const result = await Swal.fire(
    {
      title: '¿Eliminar paciente?',
      text: `Estás a punto de eliminar a ${cliente.nombre}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) 
    {
      try 
      {
        await eliminarUsuario(cliente._id);
        toast.success('usuario eliminado correctamente');
        cargarUsuarios();
        
      } 
      catch (error) 
      {
        toast.error('Error al eliminar al usuario');
        console.error(error);
      }
    }
  };

  return (
    
    <div className="shadow rounded-lg border border-gray-200">
      <h2 className="text-2xl font-bold mb-4">Usuarios registrados</h2>
      <div className="flex justify-start mb-4">
       <Motion.button  {...variantbutton} onClick={() => { setIsModalOpen(true)}}
       usuario={usuarioSeleccionado} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          + Nuevo usuario
        </Motion.button>
      </div>

      {/* Modal: Crear nuevo usuario */}
       <UsuarioModal  isOpen={isModalOpen} onClose={handleModalClose}  usuario={usuarioSeleccionado} loading={loading}/>
        {/* Tabla de usuarios */}
       {loading ? (<p className="text-gray-500">Cargando usuarios...</p>) : (
          <table className="min-w-full divide-y divide-gray-200 shadow rounded-lg border border-gray-200">
            <thead className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm uppercase tracking-wider font-bold">
              <tr>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Nombre</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Nickname</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Email</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Rol</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Fecha de creación</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Activo</th>
                <th className="px-6 py-3 text-left font-semibold uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
               {usuarios.map((usuario, index) => (
               <Motion.tr  key={usuario.idUsuario}  {...generarVariantes(index)}  className="hover:bg-gray-50 transition text-center">
                  <td className="px-6 py-3 text-left font-semibold uppercase tracking-wider">{usuario.nombre}</td>
                  <td className="px-6 py-3 text-left font-semibold uppercase tracking-wider">{usuario.nickname}</td>
                  <td className="px-6 py-3 text-left font-semibold uppercase tracking-wider">{usuario.email}</td>
                  <td className="px-6 py-3 text-left font-semibold uppercase tracking-wider ">{usuario.rol}</td>
                  <td className="px-6 py-3 text-left font-semibold uppercase tracking-wider">{new Date(usuario.createdAt).toLocaleString()}</td>
                  <td className="px-6 py-3 text-left font-semibold uppercase tracking-wider">{usuario.activo ? '✅' : '❌'}</td>
                  <td className="text-center">
                        <div className="flex justify-center gap-2">
                          <Motion.button variants={variantbutton}  onClick={() =>  { mostrarPacienteModalSeleccionado(usuario); }} className="bg-yellow-400 text-white px-4 py-2 rounded hover:bg-yellow-700">
                            Editar
                          </Motion.button>

                          <Motion.button variants={variantbutton} onClick={() => {  eliminarUsuarioBoton(usuario); }} className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                            Eliminar
                          </Motion.button>
                        </div>
                  </td>
              </Motion.tr>
              ))}
            </tbody>
          </table>
      )}
    </div>
  );
}

