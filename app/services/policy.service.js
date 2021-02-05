const express = require('express')
const fs = require('fs')
const path = require('path')
const router = express.Router()

router.post('/create-policy', async (req, res) => {
  const rules = req.body.rules
  const policyName = req.body.policyName.split(' ').join('-').toLowerCase()
  const policyType = req.body.policyType
  const finalPolicyName = `${policyType}-${policyName}.rego`
  try {
    const policyFile = fs.writeFileSync(
      path.resolve(
        __dirname,
        `./../${process.env.POLICIES_DIR}/${finalPolicyName}`
      ),
      rules,
      {
        encoding: 'utf-8'
      }
    )
    res.send(
      JSON.stringify({
        createdPolicy: finalPolicyName
      })
    )
  } catch (error) {}
})

module.exports = router
