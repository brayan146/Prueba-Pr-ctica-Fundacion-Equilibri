/**
 * Utilidades para formatos de datos
 */

/**
 * Convierte un valor a número, retornando 0 si no es válido
 * @param {*} value - El valor a convertir
 * @returns {number} El número convertido o 0
 */
export function toNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * Crea un formateador de números en locale español
 * @returns {Intl.NumberFormat} Formateador de números
 */
export function createNumberFormatter() {
  return new Intl.NumberFormat('es-ES', {
    maximumFractionDigits: 0,
  })
}
