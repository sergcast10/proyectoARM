import { useState, useEffect, useMemo, useCallback } from 'react';
import Swal from 'sweetalert2';
import { toast } from 'react-toastify';
import { useSortableData } from './useSortableData';

/**
 * 📊 useCrudTable
 * Hook arquitectónico centralizado para vistas de tablas y CRUD:
 * - Carga asíncrona con debounce de búsqueda
 * - Paginación reactiva
 * - Ordenamiento por columnas
 * - Confirmación estandarizada de eliminación con SweetAlert2
 * 
 * @param {Object} config
 * @param {Function} config.fetchFn - Función asíncrona que retorna lista de datos
 * @param {Function} [config.deleteFn] - Función asíncrona para eliminar un registro por ID
 * @param {string} [config.entityName='registro'] - Nombre legible de la entidad (ej: 'paciente', 'cliente')
 * @param {number} [config.initialPageSize=8] - Número de elementos por página
 */
export function useCrudTable({
  fetchFn,
  deleteFn,
  entityName = 'registro',
  initialPageSize = 8,
  debounceMs = 300
}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  // 🔄 Carga de datos
  const loadData = useCallback(async (term = searchTerm) => {
    if (!fetchFn) return;
    setLoading(true);
    try {
      const response = await fetchFn(term);
      const items = response?.data || response || [];
      setData(Array.isArray(items) ? items : []);
    } catch (error) {
      console.error(`Error al cargar ${entityName}s:`, error);
      toast.error(error.response?.data?.error || `Error al cargar ${entityName}s`);
    } finally {
      setLoading(false);
    }
  }, [fetchFn, searchTerm, entityName]);

  // 🔍 Debounce en búsqueda
  useEffect(() => {
    const handler = setTimeout(() => {
      loadData(searchTerm);
      setCurrentPage(1); // Reset a primera página al buscar
    }, debounceMs);

    return () => clearTimeout(handler);
  }, [searchTerm, debounceMs, loadData]);

  // 🗑️ Confirmación unificada de eliminación
  const handleDelete = useCallback(async (item, getLabel = (i) => i.nombre || i.folio || i._id) => {
    if (!deleteFn) return false;

    const label = getLabel(item);
    const result = await Swal.fire({
      title: `¿Eliminar ${entityName}?`,
      text: `Estás a punto de eliminar a "${label}". Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (!result.isConfirmed) return false;

    try {
      await deleteFn(item._id || item.id);
      toast.success(`${entityName.charAt(0).toUpperCase() + entityName.slice(1)} eliminado correctamente`);
      loadData(searchTerm);
      return true;
    } catch (error) {
      console.error(`Error al eliminar ${entityName}:`, error);
      toast.error(error.response?.data?.error || `Error al eliminar ${entityName}`);
      return false;
    }
  }, [deleteFn, entityName, loadData, searchTerm]);

  // 🔀 Ordenamiento
  const { items: sortedItems, requestSort, sortConfig } = useSortableData(data);

  // 📄 Paginación
  const totalPages = Math.max(1, Math.ceil(sortedItems.length / pageSize));
  
  const currentItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedItems.slice(start, start + pageSize);
  }, [sortedItems, currentPage, pageSize]);

  return {
    data,
    setData,
    loading,
    searchTerm,
    setSearchTerm,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    currentItems,
    sortedItems,
    requestSort,
    sortConfig,
    loadData,
    handleDelete
  };
}

export default useCrudTable;
