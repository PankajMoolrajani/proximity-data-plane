const fs = require('fs')
const path = require('path')
const startExpress = require('./index')
const axios = require('./libs/axios/axios.lib')
const VIRTUAL_SERVICE_ID = process.env.VIRTUAL_SERVICE_ID
const VIRUTAL_SERVICE_AUTH_KEY = process.env.VIRUTAL_SERVICE_AUTH_KEY
const { isJson } = require('./libs/helper/helper.lib')


const pullConfig = async () => {

  //Pull Virtual Service
  const query = `
    query($vsId: String!, $vsAuthKey: String!) {
      virtualServiceByIdAndAuthKey(vsId: $vsId, vsAuthKey: $vsAuthKey) {
        id
        name
        displayName
        authKey
        currentRevisionId
        currentRevision {
          id
          name
          virtualServiceId
          virtualService {
            id
            name 
            displayName
            proximityUrl
            targetUrl
            policiesMetadata {
              id
              revisionId
              enforcementMode
            }
          }
        }
      }
    }
    `

  const variables = {
    vsId: VIRTUAL_SERVICE_ID,
    vsAuthKey: VIRUTAL_SERVICE_AUTH_KEY
  }
  const response = await axios.post('/proximity/protected', {
    query: query,
    variables: variables
  })
  const config = {}
  const virtualServiceByIdAndAuthKey =
    response.data.data.virtualServiceByIdAndAuthKey
  config.virtualService = virtualServiceByIdAndAuthKey
  const policiesMeta =
    virtualServiceByIdAndAuthKey.currentRevision.virtualService.policiesMetadata


  // //Pull VS Secrets 
  // const vsSecretQuery = `
  //   query($query: JSON) {
  //     vsSecretBySearch(query: $query, limit:${100}) {
  //       count
  //       data {
  //         id
  //         from
  //         tos
  //         secret
  //       }
  //     }
  //   }
  // `
  // const vsSecretVarialbles = {
  //   query: {
  //     $or: [
  //       { to: VIRTUAL_SERVICE_ID },
  //       { from: VIRTUAL_SERVICE_ID }
  //     ]
  //   }
  // }

  // const vsSecrets = await axios.post(null, {
  //   query: vsSecretQuery,
  //   variables: vsSecretVarialbles
  // })
  
  // if(vsSecrets && vsSecrets.data.data.vsSecretBySearch.data.length > 0)
  // fs.writeFileSync(
  //   path.resolve(__dirname, `./secrets.json`),
  //   JSON.stringify(vsSecrets.data.data.vsSecretBySearch.data)
  // )

  // Pull Policies
  const policies = []
  await Promise.all(
    policiesMeta.map(async (policyMeta) => {
      const query = `
        query($id: String!) {
          policyById(id: $id) {
            id
            name
            displayName
            currentRevisionId
            currentRevision {
              id
              name
              policyId
              policy {
                id
                name
                displayName
                type
                rules
              }
              tsCreate
            }
            revisionIds
            revisions {
              id
              name
              policyId
              policy {
                id
                name
                displayName
                type
                rules
              }
              tsCreate
            }
            tsCreate
            tsUpdate
          } 
        }
      `
      const variables = {
        id: policyMeta.id
      }
      const response = await axios.post('/proximity/protected', {
        query: query,
        variables: variables
      })
      const revisions = response.data.data.policyById.revisions
      const revision = revisions.find(
        (revision) => revision.id === policyMeta.revisionId
      )
      if(revision.policy.type === 'AUTHZ') {
        const packageName = revision.policy.rules
        .split('\n')[0]
        .replace('package', '')
        .trim()
        revision.enforcementMode = policyMeta.enforcementMode
        revision.packageName = packageName
      }
      
      policies.push(revision)
    })
  )
  config.policies = policies
  fs.writeFileSync(
    path.resolve(__dirname, `./config.json`),
    JSON.stringify(config)
  )
  return policies
}


const writePolicies = async () => {
  console.log('writePolicies')
  const policies = await pullConfig()
  if (policies && policies.length > 0) {
    await Promise.all(
      policies.map(async (policyRevision) => {
        const name = policyRevision.policy.name
          .split(' ')
          .map((str) => str.toLowerCase())
          .join('-') 
        const extension = isJson(policyRevision.policy.rules) ? 'json' : 'rego'
        const policyPath = `./policies/${policyRevision.policy.type}`
        const policyFile = `${name}.${extension}`
        if(!fs.existsSync('./policies')) {
          fs.mkdirSync('./policies')
        }
        if(!fs.existsSync(policyPath)) {
          fs.mkdirSync(policyPath)
        }
        fs.writeFileSync(
          path.resolve(__dirname, `${policyPath}/${policyFile}`),
          policyRevision.policy.rules
        )
      })
    )
  }
}


const startOPA = () => {
  console.log('start opa')
  const { exec } = require('child_process')
  exec(
    'nohup /app/opa run --server --log-level debug /app/policies/AUTHZ/* & ',
    {maxBuffer: 1024*1024},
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
}


const init = async () => {
  console.log('Init')
  await writePolicies()
  startOPA()
  startExpress()
}


init()
