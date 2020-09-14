const MXR_ORG_ID = '123'
const VIRTUAL_SERVICE_ID = '123'
const VIRUTAL_SERVICE_AUTH_KEY = '456'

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