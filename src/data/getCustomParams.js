const sanitizeNum = numStr => Number(numStr)
const doNothing = val => val

function getParam(params, field, { altField, sanitizeCb = doNothing, nullValue = null }) {
    let value = params.get(field)
    if (value === null && altField !== undefined) value = params.get(altField)

    if (typeof sanitizeCb === 'function') return sanitizeCb(value)
    if (value === null) return nullValue
    return value
}

function getCustomParams() {
    const urlParams = new URLSearchParams(window.location.search)
    if (urlParams) {
        const zip = getParam(urlParams, 'zip', { nullValue: '98108' })
        const country = getParam(urlParams, 'country', { nullValue: 'us' })
        const latitude = getParam(urlParams, 'latitude', { altField: 'lat', sanitizeCb: sanitizeNum })
        const longitude = getParam(urlParams, 'longitude', { altField: 'long', sanitizeCb: sanitizeNum })

        let units = urlParams.get('units')
        units = units !== null && units === 'metric' ? 'metric' : 'imperial'

        return { zip, units, country, latitude, longitude }
    }
}

module.exports = getCustomParams
