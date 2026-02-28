import { useEffect, useMemo, useState } from 'react'
import './App.css'
import Row from './components/Row'
import ErrorBoundary from './components/ErrorBoundary'
import { useEmissions } from './hooks/useEmissions'
import { TOP_COUNTRIES, ANIMATION_MS, TWEEN_MS, DATA_LIMIT } from './utils/constants'
import { toNumber, createNumberFormatter } from './utils/formatters'

/**
 * Procesa datos de países y los organiza por año
 * Calcula totales mundiales y prepara frames para animación
 *
 * @param {Object} countriesMap - Mapa de países con datos anuales
 * @returns {Array} Array de frames ordenados por año
 * @example
 * buildFrames(data) => [
 *   {
 *     year: 1961,
 *     countries: [{countryCode, countryName, carbon}, ...],
 *     worldTotal: 1234567
 *   },
 *   ...
 * ]
 */
function buildFrames(countriesMap) {
  const byYear = new Map()
  const worldTotalByYear = new Map()
  const countryMetaByCode = new Map()
  const countryMaxByCode = new Map()

  Object.values(countriesMap || {}).forEach((country) => {
    const rows = Array.isArray(country?.data) ? country.data : []
    const fallbackName = rows[0]?.countryName || rows[0]?.shortName
    const countryName = country?.name || fallbackName || String(country?.countryCode || 'N/A')
    const countryCode = country?.countryCode

    rows.forEach((row) => {
      const year = Number(row?.year)
      const carbon = toNumber(row?.carbon)

      if (!Number.isFinite(year)) {
        return
      }

      if (!byYear.has(year)) {
        byYear.set(year, [])
      }

      byYear.get(year).push({
        countryCode,
        countryName,
        carbon,
      })

      if (!countryMetaByCode.has(countryCode)) {
        countryMetaByCode.set(countryCode, {
          countryCode,
          countryName,
        })
      }

      const previousMax = countryMaxByCode.get(countryCode) || 0
      if (carbon > previousMax) {
        countryMaxByCode.set(countryCode, carbon)
      }

      worldTotalByYear.set(year, (worldTotalByYear.get(year) || 0) + carbon)
    })
  })

  const years = [...byYear.keys()].sort((a, b) => a - b)

  return years.map((year) => {
    const rowsForYear = byYear.get(year) || []
    const countries = rowsForYear
      .sort((a, b) => b.carbon - a.carbon)
      .slice(0, TOP_COUNTRIES)

    return {
      year,
      countries,
      worldTotal: worldTotalByYear.get(year) || 0,
    }
  })
}


function App() {
  const { data, loading, error } = useEmissions()

  const [frames, setFrames] = useState([])
  const [index, setIndex] = useState(0)
  const [displayYear, setDisplayYear] = useState(0)
  const [displayWorldTotal, setDisplayWorldTotal] = useState(0)

  // Procesar datos en frames
  useEffect(() => {
    if (!data) {
      return
    }

    const preparedFrames = buildFrames(data)
    setFrames(preparedFrames)
    setIndex(0)
  }, [data])

  // Animar cambio de frame (cambiar año)
  useEffect(() => {
    if (frames.length <= 1) {
      return
    }

    const intervalId = setInterval(() => {
      setIndex((prev) => (prev + 1) % frames.length)
    }, ANIMATION_MS)

    return () => clearInterval(intervalId)
  }, [frames])

  // Frame actual
  const current = useMemo(() => {
    if (!frames.length) {
      return { year: '-', countries: [], worldTotal: 0 }
    }

    return frames[index]
  }, [frames, index])

  // Valor máximo de barra (primer país del frame)
  const maxValue = useMemo(() => {
    const first = current.countries[0]
    return first ? first.carbon : 1
  }, [current])

  // Formateador de números
  const formatter = useMemo(() => createNumberFormatter(), [])

  // Animar cambio de año y total mundial
  useEffect(() => {
    const targetYear = Number(current.year)
    const targetTotal = Number(current.worldTotal)

    if (!Number.isFinite(targetYear) || !Number.isFinite(targetTotal)) {
      return
    }

    let rafId = 0
    const start = performance.now()
    const fromYear = displayYear
    const fromTotal = displayWorldTotal

    const easeOutCubic = (t) => 1 - (1 - t) ** 3

    const step = (now) => {
      const elapsed = now - start
      const progress = Math.min(1, elapsed / TWEEN_MS)
      const eased = easeOutCubic(progress)

      setDisplayYear(Math.round(fromYear + (targetYear - fromYear) * eased))
      setDisplayWorldTotal(fromTotal + (targetTotal - fromTotal) * eased)

      if (progress < 1) {
        rafId = requestAnimationFrame(step)
      }
    }

    rafId = requestAnimationFrame(step)

    return () => cancelAnimationFrame(rafId)
  }, [current.year, current.worldTotal])

  return (
    <ErrorBoundary>
      <main className="page">
        <section className="board">
          <h1 className="title">Historic global carbon footprint</h1>

          <header className="metaRow">
            <div className="metaBlock">
              <p className="metaLabel">year</p>
              <p className="metaValue">{displayYear || current.year}</p>
            </div>

            <div className="metaBlock">
              <p className="metaLabel">global total</p>
              <p className="metaValue">
                {formatter.format(Math.round(displayWorldTotal || current.worldTotal))}
              </p>
            </div>
          </header>

          {loading && <p className="status">Cargando datos...</p>}
          {error && <p className="status error">{error}</p>}

          {!loading && !error && (
            <div className="chartCard">
              <div className="chartHead">
                <span />
                <span />
                <span className="totalHead">total</span>
              </div>

              <div className="chart" role="list" aria-label="Top 10 countries by carbon emissions">
                {current.countries.map((country, rowIndex) => {
                  const transitionDelay = `${rowIndex * 45}ms`

                  return (
                    <Row
                      key={country.countryCode}
                      country={country}
                      rowIndex={rowIndex}
                      maxValue={maxValue}
                      formatter={formatter}
                      transitionDelay={transitionDelay}
                    />
                  )
                })}
              </div>
            </div>
          )}

          <p className="source">
            data source: <a href="https://data.footprintnetwork.org" target="_blank" rel="noopener noreferrer">
              https://data.footprintnetwork.org
            </a>
          </p>
        </section>
      </main>
    </ErrorBoundary>
  )
}

export default App
