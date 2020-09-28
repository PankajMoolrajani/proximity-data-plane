const express = require('express')
const axios = require('axios')
const querystring = require('querystring')
const { createProxyMiddleware } = require('http-proxy-middleware')
const bodyParser = require('body-parser')
const { sendToQueue } = require('./libs/mq/mq.lib')
const app = express()


const initilizeMiddlewares = async () => {
  app.use(bodyParser.urlencoded({ extended: true })).use(bodyParser.json())
  const config = require('./config.json')
  const virtualService = config.virtualService.currentRevision.virtualService
  const proximityUrl = new URL(virtualService.proximityUrl)
  const pathName = proximityUrl.pathname

  
  app.use(pathName, async (req, res, next) => {
    const policies = config.policies
    const decisions = []
    try {
      await Promise.all(
        policies.map(async (policy) => {
          const response = await axios.post(
            `http://localhost:8181/v1/data/${policy.packageName}`,
            {
              input: {
                headers: req.headers,
                app: req.app,
                baseUrl: req.baseUrl,
                body: req.body,
                cookies: req.cookies,
                fresh: req.fresh,
                headers: req.headers,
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
                xhr: req.xhr
              }
            }
          )
          if (response.data.result) {
            decisions.push({
              ...policy,
              allow: response.data.result.allow
            })
          }
        })
      )
      let isAllowed = true
      decisions.map(decision => {
         isAllowed = decision.allow && isAllowed
         sendToQueue('LOGS', {
           type: decision.enforcementMode === 'LEARNING' ? 'ACCESS_LOG' : 'PROXIMITY_DECISION',
           data: {
            virtualServiceId: config.virtualService.id,
            virtualServiceRevisionId: virtualService.id,
            policyId: decision.policyId,
            policyName: decision.policy.name,
            policyRevisionId: decision.id,
            policyRevisionName: decision.name,
            policyType: decision.policy.type,
            enforcementMode: decision.enforcementMode,
            req: {
              headers: req.headers,  
              app: req.app,
              baseUrl: req.baseUrl,
              body: req.body,
              cookies: req.cookies,
              fresh: req.fresh,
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
              xhr: req.xhr 
            },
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
      if(isAllowed) {
        next()
      } else {
        res.sendStatus(401)
      }
    } catch (error) {
      console.log(error)
      res.sendStatus(500)
    }
  })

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
      }
    })
  )
}

const startExpress = () => {
  initilizeMiddlewares()
  app.listen(process.env.PORT, () => console.log('Listening...'))
}

module.exports = startExpress
