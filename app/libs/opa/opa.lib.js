const fs = require('fs')
const path = require('path')
const chokidar = require('chokidar')
const util = require('util')
const exec = util.promisify(require('child_process').exec)

const initOPA = async () => {
  console.log('start opa')
  exec("ps aux | grep -i opa | awk '{print $2}' | xargs  kill -9", () => {
    exec(
      `nohup ${path.resolve(__dirname, '../../opa')} run --server --log-level debug ${path.resolve(__dirname, '../../config/policies/AUTHZ/*')} &`,
      { 
        maxBuffer: 1024 * 1024
       },
      (err, stdout, stderr) => {
        console.log('executed')
        if (err) {
          console.log(err)
          // node couldn't execute the command
          return
        }
        // the *entire* stdout and stderr (buffered)
        console.log(`stdout: ${stdout}`)
        console.log(`stderr: ${stderr}`)
      }
    )
  })
}

//Restart OPA server when something changes on policies folder

const watchPolicyChanges = () => {
  chokidar
    .watch(path.resolve(__dirname, `../../config/policies/AUTHZ`))
    .on('all', async (event, path) => {
      console.log('chnaged')
      initOPA()
    })
}

module.exports = {
  initOPA: initOPA,
  watchPolicyChanges: watchPolicyChanges
}
