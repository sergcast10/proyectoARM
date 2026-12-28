import { UIClasses } from '@/styles/UIClasses';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { UI } from './UI';

export default function TablePagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  // Generar array de páginas para mostrar (máx 5)
  const getPages = () => {
    const pages = [];
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + 4);
    
    if (end === totalPages) {
      start = Math.max(1, end - 4);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  const styles = UIClasses.tables.pagination;

  return (
    <div className={styles.container}>
      <div className={styles.mobileNav}>
        <button
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className={styles.mobileButton}
        >
          Anterior
        </button>
        <button
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className={`ml-3 ${styles.mobileButton}`}
        >
          Siguiente
        </button>
      </div>
      <div className={styles.desktopNav}>
        <div>
          <p className={styles.infoText}>
            Página <span className={styles.infoTextBold}>{currentPage}</span> de <span className={styles.infoTextBold}>{totalPages}</span>
          </p>
        </div>
        <div>
          <nav className={styles.navContainer} aria-label="Pagination">
            <button
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className={styles.iconButton}
            >
              <ChevronLeftIcon className={styles.icon} aria-hidden="true" />
            </button>
            
            {getPages().map((page) => (
              <UI.AnimatedBox
                key={page}
                as="button"
                whileHover={UIClasses.motion.hover}
                whileTap={UIClasses.motion.tap}
                onClick={() => onPageChange(page)}
                className={`${styles.pageButtonBase} ${
                  currentPage === page
                    ? styles.pageButtonActive
                    : styles.pageButtonInactive
                }`}
              >
                {page}
              </UI.AnimatedBox>
            ))}

            <button
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className={styles.iconButton}
            >
              <ChevronRightIcon className={styles.icon} aria-hidden="true" />
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
