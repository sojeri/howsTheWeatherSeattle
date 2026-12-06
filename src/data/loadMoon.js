const { addSunMoonStarsToDOM } = require('../view/addSunMoonStarsToDOM')
const { MOON_ENDPOINT, FALLBACK_MOON, getMoonUrl } = require('./weatherAPIs')
const fetchJsonResource = require('./fetchJsonResource')
const logError = require('./utils/logError')

let moonUri = MOON_ENDPOINT

function loadMoon() {
    if (window.custom_location) {
        if (window.location_saved) {
            moonUri = getMoonUrl(window.latitude, window.longitude)
            actuallyLoadMoon()
        } else {
            setTimeout(loadMoon, 100)
        }
    } else {
        actuallyLoadMoon()
    }
}

function actuallyLoadMoon() {
    fetchJsonResource(
        moonUri,
        addSunMoonStarsToDOM,
        () => {
            logError('Failed to retrieve moon data. Using fallback blob which does not reflect current state.')
            addSunMoonStarsToDOM(FALLBACK_MOON)
        },
        blob => blob !== undefined
    )
}

module.exports = loadMoon
