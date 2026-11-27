const addClass = require('./utils/addClass')
const reportModuleLoaded = require('./utils/reportModuleLoaded')

function isMoonVisible(moonriseStr, moonsetStr) {
    const now = Date.now()
    const rise = Date.parse(moonriseStr)
    const set = Date.parse(moonsetStr)

    // eg, set 10am, now 11am, rise 5pm
    if (rise > set) {
        const isMoonSet = set < now && now < rise
        return !isMoonSet
    }

    // eg rise 10am, now 11am, set 5pm
    const isMoonUp = rise < now && now < set
    return isMoonUp
}

const phases = {
    new: { shapeClass: 'new' },
    waxingCrescent: { shapeClass: 'crescent', lightStartClass: 'right' },
    firstQuarter: { shapeClass: 'half', lightStartClass: 'right' },
    waxingGibbous: { shapeClass: 'gibbous', lightStartClass: 'right' },
    full: { shapeClass: 'full' },
    waningGibbous: { shapeClass: 'gibbous', lightStartClass: 'left' },
    thirdQuarter: { shapeClass: 'half', lightStartClass: 'left' },
    waningCrescent: { shapeClass: 'crescent', lightStartClass: 'left' },
}

function getPhase(phase, illumination) {
    switch (phase) {
        case 'Waxing Crescent':
            return illumination < 0.1 ? phases.new : phases.waxingCrescent
        case 'First Quarter':
            return illumination < 0.35 ? phases.waxingCrescent : phases.firstQuarter
        case 'Waxing Gibbous':
            return illumination < 0.6 ? phases.firstQuarter : phases.waxingGibbous
        case 'Full Moon':
            return illumination < 0.85 ? phases.waxingGibbous : phases.full
        case 'Waning Gibbous':
            return illumination > 0.9 ? phases.full : phases.waningGibbous
        case 'Third Quarter':
            return illumination > 0.65 ? phases.waningGibbous : phases.thirdQuarter
        case 'Waning Crescent':
            return illumination > 0.4 ? phases.thirdQuarter : phases.waningCrescent
        case 'New Moon':
            return illumination > 0.15 ? phases.waningCrescent : phases.new
        default:
            throw new Error('unrecognized moon phase')
    }
}

function addMoonToDOM(moonBlob) {
    const moonElement = document.getElementById('moon')
    const {
        shapeClass,
        lightStartClass,
    } = getPhase(moonBlob.moon_phase, moonBlob.moon_illumination)
    addClass(moonElement, shapeClass)
    if (lightStartClass) addClass(moonElement, lightStartClass)
        
    if (isMoonVisible(moonBlob.moonrise, moonBlob.moonset)) {
        addClass(moonElement, 'visible')
    }

    reportModuleLoaded('moon')
}

module.exports = addMoonToDOM