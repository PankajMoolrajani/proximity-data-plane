const path = require('path')
const chokidar = require('chokidar')
const { exec } = require('child_process')

const initOPA = async () => {
  console.log('start opa')
  exec("ps aux | grep -i /app/opa | awk '{print $2}' | xargs  kill -9", () => {
    exec(
      `nohup /app/opa run --server --log-level debug /app/${process.env.POLICIES_DIR}/* &`,
      { maxBuffer: 1024 * 1024 },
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
    .watch(path.resolve(__dirname, `../../${process.env.POLICIES_DIR}`))
    .on('all', (event, path) => {
      console.log('chnaged')
      initOPA()
    })
}

module.exports = {
  initOPA: initOPA,
  watchPolicyChanges: watchPolicyChanges
}
