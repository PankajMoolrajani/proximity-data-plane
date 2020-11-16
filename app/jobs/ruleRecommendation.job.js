const axios = require('../libs/axios/axios.lib')
const { flattenObject } = require('../libs/helper/helper.lib')
const fs = require('fs')
const path = require('path')


const ruleRecommendationJob = async () => {
  const query = `
    query($query: JSON) {
      logBySearch(query: $query, limit: 1000, sort: {tsCreate: -1}) {
        count
        data {
          id
          type
          data 
          tsCreate
        }
      }
    }
  `

  const variables = {
    query : {
      'type': 'PROXIMITY_ACCESS_LOG',
      'data.virtualServiceId': process.env.VIRTUAL_SERVICE_ID
    }
  }

  const response = await axios.post('/platform/protected', {
    query: query,
    variables: variables
  })
  const logs = response.data.data.logBySearch.data
  const logsData = []
  const logDataCounts = []
  logs.map((log) => {
    const flattenLog = flattenObject(log.data)
    const transformedLog = {
      id: log.id,
      type: log.type,
      ...flattenLog,
    }
    if(flattenLog['req.path']) {
      transformedLog['req.path'] = flattenLog['req.path'].split('/').filter(str => str)
    }
    logsData.push(transformedLog)
  })
  logsData.map(logData => {
    for (const key in logData) {
      if(key.includes('res') || key.includes('req')) {
         const foundIndex = logDataCounts.findIndex(logDataCount => {
           const logDataCountKey = Object.keys(logDataCount)[0]
           const logDataCountValue = Object.keys(Object.values(logDataCount)[0])[0]
           if(logDataCountKey == logData[key] && logDataCountValue == key) {
             return true
           } else {
             return false
           }
         })
         console.log(foundIndex)
         if(foundIndex > -1) {
           const existingLogDataCount = logDataCounts[foundIndex];
           const updatedLogDataCount = {
             ...existingLogDataCount,
             [logData[key]]: { [key]: existingLogDataCount[logData[key]][key] + 1 }
           }
           logDataCounts[foundIndex] = updatedLogDataCount
           console.log(logDataCounts[foundIndex])
         } else {
          const logDataCount = {}
          logDataCount[logData[key]] = { [key]: 1 }
          console.log(logDataCount)
          logDataCounts.push(logDataCount)
         }
      } 
    }
  })
  console.log(logDataCounts)
  fs.writeFileSync(path.resolve(__dirname, './log.json'), JSON.stringify(logDataCounts))
}


module.exports = ruleRecommendationJob