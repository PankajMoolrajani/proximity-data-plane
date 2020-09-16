exports.virtualService =  {
  id: '5f609d1d8db082799dd78ba7',
  name: '123',
  serviceUri: 'https://api.monoxor.com',
  policies: [
  {
    id: '123',
    name: 'opa-global',
    rules: `package mxr.sample\nimport input\n\nallow {input.flow == "REQUEST3"}`
  }
  ]
}