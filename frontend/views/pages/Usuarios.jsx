import { useEffect, useState } from 'react';
import {listaUsuarios, eliminarUsuario } from "../../api/usuarios";
import UsuarioModal from "../components/UsuarioModal";
import { motion as Motion  } from 'framer-motion';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import { buttonAdd, buttonDelete, buttonEdit, trhead, tbody, thlist, trlist, tdlist, table, variantButton, generarVariantes, divButtontd,variantList ,Icon } from '../../public/TailwindsTablas';
import { TrashIcon, PencilSquareIcon,XMarkIcon,CheckIcon, PlusIcon } from '@heroicons/react/24/solid';
export default function ListaUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
 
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
       <Motion.button   variant={variantButton} onClick={() => { setIsModalOpen(true)}} usuario={usuarioSeleccionado} className={buttonAdd}>
          <PlusIcon className={Icon} />
        </Motion.button>
      </div>

      {/* Modal: Crear nuevo usuario */}
       <UsuarioModal  isOpen={isModalOpen} onClose={handleModalClose}  usuario={usuarioSeleccionado} loading={loading}/>
        {/* Tabla de usuarios */}
       {loading ? (<p className="text-gray-500">Cargando usuarios...</p>) : (
          <table className={table}>
            <thead className={trhead}>
              <tr>
                <th className={thlist}>Nombre</th>
                <th className={thlist}>Nickname</th>
                <th className={thlist}>Email</th>
                <th className={thlist}>Rol</th>
                <th className={thlist}>Fecha de creación</th>
                <th className={thlist}>Activo</th>
                <th className={thlist}></th>
              </tr>
            </thead>
            <tbody className={tbody} variant = {variantList} >
               {usuarios.map((usuario, index) => (
               <Motion.tr  key={usuario.idUsuario}    variants={variantList}   {...generarVariantes(index)} layout="position" className={trlist}>
                  <td className={tdlist}>{usuario.nombre}</td>
                  <td className={tdlist}>{usuario.nickname}</td>
                  <td className={tdlist}>{usuario.email}</td>
                  <td className={tdlist}>{usuario.rol}</td>
                  <td className={tdlist}>{new Date(usuario.createdAt).toLocaleString()}</td>
                  <td className={tdlist}>{usuario.activo ? '✅' : '❌'}</td>
                  <td className={tdlist}>
                        <div className={divButtontd}>
                          <Motion.button  variants={variantButton} onClick={() => {mostrarPacienteModalSeleccionado(usuario);}}  className={buttonEdit}>
                          <PencilSquareIcon className= {Icon}/>
                          </Motion.button>
                          <Motion.button variants={variantButton} onClick={() => eliminarUsuarioBoton(usuario)} className={buttonDelete}>
                          <TrashIcon className= {Icon}/>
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

