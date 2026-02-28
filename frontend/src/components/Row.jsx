import { memo } from 'react'

/**
 * Componente Row - Renderiza una fila del gráfico con país y barra de emisiones
 * @component
 * @param {Object} props
 * @param {Object} props.country - Datos del país {countryCode, countryName, carbon}
 * @param {number} props.rowIndex - Índice de la fila para clases de color
 * @param {number} props.maxValue - Valor máximo para calcular ancho de barra
 * @param {Intl.NumberFormat} props.formatter - Formateador de números
 * @param {string} props.transitionDelay - Delay CSS para animación escalonada
 */
const Row = memo(function Row({ country, rowIndex, maxValue, formatter, transitionDelay }) {
  const width = `${Math.max(8, (country.carbon / maxValue) * 100)}%`
  const toneClass = `tone${Math.min(rowIndex + 1, 6)}`

  return (
    <article
      className="row"
      role="listitem"
      aria-label={`${country.countryName}: ${formatter.format(Math.round(country.carbon))} Gha`}
      style={{ animationDelay: transitionDelay }}
    >
      <h3 className="countryName">{country.countryName}</h3>
      <div className="barTrack">
        <div className={`barFill ${toneClass}`} style={{ width, transitionDelay }} />
      </div>
      <p className="value">{formatter.format(Math.round(country.carbon))}</p>
    </article>
  )
})

Row.displayName = 'Row'

export default Row
