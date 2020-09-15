const MXR_ORG_ID = '123'
const VIRTUAL_SERVICE_ID = '5f609d1d8db082799dd78ba7'
const VIRUTAL_SERVICE_AUTH_KEY = '5516b5186286052800dd6b81dcf4f7b05ea972068d72dd12d2ed86b0919ee551'

console.log(VIRTUAL_SERVICE_ID)


function authenticate() {
  console.log(VIRTUAL_SERVICE_ID)
  return 1
}


function pullConfig() {
  console.log('pullConfig')
  return {name: 'api-1'}
}


authenticate()
pullConfig()