const getCustomParams = require('../../data/getCustomParams')
const addClass = require('./addClass')
const populateMoreInfo = require('./populateMoreInfo')

const moduleLoadTime = Date.now()
const minLoadTimeInMs = 500
// TODO: support max load time ms?

function removeLoadingPanel() {
    const next = () => {
        addClass(document.getElementById('loading'), 'loaded')
    }
    const msSinceModuleLoad = Date.now() - moduleLoadTime
    if (msSinceModuleLoad >= minLoadTimeInMs) {
        next()
    } else {
        setTimeout(next, minLoadTimeInMs - msSinceModuleLoad)
    }
}

let loadedModules = { weather: false, moon: false }
const moduleData = {}

const REQUIRED_MODULES = [
    'weather', 'moon', 'aqi', 'uv',
    // 'infinite-loading',
]

function reportModuleLoaded(moduleName, blob, errors) {
    const loadedStatus = document.getElementById('loaded-modules')
    const pendingStatus = document.getElementById('pending-modules')
    const locationStatus = document.getElementById('location-status')
    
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
    
    if (fullyLoaded) {
        populateMoreInfo(moduleData)
        removeLoadingPanel()
        return
    }
    
    loadedStatus.innerText = `Loaded: ${ loadedModuleNames.join(', ') }`
    pendingStatus.innerText = `Pending: ${ pendingModuleNames.join(', ') }`
    let locationStatusSting = 'Loading data for: '
    const params = getCustomParams()
    if (window.custom_location && params !== undefined) {
        if (params.latitude && params.longitude) {
            locationStatusSting += `latitude: ${ params.latitude }, longtitude ${ params.longitude }`
        } else {
            locationStatusSting += `${ params.zip }, ${params.country }`
        }
    } else {
        locationStatusSting += 'default location'
    }
    locationStatus.innerText = locationStatusSting;
}

module.exports = reportModuleLoaded
