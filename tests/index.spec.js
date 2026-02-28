import axios from 'axios'
import assert from 'assert'

/**
 * Test suite para la API de emisiones de carbono
 * Requiere que el servidor esté ejecutándose en http://127.0.0.1:5000
 */

const BASE_URL = 'http://127.0.0.1:5000'
const API_ENDPOINT = `${BASE_URL}/api/emissions`

describe('Testing server', () => {
  describe('GET /', () => {
    it('Accessing root url should return 200', async () => {
      const res = await axios.get(BASE_URL)
      assert.equal(200, res.status)
    })

    it('Root should return HTML with documentation', async () => {
      const res = await axios.get(BASE_URL)
      assert.ok(res.data.includes('Equilibri'))
      assert.ok(res.data.includes('API'))
    })
  })

  describe('GET /api/emissions', () => {
    it('Should return 200 status', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=2`)
      assert.equal(200, res.status)
      assert.equal('object', typeof res.data)
    })

    it('Should return valid JSON object', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=5`)
      assert.ok(typeof res.data === 'object')
      assert.ok(!Array.isArray(res.data))
    })

    it('Should respect limit parameter', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=2`)
      const countryCodes = Object.keys(res.data)
      assert.ok(countryCodes.length <= 2, `Expected <= 2, got ${countryCodes.length}`)
    })

    it('Should use default limit=10 when no limit specified', async () => {
      const res = await axios.get(API_ENDPOINT)
      const countryCodes = Object.keys(res.data)
      assert.equal(countryCodes.length, 10)
    })

    it('Should handle large limits (up to 500)', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=500`)
      const countryCodes = Object.keys(res.data)
      assert.ok(countryCodes.length <= 500)
    })

    it('Each country should have required fields', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=1`)
      const firstCountryCode = Object.keys(res.data)[0]

      assert.ok(firstCountryCode, 'Country code should exist')
      const country = res.data[firstCountryCode]

      assert.ok(country.name, 'Country should have name field')
      assert.ok(country.countryCode, 'Country should have countryCode field')
      assert.ok(Array.isArray(country.data), 'Country should have data array')
    })

    it('Each year in data should have carbon field', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=1`)
      const firstCountryCode = Object.keys(res.data)[0]
      const yearly = res.data[firstCountryCode].data

      assert.ok(Array.isArray(yearly), 'Data should be array')
      assert.ok(yearly.length > 0, 'Data array should not be empty')

      const firstYear = yearly[0]
      assert.ok(firstYear, 'First year data should exist')
      assert.equal(typeof firstYear.year, 'number', 'Year should be number')
      assert.ok(
        Object.prototype.hasOwnProperty.call(firstYear, 'carbon'),
        'Year data should have carbon field'
      )
      assert.equal(typeof firstYear.carbon, 'number', 'Carbon should be number')
    })

    it('Carbon values should be non-negative', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=3`)
      Object.values(res.data).forEach((country) => {
        country.data.forEach((yearData) => {
          assert.ok(yearData.carbon >= 0, `Carbon should be >= 0, got ${yearData.carbon}`)
        })
      })
    })

    it('Years should be in ascending order', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=1`)
      const firstCountry = Object.values(res.data)[0]
      const years = firstCountry.data.map((d) => d.year)

      for (let i = 1; i < years.length; i++) {
        assert.ok(years[i] >= years[i - 1], `Years should be in order: ${years[i - 1]} <= ${years[i]}`)
      }
    })

    it('Should handle invalid limit gracefully', async () => {
      const res = await axios.get(`${API_ENDPOINT}?limit=abc`)
      assert.equal(200, res.status)
      // Should use default limit
      const countryCodes = Object.keys(res.data)
      assert.equal(countryCodes.length, 10)
    })
  })

  describe('Response performance', () => {
    it('Should respond within 30 seconds', async function() {
      this.timeout(35000)
      const startTime = Date.now()
      const res = await axios.get(`${API_ENDPOINT}?limit=120`)
      const duration = Date.now() - startTime

      assert.ok(duration < 30000, `Request took ${duration}ms, expected < 30000ms`)
      assert.ok(Object.keys(res.data).length > 0)
    })
  })
})
