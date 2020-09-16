var fs = require('fs');

console.log('start')
const MXR_ORG_ID = '123'
const VIRTUAL_SERVICE_ID = '5f609d1d8db082799dd78ba7'
const VIRUTAL_SERVICE_AUTH_KEY = '5516b5186286052800dd6b81dcf4f7b05ea972068d72dd12d2ed86b0919ee551'

console.log(VIRTUAL_SERVICE_ID)
const {virtualService} = require('./test.data')

function authenticate() {
  console.log(VIRTUAL_SERVICE_ID)
  return 1
}



function pullConfig() {
  return virtualService
}


function pullPolicies() {
  console.log('pullPolicies')
}

authenticate()
pullConfig()

console.log(virtualService)
// fs.appendFile('/app/dp/policies/policy3.rego', virtualService.policies[0].rules, function (err) {
//   if (err) return console.log(err);
//   console.log('Policy Created !');
// });

async function write() {
  await fs.writeFile('/app/dp/policies/policy3.rego', `package mxr.sample\nimport input\n\nallow {input.flow == "REQUEST3"}`, function (err) {
    if (err) return console.log(err);
    console.log('Policy Created !');
  });
}


write().then(
  ()=> {
    console.log('heloo')
  }
)
//save the policies in the file
//start opa
//push policies to opa



// const { exec } = require('child_process');
// exec('/app/dp/opa run --server --log-level debug /app/dp/policies/*', (err, stdout, stderr) => {
//   if (err) {
//     // node couldn't execute the command
//     return;
//   }

//   // the *entire* stdout and stderr (buffered)
//   console.log(`stdout: ${stdout}`);
//   console.log(`stderr: ${stderr}`);
// });