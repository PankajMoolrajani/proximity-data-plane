const express = require('express')
const fs = require('fs')
const path = require('path')
const router = express.Router()

router.post('/create-policy', async (req, res) => {
  const policy = req.body
  const existingPoliciesJson = fs.readFileSync(
    path.resolve(__dirname, '../config/policy.config.json'),
    {
      encoding: 'utf-8'
    }
  )
  const existingPolicies = existingPoliciesJson
    ? JSON.parse(existingPoliciesJson)
    : []
  const foundPolicyIndex = existingPolicies.findIndex(
    (existingPolicy) => existingPolicy.id === policy.id
  )
  if (foundPolicyIndex > - 1) {
    existingPolicies[foundPolicyIndex] = policy
  } else {
    existingPolicies.push(policy)
  }
  try {
    const updatedPolicyConfig = fs.writeFileSync(
      path.resolve(__dirname, '../config/policy.config.json'),
      JSON.stringify(existingPolicies),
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
