/**
 * Building safe MongoDB queries.
 */

/**
 * Sanitizes a string for use in a regular expression.
 * @param {string} string - The string to sanitize.
 * @returns {string} - The sanitized string.
 */
const sanitizeRegex = (string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Builds a filter object for Mongoose queries based on a field and value.
 * @param {string} campo - Field name.
 * @param {string|number} valor - Value to filter by.
 * @returns {object} - Filter object.
 */
const buildSafeFilter = (campo, valor) => {
    if (!campo || valor === undefined || valor === null || valor === '') {
        return {};
    }

    // Special handling for common fields
    if (campo === 'total' || campo === 'monto' || campo === 'subtotales') {
        const num = parseFloat(valor);
        return !isNaN(num) ? { [campo]: num } : {};
    }

    // Handle dates
    if (campo.toLowerCase().includes('fecha')) {
        const fecha = new Date(valor);
        if (!isNaN(fecha.getTime())) {
            const inicioDia = new Date(fecha).setHours(0, 0, 0, 0);
            const finDia = new Date(fecha).setHours(23, 59, 59, 999);
            return { [campo]: { $gte: inicioDia, $lte: finDia } };
        }
    }

    // Default: Sanitized Regex for string search
    const sanitized = sanitizeRegex(String(valor));
    return { [campo]: new RegExp(sanitized, 'i') };
};

module.exports = {
    sanitizeRegex,
    buildSafeFilter
};
