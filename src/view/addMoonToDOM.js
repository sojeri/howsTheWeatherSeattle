const addClass = require('./utils/addClass')
const reportModuleLoaded = require('./utils/reportModuleLoaded')
const { isMoonVisible, getPhase } = require('../data/moon')

function addMoonToDOM(moonBlob) {
    const moonElement = document.getElementById('moon')
    const { shapeClass, lightStartClass } = getPhase(moonBlob.moon_phase, moonBlob.moon_illumination)
    addClass(moonElement, shapeClass)
    if (lightStartClass) addClass(moonElement, lightStartClass)

    if (isMoonVisible(moonBlob.moonrise, moonBlob.moonset)) {
        addClass(moonElement, 'visible')
    }

    reportModuleLoaded('moon', moonBlob)
}

module.exports = addMoonToDOM
