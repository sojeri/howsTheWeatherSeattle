const getCustomParams = require('../../data/getCustomParams')
const domUtils = require('../../data/utils/dom')
const populateMoreInfo = require('./populateMoreInfo')

const moduleLoadTime = Date.now()
const minLoadTimeInMs = 500
// TODO: support max load time ms?

function removeLoadingPanel() {
    const next = () => {
        domUtils.addClassWhenElementFound('loading', 'loaded')
    }
    const msSinceModuleLoad = Date.now() - moduleLoadTime
    if (msSinceModuleLoad >= minLoadTimeInMs) {
        next()
    } else {
        setTimeout(next, minLoadTimeInMs - msSinceModuleLoad)
    }
}

function reportLoadingStatus(loadedModuleNames, pendingModuleNames) {
    const loadedModulesStatus = `Loaded: ${loadedModuleNames.join(', ')}`
    const pendingModulesStatus = `Pending: ${pendingModuleNames.join(', ')}`
    let locationStatusSting = 'Loading data for: '
    const params = getCustomParams()
    if (window.custom_location && params !== undefined) {
        if (params.latitude && params.longitude) {
            locationStatusSting += `latitude: ${params.latitude}, longtitude ${params.longitude}`
        } else {
            locationStatusSting += `${params.zip}, ${params.country}`
        }
    } else {
        locationStatusSting += 'default location'
    }

    domUtils.setInnerTextWhenElementFound('loaded-modules', loadedModulesStatus)
    domUtils.setInnerTextWhenElementFound('pending-modules', pendingModulesStatus)
    domUtils.setInnerTextWhenElementFound('location-status', locationStatusSting)
}

let loadedModules = { weather: false, moon: false }
const moduleData = {}

const REQUIRED_MODULES = [
    'weather',
    'sunlight',
    'moon',
    'aqi',
    'uv',
    // 'infinite-loading',
]

function reportModuleLoaded(moduleName, blob, errors) {
    loadedModules[moduleName] = true
    moduleData[moduleName] = blob
    moduleData[moduleName].localErrors = errors

    let fullyLoaded = true
    const loadedModuleNames = []
    const pendingModuleNames = []
    REQUIRED_MODULES.forEach(module => {
        fullyLoaded = fullyLoaded && loadedModules[module]
        if (loadedModules[module]) {
            loadedModuleNames.push(module)
        } else {
            pendingModuleNames.push(module)
        }
    })

    if (!fullyLoaded) return reportLoadingStatus(loadedModuleNames, pendingModuleNames)

    populateMoreInfo(moduleData)
    removeLoadingPanel()
}

module.exports = reportModuleLoaded
