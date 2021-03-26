const express = require('express')
const fs = require('fs')
const path = require('path')
const yaml = require('js-yaml')
const router = express.Router()

router.get('/health', (req, res) => {
  res.send('OK')
})

router.post('/create-policy', async (req, res) => {
  let policy = req.body
  const rules = policy.rules
  policy.rules = `${policy.name.split(' ').join('-')}.${
    policy.type === 'AUTHZ' ? 'rego' : 'json'
  }`
  if (policy.type === 'AUTHZ') {
    policy.packageName = rules.split('\n')[0].replace('package', '').trim()
  }
  const virtualServiceYaml = fs.readFileSync(
    path.resolve(__dirname, '/app/proximity/config/proximity-dp.yaml'),
    'utf-8'
  )
  const virtualService = yaml.load(virtualServiceYaml)
  const policyRevisions = virtualService.PolicyRevisions || []

  const foundPolicyIndex = policyRevisions.findIndex(
    (policyRevision) => policyRevision.id === policy.id
  )
  if (foundPolicyIndex > -1) {
    policyRevisions[foundPolicyIndex] = policy
  } else {
    policyRevisions.push(policy)
  }
  try {
    const updatedVirtualServiceJson = {
      ...virtualService,
      PolicyRevisions: policyRevisions
    }
    const updatedVirtualServiceYaml = yaml.dump(updatedVirtualServiceJson)
    fs.writeFileSync(
      path.resolve(__dirname, '/app/proximity/config/proximity-dp.yaml'),
      updatedVirtualServiceYaml,
      {
        encoding: 'utf-8'
      }
    )
    fs.writeFileSync(
      path.resolve(
        __dirname,
        `/app/proximity/config/policies/${policy.type}/${policy.rules}`
      ),
      rules,
      {
        encoding: 'utf-8'
      }
    )
    res.send('OK')
  } catch (error) {
    console.log(error.message)
  }
})

module.exports = router
