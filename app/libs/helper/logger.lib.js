const { format } = require('winston');
const winston = require('winston')
  
const logger = winston.createLogger({
  format: format.combine(
    format.timestamp(),
    format.json()
  ),
  transports: [
      new winston.transports.Console()
  ]
});


const log = (level, data) => {
  logger.log({level: level, message: data})
}


module.exports = {
  log: log
}
  