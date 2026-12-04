const windowModule = require('./utils/getWindowLocation')
const { santizeBool, sanitizeNum, sanitizeUnit } = require('./utils/sanitizers')

function getParam(params, field, { altField, sanitizeCb, nullValue = null }) {
    let value = params.get(field)
    if (value === null && altField !== undefined) value = params.get(altField)

    if (typeof sanitizeCb === 'function') return sanitizeCb(value, nullValue)
    if (value == null) return nullValue
    return value
}

/** pulls all supported params from the URL (browser window.location) */
function getCustomParams() {
    const urlParams = new URLSearchParams(windowModule.getWindowLocation().search)
    if (urlParams && urlParams.size > 0) {
        const zip = getParam(urlParams, 'zip', { nullValue: '98108' })
        const country = getParam(urlParams, 'country', { nullValue: 'us' })
        const latitude = getParam(urlParams, 'latitude', { altField: 'lat', sanitizeCb: sanitizeNum })
        const longitude = getParam(urlParams, 'longitude', { altField: 'long', sanitizeCb: sanitizeNum })
        const units = getParam(urlParams, 'units', { sanitizeCb: sanitizeUnit, nullValue: 'imperial' })
        const infoOpen = getParam(urlParams, 'info', { sanitizeCb: santizeBool, nullValue: false })
        const forecastOpen = getParam(urlParams, 'forecast', { sanitizeCb: santizeBool, nullValue: false })

        if (latitude !== null && longitude !== null) {
            return { latitude, longitude, units, infoOpen, forecastOpen }
        }

        if (zip === '98108' && country === 'us' && units === 'imperial') {
            return { latitude, longitude, units, infoOpen, forecastOpen }
        }

        return { latitude, longitude, units, infoOpen, forecastOpen, zip, units, country }
    }
}

module.exports = getCustomParams
