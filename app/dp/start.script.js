const fs = require('fs')
const path = require('path')
const axios = require('../lib/axios/axios')
const VIRTUAL_SERVICE_ID = '5f60e3b96f20b71d414fb112'
const VIRUTAL_SERVICE_AUTH_KEY = 'b4bab7f48bf781e8e540babebdf273cb15184a11ecb7af7a19d4c345e7707ea6'
const startExpress = require('../index')

const pullConfig = async () => {
  const query = `
  query($vsId:String!, $vsAuthKey:String!) {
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
    'proximity/protected',
    {
      query: query,
      variables: variables
    }
  )
  return response.data.data.virtualServiceByIdAndAuthKey
}


const writePolicies = async () => { 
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

//save the policies in the file
//start opa
//push policies to opa


const startOPA = () => {
  const { exec } = require('child_process')
  console.log('Starting OPA')
  exec('nohup /app/dp/start.sh & ', (err, stdout, stderr) => {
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