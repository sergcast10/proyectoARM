// components/SkeletonTable.jsx
import {
    table,
    tbody,
    tdlist,
    thlist,
    trhead,
    trlist
} from "../../public/TailwindsTablas";

export default function SkeletonTable({ columnas = [] }) {
  return (
    <div className={table}>
      <table className="min-w-full">
        <thead className={trhead}>
          <tr>
            {columnas.map((col, i) => (
              <th key={i} className={thlist}>
                {col.label}
              </th>
            ))}
            <th className={thlist}>Acciones</th>
          </tr>
        </thead>
        <tbody className={tbody}>
          {[...Array(5)].map((_, i) => (
            <tr key={i} className={trlist}>
              {columnas.map((_, j) => (
                <td key={j} className={tdlist}>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                </td>
              ))}
              <td className={tdlist}>
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}