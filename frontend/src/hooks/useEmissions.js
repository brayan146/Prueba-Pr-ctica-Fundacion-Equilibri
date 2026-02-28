import { useState, useEffect } from 'react'
import { DATA_LIMIT, API_ENDPOINT } from '../utils/constants'

/**
 * Hook personalizado para cargar datos de emisiones
 * Carga todos los datos disponibles de una sola vez
 *
 * @returns {Object} {data, loading, error}
 */
export function useEmissions() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true

    async function loadData() {
      try {
        setLoading(true)
        setError('')

        // Cargar todos los datos disponibles
        const response = await fetch(`${API_ENDPOINT}?limit=${DATA_LIMIT}`)
        if (!response.ok) {
          throw new Error(`API error: ${response.status}`)
        }

        const json = await response.json()

        if (alive) {
          setData(json)
          setLoading(false)
        }
      } catch (loadError) {
        if (alive) {
          setError('No se pudieron cargar los datos de emisiones.')
          console.error('Failed to load emissions:', loadError)
          setLoading(false)
        }
      }
    }

    loadData()

    return () => {
      alive = false
    }
  }, [])

  return { data, loading, error }
}
