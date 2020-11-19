const CronJob = require('cron').CronJob
const ruleRecommendationJob = require('./ruleRecommendation.job')

const execAllJobs = () => {
  new CronJob('0 */3 * * *', () => {
    console.log('runs every 3 hour')
    ruleRecommendationJob()
  }, null, true, 'Asia/Kolkata', null, true)
}

module.exports = execAllJobs