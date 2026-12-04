require('./view/styles/index.scss')

const loadWeather = require('./data/loadWeather')
const loadMoon = require('./data/loadMoon')
const loadAqi = require('./data/loadAqi')
const loadUvIndex = require('./data/loadUvIndex')
const addAboutToDOM = require('./view/addAboutToDOM')

loadWeather()
loadMoon()
loadAqi()
loadUvIndex()
addAboutToDOM()

const HIDDEN_CLASS_NAME = 'display-none'
function toggle(viewName) {
    if (typeof viewName !== 'string') return

    const element = document.getElementById(viewName)
    if (element === null) return

    if (element.classList.contains(HIDDEN_CLASS_NAME)) {
        element.classList.remove(HIDDEN_CLASS_NAME)
    } else {
        element.classList.add(HIDDEN_CLASS_NAME)
    }
}

window.toggle = toggle
