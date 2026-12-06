const domUtils = require('../data/utils/dom')
const addCloudsToDOM = require('./addCloudsToDOM')
const addRainToDOM = require('./addRainToDOM')
const addWeatherDataToDOM = require('./addWeatherDataToDOM')
const addWindToDOM = require('./addWindToDOM')
const getWeatherClassName = require('./utils/getWeatherClassName')
const isGreatWheelOpen = require('./utils/isGreatWheelOpen')
const weather = require('./utils/weatherTypes')
const reportModuleLoaded = require('./utils/reportModuleLoaded')

function addWeatherToDOM(blob, errorInfo) {
    const weatherElement = domUtils.getElement('weather')
    require('./styles/sun-and-moon.scss')

    if (isGreatWheelOpen(blob.dt, blob.timezone)) {
        domUtils.addClassToElement(weatherElement, 'greatWheelOpen')
    }

    const { baseWeatherType, weatherModifier } = getWeatherClassName(blob.weather[0].id)

    domUtils.addClassToElement(weatherElement, baseWeatherType)

    let isWindSupported = false
    if (weather.isCloudy(baseWeatherType)) {
        addCloudsToDOM(weatherElement, baseWeatherType, weatherModifier)
        isWindSupported = true // wind animation is currently only supported for cloud-like weathers
    }

    addWindToDOM(weatherElement, blob.wind, !isWindSupported)

    if (weather.isRainy(baseWeatherType)) {
        addRainToDOM(weatherElement, baseWeatherType, weatherModifier)
    }

    addWeatherDataToDOM(blob.main)

    updateWindowStatus(blob)
    reportModuleLoaded('weather', blob, errorInfo)
}

/**
 * extra handling to ensure module load prerequities are handled.
 *
 * most APIs require latitude/longtitude values to fetch data.
 *
 * if the weather location is based on a zip+country combo,
 * then this weather API becomes the source of lat/long.
 */
function updateWindowStatus(blob) {
    if (window.custom_location) {
        window.latitude = blob.coord.lat
        window.longitude = blob.coord.lon
        window.location_saved = true
    }
}

module.exports = addWeatherToDOM
