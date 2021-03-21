const fs = require('fs')
const path = require('path')
const chokidar = require('chokidar') 
const { exec } = require('child_process')
const { log } = require ('/app/libs/helper/logger.lib')

const initOPA = async () => {
  log('info', 'Initializing policy enforcement')
  exec("ps aux | grep -i /app/opa | awk '{print $2}' | xargs  kill -9", () => {
    exec(
      `nohup ${path.resolve(__dirname, '../../opa')} run --server --log-level debug ${path.resolve(__dirname, '../../config/policies/AUTHZ/*')} &`,
      { 
        maxBuffer: 1024 * 1024
       },
      (err, stdout, stderr) => {
        log('info', 'Started policy enforcement')
        if (err) {
          log('error', "Unable to start policy enforcement")
          return
        }
        console.log(`stdout: ${stdout}`)
        console.log(`stderr: ${stderr}`)
      }
    )
  })
}

//Restart OPA server when something changes on policies folder

const watchPolicyChanges = () => {
  chokidar
    .watch(path.resolve(__dirname, `../../${process.env.POLICIES_DIR}`))
    .on('all', (event, path) => {
      log('info', 'Detected policy changes')
      initOPA()
    })
}

module.exports = {
  initOPA: initOPA,
  watchPolicyChanges: watchPolicyChanges
}
