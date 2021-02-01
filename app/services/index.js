const initServices = (app) => {
  //Health Check API
  app.get('/health', (req, res) => {
    res.sendStatus(200)
  })

  app.use('/policy', require('./policy.service'))
}

module.exports = initServices
