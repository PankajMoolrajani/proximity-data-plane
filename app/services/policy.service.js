const express = require('express')
const fs = require('fs')
const path = require('path')
const YAML = require('json-to-pretty-yaml')
const router = express.Router()

router.post('/create-policy', async (req, res) => {
  const policy = req.body
  const virtualService = fs.readFileSync(
    path.resolve(__dirname, '../config/proximity-dp.yaml'),
    'utf-8'
  )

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
      PolicyRevisions: {
        ...policyRevisions
      }
    }
    const updatedVirtualServiceYaml = YAML.stringify(updatedVirtualServiceJson)
    fs.writeFileSync(
      path.resolve(__dirname, '../config/proximity-dp.yaml'),
      updatedVirtualServiceYaml,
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
