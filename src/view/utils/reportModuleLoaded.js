const addClass = require('./addClass')

const moduleLoadTime = Date.now()
const minLoadTimeInMs = 500
// TODO: support max load time ms?

function removeLoadingPanel() {
    let next = () => {
        addClass(document.getElementById('loading'), 'loaded')
    }
    let msSinceModuleLoad = Date.now() - moduleLoadTime
    if (msSinceModuleLoad >= minLoadTimeInMs) {
        next()
    } else {
        setTimeout(next, minLoadTimeInMs - msSinceModuleLoad)
    }
}

let loadedModules = { weather: false, moon: false }

const REQUIRED_MODULES = [
    'weather',
    'moon',
    'aqi',
    'uv',
]

function reportModuleLoaded(moduleName) {
    loadedModules[moduleName] = true

    let fullyLoaded = true
    REQUIRED_MODULES.forEach(module => {
        fullyLoaded = fullyLoaded && loadedModules[module]
    })

    if (fullyLoaded) removeLoadingPanel()
}

module.exports = reportModuleLoaded
