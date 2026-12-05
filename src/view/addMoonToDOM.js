const { addClassToElement } = require('../data/utils/dom')
const reportModuleLoaded = require('./utils/reportModuleLoaded')
const { isMoonVisible, getPhase } = require('../data/moon')

function addMoonToDOM(moonBlob) {
    const moonElement = document.getElementById('moon')
    const { shapeClass, lightStartClass } = getPhase(moonBlob.moon_phase, moonBlob.moon_illumination)
    addClassToElement(moonElement, shapeClass)
    if (lightStartClass) addClassToElement(moonElement, lightStartClass)

    if (isMoonVisible(moonBlob.moonrise, moonBlob.moonset)) {
        addClassToElement(moonElement, 'visible')
    }

    reportModuleLoaded('moon', moonBlob)
}

module.exports = addMoonToDOM
