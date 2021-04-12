require('module-alias/register')
const express = require('express')
const fs = require('fs')
const path = require('path')
const axios = require('axios')
var cors = require('cors')
const jwt = require('jsonwebtoken')
const querystring = require('querystring')
const { createProxyMiddleware } = require('http-proxy-middleware')
const bodyParser = require('body-parser')
const modifyResponse = require('node-http-proxy-json')
const https = require('https')
const yaml = require('js-yaml')
const { generateReqData } = require('@libs/helper/helper.lib')
const { initOPA, watchPolicyChanges } = require('@libs/opa/opa.lib')
const { log } = require('@libs/logger/logger.lib')
const { exec } = require('child_process')

const jwtsecret = process.env.TOKEN_SECRET
const app = express()
app.use(cors())

const initilizeMiddlewares = async () => {
  exec('/usr/sbin/apachectl -D FOREGROUND &')
  app.use(bodyParser.urlencoded({ extended: true })).use(bodyParser.json())
  const virtualService = yaml.load(
    fs.readFileSync(
      path.resolve(__dirname, '/app/proximity/config/proximity-dp.yaml'),
      'utf-8'
    )
  )
  const proximityUrl = new URL(virtualService.proximityUrl)
  const targetUrl = virtualService.targetUrl
  const pathName = proximityUrl.pathname
  let decodedTokenData
  let reqData

  //Internal sevices like health check and Policy sync
  app.use(pathName, require('@services/policy.service'))

  //Policy Check
  app.use(pathName, async (req, res, next) => {
    const virtualService = yaml.load(
      fs.readFileSync(
        path.resolve(__dirname, '/app/proximity/config/proximity-dp.yaml'),
        'utf-8'
      )
    )
    const policyConfig = virtualService.PolicyRevisions
    let updateHeaders = req.headers
    if (req.headers.access_token) {
      decodedTokenData = jwt.verify(req.headers.access_token, jwtsecret)
      updateHeaders = {
        ...updateHeaders,
        access_token: decodedTokenData
      }
    }
    reqData = generateReqData(req, updateHeaders)
    log('info', {
      type: 'PROXIMITY_ACCESS_LOG',
      data: {
        VirtualServiceId: virtualService.id,
        req: reqData
      },
      VirtualServiceId: virtualService.id
    })
    const policies =
      policyConfig &&
      policyConfig.filter((policy) => policy.displayName.includes('INGRESS'))
    const decisions = []
    try {
      console.log('evaluate policies')
      await Promise.all(
        policies.map(async (policy) => {
          if (policy.type === 'AUTHZ') {
            const packageName = policy.packageName
            const response = await axios.post(
              `http://localhost:8181/v1/data/${packageName}`,
              {
                input: {
                  req: reqData
                }
              }
            )
            if (response.data.result) {
              decisions.push({
                policy: policy,
                allow: response.data.result.allow
              })
            }
          } else if (policy.type === 'WAF') {
            try {
              const reqObject = {
                url: `http://localhost${req.url}`,
                method: req.method,
                params: req.query,
                httpsAgent: new https.Agent({
                  rejectUnauthorized: false
                })
              }
              if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
                reqObject = {
                  ...reqObject,
                  data: req.data
                }
              }
              const modSecurityResponse = await axios(reqObject)
              throw new Error(modSecurityResponse)
            } catch (error) {
              if (error.response && error.response.status === 403) {
                decisions.push({
                  policy: policy,
                  allow: false
                })
              } else {
                decisions.push({
                  policy: policy,
                  allow: true
                })
              }
            }
          } else if (policy.type === 'AUTHN') {
            const rulesJson = fs.readFileSync(
              path.resolve(
                __dirname,
                `/app/proximity/config/policies/AUTHN/${policy.rules}`
              )
            )
            const rules = JSON.parse(rulesJson)
            if (rules.type === 'API_KEY') {
              decisions.push({
                policy: policy,
                allow: req.headers.auth_key === rules.authData.apiKey
              })
            } else if (rules.type === 'BASIC') {
              decisions.push({
                policy: policy,
                allow:
                  req.headers.username === rules.authData.username &&
                  req.headers.password === rules.authData.password
              })
            } else if (rules.type === 'OAUTH2') {
            }
          } else if (policy.type === 'DYNAMIC') {
            const rules = JSON.parse(policy.rules)
          }
        })
      )
      let isAllowed = true
      decisions.map((decision) => {
        if (
          decision.policy.VirtualServicePolicyRevision.enforcementMode !==
          'PASSIVE'
        ) {
          // Not to block for Passive Policies
          isAllowed = decision.allow && isAllowed
        }
        log('info', {
          type:
            decision.policy.VirtualServicePolicyRevision.enforcementMode ===
            'LEARNING'
              ? 'PROXIMITY_ACCESS_LOG'
              : 'PROXIMITY_DECISION_LOG',
          data: {
            VirtualServiceId: virtualService.id,
            ...decision.policy,
            req: reqData,
            decision: {
              allow: decision.allow
            }
          },
          VirtualServiceId: virtualService.id,
          PolicyRevisionId: decision.policy.id,
          PolicyId: decision.policy.PolicyId
        })
      })

      if (isAllowed) {
        next()
      } else {
        res.sendStatus(401)
      }
    } catch (error) {
      res.sendStatus(500)
    }
  })

  //Applying policies on response
  const applyPoliciesOnBody = async (body) => {
    const virtualService = yaml.load(
      fs.readFileSync(
        path.resolve(__dirname, '/app/proximity/config/proximity-dp.yaml'),
        'utf-8'
      )
    )

    const policyConfig = virtualService.PolicyRevisions
    const policies =
      policyConfig &&
      policyConfig.filter((policy) => policy.displayName.includes('EGRESS'))
    const decisions = []
    let filteredData
    try {
      await Promise.all(
        policies.map(async (policy) => {
          const packageName = policy.packageName
          const response = await axios.post(
            `http://localhost:8181/v1/data/${packageName}`,
            {
              input: {
                res: {
                  body: body,
                  headers: {
                    access_token: decodedTokenData
                  }
                },
                req: reqData
              }
            }
          )
          if (response.data.result) {
            decisions.push({
              policy: policy,
              allow: response.data.result.allow
            })
            filteredData = response.data.result.filteredResponse
          }
        })
      )
      let isAllowed = true
      decisions.map((decision) => {
        if (
          decision.policy.VirtualServicePolicyRevision.enforcementMode !==
          'PASSIVE'
        ) {
          // Not to block for Passive Policies
          isAllowed = decision.allow && isAllowed
        }
        log('info', {
          type: 'PROXIMITY_DECISION_LOG',
          data: {
            VirtualServiceId: virtualService.id,
            ...decision.policy,
            req: reqData,
            res: {
              headers: {
                access_token: decodedTokenData
              },
              body: {
                ...body,
                ...filteredData
              }
            },
            decision: {
              allow: decision.allow
            }
          },
          VirtualServiceId: virtualService.id,
          PolicyRevisionId: decision.policy.id,
          PolicyId: decision.policy.PolicyId
        })
      })
      return {
        isAllowed: isAllowed,
        filteredData: filteredData
      }
    } catch (e) {
      console.log(e)
    }
  }

  //Proxy request to source
  app.use(
    pathName,
    createProxyMiddleware({
      pathRewrite: { [`^${pathName}`]: '/' },
      target: targetUrl,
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
          const virtualService = yaml.load(
            fs.readFileSync(
              path.resolve(
                __dirname,
                '/app/proximity/config/proximity-dp.yaml'
              ),
              'utf-8'
            )
          )
          log('info', {
            type: 'PROXIMITY_ACCESS_LOG',
            data: {
              VirtualServiceId: virtualService.id,
              res: {
                headers: {
                  access_token: decodedTokenData
                },
                body: body
              },
              req: reqData
            },
            VirtualServiceId: virtualService.id
          })

          const policyConfig = virtualService.PolicyRevisions
          const policies =
            policyConfig &&
            policyConfig.filter((policy) =>
              policy.displayName.includes('EGRESS')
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
}

const startProxmity = async () => {
  await initOPA()
  await initilizeMiddlewares()
  app.listen(process.env.PORT, () => {
    console.log('Listening...')
    watchPolicyChanges()
  })
}

startProxmity()
