const axios = require('axios')
const https = require('https')
const axiosInstance = axios.create({
  httpsAgent: new https.Agent({
    rejectUnauthorized: false
  })
})
axiosInstance.defaults.baseURL =
  'https://kushal.parikh.sb.intern.monoxor.com:8080/graphql/'
axiosInstance.defaults.headers.common['org_id'] = `5eecbacb59da85299c18c799`
axiosInstance.defaults.headers.common['app_id'] = 'node-red'
axiosInstance.defaults.headers.common['app_secret'] = 'automatestuff'

module.exports = axiosInstance
