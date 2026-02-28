/**
 * Backend API - Equilibri Carbon Footprint
 *
 * Servidor Express que consume la API Footprint Network y expone
 * un endpoint /api/emissions con caching y retry logic.
 *
 * Características:
 * - Caching en memoria con TTL de 5 minutos
 * - Retry automático con exponential backoff
 * - Rate limiting (100ms entre requests de países)
 * - Logging de operaciones y errores
 */

import 'dotenv/config'
import express from 'express'
import bodyParser from 'body-parser'
import footprintApi from './footprintApi.js'

const app = express()
app.use(bodyParser.json())

const emissionsCache = new Map()
const EMISSIONS_CACHE_TTL_MS = 5 * 60 * 1000
const PORT = 5000

/**
 * Wraps async functions con retry logic y exponential backoff
 * @param {Function} task - Función async a ejecutar
 * @param {Object} options - Opciones {retries, delayMs}
 * @returns {Promise} Resultado de la tarea
 * @throws {Error} Si falla después de todos los reintentos
 */
async function withRetry(task, { retries = 2, delayMs = 350 } = {}) {
  let lastError

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await task()
    } catch (error) {
      lastError = error

      if (attempt === retries) {
        break
      }

      const delay = delayMs * (attempt + 1)
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }

  throw lastError
}

/**
 * GET / - Endpoint raíz que muestra documentación de API
 */
app.get('/', async (req, res) => {
  try {
    console.log('[INFO] GET / - Documentación')
    const countries = await footprintApi.getCountries()
    const country = await footprintApi.getDataForCountry(229)

    res.send(`
      <center>
        <h1>Bienvenido a Equilibri!</h1>
        <p><strong>API REST para datos de huella de carbono</strong></p>
        <div style="display: flex; flex-direction: row;">
          <div style="width: 50%; margin-right: 20px;">
            <h3>Ejemplo: GET /api/emissions?limit=10</h3>
            <pre style="
              text-align: left;
              background: #f8f8f8;
              border: 1px solid #efefef;
              border-radius: 6px;
              padding: 2em;"
            >${JSON.stringify(countries?.slice(0, 5), null, 2)}</pre>
          </div>
          <div style="width: 50%;">
            <h3>Ejemplo: Datos de un país por año</h3>
            <pre style="
              text-align: left;
              background: #f8f8f8;
              border: 1px solid #efefef;
              border-radius: 6px;
              padding: 2em;"
            >${JSON.stringify(country?.slice(0, 5), null, 2)}</pre>
          </div>
        </div>
      </center>
    `)
  } catch (error) {
    console.error('[ERROR] GET / -', error.message)
    res.status(500).send('Error loading documentation')
  }
})

/**
 * GET /api/emissions - Retorna datos de emisiones por país y año
 *
 * Query Parameters:
 *   - limit {number} - Cantidad de países (1-120, default: 10)
 *
 * Respuesta:
 *   - Object keyed by countryCode con {name, countryCode, data: [{year, carbon, ...}]}
 */
app.get('/api/emissions', async (req, res) => {
  const startTime = Date.now()
  try {
    const parsedLimit = Number.parseInt(req.query.limit, 10)
    // Obtener todos los países (máximo 500) o usar limit especificado
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 500
    const cacheKey = String(limit)
    const cached = emissionsCache.get(cacheKey)

    // Verificar cache
    if (cached && Date.now() - cached.createdAt < EMISSIONS_CACHE_TTL_MS) {
      console.log(`[CACHE] HIT for limit=${limit} (age: ${Date.now() - cached.createdAt}ms)`)
      res.json(cached.data)
      return
    }

    console.log(`[API] Fetching top ${limit} countries from Footprint Network...`)

    const countries = await withRetry(() => footprintApi.getCountries(), {
      retries: 2,
      delayMs: 400,
    })

    const emissions = {}
    let successCount = 0
    let errorCount = 0

    // Para cada país, obtener sus datos de emisiones
    for (let i = 0; i < Math.min(limit, countries.length); i++) {
      const country = countries[i]
      try {
        // Rate limiting: respetar límites de API upstream
        await new Promise((resolve) => setTimeout(resolve, 100))

        const countryData = await withRetry(
          () => footprintApi.getDataForCountry(country.countryCode),
          { retries: 1, delayMs: 250 }
        )

        emissions[country.countryCode] = {
          name: country.name,
          countryCode: country.countryCode,
          data: countryData,
        }
        successCount++
      } catch (error) {
        console.warn(`[WARN] Failed to fetch ${country.countryCode}:`, error.message)
        errorCount++
        // Continuar con el siguiente país si hay error
        continue
      }
    }

    // Actualizar cache
    emissionsCache.set(cacheKey, {
      createdAt: Date.now(),
      data: emissions,
    })

    const duration = Date.now() - startTime
    console.log(
      `[SUCCESS] /api/emissions?limit=${limit} - ${successCount} countries, ${errorCount} errors, ${duration}ms`
    )

    res.json(emissions)
  } catch (error) {
    const duration = Date.now() - startTime
    console.error(`[ERROR] /api/emissions - ${error.message} (${duration}ms)`)
    res.status(500).json({ error: error.message })
  }
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[ERROR] Unhandled error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  Equilibri Carbon Footprint API       ║
║  Server running on port ${PORT}        ║
║  http://localhost:${PORT}                ║
╚════════════════════════════════════════╝
  `)
})

export default app