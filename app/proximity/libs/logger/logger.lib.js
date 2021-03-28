const { format, createLogger, transports } = require('winston'); 
  
const logger = createLogger({
  format: format.combine(
    format.timestamp(),
    format.json()
  ),
  transports: [
      new transports.Console()
  ]
});


const log = (level, data) => {
  logger.log({level: level, message: data})
}


module.exports = {
  log: log
}
  