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
const { generateReqData } = require('./libs/helper/helper.lib')
const { initOPA, watchPolicyChanges } = require('./libs/opa/opa.lib')
const initServices = require('./services/index')
const createLog = require('./libs/logs/log.lib')
const jwtsecret = process.env.TOKEN_SECRET
const app = express()
app.use(cors())


const initilizeMiddlewares = async () => {
  app.use(bodyParser.urlencoded({ extended: true })).use(bodyParser.json())
  // const config = require('./config.json')
  const proximityUrl = new URL(process.env.PROXIMITY_URL)
  const pathName = proximityUrl.pathname
  let decodedTokenData
  let reqData

  app.use(pathName, async (req, res, next) => {
    const policyFiles = fs.readdirSync(
      path.resolve(__dirname, `./${process.env.POLICIES_DIR}/`)
    )
    let updateHeaders = req.headers
    if (req.headers.access_token) {
      decodedTokenData = jwt.verify(req.headers.access_token, jwtsecret)
      updateHeaders = {
        ...updateHeaders,
        ...decodedTokenData
      }
    }
    reqData = generateReqData(req, updateHeaders)
    createLog({
      type: 'PROXIMITY_ACCESS_LOG',
      data: {
        VirtualServiceId: process.env.VIRTUAL_SERVICE_ID,
        req: reqData
      },
      VirtualServiceId: process.env.VIRTUAL_SERVICE_ID
    })
    const policies = policyFiles
      .filter((policyFile) => policyFile.includes('INGRESS'))
      .map((policyFile) => ({
        file: policyFile,
        packageName: fs
          .readFileSync(
            path.resolve(
              __dirname,
              `./${process.env.POLICIES_DIR}/${policyFile}`
            ),
            {
              encoding: 'utf-8'
            }
          )
          .split('\n')[0]
          .replace('package', '')
          .trim()
      }))
    const decisions = []
    try {
      await Promise.all(
        policies.map(async (policy) => {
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
              packageName: policy.packageName,
              allow: response.data.result.allow
            })
          }
        })
      )

      if (process.env.WAF_ENABLE === 'true') {
        try {
          const modSecurityResponse = await axios({
            url: `https://do-prod.monoxor.com/${req.url}`,
            method: req.method,
            params: req.query,
            data: req.body,
            httpsAgent: new https.Agent({
              rejectUnauthorized: false
            })
          })
          throw new Error(modSecurityResponse)
        } catch (error) {
          if (error.response && error.response.status === 403) {
            decisions.push({
              packageName: 'waf-policy',
              allow: false
            })
          } else {
            decisions.push({
              packageName: 'waf-policy',
              allow: true
            })
          }
        }
      }
      const authType = process.env.AUTH_TYPE
      if (
        authType === 'API_KEY' ||
        authType === 'BASIC' ||
        authType === 'OAUTH2'
      ) {
        if (authType === 'API_KEY') {
          decisions.push({
            packageName: 'auth-policy',
            allow: req.headers.auth_key === process.env.API_KEY
          })
        } else if (authType === 'BASIC') {
          decisions.push({
            packageName: 'auth-policy',
            allow:
              req.headers.username === process.env.BASIC_AUTH_USER &&
              req.headers.password === process.env.BASIC_AUTH_PASS
          })
        } else if (authType === 'OAUTH2') {
          //
        }
      } else if (authType === 'DYNAMIC') {
        //
      }

      let isAllowed = true
      decisions.map((decision) => {
        createLog({
          type: 'PROXIMITY_DECISION_LOG',
          data: {
            VirtualServiceId: process.env.VIRTUAL_SERVICE_ID,
            req: reqData,
            decision: {
              allow: decision.allow
            }
          },
          VirtualServiceId: process.env.VIRTUAL_SERVICE_ID
        })
        isAllowed = decision.allow && isAllowed
      })

      if (isAllowed) {
        next()
      } else {
        res.sendStatus(401)
      }
    } catch (error) {
      console.log(JSON.stringify(error))
      res.sendStatus(500)
    }
  })

  const applyPoliciesOnBody = async (body) => {
    const policyFiles = fs.readdirSync(
      path.resolve(__dirname, `./${process.env.POLICIES_DIR}/`)
    )
    const policies = policyFiles
      .filter((policyFile) => policyFile.includes('EGRESS'))
      .map((policyFile) => ({
        file: policyFile,
        packageName: fs
          .readFileSync(
            path.resolve(
              __dirname,
              `./${process.env.POLICIES_DIR}/${policyFile}`
            ),
            {
              encoding: 'utf-8'
            }
          )
          .split('\n')[0]
          .replace('package', '')
          .trim()
      }))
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
        createLog({
          type: 'PROXIMITY_DECISION_LOG',
          data: {
            VirtualServiceId: process.env.VIRTUAL_SERVICE_ID,
            req: reqData,
            res: {
              headers: decodedTokenData,
              body: {
                ...body,
                ...filteredData
              }
            },
            decision: {
              allow: decision.allow
            }
          },
          VirtualServiceId: process.env.VIRTUAL_SERVICE_ID
        })
        isAllowed = decision.allow && isAllowed
      })
      return {
        isAllowed: isAllowed,
        filteredData: filteredData
      }
    } catch (e) {
      console.log(e)
    }
  }

  app.use(
    pathName,
    createProxyMiddleware({
      pathRewrite: { [`^${pathName}`]: '/' },
      target: process.env.TARGET_URL,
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
          createLog({
            type: 'PROXIMITY_ACCESS_LOG',
            data: {
              VirtualServiceId: process.env.VIRTUAL_SERVICE_ID,
              res: {
                headers: decodedTokenData,
                body: body
              },
              req: reqData
            },
            VirtualServiceId: process.env.VIRTUAL_SERVICE_ID
          })
          const policyFiles = fs.readdirSync(
            path.resolve(__dirname, `./${process.env.POLICIES_DIR}/`)
          )
          const policies = policyFiles
            .filter((policyFile) => policyFile.includes('EGRESS'))
            .map((policyFile) => ({
              file: policyFile,
              packageName: fs
                .readFileSync(
                  path.resolve(
                    __dirname,
                    `./${process.env.POLICIES_DIR}/${policyFile}`
                  ),
                  {
                    encoding: 'utf-8'
                  }
                )
                .split('\n')[0]
                .replace('package', '')
                .trim()
            }))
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

  await initServices(app)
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
