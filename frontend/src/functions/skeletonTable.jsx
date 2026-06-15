// components/SkeletonTable.jsx
import { UIClasses } from "../../src/styles/UIClasses";

export default function SkeletonTable({ columnas = [] }) {
  const styles = UIClasses.tables;
  
  return (
    <div className={styles.wrapper}>
      <table className="min-w-full">
        <thead className={styles.thead}>
          <tr>
            {columnas.map((col, i) => (
              <th key={i} className={styles.th}>
                {col.label}
              </th>
            ))}
            <th className={styles.th}>Acciones</th>
          </tr>
        </thead>
        <tbody className={styles.body}>
          {[...Array(5)].map((_, i) => (
            <tr key={i} className={styles.row}>
              {columnas.map((_, j) => (
                <td key={j} className={styles.cell}>
                  <div className="h-4 bg-slate-100 rounded-lg animate-pulse mx-auto w-3/4"></div>
                </td>
              ))}
              <td className={styles.cell}>
                <div className="h-4 bg-slate-100 rounded-lg animate-pulse mx-auto w-1/2"></div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}