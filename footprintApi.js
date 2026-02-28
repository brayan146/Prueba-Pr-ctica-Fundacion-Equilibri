import axios from 'axios'

export default {
  get(apiUrl) {
    if (!process.env.API_KEY) {
      throw new Error('API_KEY is missing. Please add it to .env')
    }

    return axios.get(apiUrl, {
      auth: {
        username: 'any-user-name',
        password: process.env.API_KEY
      }
    })
  },

  // fetch all countries
  async getCountries() {
    const resp = await this.get('https://api.footprintnetwork.org/v1/countries')
    return resp.data
  },

  // fetch a single country by countryCode
  async getDataForCountry(countryCode) {
    const resp = await this.get(`https://api.footprintnetwork.org/v1/data/${countryCode}/all/EFCpc`)
    return resp.data
  }  
}