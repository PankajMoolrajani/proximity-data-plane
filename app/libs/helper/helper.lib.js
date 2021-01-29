const flattenObject = (obj, prefix = '') => {
  if (!(obj instanceof Object)) {
    return {}
  }
  return Object.keys(obj).reduce((acc, k) => {
    const pre = prefix.length ? prefix + '.' : ''
    if (typeof obj[k] === 'object' && !Array.isArray(obj[k]))
      Object.assign(acc, flattenObject(obj[k], pre + k))
    else acc[pre + k] = obj[k]
    return acc
  }, {})
}


const getRandomString = (length) => {
  var result = ''
  var characters = 'abcdefghijklmnopqrstuvwxyz'
  var charactersLength = characters.length
  for (var i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength))
  }
  return result
}

const generateReqData = (req, updateHeaders = null) => {
  return {
    app: req.app,
    baseUrl: req.baseUrl,
    body: req.body,
    cookies: req.cookies,
    fresh: req.fresh,
    headers: updateHeaders,
    hostname: req.hostname,
    ip: req.ip,
    ips: req.ips,
    originalUrl: req.originalUrl,
    params: req.params,
    path: req.path,
    protocol: req.protocol,
    query: req.query,
    route: req.route,
    secure: req.secure,
    signedCookies: req.signedCookies,
    stale: req.stale,
    subdomains: req.subdomains,
    xhr: req.xhr,
    method: req.method
  }
}


const getFormattedDigits = (num, length) => {
  const formattedDigit = num.toLocaleString('en-US', {
    minimumIntegerDigits: length,
    useGrouping: false
  })
  return formattedDigit
}


const isJson = (str) => {
  try {
    JSON.parse(str)
  } catch (e) {
    return false
  }
  return true
}


module.exports = {
  flattenObject: flattenObject,
  getRandomString: getRandomString,
  getFormattedDigits: getFormattedDigits,
  isJson: isJson,
  generateReqData: generateReqData
}