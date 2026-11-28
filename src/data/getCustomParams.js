const windowModule = require('./utils/getWindowLocation')

const sanitizeNum = (numStr, nullValue) => {
    const num = Number(numStr)
    if (`${num}` === numStr) return num
    return nullValue
}

const sanitizeUnit = (unitStr, nullValue) => {
    if (unitStr === 'metric' || unitStr === 'imperial') return unitStr
    return nullValue
}

function getParam(params, field, { altField, sanitizeCb, nullValue = null }) {
    let value = params.get(field)
    if (value === null && altField !== undefined) value = params.get(altField)

    if (typeof sanitizeCb === 'function') return sanitizeCb(value, nullValue)
    if (value == null) return nullValue
    return value
}

function getCustomParams() {
    const urlParams = new URLSearchParams(windowModule.getWindowLocation().search)
    if (urlParams) {
        const zip = getParam(urlParams, 'zip', { nullValue: '98108' })
        const country = getParam(urlParams, 'country', { nullValue: 'us' })
        const latitude = getParam(urlParams, 'latitude', { altField: 'lat', sanitizeCb: sanitizeNum })
        const longitude = getParam(urlParams, 'longitude', { altField: 'long', sanitizeCb: sanitizeNum })
        const units = getParam(urlParams, 'units', { sanitizeCb: sanitizeUnit, nullValue: 'imperial' })

        return { zip, units, country, latitude, longitude }
    }
}

module.exports = getCustomParams
