const fs = require('fs')
const path = require('path')
const chokidar = require('chokidar')
const yaml = require('js-yaml')
const { exec } = require('child_process')
const policyDir = process.env.POLICIES_DIR
const { isJson } = require('../helper/helper.lib')

const createPolicies = async () => {
  const virtualService = yaml.load(
    fs.readFileSync(
      path.resolve(__dirname, '../../config/proximity-dp.yaml'),
      'utf-8'
    )
  )
  console.log(virtualService.proximityUrl)
  // if (policies && policies.length > 0) {
  //   try {
  //     await Promise.all(
  //       policies.map(async (policy) => {
  //         const name = policy.name
  //           .split(' ')
  //           .map((str) => str.toLowerCase())
  //           .join('-')
  //         const extension = isJson(policy.rules) ? 'json' : 'rego'
  //         const policyPath = `../../${policyDir}/${policy.type}`
  //         const policyFile = `${name}.${extension}`
  //         if (!fs.existsSync(path.resolve(__dirname, `../../${policyDir}`))) {
  //           fs.mkdirSync(path.resolve(__dirname, `../../${policyDir}`))
  //         }
  //         if (!fs.existsSync(path.resolve(__dirname, policyPath))) {
  //           fs.mkdirSync(path.resolve(__dirname, policyPath))
  //         }
  //         fs.writeFileSync(
  //           path.resolve(__dirname, `${policyPath}/${policyFile}`),
  //           policy.rules
  //         )
  //       })
  //     )
  //   } catch (error) {
  //     console.log(error)
  //   }
  // }
}

const initOPA = async () => {
  // await createPolicies()
  console.log('start opa')
  exec("ps aux | grep -i /app/opa | awk '{print $2}' | xargs  kill -9", () => {
    exec(
      `nohup /app/opa run --server --log-level debug /app/config/${policyDir}/AUTHZ/* &`,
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
    .watch(path.resolve(__dirname, `../../config/proximity-dp.yaml`))
    .on('all', async (event, path) => {
      console.log('chnaged')
      initOPA()
    })
}
createPolicies()
module.exports = {
  initOPA: initOPA,
  watchPolicyChanges: watchPolicyChanges
}
