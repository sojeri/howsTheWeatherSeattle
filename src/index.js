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

function toggleForecast() {
    const forecast = document.getElementById('forecast')
    if (forecast === null) return

    if (forecast.classList.contains(HIDDEN_CLASS_NAME)) {
        forecast.classList.remove(HIDDEN_CLASS_NAME)
    } else {
        forecast.classList.add(HIDDEN_CLASS_NAME)
    }
}

window.toggleForecast = toggleForecast
