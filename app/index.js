const express = require('express')
const axios = require('axios')
const app = express()
 
app.use('/', async (req, res, next) => { 
  const request = req.query
  console.log(req.url)
  try {
    const response = await axios.post(
      'http://localhost:8181/v1/data/proximity',
      { input: {path: req.url} }
    )
    if(response.data.result.allow) {
      next()
    } else {
      res.sendStatus(401)
    }
  } catch (error) {
    console.log(error)
    res.sendStatus(500)
  } 
})


app.get('/get/invoices', async (req,res) => {
  //Policy Passed, Fetch Invoice logic go here
  const invoice = {
    "DueDate": "2013-02-15",
    "Balance": 1990.19,
    "DocNumber": "SAMP001",
    "Status": "Payable",
    "Line": [
      {
        "Description": "Sample Expense",
        "Amount": 500,
        "DetailType": "ExpenseDetail",
        "ExpenseDetail": {
          "Customer": {
            "value": "ABC123",
            "name": "Sample Customer"
          },
          "Ref": {
            "value": "DEF234",
            "name": "Sample Construction"
          },
          "Account": {
            "value": "EFG345",
            "name": "Fuel"
          },
          "LineStatus": "Billable"
        }
      }
    ],
    "Vendor": {
      "value": "GHI456",
      "name": "Sample Bank"
    },
    "APRef": {
      "value": "HIJ567",
      "name": "Accounts Payable"
    },
    "TotalAmt": 1990.19
  }
  res.send(JSON.stringify(invoice))
})

const startExpress = () => {
  app.listen(8182, () => console.log('Listening on port 8182'))
}


module.exports = startExpress



// get the request
// policy check
// pass to actual service