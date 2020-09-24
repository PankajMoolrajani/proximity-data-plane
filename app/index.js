const express = require('express')
const axios = require('axios')
const { stringify, parse } = require('flatted')
const app = express()
 
app.use('/pay', async (req, res, next) => {
  try {
    const response = await axios.post(
      'http://localhost:8181/v1/data/play',
      {input: {path: req.url}}
    )
    if(response.data.result.allow) {
        const finalResponse = await axios({
          method: req.method,
          url: `https://run.mocky.io/v3/52e01cfa-98a5-4408-b933-7efb3a22c1f7`
       })
       res.send(finalResponse.data)
    } else {
      res.sendStatus(401)
    }
  } catch (error) {
    console.log(error)
    res.sendStatus(500)
  } 
})



const startExpress = () => {
  app.listen(8182, () => console.log('Listening on port 8182'))
}


module.exports = startExpress



// get the request
// policy check
// pass to actual service