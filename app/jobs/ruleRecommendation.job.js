const axios = require('../libs/axios/axios.lib')
const {
  flattenObject,
  getRandomString,
  getFormattedDigits
} = require('../libs/helper/helper.lib')
const _ = require('underscore')
const fs = require('fs')
const path = require('path')


pushPolicyRecommendations = async (policyRecommendation, policyIngressEgress) => {
  const query = `
    mutation($policyRecommendation: policyRecommendationInputType) {
      policyRecommendationCreate(policyRecommendation: $policyRecommendation) {
        id
        name
        rules
        type
        status
      }
    }
  `

  const variables = {
    policyRecommendation: {
      name: `${policyIngressEgress}-${getRandomString(5)}-policy`,
      rules: policyRecommendation,
      type: 'AUTHZ',
      status: 'NEW'
    }
  }
  const response = await axios.post('/proximity/protected', {
    query: query,
    variables: variables
  })
}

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
    query: {
      type: 'PROXIMITY_ACCESS_LOG',
      'data.virtualServiceId': process.env.VIRTUAL_SERVICE_ID
    }
  }

  const response = await axios.post('/platform/protected', {
    query: query,
    variables: variables
  })
  const logs = response.data.data.logBySearch.data
  let logsData = []
  let logDataCounts = []
  let logDataCountsMerged = []
  logs.map((log) => {
    const flattenLog = flattenObject(log.data)
    const transformedLog = {
      id: log.id,
      type: log.type,
      ...flattenLog
    }
    if (flattenLog['req.path']) {
      transformedLog['req.path'] = flattenLog['req.path']
        .split('/')
        .filter((str) => str)
    }
    logsData.push(transformedLog)
  })
  logsData.map((logData) => {
    for (const key in logData) {
      if (key.includes('res.') || key.includes('req.')) {
        const foundIndex = logDataCounts.findIndex((logDataCount) => {
          const logDataCountKey = Object.keys(logDataCount)[0]
          const logDataCountValue =
            logDataCount[Object.keys(logDataCount)[0]].value
          if (
            logDataCountKey === key &&
            (logDataCountValue === logData[key] ||
              _.isEqual(logDataCountValue, logData[key]))
          ) {
            return true
          } else {
            return false
          }
        })
        if (foundIndex > -1) {
          const existingLogDataCount = logDataCounts[foundIndex]
          const updatedLogDataCount = {
            ...existingLogDataCount,
            [key]: {
              value: logData[key],
              count: existingLogDataCount[key].count + 1
            }
          }
          logDataCounts[foundIndex] = updatedLogDataCount
        } else {
          const logDataCount = {}
          logDataCount[key] = {
            value: logData[key],
            count: 1
          }
          logDataCounts.push(logDataCount)
        }
      }
    }
  })

  logDataCounts.forEach((logDataCount) => {
    const key = Object.keys(logDataCount)[0]
    const foundKeyIndex = logDataCountsMerged.findIndex(
      (logDataCountMerged) => {
        if (Object.keys(logDataCountMerged)[0] === key) {
          return true
        } else {
          return false
        }
      }
    )
    if (foundKeyIndex > -1) {
      logDataCountsMerged[foundKeyIndex][key] = [
        ...logDataCountsMerged[foundKeyIndex][key],
        logDataCount[key]
      ]
    } else {
      logDataCountsMerged.push({
        [key]: [logDataCount[key]]
      })
    }
  })

  logDataCountsMerged = logDataCountsMerged.map(logDataCountMerged => {
    const key = Object.keys(logDataCountMerged)[0]
    const values = Object.values(logDataCountMerged)[0]
    const sortedValues = values.sort((a,b) => {
      if(a.count < b.count) {
        return 1
      } else {
        return -1
      }
    })
    return {
      [key] : sortedValues
    }
  })
  //Getting Recommendations
  const sampleRequests = logs.length
  const threshold = 50 //Threshold in %
  //Single Value Suggestions
  logDataCountsMerged.forEach((log) => {
    const key = Object.keys(log)[0]
    const logsData = log[key]
    logsData.forEach((logData) => {
      const percentage = (logData.count * 100) / sampleRequests
      const value = logData.value
      if (percentage > threshold) {
        const policyRecommendation = `
          package ${getRandomString(5)}
          default allow = false
          allow {
            input.${key} == ${ typeof value === 'string' ? `"${logData.value}"` : logData.value}
          }
        `.split('\n').map(str => str.trim()).join('\n')

        const policyIngressEgress = key.includes('req') ? 'INGRESS' : 'EGRESS'
        pushPolicyRecommendations(policyRecommendation, policyIngressEgress)
      }
    })
  })
   
  //Req / Res Suggetions
  const logsReqRes = logs.filter(log => log.data.hasOwnProperty('req') && log.data.hasOwnProperty('res'))
  const logsReqResFlatten = logsReqRes.map(logReqRes => ({
    res: flattenObject(logReqRes.data.res),
    req: flattenObject(logReqRes.data.req)
  }))
  const logsReqResThresold = 10
  const resReqComparisions = []
  logsReqResFlatten.forEach(logReqResFlatten => {
      const response = logReqResFlatten['res']
      const request = logReqResFlatten['req']
      for (const requestKey in request) {
        const requestValue = request[requestKey]
         for (const responseKey in response) {
           const responseValue = response[responseKey]
           if(responseValue === requestValue) {
            const comparisonExp = `input.req.${requestKey} == input.res.${responseKey}`
            const findIndex = resReqComparisions.findIndex(resReqComparision => {
              if(comparisonExp === resReqComparision.comparator) {
                return true
              } else {
                return false
              }
            })
            if(findIndex > -1) {
              resReqComparisions[findIndex] = {
                ...resReqComparisions[findIndex],
                count: resReqComparisions[findIndex].count + 1
              }
            } else {
              resReqComparisions.push({
                comparator: comparisonExp,
                count : 1
              })
            }
           }
         }
      }
  })

  resReqComparisions.forEach(resReqComparision => {
      const percentage = (resReqComparision.count * 100) / sampleRequests
      const comparator = resReqComparision.comparator
      if (percentage > logsReqResThresold) {
        const policyRecommendation = `
          package ${getRandomString(5)}
          default allow = false
          allow {
            ${comparator}
          }
        `.split('\n').map(str => str.trim()).join('\n')
        const policyIngressEgress = 'EGRESS'
        pushPolicyRecommendations(policyRecommendation, policyIngressEgress)
      }
  })
  // fs.writeFileSync(
  //   path.resolve(__dirname, './log.json'),
  //   JSON.stringify(resReqComparisions)
  // )
}


module.exports = ruleRecommendationJob
