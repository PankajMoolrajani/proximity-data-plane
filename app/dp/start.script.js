const fs = require('fs')
const path = require('path')

const startExpress = require('../index')
const axios = require('../libs/axios/axios.lib')
const VIRTUAL_SERVICE_ID = process.env.VIRTUAL_SERVICE_ID
const VIRUTAL_SERVICE_AUTH_KEY = process.env.VIRUTAL_SERVICE_AUTH_KEY

const pullConfig = async () => {
  const query = `
  query($vsId: String!, $vsAuthKey: String!) {
    virtualServiceByIdAndAuthKey(vsId: $vsId, vsAuthKey: $vsAuthKey) {
       id
       name
       slug
       serviceUrl
       serviceSecret
       policyIds
       policies {
         id
         type
         name
         config
       } 
     }
   }
  `

  const variables = {
    "vsId": VIRTUAL_SERVICE_ID,
    "vsAuthKey": VIRUTAL_SERVICE_AUTH_KEY
  }
  const response = await axios.post(
    null,
    {
      query: query,
      variables: variables
    }
  )
  return response.data.data.virtualServiceByIdAndAuthKey
}


const writePolicies = async () => { 
  console.log('writePolicies')
  const data = await pullConfig()
  const policies = data.policies
  if(policies && policies.length>0) {
    await Promise.all((policies.map(async (policy) => {
      console.log(policy.name)
      const name = policy.name.split(' ').map(str => str.toLowerCase()).join('-')
      fs.writeFileSync(path.resolve(__dirname, `./policies/${name}.rego`), policy.config, 'utf-8')
    })))
  }
}

const startOPA = () => {
  console.log('start opa')
  const { exec } = require('child_process')
  // exec('nohup /app/dp/start.sh & ', (err, stdout, stderr) => {
  exec('nohup /app/dp/opa run --server --log-level debug /app/dp/policies/* & ', (err, stdout, stderr) => {
    console.log('executed')
    if (err) {
      console.log(err)
      // node couldn't execute the command
      return;
    }

    // the *entire* stdout and stderr (buffered)
    console.log(`stdout: ${stdout}`);
    console.log(`stderr: ${stderr}`);
  });
}

const init = async () => {
  console.log('Init')
  await writePolicies()
  startOPA()
  startExpress()
}

init()