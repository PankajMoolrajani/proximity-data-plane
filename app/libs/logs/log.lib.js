const axios = require('axios')
const dataServiceUrl = process.env.DATA_SERVICES_URL
const createLog = async (data) => {
  if (dataServiceUrl) {
    try {
      await axios.post(`${dataServiceUrl}/log`, {
        data: data
      })
    } catch (error) {
      console.log(error.message)
    }
  }
}

module.exports = createLog
