const getMoonPhase = require('./utils/getMoonPhase')
const { isNowInRange, isObjectVisible } = require('./utils/isNowInRange')
const { addClassWhenElementFound, addClassToElement } = require('../data/utils/dom')
const reportModuleLoaded = require('./utils/reportModuleLoaded')

function checkIfBlueHour({ morning, evening } = {}) {
    return isNowInRange(morning.begin, morning.end) || isNowInRange(evening.begin, evening.end)
}

function handleNightConditions(blob, isGoldenHour) {
    require('./styles/night.scss')

    const isBlueHour = checkIfBlueHour(blob.blue_hour)
    if (isBlueHour || isGoldenHour) addClassWhenElementFound('weather', 'blue-hour')

    const isSunAboveHorizon = isObjectVisible(blob.sunrise, blob.sunset)
    const isNight = !isSunAboveHorizon
    if (isNight) addClassWhenElementFound('weather', 'night')

    return { isNight, isBlueHour }
}

function handleGoldenHour(blob) {
    const { morning, evening } = blob.golden_hour
    const isSunrise = isNowInRange(morning.begin, morning.end)
    const isSunset = isNowInRange(evening.begin, evening.end)
    const isGoldenHour = isSunrise || isSunset

    if (isGoldenHour && isSunrise) {
        addClassWhenElementFound('weather', 'sunrise')
    }

    if (isGoldenHour && isSunset) {
        addClassWhenElementFound('weather', 'sunset')
    }

    return { isGoldenHour, isSunrise, isSunset }
}

function handleMoonlight(blob) {
    const moonElement = document.getElementById('moon')
    const { shapeClass, lightStartClass } = getMoonPhase(blob.moon_phase, blob.moon_illumination)
    addClassToElement(moonElement, shapeClass)
    if (lightStartClass) addClassToElement(moonElement, lightStartClass)

    if (isObjectVisible(blob.moonrise, blob.moonset)) {
        addClassToElement(moonElement, 'visible')
    }

    reportModuleLoaded('moon', blob)
}

function addSunMoonStarsToDOM(blob) {
    handleMoonlight(blob)

    const { isGoldenHour } = handleGoldenHour(blob)
    const { isNight, isBlueHour } = handleNightConditions(blob, isGoldenHour)
    blob.localData = { isBlueHour, isGoldenHour }
    updateWindowStatus(isNight)
    reportModuleLoaded('sunlight', blob)
}

/**
 * extra handling to ensure module load prerequities are handled.
 *
 * the UV index free API limit is fairly low,
 * so it shouldn't be fetched unnecessarily at night.
 *
 * sun/moon/stars has to load first and calculate night.
 */
function updateWindowStatus(isNight) {
    window.initial_load_complete = true
    window.is_uv_required = !isNight
}

module.exports = {
    addSunMoonStarsToDOM,
}
