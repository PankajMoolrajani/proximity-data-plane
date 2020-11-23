const express = require('express')
const axios = require('axios')
var cors = require('cors')
const jwt = require('jsonwebtoken')
const querystring = require('querystring')
const { createProxyMiddleware } = require('http-proxy-middleware')
const bodyParser = require('body-parser')
const { sendToQueue } = require('./libs/mq/mq.lib')
const execAllJobs = require('./jobs')
const jwtsecret = 'automatestuff'
const app = express()
app.use(cors())
const modifyResponse = require('node-http-proxy-json')
const https = require('https')


const generateReqData = (req, updateHeaders = null) => {
  return {
    app: req.app,
    baseUrl: req.baseUrl,
    body: req.body,
    cookies: req.cookies,
    fresh: req.fresh,
    headers: updateHeaders,
    hostname: req.hostname,
    ip: req.ip,
    ips: req.ips,
    originalUrl: req.originalUrl,
    params: req.params,
    path: req.path,
    protocol: req.protocol,
    query: req.query,
    route: req.route,
    secure: req.secure,
    signedCookies: req.signedCookies,
    stale: req.stale,
    subdomains: req.subdomains,
    xhr: req.xhr,
    method: req.method
  }
}


const initilizeMiddlewares = async () => {
  app.use(bodyParser.urlencoded({ extended: true })).use(bodyParser.json())
  const config = require('./config.json')
  const virtualService = config.virtualService.currentRevision.virtualService
  const proximityUrl = new URL(virtualService.proximityUrl)
  const pathName = proximityUrl.pathname
  let decodedTokenData
  let reqData
  app.use(pathName, async (req, res, next) => {
    let updateHeaders = req.headers
    if (req.headers.access_token) {
      decodedTokenData = jwt.verify(req.headers.access_token, jwtsecret)
      updateHeaders = {
        ...updateHeaders,
        ...decodedTokenData
      }
    }
    reqData = generateReqData(req, updateHeaders)
    //Send Access Logs
    sendToQueue('LOGS', {
      type: 'PROXIMITY_ACCESS_LOG',
      data: {
        virtualServiceId: config.virtualService.id,
        virtualServiceRevisionId: virtualService.id,
        req: reqData
      },
      headers: {
        org_id: process.env.ORG_ID,
        app_id: 'node-red',
        app_secret: 'automatestuff'
      }
    })

    const policies = config.policies.filter((policy) =>
      policy.policy.displayName.includes('INGRESS')
    )
    const decisions = []
    try {
      await Promise.all(
        policies.map(async (policy) => {
          if(policy.policy.type === 'AUTHZ') {
            const response = await axios.post(
              `http://localhost:8181/v1/data/${policy.packageName}`,
              {
                input: {
                  req: reqData
                }
              }
            )
            if (response.data.result) {
              decisions.push({
                ...policy,
                allow: response.data.result.allow
              })
            }
          } else if(policy.policy.type === 'WAF') {
            try {
              const modSecurityResponse = await axios({
                url: `https://do-prod.monoxor.com/${req.url}`,
                method: req.method,
                params: req.query,
                data:  req.body,
                httpsAgent: new https.Agent({
                  rejectUnauthorized: false
                })
              })
              throw new Error(modSecurityResponse)
            } catch (error) {
              if(error.response && error.response.status === 403) {
                decisions.push({
                  ...policy,
                  allow: false
                })
              } else {
                decisions.push({
                  ...policy,
                  allow: true
                })
              } 
            }
          } else if(policy.policy.type === 'AUTHN') {
            const rules = JSON.parse(policy.policy.rules)
            if(rules.type === 'API_KEY') {
              decisions.push({
                ...policy,
                allow: req.headers.auth_key === rules.authData.apiKey
              })
            } else if(rules.type === 'BASIC') {
              decisions.push({
                ...policy,
                allow: req.headers.username === rules.authData.username && req.headers.password === rules.authData.password
              })
            } else if(rules.type === 'OAUTH2') {

            }
          }else if(policy.policy.type === 'DYNAMIC') {
            const rules = JSON.parse(policy.policy.rules)
            
          }
        })
      )
      let isAllowed = true
      decisions.map((decision) => {
        if (decision.enforcementMode !== 'PASSIVE') {
          // Not to block for Passive Policies
          isAllowed = decision.allow && isAllowed
        }
        sendToQueue('LOGS', {
          type:
            decision.enforcementMode === 'LEARNING'
              ? 'PROXIMITY_ACCESS_LOG'
              : 'PROXIMITY_DECISION_LOG',
          data: {
            virtualServiceId: config.virtualService.id,
            virtualServiceRevisionId: virtualService.id,
            policyId: decision.policyId,
            policyName: decision.policy.name,
            policyRevisionId: decision.id,
            policyRevisionName: decision.name,
            policyType: decision.policy.type,
            enforcementMode: decision.enforcementMode,
            req: reqData,
            decision: {
              allow: decision.allow
            }
          },
          headers: {
            org_id: process.env.ORG_ID,
            app_id: 'node-red',
            app_secret: 'automatestuff'
          }
        })
      })
      if (isAllowed) {
        next()
      } else {
        res.sendStatus(401)
      }
    } catch (error) {
      console.log(error)
      res.sendStatus(500)
    }
  })


  const applyPoliciesOnBody = async (body) => {
    const policies = config.policies.filter((policy) =>
      policy.policy.displayName.includes('EGRESS')
    )
    const decisions = []
    let filteredData
    try {
      await Promise.all(
        policies.map(async (policy) => {
          const response = await axios.post(
            `http://localhost:8181/v1/data/${policy.packageName}`,
            {
              input: {
                res: {
                  body: body,
                  headers: decodedTokenData
                },
                req: reqData
              }
            }
          )
          if (response.data.result) {
            decisions.push({
              ...policy,
              allow: response.data.result.allow
            })
            filteredData = response.data.result.filteredResponse
          }
        })
      )
      let isAllowed = true
      decisions.map((decision) => {
        if (decision.enforcementMode !== 'PASSIVE') {
          // Not to block for Passive Policies
          isAllowed = decision.allow && isAllowed
        }
        sendToQueue('LOGS', {
          type:
            decision.enforcementMode === 'LEARNING'
              ? 'PROXIMITY_ACCESS_LOG'
              : 'PROXIMITY_DECISION_LOG',
          data: {
            virtualServiceId: config.virtualService.id,
            virtualServiceRevisionId: virtualService.id,
            policyId: decision.policyId,
            policyName: decision.policy.name,
            policyRevisionId: decision.id,
            policyRevisionName: decision.name,
            policyType: decision.policy.type,
            enforcementMode: decision.enforcementMode,
            res: {
              headers: decodedTokenData,
              body: {
                ...body,
                ...filteredData
              }
            },
            req: reqData,
            decision: {
              allow: decision.allow
            }
          },
          headers: {
            org_id: process.env.ORG_ID,
            app_id: 'node-red',
            app_secret: 'automatestuff'
          }
        })
      })
      return {
        isAllowed: isAllowed,
        filteredData: filteredData
      }
    } catch (e) {
      // console.log(e)
    }
  }


  app.use(
    pathName,
    createProxyMiddleware({
      pathRewrite: { [`^${pathName}`]: '/' },
      target: virtualService.targetUrl,
      changeOrigin: true,
      secure: false,
      onProxyReq: (proxyReq, req) => {
        if (!req.body || !Object.keys(req.body).length) {
          return
        }

        const contentType = proxyReq.getHeader('Content-Type')
        const writeBody = (bodyData) => {
          proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData))
          proxyReq.write(bodyData)
        }

        if (contentType === 'application/json') {
          writeBody(JSON.stringify(req.body))
        }

        if (contentType === 'application/x-www-form-urlencoded') {
          writeBody(querystring.stringify(req.body))
        }
      },
      onProxyRes: async (proxyRes, req, res) => {
        modifyResponse(res, proxyRes, async function (body) {
          sendToQueue('LOGS', {
            type: 'PROXIMITY_ACCESS_LOG',
            data: {
              virtualServiceId: config.virtualService.id,
              virtualServiceRevisionId: virtualService.id,
              res: {
                headers: decodedTokenData,
                body: body
              },
              req: reqData
            },
            headers: {
              org_id: process.env.ORG_ID,
              app_id: 'node-red',
              app_secret: 'automatestuff'
            }
          })
          const policies = config.policies.filter((policy) =>
            policy.policy.displayName.includes('EGRESS')
          )
          if (policies.length > 0) {
            const response = await applyPoliciesOnBody(body)
            if (response.isAllowed) {
              body = { ...body, ...response.filteredData }
            } else {
              body = null
            }
          }
          return body
        })
      }
    })
  )


  //Health Check API
  app.get('/health', (req, res) => {
    res.sendStatus(200)
  })
}


const startExpress = async () => {
  await initilizeMiddlewares()
  app.listen(process.env.PORT, () => console.log('Listening...'))
  // execAllJobs()
}


module.exports = startExpress
