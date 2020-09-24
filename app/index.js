const express = require('express')
const axios = require('axios') 
const app = express()
const { createProxyMiddleware } = require('http-proxy-middleware');
const virtualServiceConfig = require('./dp/config.json')
const proximityUrl = new URL(virtualServiceConfig.proximityUrl)
const pathName = proximityUrl.pathname


app.use(pathName, async (req, res, next) => {
  try {
    const response = await axios.post(
      'http://localhost:8181/v1/data/play',
      {input: {path: req.path}}
    )
    if(response.data.result.allow) { 
      next()
    } else {
      res.sendStatus(401)
    }
  } catch (error) {
    console.log(error)
    res.sendStatus(500)
  } 
})


app.use(pathName, createProxyMiddleware({ 
  pathRewrite: { [`^${pathName}`] : '/'},
  target: virtualServiceConfig.targetUrl, 
  changeOrigin: true,
  secure:false,
}))


const startExpress = () => {
  app.listen(8182, () => console.log('Listening on port 8182'))
}

module.exports = startExpress
