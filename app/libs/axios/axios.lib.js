const axios = require('axios')
const https = require('https')
const axiosInstance = axios.create({
  httpsAgent: new https.Agent({
    rejectUnauthorized: false
  })
})
axiosInstance.defaults.baseURL = process.env.PROXIMITY_GRAPHQL_URL
axiosInstance.defaults.headers.common['org_id'] = process.env.ORG_ID
axiosInstance.defaults.headers.common['app_id'] = 'node-red'
axiosInstance.defaults.headers.common['app_secret'] = 'automatestuff'

module.exports = axiosInstance
