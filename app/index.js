const express = require('express')
const axios = require('axios') 
const querystring = require('querystring')
const { createProxyMiddleware  } = require('http-proxy-middleware');
const bodyParser = require('body-parser');


const virtualServiceConfig = require('./dp/config.json')
const proximityUrl = new URL(virtualServiceConfig.proximityUrl)
const pathName = proximityUrl.pathname


const app = express()
app.use(bodyParser.urlencoded({extended: true}))
.use(bodyParser.json())
 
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
  onProxyReq: (proxyReq,req) => {
    if (!req.body || !Object.keys(req.body).length) {
      return;
    }
  
    const contentType = proxyReq.getHeader('Content-Type');
    const writeBody = (bodyData) => {
      proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
      proxyReq.write(bodyData);
    };
  
    if (contentType === 'application/json') {
      writeBody(JSON.stringify(req.body));
    }
  
    if (contentType === 'application/x-www-form-urlencoded') {
      writeBody(querystring.stringify(req.body));
    }
  }
}))


const startExpress = () => {
  app.listen(8182, () => console.log('Listening on port 8182'))
}


module.exports = startExpress
