const { addClassToElement, setInnerHtmlWhenElementFound } = require('../data/utils/dom')
const getCardinalWindDirection = require('./utils/getCardinalWindDirection')

function addWindSpeed(weatherElement, speed, noAnimations) {
    document.getElementById('wind-speed').innerHTML = speed
    if (noAnimations) return

    // TODO: styles-- add sideways falling objects if windSpeed > 30 (extreme)?
    if (speed > 20) {
        addClassToElement(weatherElement, 'wind-high')
    } else if (speed > 10) {
        addClassToElement(weatherElement, 'wind-med')
    } else if (speed > 0) {
        addClassToElement(weatherElement, 'wind-low')
    }
}

function addWindDirection(weatherElement, windDegrees, noAnimations) {
    const direction = getCardinalWindDirection(windDegrees)
    setInnerHtmlWhenElementFound('wind-direction', direction)
    if (noAnimations) return

    if (direction && direction.indexOf('W') > -1) {
        addClassToElement(weatherElement, 'wind-west')
    } else {
        addClassToElement(weatherElement, 'wind-east')
    }
}

// TODO: handle mi/hr vs km/hr, but first figure out why OWM seems to return larger wind values on imperial?
//       mi/hr should be a smaller number than km/hr, so something seems off with the API response
function addWindToDOM(weatherElement, wind, isDataOnly) {
    if (!wind.speed && wind.speed !== 0) {
        setInnerHtmlWhenElementFound('wind', '')
        return
    }

    const noWind = wind.speed == 0
    addWindSpeed(weatherElement, wind.speed, noWind || isDataOnly)
    addWindDirection(weatherElement, wind.deg, noWind || isDataOnly)
    require('./styles/wind.scss')
}

module.exports = addWindToDOM
