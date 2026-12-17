(function(){function r(e,n,t){function o(i,f){if(!n[i]){if(!e[i]){var c="function"==typeof require&&require;if(!f&&c)return c(i,!0);if(u)return u(i,!0);var a=new Error("Cannot find module '"+i+"'");throw a.code="MODULE_NOT_FOUND",a}var p=n[i]={exports:{}};e[i][0].call(p.exports,function(r){var n=e[i][1][r];return o(n||r)},p,p.exports,r,e,n,t)}return n[i].exports}for(var u="function"==typeof require&&require,i=0;i<t.length;i++)o(t[i]);return o}return r})()({1:[function(require,module,exports){
'use strict'
/*eslint-env browser */

module.exports = {
  /**
   * Create a <style>...</style> tag and add it to the document head
   * @param {string} cssText
   * @param {object?} options
   * @return {Element}
   */
  createStyle: function (cssText, options) {
    var container = document.head || document.getElementsByTagName('head')[0]
    var style = document.createElement('style')
    options = options || {}
    style.type = 'text/css'
    if (options.href) {
      style.setAttribute('data-href', options.href)
    }
    if (style.sheet) { // for jsdom and IE9+
      style.innerHTML = cssText
      style.sheet.cssText = cssText
    }
    else if (style.styleSheet) { // for IE8 and below
      style.styleSheet.cssText = cssText
    }
    else { // for Chrome, Firefox, and Safari
      style.appendChild(document.createTextNode(cssText))
    }
    if (options.prepend) {
      container.insertBefore(style, container.childNodes[0]);
    } else {
      container.appendChild(style);
    }
    return style
  }
}

},{}],2:[function(require,module,exports){
const logError = require('./utils/logError')
const { subscribe, unsubscribe, getRandomIdentifier } = require('./utils/localStorage')

function fetchJsonResource(URI, successCallback, failureCallback, isHealthyResponseCallback, headers) {
    let startTime = Date.now()
    let requestOptions
    if (headers) requestOptions = { headers }
    fetch(URI, requestOptions)
        .then(res => handleResponse(res))
        .then(blob => checkResponseBody(blob, isHealthyResponseCallback, successCallback, failureCallback, startTime))
        .catch(err => handleFailure(err, failureCallback))
}

function handleResponse(apiResponse) {
    if (!apiResponse.ok) throw new Error(`Unhealthy response returned by API. Response code: ${apiResponse.status}.`)
    // uncomment next line to play with hard-coded weather n_n
    // throw new Error('temp intentional failure')
    return apiResponse.json()
}

function checkResponseBody(apiResponseBlob, isHealthyApiResponseCallback, successCallback, failureCallback, startTime) {
    const next = () => {
        return isHealthyApiResponseCallback(apiResponseBlob)
            ? successCallback(apiResponseBlob, undefined /* errors */, startTime)
            : failureCallback()
    }

    if (document.readyState != 'loading') {
        return next()
    }

    const subscribeId = getRandomIdentifier()
    subscribe(
        'DOMContentLoaded',
        () => {
            unsubscribeHandler(next, 'DOMContentLoaded', subscribeId)
        },
        subscribeId
    )
}

function unsubscribeHandler(nextCallback, eventName, eventHandlerLookup) {
    unsubscribe(eventName, eventHandlerLookup)
    nextCallback()
}

function handleFailure(error, failureCallback) {
    if (error) logError(error)
    failureCallback()
}

module.exports = fetchJsonResource

},{"./utils/localStorage":10,"./utils/logError":11}],3:[function(require,module,exports){
const windowModule = require('./utils/getWindowLocation')
const { santizeBool, sanitizeNum, sanitizeUnit } = require('./utils/sanitizers')

function getParam(params, field, { altField, sanitizeCb, nullValue = null }) {
    let value = params.get(field)
    if (value === null && altField !== undefined) value = params.get(altField)

    if (typeof sanitizeCb === 'function') return sanitizeCb(value, nullValue)
    if (value == null) return nullValue
    return value
}

/** pulls all supported params from the URL (browser window.location) */
function getCustomParams() {
    const urlParams = new URLSearchParams(windowModule.getWindowLocation().search)
    if (urlParams && urlParams.size > 0) {
        const zip = getParam(urlParams, 'zip', { nullValue: '98108' })
        const country = getParam(urlParams, 'country', { nullValue: 'us' })
        const latitude = getParam(urlParams, 'latitude', { altField: 'lat', sanitizeCb: sanitizeNum })
        const longitude = getParam(urlParams, 'longitude', { altField: 'long', sanitizeCb: sanitizeNum })
        const units = getParam(urlParams, 'units', { sanitizeCb: sanitizeUnit, nullValue: 'imperial' })
        const infoOpen = getParam(urlParams, 'info', { sanitizeCb: santizeBool, nullValue: false })
        const forecastOpen = getParam(urlParams, 'forecast', { sanitizeCb: santizeBool, nullValue: false })

        if (latitude !== null && longitude !== null) {
            return { latitude, longitude, units, infoOpen, forecastOpen }
        }

        if (zip === '98108' && country === 'us' && units === 'imperial') {
            return { latitude, longitude, units, infoOpen, forecastOpen }
        }

        return { latitude, longitude, units, infoOpen, forecastOpen, zip, units, country }
    }
}

module.exports = getCustomParams

},{"./utils/getWindowLocation":9,"./utils/sanitizers":12}],4:[function(require,module,exports){
const addAqiToDOM = require('../view/addAqiToDOM')
const { AQI_ENDPOINT, FALLBACK_AQI, getAqiUrl } = require('./weatherAPIs')
const fetchJsonResource = require('./fetchJsonResource')

let aqiURI = AQI_ENDPOINT

function loadAqi() {
    if (window.custom_location) {
        if (window.location_saved) {
            aqiURI = getAqiUrl(window.latitude, window.longitude)
            actuallyLoadAqi()
        } else {
            setTimeout(loadAqi, 100)
        }
    } else {
        actuallyLoadAqi()
    }
}

function actuallyLoadAqi() {
    fetchJsonResource(aqiURI, addAqiToDOM, useFallbackAqi, isSuccessfulReponseBody)
}

function isSuccessfulReponseBody(blob) {
    return blob && blob.list[0]?.main?.aqi
}

function useFallbackAqi() {
    return addAqiToDOM(FALLBACK_AQI)
}

module.exports = loadAqi

},{"../view/addAqiToDOM":16,"./fetchJsonResource":2,"./weatherAPIs":13}],5:[function(require,module,exports){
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

},{"../view/addSunMoonStarsToDOM":19,"./fetchJsonResource":2,"./utils/logError":11,"./weatherAPIs":13}],6:[function(require,module,exports){
const addUvIndexToDOM = require('../view/addUvIndexToDOM')
const { UV_INDEX_ENDPOINT, FALLBACK_UV_INDEX, getUvIndexUrl } = require('./weatherAPIs')
const fetchJsonResource = require('./fetchJsonResource')

let uvIndexUri = UV_INDEX_ENDPOINT

function loadUvIndex() {
    if (window.initial_load_complete) {
        if (window.custom_location) {
            if (window.location_saved) {
                uvIndexUri = getUvIndexUrl(window.latitude, window.longitude)
                return actuallyLoadUvIndex()
            }
        } else {
            return actuallyLoadUvIndex()
        }
    }
    setTimeout(loadUvIndex, 100)
}

function actuallyLoadUvIndex() {
    if (!window.is_uv_required) {
        return addUvIndexToDOM({}, { notRequired: true, reason: 'no UV at night' })
    }

    fetchJsonResource(uvIndexUri, addUvIndexToDOM, useFallbackAqi, isSuccessfulReponseBody, {
        'x-access-token': 'openuv-ja7rrlz51o9am-io',
        'Content-Type': 'application/json',
    })
}

function isSuccessfulReponseBody(blob) {
    return blob && blob.result?.uv
}

function useFallbackAqi() {
    return addUvIndexToDOM(FALLBACK_UV_INDEX)
}

module.exports = loadUvIndex

},{"../view/addUvIndexToDOM":20,"./fetchJsonResource":2,"./weatherAPIs":13}],7:[function(require,module,exports){
const addWeatherToDOM = require('../view/addWeatherToDOM')
const { WEATHER_ENDPOINT, FALLBACK_WEATHER, getWeatherUrl } = require('./weatherAPIs')
const fetchJsonResource = require('./fetchJsonResource')
const getCustomParams = require('./getCustomParams')
const logError = require('./utils/logError')
const reportModuleLoaded = require('../view/utils/reportModuleLoaded')

let weatherURI = WEATHER_ENDPOINT

function handleUrlOverrides() {
    const customParams = getCustomParams()
    if (customParams === undefined) return

    weatherURI = getWeatherUrl(customParams)
    window.custom_location = true
    window.is_metric = customParams.units == 'metric'
}

function loadWeather() {
    handleUrlOverrides()

    fetchJsonResource(weatherURI, addWeatherToDOM, useFallbackWeather, isSuccessfulReponseBody)
}

function isSuccessfulReponseBody(blob) {
    return blob.cod && blob.cod == 200
}

const addDefaultWeatherToDOM = blob => addWeatherToDOM(blob, { defaultLocation: true })

function useFallbackWeather() {
    if (window.custom_location) {
        logError('Unrecognized zip code (or zip + country combination). Falling back to default weather params.')
        window.custom_location = false
        window.isMetric = false

        // reporting made up module to update loading details
        // to call out falling back to default location
        reportModuleLoaded('ope', {})

        return fetchJsonResource(WEATHER_ENDPOINT, addDefaultWeatherToDOM, useFallbackWeather, isSuccessfulReponseBody)
    }

    logError(
        'Failed to retrieve default weather location data. Using fallback weather blob which does not reflect current weather conditions.'
    )
    return addWeatherToDOM(FALLBACK_WEATHER, { usingFallback: true })
}

module.exports = loadWeather

},{"../view/addWeatherToDOM":22,"../view/utils/reportModuleLoaded":43,"./fetchJsonResource":2,"./getCustomParams":3,"./utils/logError":11,"./weatherAPIs":13}],8:[function(require,module,exports){
function emptyStash(action) {
    const copy = []
    while (action.stash.length > 0) {
        copy.push(action.stash.pop())
    }
    action.timeoutId = null

    while (copy.length > 0) {
        const current = copy.pop()
        domIdAction(current.domId, current.className, action)
    }
}

function domIdAction(domId, className, action) {
    const element = getElement(domId)
    if (element === null) {
        if (action.timeoutId === null) {
            action.timeoutId = setTimeout(() => emptyStash(action), 100)
        }
        action.stash.push({ domId, className })
        return
    }

    return action.actCb(element, className)
}

function getElement(domId) {
    return document.getElementById(domId)
}

function addClassToElement(domElement, className) {
    if (Array.isArray(className)) {
        return className.forEach(c => addClassToElement(domElement, c))
    }

    domElement.classList.add(className)
}

function removeClassFromElement(domElement, className) {
    if (Array.isArray(className)) {
        return className.forEach(c => removeClassFromElement(domElement, c))
    }

    domElement.classList.remove(className)
}

function toggleClassOnElement(domElement, className) {
    if (Array.isArray(className)) {
        return className.forEach(c => toggleClassOnElement(domElement, c))
    }

    if (domElement.classList.has(className)) return removeClassFromElement(domElement, className)
    return addClassToElement(domElement, className)
}

function setInnerHTML(domElement, innerHTML) {
    domElement.innerHTML = innerHTML
}

function setInnerText(domElement, innerText) {
    domElement.innerText = innerText
}

const supportedDomActions = {
    add: {
        actCb: addClassToElement,
        stash: [],
        timeoutId: null,
    },
    remove: {
        actCb: removeClassFromElement,
        stash: [],
        timeoutId: null,
    },
    toggle: {
        actCb: toggleClassOnElement,
        stash: [],
        timeoutId: null,
    },
    setInnerHTML: {
        actCb: setInnerHTML,
        stash: [],
        timeoutId: null,
    },
    setInnerText: {
        actCb: setInnerText,
        stash: [],
        timeoutId: null,
    },
}

function addClassWhenElementFound(domId, className) {
    return domIdAction(domId, className, supportedDomActions.add)
}

function removeClassWhenElementFound(domId, className) {
    return domIdAction(domId, className, supportedDomActions.remove)
}

function toggleClassWhenElementFound(domId, className) {
    return domIdAction(domId, className, supportedDomActions.toggle)
}

function setInnerHtmlWhenElementFound(domId, innerHtml) {
    return domIdAction(domId, innerHtml, supportedDomActions.setInnerHTML)
}

function setInnerTextWhenElementFound(domId, innerHtml) {
    return domIdAction(domId, innerHtml, supportedDomActions.setInnerText)
}

module.exports = {
    getElement,
    // unsafe methods that will throw when element is null
    addClassToElement,
    removeClassFromElement,
    toggleClassOnElement,
    setInnerHTML,
    setInnerText,
    // safer versions of above
    addClassWhenElementFound,
    removeClassWhenElementFound,
    toggleClassWhenElementFound,
    setInnerHtmlWhenElementFound,
    setInnerTextWhenElementFound,
}

},{}],9:[function(require,module,exports){
function getWindowLocation() {
    return window.location
}

module.exports = { getWindowLocation }

},{}],10:[function(require,module,exports){
function subscribe(eventName, eventResponse, eventResponseLookupString) {
    window.localStorage.setItem(eventResponseLookupString, eventResponse)
    document.addEventListener(eventName, eventResponse)
}

function unsubscribe(eventName, eventResponseLookupString) {
    const listenerToClear = window.localStorage.getItem(eventResponseLookupString)
    if (typeof listenerToClear === 'object') {
        document.removeEventListener(eventName, listenerToClear)
        window.localStorage.removeItem(eventResponseLookupString)
    }
}

function getRandomIdentifier() {
    // https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues
    let array = new Uint32Array(2)
    window.crypto.getRandomValues(array)
    return array.join()
}

module.exports = {
    subscribe,
    unsubscribe,
    getRandomIdentifier,
}

},{}],11:[function(require,module,exports){
function logError(error) {
    console.error(error)
}

module.exports = logError

},{}],12:[function(require,module,exports){
function santizeBool(boolStr, nullValue) {
    if (boolStr === 'true' || boolStr === '1') return true
    if (boolStr === 'false' || boolStr === '0') return false
    return nullValue
}

function sanitizeNum(numStr, nullValue) {
    const num = Number(numStr)
    if (`${num}` === numStr) return num
    return nullValue
}

function sanitizeUnit(unitStr, nullValue) {
    if (unitStr === 'metric' || unitStr === 'imperial') return unitStr
    return nullValue
}

module.exports = {
    santizeBool,
    sanitizeNum,
    sanitizeUnit,
}

},{}],13:[function(require,module,exports){
const SEATTLE_LAT = '47.5922116'
const SEATTLE_LONG = '-122.3205388'
const OWM_APPID = '231512774f62e8fcb7d1a19af041b94d'
const WEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5/weather?'

// https://openweathermap.org/current
const WEATHER_ENDPOINT = `${WEATHER_BASE_URL}lat=${SEATTLE_LAT}&lon=${SEATTLE_LONG}&units=imperial&appid=${OWM_APPID}`
const FALLBACK_WEATHER = {
    coord: {
        lat: SEATTLE_LAT,
        // lon: SEATTLE_LONG,
    },
    clouds: { all: 100 },
    wind: { speed: 15, deg: 90 },
    main: {
        humidity: 84,
        temp: 52,
        temp_min: 39,
        temp_max: 61,
    },
    weather: [{ id: 601 }],
    sys: { sunrise: 1, sunset: 3 },
    dt: 4,
}
// alt
// const _FALLBACK_WEATHER = {"coord":{"lon":-75.5497,"lat":6.2771},"weather":[{"id":701,"main":"Mist","description":"mist","icon":"50n"}],"base":"stations","main":{"temp":67.37,"feels_like":67.51,"temp_min":66.72,"temp_max":68.5,"pressure":1016,"humidity":79,"sea_level":1016,"grnd_level":798},"visibility":1700,"wind":{"speed":4.61,"deg":20},"clouds":{"all":75},"dt":1796345860,"sys":{"type":2,"id":2135506,"country":"CO","sunrise":1796295530,"sunset":1796337934},"timezone":-18000,"id":3688889,"name":"Berlín","cod":200}
const _FALLBACK_WEATHER = {
    base: 'stations',
    clouds: {
        all: 100,
    },
    cod: 200,
    coord: {
        lat: 52.5161,
        lon: 13.3873,
    },
    dt: 1796344689,
    id: 0,
    main: {
        feels_like: 1.32,
        grnd_level: 1035,
        humidity: 86,
        pressure: 1040,
        sea_level: 1040,
        temp: 2.75,
        temp_max: 3.43,
        temp_min: 0.79,
    },
    name: 'Berlin',
    sys: {
        country: 'DE',
        id: 2033447,
        sunrise: 1796367516,
        sunset: 1796396095,
        type: 2,
    },
    timezone: 3600,
    visibility: 10000,
    weather: [
        {
            description: 'overcast clouds',
            icon: '04n',
            id: 804,
            main: 'Clouds',
        },
    ],
    wind: {
        deg: 70,
        speed: 1.54,
    },
}

function getWeatherUrl(params) {
    if (params.latitude !== null && params.longitude !== null) {
        return `${WEATHER_BASE_URL}lat=${params.latitude}&lon=${params.longitude}&units=${params.units}&appid=${OWM_APPID}`
    }
    return `${WEATHER_BASE_URL}zip=${params.zip},${params.country}&units=${params.units}&appid=${OWM_APPID}`
}

// TODO: consider using this API for sunrise/sunset data too
//       it has cool stuff like golden hour, so more reactions can be added to the display! :]
// https://sunrise-sunset.org/api
const MOON_BASE_URL = 'https://api.sunrise-sunset.org/v2'
const MOON_ENDPOINT = `${MOON_BASE_URL}?lat=${SEATTLE_LAT}&lng=${SEATTLE_LONG}`

const FALLBACK_MOON = {
    date: '2026-01-15',
    tzid: 'Europe/Madrid',
    utc_offset: '+01:00',
    lat: 36.7202,
    lng: -4.4203,
    sunrise: '2026-01-15T08:29:18+01:00',
    sunset: '2026-01-15T18:25:09+01:00',
    // sunset: '2100-01-15T18:25:09+01:00',
    solar_noon: '2026-01-15T13:26:44+01:00',
    day_length: 35751,
    sun_status: 'normal',
    civil_twilight_begin: '2026-01-15T08:01:05+01:00',
    civil_twilight_end: '2026-01-15T18:53:22+01:00',
    nautical_twilight_begin: '2026-01-15T07:29:17+01:00',
    nautical_twilight_end: '2026-01-15T19:25:11+01:00',
    astronomical_twilight_begin: '2026-01-15T06:58:14+01:00',
    astronomical_twilight_end: '2026-01-15T19:56:15+01:00',
    dawn: '2026-01-15T08:01:05+01:00',
    dusk: '2026-01-15T18:53:22+01:00',
    first_light: '2026-01-15T06:58:14+01:00',
    last_light: '2026-01-15T19:56:15+01:00',
    golden_hour: {
        morning: {
            begin: '2026-01-15T08:11:54+01:00',
            end: '2026-01-15T09:08:17+01:00',
            // end: '2100-01-15T09:08:17+01:00',
        },
        evening: {
            begin: '2026-01-15T17:46:10+01:00',
            end: '2026-01-15T18:42:33+01:00',
            // end: '2100-01-15T18:42:33+01:00',
        },
    },
    blue_hour: {
        morning: {
            begin: '2026-01-15T08:01:05+01:00',
            end: '2026-01-15T08:11:54+01:00',
            // end: '2100-01-15T08:11:54+01:00',
        },
        evening: {
            begin: '2026-01-15T18:42:33+01:00',
            end: '2026-01-15T18:53:22+01:00',
            // end: '2100-01-15T18:53:22+01:00',
        },
    },
    solar_position: {
        sunrise_azimuth: 116,
        sunset_azimuth: 244.1,
        solar_noon_azimuth: 179.9,
        solar_noon_altitude: 32.22,
    },
    moonrise: '2026-01-15T06:01:54+01:00',
    moonset: '2026-01-15T15:14:23+01:00',
    // moonset: '2027-01-15T15s:14:23+01:00',
    moon_phase: 'Waxing Crescent',
    moon_illumination: 10.62,
}

function getMoonUrl(lat, long) {
    return `${MOON_BASE_URL}?lat=${lat}&lng=${long}`
}

// https://openweathermap.org/api/air-pollution
const AQI_ENDPOINT = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${SEATTLE_LAT}&lon=${SEATTLE_LONG}&appid=${OWM_APPID}`
const FALLBACK_AQI = { list: [{ main: { aqi: 1 } }] }

function getAqiUrl(lat, long) {
    return `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${long}&appid=${OWM_APPID}`
}

// https://www.openuv.io/
const UV_INDEX_ENDPOINT = `https://api.openuv.io/api/v1/uv?lat=${SEATTLE_LAT}&lng=${SEATTLE_LONG}`
const FALLBACK_UV_INDEX = { uv: 1 }

function getUvIndexUrl(lat, long) {
    return `https://api.openuv.io/api/v1/uv?lat=${lat}&lng=${long}`
}

module.exports = {
    WEATHER_ENDPOINT,
    FALLBACK_WEATHER,
    MOON_ENDPOINT,
    FALLBACK_MOON,
    AQI_ENDPOINT,
    FALLBACK_AQI,
    UV_INDEX_ENDPOINT,
    FALLBACK_UV_INDEX,
    getWeatherUrl,
    getMoonUrl,
    getAqiUrl,
    getUvIndexUrl,
}

},{}],14:[function(require,module,exports){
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

},{"./data/loadAqi":4,"./data/loadMoon":5,"./data/loadUvIndex":6,"./data/loadWeather":7,"./view/addAboutToDOM":15,"./view/styles/index.scss":29}],15:[function(require,module,exports){
const { subscribe, unsubscribe, getRandomIdentifier } = require('../data/utils/localStorage')
const logError = require('../data/utils/logError')

const SELF_CLOSING_ELEMENTS = {
    area: 1,
    base: 1,
    br: 1,
    col: 1,
    command: 1,
    embed: 1,
    hr: 1,
    img: 1,
    input: 1,
    keygen: 1,
    link: 1,
    meta: 1,
    param: 1,
    source: 1,
    track: 1,
    wbr: 1,
}

function canElementHaveContent(element) {
    return SELF_CLOSING_ELEMENTS[element] !== 1
}

function createElement({ elementType, content }) {
    if (typeof elementType !== 'string') {
        logError('Tried to call createElement() without required param elementType.')
        return null
    }

    const element = document.createElement(elementType)
    if (content && canElementHaveContent(elementType)) {
        element.innerHTML = content
    }

    return element
}

function createElementWithAttributes({ elementType, attributes, content }) {
    const element = createElement({ elementType, content })
    if (!attributes) return element

    Object.keys(attributes).forEach(key => {
        element.setAttribute(key, attributes[key])
    })

    return element
}

function addAboutLinksToDOM() {
    const outerDiv = createElementWithAttributes({
        elementType: 'div',
        attributes: { id: 'about-links', style: 'display: none;' },
    })

    const projectLink = createElementWithAttributes({
        elementType: 'a',
        attributes: {
            href: 'https://github.com/sojeri/howsTheWeatherSeattle',
            tabindex: '2',
        },
        content: 'about widget',
    })

    const landingPageLink = createElementWithAttributes({
        elementType: 'a',
        attributes: {
            href: 'https://sojeri.github.io/',
            tabindex: '3',
        },
        content: 'landing page',
    })

    outerDiv.appendChild(projectLink)
    outerDiv.appendChild(landingPageLink)

    const theBody = document.getElementsByTagName('body')[0]

    theBody.appendChild(outerDiv)

    // set timeout for displaying about links-- 3 seconds sounds good
    setTimeout(displayAboutLinks, 3000)
}

function displayAboutLinks() {
    // grab about links from page
    const aboutLinks = document.getElementById('about-links')

    // remove style preventing them from display
    aboutLinks.setAttribute('style', '')
}

function addAboutToDOM() {
    require('./styles/about.scss')

    const subscribeId = getRandomIdentifier()
    subscribe(
        'DOMContentLoaded',
        () => {
            addAboutLinksToDOM()
            unsubscribe('DOMContentLoaded', subscribeId)
        },
        subscribeId
    )
}

module.exports = addAboutToDOM

},{"../data/utils/localStorage":10,"../data/utils/logError":11,"./styles/about.scss":24}],16:[function(require,module,exports){
const { setInnerHtmlWhenElementFound } = require('../data/utils/dom')
const reportModuleLoaded = require('./utils/reportModuleLoaded')

// TODO: handle known AQI calcs
// https://openweathermap.org/air-pollution-index-levels
function getAqiDescription(aqi) {
    if (aqi >= 5) return 'Hazardous'
    if (aqi >= 3) return 'Unhealthy'
    if (aqi >= 2) return 'Moderate'
    return 'Good'
}

function addAqiToDOM(blob) {
    const aqi = blob.list[0].main.aqi
    const description = getAqiDescription(aqi)

    setInnerHtmlWhenElementFound('aqi-description', description)

    reportModuleLoaded('aqi', blob)
}

module.exports = addAqiToDOM

},{"../data/utils/dom":8,"./utils/reportModuleLoaded":43}],17:[function(require,module,exports){
const { addClassToElement } = require('../data/utils/dom')
const weather = require('./utils/weatherTypes')

function addCloudLikeWeather(weatherElement, weatherType, severity) {
    addClassToElement(weatherElement, 'clouds')

    switch (weatherType) {
        case weather.mist:
            require('./styles/cloud-like-weather/mist.scss')
            break
        case weather.smoke:
            require('./styles/cloud-like-weather/smoke.scss')
            break
        case weather.storm:
            require('./styles/cloud-like-weather/storm.scss')
        case weather.clouds:
        default:
            require('./styles/cloud-like-weather/clouds.scss')
            if (severity == weather.severity.light) addClassToElement(weatherElement, 'light')
            if (severity == weather.severity.heavy) addClassToElement(weatherElement, 'heavy')
            break
    }
}

module.exports = addCloudLikeWeather

},{"../data/utils/dom":8,"./styles/cloud-like-weather/clouds.scss":25,"./styles/cloud-like-weather/mist.scss":26,"./styles/cloud-like-weather/smoke.scss":27,"./styles/cloud-like-weather/storm.scss":28,"./utils/weatherTypes":44}],18:[function(require,module,exports){
const { addClassToElement } = require('../data/utils/dom')
const weather = require('./utils/weatherTypes')

function addRainToDOM(weatherElement, baseWeatherType, rainLevel) {
    addClassToElement(weatherElement, 'isFalling')

    if (baseWeatherType == weather.snow) {
        require('./styles/rain-like-weather/snowFalling.scss')
        return // no need to add rain
    }

    switch (rainLevel) {
        case weather.severity.medium:
            require('./styles/rain-like-weather/mediumFalling.scss')
            break
        case weather.severity.heavy:
            require('./styles/rain-like-weather/heavyFalling.scss')
            break
        case weather.severity.light:
        default:
            require('./styles/rain-like-weather/lightFalling.scss')
            break
    }
}

module.exports = addRainToDOM

},{"../data/utils/dom":8,"./styles/rain-like-weather/heavyFalling.scss":31,"./styles/rain-like-weather/lightFalling.scss":32,"./styles/rain-like-weather/mediumFalling.scss":33,"./styles/rain-like-weather/snowFalling.scss":34,"./utils/weatherTypes":44}],19:[function(require,module,exports){
const getMoonPhase = require('./utils/getMoonPhase')
const { isNowInRange, isObjectVisible } = require('./utils/isNowInRange')
const { addClassWhenElementFound, addClassToElement } = require('../data/utils/dom')
const reportModuleLoaded = require('./utils/reportModuleLoaded')

function checkIfBlueHour({ morning, evening } = {}) {
    return isNowInRange(morning.begin, morning.end) || isNowInRange(evening.begin, evening.end)
}

function handleNightConditions(blob, isGoldenHour) {
    require('./styles/night.scss')

    const isBlueHour = checkIfBlueHour(blob.blue_hour)
    if (isBlueHour || isGoldenHour) addClassWhenElementFound('weather', 'blue-hour')

    const isSunAboveHorizon = isObjectVisible(blob.sunrise, blob.sunset)
    const isNight = !isSunAboveHorizon
    if (isNight) addClassWhenElementFound('weather', 'night')

    return { isNight, isBlueHour }
}

function handleGoldenHour(blob) {
    const { morning, evening } = blob.golden_hour
    const isSunrise = isNowInRange(morning.begin, morning.end)
    const isSunset = isNowInRange(evening.begin, evening.end)
    const isGoldenHour = isSunrise || isSunset

    if (isGoldenHour && isSunrise) {
        addClassWhenElementFound('weather', 'sunrise')
    }

    if (isGoldenHour && isSunset) {
        addClassWhenElementFound('weather', 'sunset')
    }

    return { isGoldenHour, isSunrise, isSunset }
}

function handleMoonlight(blob) {
    const moonElement = document.getElementById('moon')
    const { shapeClass, lightStartClass } = getMoonPhase(blob.moon_phase, blob.moon_illumination)
    addClassToElement(moonElement, shapeClass)
    if (lightStartClass) addClassToElement(moonElement, lightStartClass)

    if (isObjectVisible(blob.moonrise, blob.moonset)) {
        addClassToElement(moonElement, 'visible')
    }

    reportModuleLoaded('moon', blob)
}

function addSunMoonStarsToDOM(blob) {
    handleMoonlight(blob)

    const { isGoldenHour } = handleGoldenHour(blob)
    const { isNight, isBlueHour } = handleNightConditions(blob, isGoldenHour)
    blob.localData = { isBlueHour, isGoldenHour }
    updateWindowStatus(isNight)
    reportModuleLoaded('sunlight', blob)
}

/**
 * extra handling to ensure module load prerequities are handled.
 *
 * the UV index free API limit is fairly low,
 * so it shouldn't be fetched unnecessarily at night.
 *
 * sun/moon/stars has to load first and calculate night.
 */
function updateWindowStatus(isNight) {
    window.initial_load_complete = true
    window.is_uv_required = !isNight
}

module.exports = {
    addSunMoonStarsToDOM,
}

},{"../data/utils/dom":8,"./styles/night.scss":30,"./utils/getMoonPhase":38,"./utils/isNowInRange":41,"./utils/reportModuleLoaded":43}],20:[function(require,module,exports){
const { addClassWhenElementFound, setInnerHtmlWhenElementFound } = require('../data/utils/dom')
const reportModuleLoaded = require('./utils/reportModuleLoaded')

function getUvIndexDescription(uv) {
    if (uv >= 11) return 'Extreme'
    if (uv >= 8) return 'Very high'
    if (uv >= 6) return 'High'
    if (uv >= 3) return 'Moderate'
    return 'Low'
}

function addUvIndexToDOM(blob, errorInfo) {
    const uv = blob.result?.uv
    const displayUv = Math.round(uv)
    const description = getUvIndexDescription(uv)

    // hide UV index if display value doesn't make sense
    if (Number.isNaN(displayUv)) {
        addClassWhenElementFound('uv', 'hidden')
    } else {
        setInnerHtmlWhenElementFound('uv-value', displayUv)
        setInnerHtmlWhenElementFound('uv-description', description)
    }

    reportModuleLoaded('uv', blob, errorInfo)
}

module.exports = addUvIndexToDOM

},{"../data/utils/dom":8,"./utils/reportModuleLoaded":43}],21:[function(require,module,exports){
const { addClassWhenElementFound, setInnerHtmlWhenElementFound } = require('../data/utils/dom')

function addWeatherDataToDOM(blob) {
    const humidity = blob.humidity
    const temp = blob.temp
    const minTemp = blob.temp_min
    const maxTemp = blob.temp_max

    setInnerHtmlWhenElementFound('humidity', humidity)
    setInnerHtmlWhenElementFound('temp', temp)

    // these properties are not guaranteed to be always returned by the API
    if (minTemp && maxTemp) {
        setInnerHtmlWhenElementFound('temp-min', minTemp)
        setInnerHtmlWhenElementFound('temp-max', maxTemp)
    } else {
        addClassWhenElementFound('min-max', 'hidden')
    }

    // handle units URL override (?units=metric)
    if (window.is_metric) {
        setInnerHtmlWhenElementFound('units', 'C')
    }
}

module.exports = addWeatherDataToDOM

},{"../data/utils/dom":8}],22:[function(require,module,exports){
const domUtils = require('../data/utils/dom')
const addCloudsToDOM = require('./addCloudsToDOM')
const addRainToDOM = require('./addRainToDOM')
const addWeatherDataToDOM = require('./addWeatherDataToDOM')
const addWindToDOM = require('./addWindToDOM')
const getWeatherClassName = require('./utils/getWeatherClassName')
const isGreatWheelOpen = require('./utils/isGreatWheelOpen')
const weather = require('./utils/weatherTypes')
const reportModuleLoaded = require('./utils/reportModuleLoaded')

function addWeatherToDOM(blob, errorInfo) {
    const weatherElement = domUtils.getElement('weather')
    require('./styles/sun-and-moon.scss')

    if (isGreatWheelOpen(blob.dt, blob.timezone)) {
        domUtils.addClassToElement(weatherElement, 'greatWheelOpen')
    }

    const { baseWeatherType, weatherModifier } = getWeatherClassName(blob.weather[0].id)

    domUtils.addClassToElement(weatherElement, baseWeatherType)

    let isWindSupported = false
    if (weather.isCloudy(baseWeatherType)) {
        addCloudsToDOM(weatherElement, baseWeatherType, weatherModifier)
        isWindSupported = true // wind animation is currently only supported for cloud-like weathers
    }

    addWindToDOM(weatherElement, blob.wind, !isWindSupported)

    if (weather.isRainy(baseWeatherType)) {
        addRainToDOM(weatherElement, baseWeatherType, weatherModifier)
    }

    addWeatherDataToDOM(blob.main)

    updateWindowStatus(blob)
    reportModuleLoaded('weather', blob, errorInfo)
}

/**
 * extra handling to ensure module load prerequities are handled.
 *
 * most APIs require latitude/longtitude values to fetch data.
 *
 * if the weather location is based on a zip+country combo,
 * then this weather API becomes the source of lat/long.
 */
function updateWindowStatus(blob) {
    if (window.custom_location) {
        window.latitude = blob.coord.lat
        window.longitude = blob.coord.lon
        window.location_saved = true
    }
}

module.exports = addWeatherToDOM

},{"../data/utils/dom":8,"./addCloudsToDOM":17,"./addRainToDOM":18,"./addWeatherDataToDOM":21,"./addWindToDOM":23,"./styles/sun-and-moon.scss":35,"./utils/getWeatherClassName":39,"./utils/isGreatWheelOpen":40,"./utils/reportModuleLoaded":43,"./utils/weatherTypes":44}],23:[function(require,module,exports){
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

},{"../data/utils/dom":8,"./styles/wind.scss":36,"./utils/getCardinalWindDirection":37}],24:[function(require,module,exports){
var css = "#about-links{position:absolute;top:1rem;left:1rem;z-index:8;background-color:rgba(200,255,220,.6);text-align:center;display:flex;flex-flow:row nowrap;gap:1rem}#about-links a{font-weight:bold;font-family:\"Droid Sans\",\"Verdana\",sans-serif;text-decoration:none;color:#0a3;display:block;padding:.5rem}#about-links a:hover,#about-links a:active{color:#136}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],25:[function(require,module,exports){
var css = ".cloud,.puff,.cloud:after,.puff:after{position:absolute;background:hsla(0,0%,100%,.8);border-radius:50%;z-index:7}.light .cloud,.light .puff,.light .cloud:after,.light .puff:after{background:hsla(0,0%,100%,.7);transform:scale(0.7) translateY(-30%)}.heavy .cloud,.heavy .puff,.heavy .cloud:after,.heavy .puff:after{background:hsla(0,0%,100%,.9);transform:scale(1.6) translateY(-30%)}.isFalling .cloud,.isFalling .puff,.isFalling .cloud:after,.isFalling .puff:after{background:hsla(0,0%,100%,.8)}.sunrise.isFalling,.sunrise:not(.mist):not(.smoke),.sunset.isFalling,.sunset:not(.mist):not(.smoke){background:linear-gradient(rgba(255, 170, 85, 0.2), rgba(153, 102, 255, 0.2), #ccf)}.cloud,.cloud:after{height:var(--base-width);filter:blur(calc(var(--base-width) * 0.1))}.puff,.puff:after{height:calc(var(--base-width)*.8);width:calc(var(--base-width)*2.5);filter:blur(calc(var(--base-width) * 0.15))}.cloud.one{top:calc(var(--base-width)*-0.1);left:calc(var(--base-width)*-0.3);width:calc(var(--base-width)*5)}.cloud.one:after{width:calc(var(--base-width)*5)}.cloud.two{top:calc(var(--base-width)*.4);left:calc(var(--base-width)*.8);width:calc(var(--base-width)*3)}.cloud.two:after{width:calc(var(--base-width)*3)}.cloud.three{top:calc(var(--base-width)*.8);left:calc(var(--base-width)*1.8);width:calc(var(--base-width)*4)}.cloud.three:after{width:calc(var(--base-width)*4)}.puff.one{top:calc(var(--base-width)*1.2);left:calc(var(--base-width)*.2)}.puff.two{top:calc(var(--base-width)*1.4);left:calc(var(--base-width)*1.2)}.puff.three{top:calc(var(--base-width)*.5);left:calc(var(--base-width)*3.3)}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],26:[function(require,module,exports){
var css = ".cloud,.puff,.cloud:after,.puff:after{position:absolute;background:hsla(0,0%,100%,.8);border-radius:50%;z-index:7}.light .cloud,.light .puff,.light .cloud:after,.light .puff:after{background:hsla(0,0%,100%,.7);transform:scale(0.7) translateY(-30%)}.heavy .cloud,.heavy .puff,.heavy .cloud:after,.heavy .puff:after{background:hsla(0,0%,100%,.9);transform:scale(1.6) translateY(-30%)}.isFalling .cloud,.isFalling .puff,.isFalling .cloud:after,.isFalling .puff:after{background:hsla(0,0%,100%,.8)}.sunrise.isFalling,.sunrise:not(.mist):not(.smoke),.sunset.isFalling,.sunset:not(.mist):not(.smoke){background:linear-gradient(rgba(255, 170, 85, 0.2), rgba(153, 102, 255, 0.2), #ccf)}.cloud,.cloud:after{height:var(--base-width);filter:blur(calc(var(--base-width) * 0.1))}.puff,.puff:after{height:calc(var(--base-width)*.8);width:calc(var(--base-width)*2.5);filter:blur(calc(var(--base-width) * 0.15))}.cloud.one{top:calc(var(--base-width)*-0.1);left:calc(var(--base-width)*-0.3);width:calc(var(--base-width)*5)}.cloud.one:after{width:calc(var(--base-width)*5)}.cloud.two{top:calc(var(--base-width)*.4);left:calc(var(--base-width)*.8);width:calc(var(--base-width)*3)}.cloud.two:after{width:calc(var(--base-width)*3)}.cloud.three{top:calc(var(--base-width)*.8);left:calc(var(--base-width)*1.8);width:calc(var(--base-width)*4)}.cloud.three:after{width:calc(var(--base-width)*4)}.puff.one{top:calc(var(--base-width)*1.2);left:calc(var(--base-width)*.2)}.puff.two{top:calc(var(--base-width)*1.4);left:calc(var(--base-width)*1.2)}.puff.three{top:calc(var(--base-width)*.5);left:calc(var(--base-width)*3.3)}.mist .cloud,.mist .puff,.mist .cloud:after,.mist .puff:after{background:rgba(200,200,255,.5);transform:translateY(140px) scaleY(0.4);filter:blur(calc(var(--base-width) * 0.3))}.sunrise.mist .cloud,.sunrise.mist .puff,.sunrise.mist .cloud:after,.sunrise.mist .puff:after,.sunset.mist .cloud,.sunset.mist .puff,.sunset.mist .cloud:after,.sunset.mist .puff:after{background:rgba(200,200,255,.5);transform:translateY(140px) scaleY(0.4);filter:blur(calc(var(--base-width) * 0.18))}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],27:[function(require,module,exports){
var css = ".cloud,.puff,.cloud:after,.puff:after{position:absolute;background:hsla(0,0%,100%,.8);border-radius:50%;z-index:7}.light .cloud,.light .puff,.light .cloud:after,.light .puff:after{background:hsla(0,0%,100%,.7);transform:scale(0.7) translateY(-30%)}.heavy .cloud,.heavy .puff,.heavy .cloud:after,.heavy .puff:after{background:hsla(0,0%,100%,.9);transform:scale(1.6) translateY(-30%)}.isFalling .cloud,.isFalling .puff,.isFalling .cloud:after,.isFalling .puff:after{background:hsla(0,0%,100%,.8)}.sunrise.isFalling,.sunrise:not(.mist):not(.smoke),.sunset.isFalling,.sunset:not(.mist):not(.smoke){background:linear-gradient(rgba(255, 170, 85, 0.2), rgba(153, 102, 255, 0.2), #ccf)}.cloud,.cloud:after{height:var(--base-width);filter:blur(calc(var(--base-width) * 0.1))}.puff,.puff:after{height:calc(var(--base-width)*.8);width:calc(var(--base-width)*2.5);filter:blur(calc(var(--base-width) * 0.15))}.cloud.one{top:calc(var(--base-width)*-0.1);left:calc(var(--base-width)*-0.3);width:calc(var(--base-width)*5)}.cloud.one:after{width:calc(var(--base-width)*5)}.cloud.two{top:calc(var(--base-width)*.4);left:calc(var(--base-width)*.8);width:calc(var(--base-width)*3)}.cloud.two:after{width:calc(var(--base-width)*3)}.cloud.three{top:calc(var(--base-width)*.8);left:calc(var(--base-width)*1.8);width:calc(var(--base-width)*4)}.cloud.three:after{width:calc(var(--base-width)*4)}.puff.one{top:calc(var(--base-width)*1.2);left:calc(var(--base-width)*.2)}.puff.two{top:calc(var(--base-width)*1.4);left:calc(var(--base-width)*1.2)}.puff.three{top:calc(var(--base-width)*.5);left:calc(var(--base-width)*3.3)}#weather.smoke .cloud,#weather.smoke .puff,#weather.smoke .cloud:after,#weather.smoke .puff:after{background:rgba(200,160,120,.3);transform:translateX(-80px) translateY(30px) scaleY(2.5);filter:blur(calc(var(--base-width) * 0.3))}#weather.smoke #sun{opacity:.8}#weather.smoke #sun::after{background:#f86;opacity:.6}#weather.sunrise.smoke:not(.night) .cloud,#weather.sunrise.smoke:not(.night) .puff,#weather.sunrise.smoke:not(.night) .cloud:after,#weather.sunrise.smoke:not(.night) .puff:after,#weather.sunset.smoke:not(.night) .cloud,#weather.sunset.smoke:not(.night) .puff,#weather.sunset.smoke:not(.night) .cloud:after,#weather.sunset.smoke:not(.night) .puff:after{background:rgba(150,100,50,.1)}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],28:[function(require,module,exports){
var css = "#lightning{z-index:8;position:absolute;top:0;left:0;height:var(--weather-height);width:var(--frame-width);opacity:0;animation:lightningDay 6s linear infinite -4s}.night #lightning{animation:lightningNight 6s linear infinite -4s}@keyframes lightningDay{98.5%{opacity:0}99%{opacity:1;background:#ffffe6}100%{opacity:0}}@keyframes lightningNight{98.5%{opacity:0}99%{opacity:1;background:#ffffc8}100%{opacity:0}}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],29:[function(require,module,exports){
var css = "#generic-skyline,#extra-skyline{z-index:4}.columbia-tower,#great-wheel{z-index:5}@keyframes wheel{25%{transform:rotate(360deg);border-color:#f36;box-shadow:0 0 8px 1px #f36}50%{transform:rotate(720deg);border-color:#fff;box-shadow:0 0 8px 1px #fff}75%{transform:rotate(1080deg);border-color:#fc6;box-shadow:0 0 8px 1px #fc6}100%{transform:rotate(1440deg);border-color:#3cf;box-shadow:0 0 8px 1px #3cf}}@keyframes spoke{20%{background:#f36}40%{background:#fc6}60%{background:radial-gradient(ellipse at 50%, #3cf, #3cf 10%, #29c 20%, #000 35%, #fc6 90%)}80%{background:#3cf}100%{background:#3f6}}#great-wheel{position:absolute;top:88%;left:1%;height:calc(var(--frame-width)/10);width:calc(var(--frame-width)/10);border-radius:50%;box-sizing:border-box;overflow:hidden;border:2px solid #333}#great-wheel .spoke{position:absolute;left:calc(var(--frame-width)/-20 - 2px);top:-2px;height:calc(var(--frame-width)/10);width:calc(var(--frame-width)/5);background:#444}#great-wheel .spoke-1{clip-path:polygon(48% 0, 51% 0, 51% 100%, 48% 100%)}#great-wheel .spoke-2{clip-path:polygon(3% 0, 0 3%, 97% 100%, 100% 97%)}#great-wheel .spoke-3{clip-path:polygon(97% 0, 100% 3%, 3% 100%, 0 97%)}#great-wheel .spoke-4{clip-path:polygon(30% 100%, 33% 100%, 70% 0, 67% 0)}#great-wheel .spoke-5{clip-path:polygon(67% 100%, 70% 100%, 33% 0, 30% 0)}#great-wheel .spoke-6{clip-path:polygon(100% 62%, 100% 66%, 0 38%, 0 34%)}#great-wheel .spoke-7{clip-path:polygon(0 64%, 0 68%, 100% 36%, 100% 32%)}.greatWheelOpen #great-wheel{animation:wheel 60s ease-in-out infinite;border-color:#3f6;box-shadow:0 0 8px 1px #3f6}.greatWheelOpen #great-wheel .spoke{background:radial-gradient(ellipse at 50%, #96f, #96f 10%, #fff 20%, #000 35%, #3f6 90%);animation:spoke 100s linear infinite alternate}#smith-tower{z-index:5;position:absolute;top:80%;left:34%;height:22%;width:10%;background:#aaa;clip-path:polygon(0% 100%, 0% 20%, 15% 0, 30% 20%, 30% 60%, 100% 60%, 100% 100%)}#smith-tower-globe{height:100%;width:100%;content:\"\";position:absolute;top:79.5%;left:35.2%;height:calc(var(--frame-width)/200);width:calc(var(--frame-width)/200);border-radius:50%;background:#fff;box-shadow:0 0 0 0 #fff}.night #smith-tower{background:#345}.night #smith-tower-globe{background:#3cf;box-shadow:0 0 8px 1px #3cf}.columbia-tower{background:#456;position:absolute;top:65%;left:54%}.night .columbia-tower{background:#012}.night .columbia-tower:after{content:\"\";position:absolute;height:1px;width:100%;background:#e2f;box-shadow:0 0 4px 1px #e2f}.columbia-tower-1{height:35%;width:4%}.columbia-tower-2{height:30%;width:5%;top:70%}.columbia-tower-3{height:20%;width:1%;top:80%;left:58.5%}#generic-skyline:after,#generic-skyline:before{content:\"\";position:absolute;height:100%;width:100%}#generic-skyline{position:absolute;top:65%;height:40%;width:80%;left:20%;background:#666;clip-path:polygon(0% 100%, 0% 70%, 17% 70%, 17% 47%, 22% 46%, 22% 68%, 23% 68%, 24% 63%, 25% 57%, 27% 63%, 28% 35%, 31% 35%, 34% 30%, 36% 35%, 38% 35%, 38% 48%, 42% 48%, 43% 40%, 45% 40%, 52% 38%, 53% 50%, 51% 50%, 55% 51%, 55% 26%, 57% 22%, 58% 17%, 63% 17%, 64% 57%, 67% 57%, 68% 43%, 72% 43%, 73% 25%, 77% 24%, 78% 50%, 80% 54%, 84% 54%, 84% 48%, 88% 48%, 89% 39%, 94% 39%, 94% 30%, 100% 29%, 100% 100%)}#generic-skyline:before{background:hsla(0,0%,100%,.2);clip-path:polygon(28% 35%, 31% 35%, 34% 30%, 36% 35%)}#generic-skyline:after{background:rgba(100,200,200,.5);clip-path:polygon(57% 22%, 58% 17%, 63% 17%, 61% 23%)}#extra-skyline{position:absolute;top:94%;height:8%;width:20%;background:#666}.night #generic-skyline,.night #extra-skyline{background:#123}.night #generic-skyline:before{background:rgba(51,204,255,.4)}.night #generic-skyline:after{background:#123}:root{--frame-width: 800px;--half-frame-width: 400px;--base-width: 200px;--light-position: 120px;--light-size: 70px;--trigger-button-height: 2rem}body{font-family:\"Droid Sans\",\"Verdana\",sans-serif}table,tbody,tr{width:100%}tr{display:flex;flex-flow:row nowrap;justify-content:flex-start;margin-bottom:.5rem}th{text-align:left;min-width:25%}p{margin-top:0}@media all and (max-width: 992px){:root{--frame-width: 400px;--half-frame-width: 200px;--base-width: 100px;--light-position: 60px;--light-size: 50px}tr{flex-flow:row wrap;justify-content:space-between}}@media all and (max-width: 399px){:root{--frame-width: calc(100vw - 0.2rem);--half-frame-width: calc(50vw - 0.1rem);--base-width: calc(25vw - 0.05rem);--light-position: 15vw;--light-size: 12.5vw}tr{flex-flow:column nowrap}}:root{--wind-frame-size: calc(var(--frame-width) * 1.5);--weather-height: calc(var(--frame-width) / 5 * 4);--weather-width: var(--frame-width)}.frame,#more-info-trigger,#more-info,#forecast-trigger,#forecast{position:absolute;top:4rem;left:50%;width:var(--frame-width);margin-left:calc(-1*var(--half-frame-width))}.frame{height:var(--frame-width);border-radius:2px;box-shadow:0 0 16px 0 rgba(0,0,0,.2);overflow:hidden;font-family:\"Droid Sans\",Helvetica,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}button{background:#136;color:#fff;cursor:pointer;margin-top:var(--frame-width);height:var(--trigger-button-height);font-weight:bold}button:hover,button:focus{border:.1rem solid #fff;background:#012;color:#fff}#forecast-trigger{display:none}#forecast,#more-info{display:flex;flex-flow:column nowrap;margin-top:calc(var(--frame-width) + var(--trigger-button-height));padding:.2rem}#forecast.display-none,#more-info.display-none{display:none}.display-none{display:none}.forecast{width:var(--frame-width);height:calc(var(--frame-width)/4);border:.1rem solid #000;background:#fc6}.center{position:relative;height:100%;width:100%}#loading{z-index:8;position:absolute;height:var(--frame-width);width:var(--frame-width);background:#ccc;opacity:1;top:0;transition:all 1s}#loading.loaded{opacity:0;top:calc(-1*var(--frame-width))}#spinner{position:absolute;top:calc(50% - .5*var(--light-size));left:calc(50% - .5*var(--light-size));background:#fc6;height:var(--light-size);width:var(--light-size);animation:spinHorizontal 1s ease-in-out infinite alternate;opacity:1;transition:all .3s}.loaded #spinner{opacity:0}#drop{height:calc(.5*var(--light-size));width:calc(.5*var(--light-size));border-bottom-right-radius:50%;border-bottom-left-radius:50%;border-top-left-radius:50%;transform:rotate(-45deg);background:#acf}@keyframes spinHorizontal{0%{transform:rotateY(0deg)}100%{background:#69f;transform:rotateY(360deg)}}#weather{height:var(--weather-height);width:var(--frame-width);position:relative;overflow:hidden}.hidden{display:none}.flex{display:flex;justify-content:center;align-items:center}.loading-status{height:var(--frame-width);width:var(--frame-width);display:flex;flex-flow:column;padding:1rem;gap:1rem;box-sizing:border-box}.transition-slow{transition:background 5s}.clouds,.rain,.snow{background:#ccf}.clear,.mist,.smoke{background:#69f}#data{height:calc(var(--frame-width)/5);width:var(--frame-width);flex-flow:row nowrap;justify-content:space-around;background:#ccc}.temperatures{flex-flow:column}.temperatures h2{margin:0}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],30:[function(require,module,exports){
var css = "#weather.night{background:#136}#weather.night .cloud,#weather.night .puff,#weather.night .cloud:after,#weather.night .puff:after{background:rgba(150,150,150,.8)}#weather.night.light .cloud,#weather.night.light .puff,#weather.night.light .cloud:after,#weather.night.light .puff:after{background:rgba(150,150,150,.7)}#weather.night.heavy .cloud,#weather.night.heavy .puff,#weather.night.heavy .cloud:after,#weather.night.heavy .puff:after{background:rgba(150,150,150,.9)}#weather.night.mist .cloud,#weather.night.mist .puff,#weather.night.mist .cloud:after,#weather.night.mist .puff:after{background:rgba(150,150,200,.4)}#weather.night.smoke .cloud,#weather.night.smoke .puff,#weather.night.smoke .cloud:after,#weather.night.smoke .puff:after{background:rgba(150,100,50,.2)}#weather.night .star{z-index:1;position:absolute;box-shadow:0 0 1px 1px #fff}#weather.night .star-1,#weather.night .star-2,#weather.night .star-3{box-shadow:0 0 1.5px 1.5px #fff}#weather.night.blue-hour{background:#13b}#weather.night.blue-hour .star{opacity:0}#weather.night.blue-hour .star-1,#weather.night.blue-hour .star-2,#weather.night.blue-hour .star-3{opacity:1;box-shadow:0 0 1px 1px #fff}#weather.night.blue-hour .star-4,#weather.night.blue-hour .star-5{opacity:1;box-shadow:0 0 .5px .5px #fff}#weather.night.sunrise:not(.isFalling),#weather.night.sunset:not(.isFalling){background:linear-gradient(#13b, #96f, #fa5)}#weather.night.sunrise:not(.isFalling):not(.mist):not(.smoke) .cloud,#weather.night.sunrise:not(.isFalling):not(.mist):not(.smoke) .puff,#weather.night.sunrise:not(.isFalling):not(.mist):not(.smoke) .cloud:after,#weather.night.sunrise:not(.isFalling):not(.mist):not(.smoke) .puff:after,#weather.night.sunset:not(.isFalling):not(.mist):not(.smoke) .cloud,#weather.night.sunset:not(.isFalling):not(.mist):not(.smoke) .puff,#weather.night.sunset:not(.isFalling):not(.mist):not(.smoke) .cloud:after,#weather.night.sunset:not(.isFalling):not(.mist):not(.smoke) .puff:after{background:linear-gradient(rgba(150, 150, 150, 0.7), rgba(150, 150, 150, 0.7), rgba(255, 170, 85, 0.6))}#weather.night.sunrise .star{opacity:0}#weather.night.sunset .star-1,#weather.night.sunset .star-2,#weather.night.sunset .star-3,#weather.night.sunset .star-4,#weather.night.sunset .star-5{opacity:1}.star-1{top:82%;left:27%}.star-2{top:25%;left:96%}.star-3{top:24%;left:92%}.star-4{top:90%;left:7%}.star-5{top:23%;left:51%}.star-6{top:55%;left:23%}.star-7{top:23%;left:84%}.star-8{top:2%;left:69%}.star-9{top:3%;left:72%}.star-10{top:16%;left:76%}.star-11{top:46%;left:84%}.star-12{top:99%;left:13%}.star-13{top:73%;left:40%}.star-14{top:97%;left:44%}.star-15{top:55%;left:59%}.star-16{top:27%;left:70%}.star-17{top:37%;left:63%}.star-18{top:42%;left:9%}.star-19{top:38%;left:23%}.star-20{top:17%;left:10%}.star-21{top:53%;left:69%}.star-22{top:40%;left:42%}.star-23{top:13%;left:22%}.star-24{top:6%;left:22%}.star-25{top:26%;left:39%}.star-26{top:93%;left:71%}.star-27{top:19%;left:32%}.star-28{top:90%;left:84%}.star-29{top:37%;left:51%}.star-30{top:60%;left:39%}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],31:[function(require,module,exports){
var css = ".cloud,.puff,.cloud:after,.puff:after{position:absolute;background:hsla(0,0%,100%,.8);border-radius:50%;z-index:7}.light .cloud,.light .puff,.light .cloud:after,.light .puff:after{background:hsla(0,0%,100%,.7);transform:scale(0.7) translateY(-30%)}.heavy .cloud,.heavy .puff,.heavy .cloud:after,.heavy .puff:after{background:hsla(0,0%,100%,.9);transform:scale(1.6) translateY(-30%)}.isFalling .cloud,.isFalling .puff,.isFalling .cloud:after,.isFalling .puff:after{background:hsla(0,0%,100%,.8)}.sunrise.isFalling,.sunrise:not(.mist):not(.smoke),.sunset.isFalling,.sunset:not(.mist):not(.smoke){background:linear-gradient(rgba(255, 170, 85, 0.2), rgba(153, 102, 255, 0.2), #ccf)}.cloud,.cloud:after{height:var(--base-width);filter:blur(calc(var(--base-width) * 0.1))}.puff,.puff:after{height:calc(var(--base-width)*.8);width:calc(var(--base-width)*2.5);filter:blur(calc(var(--base-width) * 0.15))}.cloud.one{top:calc(var(--base-width)*-0.1);left:calc(var(--base-width)*-0.3);width:calc(var(--base-width)*5)}.cloud.one:after{width:calc(var(--base-width)*5)}.cloud.two{top:calc(var(--base-width)*.4);left:calc(var(--base-width)*.8);width:calc(var(--base-width)*3)}.cloud.two:after{width:calc(var(--base-width)*3)}.cloud.three{top:calc(var(--base-width)*.8);left:calc(var(--base-width)*1.8);width:calc(var(--base-width)*4)}.cloud.three:after{width:calc(var(--base-width)*4)}.puff.one{top:calc(var(--base-width)*1.2);left:calc(var(--base-width)*.2)}.puff.two{top:calc(var(--base-width)*1.4);left:calc(var(--base-width)*1.2)}.puff.three{top:calc(var(--base-width)*.5);left:calc(var(--base-width)*3.3)}.isFalling .weather{z-index:6;position:absolute;top:calc(var(--frame-width)/-40);opacity:0;border-radius:50%}.tiny.weather{height:16px;width:8px;background:rgba(100,130,255,.6)}.weather-1{left:36.3636363636px}@keyframes falling-1{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:48.8636363636px}}.wind-east .weather-1{left:36.3636363636px}@keyframes falling-1-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:13.6363636364px}}.wind-east.wind-med .weather-1{left:81.8181818182px}@keyframes falling-1-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-9.0909090909px}}.wind-east.wind-high .weather-1{left:127.2727272727px}@keyframes falling-1-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-54.5454545455px}}.wind-west .weather-1{left:-54.5454545455px}@keyframes falling-1-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.wind-west.wind-med .weather-1{left:-9.0909090909px}@keyframes falling-1-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:81.8181818182px}}.wind-west.wind-high .weather-1{left:-54.5454545455px}@keyframes falling-1-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.weather-2{left:72.7272727273px}@keyframes falling-2{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:85.2272727273px}}.wind-east .weather-2{left:72.7272727273px}@keyframes falling-2-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:50px}}.wind-east.wind-med .weather-2{left:118.1818181818px}@keyframes falling-2-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:27.2727272727px}}.wind-east.wind-high .weather-2{left:163.6363636364px}@keyframes falling-2-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-18.1818181818px}}.wind-west .weather-2{left:-18.1818181818px}@keyframes falling-2-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.wind-west.wind-med .weather-2{left:27.2727272727px}@keyframes falling-2-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:118.1818181818px}}.wind-west.wind-high .weather-2{left:-18.1818181818px}@keyframes falling-2-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.weather-3{left:109.0909090909px}@keyframes falling-3{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:121.5909090909px}}.wind-east .weather-3{left:109.0909090909px}@keyframes falling-3-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:86.3636363636px}}.wind-east.wind-med .weather-3{left:154.5454545455px}@keyframes falling-3-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:63.6363636364px}}.wind-east.wind-high .weather-3{left:200px}@keyframes falling-3-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:18.1818181818px}}.wind-west .weather-3{left:18.1818181818px}@keyframes falling-3-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.wind-west.wind-med .weather-3{left:63.6363636364px}@keyframes falling-3-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:154.5454545455px}}.wind-west.wind-high .weather-3{left:18.1818181818px}@keyframes falling-3-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.weather-4{left:145.4545454545px}@keyframes falling-4{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:157.9545454545px}}.wind-east .weather-4{left:145.4545454545px}@keyframes falling-4-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:122.7272727273px}}.wind-east.wind-med .weather-4{left:190.9090909091px}@keyframes falling-4-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:100px}}.wind-east.wind-high .weather-4{left:236.3636363636px}@keyframes falling-4-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:54.5454545455px}}.wind-west .weather-4{left:54.5454545455px}@keyframes falling-4-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.wind-west.wind-med .weather-4{left:100px}@keyframes falling-4-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:190.9090909091px}}.wind-west.wind-high .weather-4{left:54.5454545455px}@keyframes falling-4-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.weather-5{left:181.8181818182px}@keyframes falling-5{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:194.3181818182px}}.wind-east .weather-5{left:181.8181818182px}@keyframes falling-5-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:159.0909090909px}}.wind-east.wind-med .weather-5{left:227.2727272727px}@keyframes falling-5-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:136.3636363636px}}.wind-east.wind-high .weather-5{left:272.7272727273px}@keyframes falling-5-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:90.9090909091px}}.wind-west .weather-5{left:90.9090909091px}@keyframes falling-5-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.wind-west.wind-med .weather-5{left:136.3636363636px}@keyframes falling-5-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:227.2727272727px}}.wind-west.wind-high .weather-5{left:90.9090909091px}@keyframes falling-5-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.weather-6{left:218.1818181818px}@keyframes falling-6{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:230.6818181818px}}.wind-east .weather-6{left:218.1818181818px}@keyframes falling-6-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:195.4545454545px}}.wind-east.wind-med .weather-6{left:263.6363636364px}@keyframes falling-6-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:172.7272727273px}}.wind-east.wind-high .weather-6{left:309.0909090909px}@keyframes falling-6-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.wind-west .weather-6{left:127.2727272727px}@keyframes falling-6-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:309.0909090909px}}.wind-west.wind-med .weather-6{left:172.7272727273px}@keyframes falling-6-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:263.6363636364px}}.wind-west.wind-high .weather-6{left:127.2727272727px}@keyframes falling-6-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:309.0909090909px}}.weather-7{left:254.5454545455px}@keyframes falling-7{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:267.0454545455px}}.wind-east .weather-7{left:254.5454545455px}@keyframes falling-7-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:231.8181818182px}}.wind-east.wind-med .weather-7{left:300px}@keyframes falling-7-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:209.0909090909px}}.wind-east.wind-high .weather-7{left:345.4545454545px}@keyframes falling-7-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.wind-west .weather-7{left:163.6363636364px}@keyframes falling-7-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:345.4545454545px}}.wind-west.wind-med .weather-7{left:209.0909090909px}@keyframes falling-7-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:300px}}.wind-west.wind-high .weather-7{left:163.6363636364px}@keyframes falling-7-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:345.4545454545px}}.weather-8{left:290.9090909091px}@keyframes falling-8{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:303.4090909091px}}.wind-east .weather-8{left:290.9090909091px}@keyframes falling-8-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:268.1818181818px}}.wind-east.wind-med .weather-8{left:336.3636363636px}@keyframes falling-8-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:245.4545454545px}}.wind-east.wind-high .weather-8{left:381.8181818182px}@keyframes falling-8-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.wind-west .weather-8{left:200px}@keyframes falling-8-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:381.8181818182px}}.wind-west.wind-med .weather-8{left:245.4545454545px}@keyframes falling-8-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:336.3636363636px}}.wind-west.wind-high .weather-8{left:200px}@keyframes falling-8-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:381.8181818182px}}.weather-9{left:327.2727272727px}@keyframes falling-9{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:339.7727272727px}}.wind-east .weather-9{left:327.2727272727px}@keyframes falling-9-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:304.5454545455px}}.wind-east.wind-med .weather-9{left:372.7272727273px}@keyframes falling-9-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:281.8181818182px}}.wind-east.wind-high .weather-9{left:418.1818181818px}@keyframes falling-9-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.wind-west .weather-9{left:236.3636363636px}@keyframes falling-9-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:418.1818181818px}}.wind-west.wind-med .weather-9{left:281.8181818182px}@keyframes falling-9-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:372.7272727273px}}.wind-west.wind-high .weather-9{left:236.3636363636px}@keyframes falling-9-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:418.1818181818px}}.weather-10{left:363.6363636364px}@keyframes falling-10{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:376.1363636364px}}.wind-east .weather-10{left:363.6363636364px}@keyframes falling-10-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:340.9090909091px}}.wind-east.wind-med .weather-10{left:409.0909090909px}@keyframes falling-10-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:318.1818181818px}}.wind-east.wind-high .weather-10{left:454.5454545455px}@keyframes falling-10-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.wind-west .weather-10{left:272.7272727273px}@keyframes falling-10-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:454.5454545455px}}.wind-west.wind-med .weather-10{left:318.1818181818px}@keyframes falling-10-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:409.0909090909px}}.wind-west.wind-high .weather-10{left:272.7272727273px}@keyframes falling-10-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:454.5454545455px}}.tiny.weather-1{animation:falling-1 2.6s infinite linear 0.1s}.wind-east .tiny.weather-1{animation:falling-1-east 2.6s infinite linear 0.1s}.wind-east.wind-med .tiny.weather-1{animation:falling-1-east-med 2.6s infinite linear 0.1s}.wind-east.wind-high .tiny.weather-1{animation:falling-1-east-high 2.6s infinite linear 0.1s}.wind-west .tiny.weather-1{animation:falling-1-west 2.6s infinite linear 0.1s}.wind-west.wind-med .tiny.weather-1{animation:falling-1-west-med 2.6s infinite linear 0.1s}.wind-west.wind-high .tiny.weather-1{animation:falling-1-west-high 2.6s infinite linear 0.1s}.tiny.weather-2{animation:falling-2 2.3s infinite linear 1s}.wind-east .tiny.weather-2{animation:falling-2-east 2.3s infinite linear 1s}.wind-east.wind-med .tiny.weather-2{animation:falling-2-east-med 2.3s infinite linear 1s}.wind-east.wind-high .tiny.weather-2{animation:falling-2-east-high 2.3s infinite linear 1s}.wind-west .tiny.weather-2{animation:falling-2-west 2.3s infinite linear 1s}.wind-west.wind-med .tiny.weather-2{animation:falling-2-west-med 2.3s infinite linear 1s}.wind-west.wind-high .tiny.weather-2{animation:falling-2-west-high 2.3s infinite linear 1s}.tiny.weather-3{animation:falling-3 2s infinite linear 0.1s}.wind-east .tiny.weather-3{animation:falling-3-east 2s infinite linear 0.1s}.wind-east.wind-med .tiny.weather-3{animation:falling-3-east-med 2s infinite linear 0.1s}.wind-east.wind-high .tiny.weather-3{animation:falling-3-east-high 2s infinite linear 0.1s}.wind-west .tiny.weather-3{animation:falling-3-west 2s infinite linear 0.1s}.wind-west.wind-med .tiny.weather-3{animation:falling-3-west-med 2s infinite linear 0.1s}.wind-west.wind-high .tiny.weather-3{animation:falling-3-west-high 2s infinite linear 0.1s}.tiny.weather-4{animation:falling-4 2.7s infinite linear 1.1s}.wind-east .tiny.weather-4{animation:falling-4-east 2.7s infinite linear 1.1s}.wind-east.wind-med .tiny.weather-4{animation:falling-4-east-med 2.7s infinite linear 1.1s}.wind-east.wind-high .tiny.weather-4{animation:falling-4-east-high 2.7s infinite linear 1.1s}.wind-west .tiny.weather-4{animation:falling-4-west 2.7s infinite linear 1.1s}.wind-west.wind-med .tiny.weather-4{animation:falling-4-west-med 2.7s infinite linear 1.1s}.wind-west.wind-high .tiny.weather-4{animation:falling-4-west-high 2.7s infinite linear 1.1s}.tiny.weather-5{animation:falling-5 1.5s infinite linear 0.2s}.wind-east .tiny.weather-5{animation:falling-5-east 1.5s infinite linear 0.2s}.wind-east.wind-med .tiny.weather-5{animation:falling-5-east-med 1.5s infinite linear 0.2s}.wind-east.wind-high .tiny.weather-5{animation:falling-5-east-high 1.5s infinite linear 0.2s}.wind-west .tiny.weather-5{animation:falling-5-west 1.5s infinite linear 0.2s}.wind-west.wind-med .tiny.weather-5{animation:falling-5-west-med 1.5s infinite linear 0.2s}.wind-west.wind-high .tiny.weather-5{animation:falling-5-west-high 1.5s infinite linear 0.2s}.tiny.weather-6{animation:falling-6 2.6s infinite linear 1.3s}.wind-east .tiny.weather-6{animation:falling-6-east 2.6s infinite linear 1.3s}.wind-east.wind-med .tiny.weather-6{animation:falling-6-east-med 2.6s infinite linear 1.3s}.wind-east.wind-high .tiny.weather-6{animation:falling-6-east-high 2.6s infinite linear 1.3s}.wind-west .tiny.weather-6{animation:falling-6-west 2.6s infinite linear 1.3s}.wind-west.wind-med .tiny.weather-6{animation:falling-6-west-med 2.6s infinite linear 1.3s}.wind-west.wind-high .tiny.weather-6{animation:falling-6-west-high 2.6s infinite linear 1.3s}.tiny.weather-7{animation:falling-7 1.7s infinite linear 0.6s}.wind-east .tiny.weather-7{animation:falling-7-east 1.7s infinite linear 0.6s}.wind-east.wind-med .tiny.weather-7{animation:falling-7-east-med 1.7s infinite linear 0.6s}.wind-east.wind-high .tiny.weather-7{animation:falling-7-east-high 1.7s infinite linear 0.6s}.wind-west .tiny.weather-7{animation:falling-7-west 1.7s infinite linear 0.6s}.wind-west.wind-med .tiny.weather-7{animation:falling-7-west-med 1.7s infinite linear 0.6s}.wind-west.wind-high .tiny.weather-7{animation:falling-7-west-high 1.7s infinite linear 0.6s}.tiny.weather-8{animation:falling-8 2.2s infinite linear 1.4s}.wind-east .tiny.weather-8{animation:falling-8-east 2.2s infinite linear 1.4s}.wind-east.wind-med .tiny.weather-8{animation:falling-8-east-med 2.2s infinite linear 1.4s}.wind-east.wind-high .tiny.weather-8{animation:falling-8-east-high 2.2s infinite linear 1.4s}.wind-west .tiny.weather-8{animation:falling-8-west 2.2s infinite linear 1.4s}.wind-west.wind-med .tiny.weather-8{animation:falling-8-west-med 2.2s infinite linear 1.4s}.wind-west.wind-high .tiny.weather-8{animation:falling-8-west-high 2.2s infinite linear 1.4s}.tiny.weather-9{animation:falling-9 1.1s infinite linear 1s}.wind-east .tiny.weather-9{animation:falling-9-east 1.1s infinite linear 1s}.wind-east.wind-med .tiny.weather-9{animation:falling-9-east-med 1.1s infinite linear 1s}.wind-east.wind-high .tiny.weather-9{animation:falling-9-east-high 1.1s infinite linear 1s}.wind-west .tiny.weather-9{animation:falling-9-west 1.1s infinite linear 1s}.wind-west.wind-med .tiny.weather-9{animation:falling-9-west-med 1.1s infinite linear 1s}.wind-west.wind-high .tiny.weather-9{animation:falling-9-west-high 1.1s infinite linear 1s}.tiny.weather-10{animation:falling-10 1.2s infinite linear 0.6s}.wind-east .tiny.weather-10{animation:falling-10-east 1.2s infinite linear 0.6s}.wind-east.wind-med .tiny.weather-10{animation:falling-10-east-med 1.2s infinite linear 0.6s}.wind-east.wind-high .tiny.weather-10{animation:falling-10-east-high 1.2s infinite linear 0.6s}.wind-west .tiny.weather-10{animation:falling-10-west 1.2s infinite linear 0.6s}.wind-west.wind-med .tiny.weather-10{animation:falling-10-west-med 1.2s infinite linear 0.6s}.wind-west.wind-high .tiny.weather-10{animation:falling-10-west-high 1.2s infinite linear 0.6s}.small.weather{height:26px;width:13px;background:rgba(100,130,255,.75)}.small.weather-1{animation:falling-1 1.4s infinite linear 0.2s}.wind-east .small.weather-1{animation:falling-1-east 1.4s infinite linear 0.2s}.wind-east.wind-med .small.weather-1{animation:falling-1-east-med 1.4s infinite linear 0.2s}.wind-east.wind-high .small.weather-1{animation:falling-1-east-high 1.4s infinite linear 0.2s}.wind-west .small.weather-1{animation:falling-1-west 1.4s infinite linear 0.2s}.wind-west.wind-med .small.weather-1{animation:falling-1-west-med 1.4s infinite linear 0.2s}.wind-west.wind-high .small.weather-1{animation:falling-1-west-high 1.4s infinite linear 0.2s}.small.weather-2{animation:falling-2 2.2s infinite linear 0.6s}.wind-east .small.weather-2{animation:falling-2-east 2.2s infinite linear 0.6s}.wind-east.wind-med .small.weather-2{animation:falling-2-east-med 2.2s infinite linear 0.6s}.wind-east.wind-high .small.weather-2{animation:falling-2-east-high 2.2s infinite linear 0.6s}.wind-west .small.weather-2{animation:falling-2-west 2.2s infinite linear 0.6s}.wind-west.wind-med .small.weather-2{animation:falling-2-west-med 2.2s infinite linear 0.6s}.wind-west.wind-high .small.weather-2{animation:falling-2-west-high 2.2s infinite linear 0.6s}.small.weather-3{animation:falling-3 2.4s infinite linear 1.3s}.wind-east .small.weather-3{animation:falling-3-east 2.4s infinite linear 1.3s}.wind-east.wind-med .small.weather-3{animation:falling-3-east-med 2.4s infinite linear 1.3s}.wind-east.wind-high .small.weather-3{animation:falling-3-east-high 2.4s infinite linear 1.3s}.wind-west .small.weather-3{animation:falling-3-west 2.4s infinite linear 1.3s}.wind-west.wind-med .small.weather-3{animation:falling-3-west-med 2.4s infinite linear 1.3s}.wind-west.wind-high .small.weather-3{animation:falling-3-west-high 2.4s infinite linear 1.3s}.small.weather-4{animation:falling-4 1.6s infinite linear 0.5s}.wind-east .small.weather-4{animation:falling-4-east 1.6s infinite linear 0.5s}.wind-east.wind-med .small.weather-4{animation:falling-4-east-med 1.6s infinite linear 0.5s}.wind-east.wind-high .small.weather-4{animation:falling-4-east-high 1.6s infinite linear 0.5s}.wind-west .small.weather-4{animation:falling-4-west 1.6s infinite linear 0.5s}.wind-west.wind-med .small.weather-4{animation:falling-4-west-med 1.6s infinite linear 0.5s}.wind-west.wind-high .small.weather-4{animation:falling-4-west-high 1.6s infinite linear 0.5s}.small.weather-5{animation:falling-5 1.9s infinite linear 1.1s}.wind-east .small.weather-5{animation:falling-5-east 1.9s infinite linear 1.1s}.wind-east.wind-med .small.weather-5{animation:falling-5-east-med 1.9s infinite linear 1.1s}.wind-east.wind-high .small.weather-5{animation:falling-5-east-high 1.9s infinite linear 1.1s}.wind-west .small.weather-5{animation:falling-5-west 1.9s infinite linear 1.1s}.wind-west.wind-med .small.weather-5{animation:falling-5-west-med 1.9s infinite linear 1.1s}.wind-west.wind-high .small.weather-5{animation:falling-5-west-high 1.9s infinite linear 1.1s}.small.weather-6{animation:falling-6 3s infinite linear 1s}.wind-east .small.weather-6{animation:falling-6-east 3s infinite linear 1s}.wind-east.wind-med .small.weather-6{animation:falling-6-east-med 3s infinite linear 1s}.wind-east.wind-high .small.weather-6{animation:falling-6-east-high 3s infinite linear 1s}.wind-west .small.weather-6{animation:falling-6-west 3s infinite linear 1s}.wind-west.wind-med .small.weather-6{animation:falling-6-west-med 3s infinite linear 1s}.wind-west.wind-high .small.weather-6{animation:falling-6-west-high 3s infinite linear 1s}.small.weather-7{animation:falling-7 2.7s infinite linear 0.1s}.wind-east .small.weather-7{animation:falling-7-east 2.7s infinite linear 0.1s}.wind-east.wind-med .small.weather-7{animation:falling-7-east-med 2.7s infinite linear 0.1s}.wind-east.wind-high .small.weather-7{animation:falling-7-east-high 2.7s infinite linear 0.1s}.wind-west .small.weather-7{animation:falling-7-west 2.7s infinite linear 0.1s}.wind-west.wind-med .small.weather-7{animation:falling-7-west-med 2.7s infinite linear 0.1s}.wind-west.wind-high .small.weather-7{animation:falling-7-west-high 2.7s infinite linear 0.1s}.small.weather-8{animation:falling-8 2.5s infinite linear 1.1s}.wind-east .small.weather-8{animation:falling-8-east 2.5s infinite linear 1.1s}.wind-east.wind-med .small.weather-8{animation:falling-8-east-med 2.5s infinite linear 1.1s}.wind-east.wind-high .small.weather-8{animation:falling-8-east-high 2.5s infinite linear 1.1s}.wind-west .small.weather-8{animation:falling-8-west 2.5s infinite linear 1.1s}.wind-west.wind-med .small.weather-8{animation:falling-8-west-med 2.5s infinite linear 1.1s}.wind-west.wind-high .small.weather-8{animation:falling-8-west-high 2.5s infinite linear 1.1s}.small.weather-9{animation:falling-9 2.9s infinite linear 1.2s}.wind-east .small.weather-9{animation:falling-9-east 2.9s infinite linear 1.2s}.wind-east.wind-med .small.weather-9{animation:falling-9-east-med 2.9s infinite linear 1.2s}.wind-east.wind-high .small.weather-9{animation:falling-9-east-high 2.9s infinite linear 1.2s}.wind-west .small.weather-9{animation:falling-9-west 2.9s infinite linear 1.2s}.wind-west.wind-med .small.weather-9{animation:falling-9-west-med 2.9s infinite linear 1.2s}.wind-west.wind-high .small.weather-9{animation:falling-9-west-high 2.9s infinite linear 1.2s}.small.weather-10{animation:falling-10 1.3s infinite linear 0.6s}.wind-east .small.weather-10{animation:falling-10-east 1.3s infinite linear 0.6s}.wind-east.wind-med .small.weather-10{animation:falling-10-east-med 1.3s infinite linear 0.6s}.wind-east.wind-high .small.weather-10{animation:falling-10-east-high 1.3s infinite linear 0.6s}.wind-west .small.weather-10{animation:falling-10-west 1.3s infinite linear 0.6s}.wind-west.wind-med .small.weather-10{animation:falling-10-west-med 1.3s infinite linear 0.6s}.wind-west.wind-high .small.weather-10{animation:falling-10-west-high 1.3s infinite linear 0.6s}.large.weather{height:30px;width:16px;background:rgba(100,130,255,.9)}.large.weather-1{animation:falling-1 1.2s infinite linear 0.7s}.wind-east .large.weather-1{animation:falling-1-east 1.2s infinite linear 0.7s}.wind-east.wind-med .large.weather-1{animation:falling-1-east-med 1.2s infinite linear 0.7s}.wind-east.wind-high .large.weather-1{animation:falling-1-east-high 1.2s infinite linear 0.7s}.wind-west .large.weather-1{animation:falling-1-west 1.2s infinite linear 0.7s}.wind-west.wind-med .large.weather-1{animation:falling-1-west-med 1.2s infinite linear 0.7s}.wind-west.wind-high .large.weather-1{animation:falling-1-west-high 1.2s infinite linear 0.7s}.large.weather-2{animation:falling-2 2.3s infinite linear 1.2s}.wind-east .large.weather-2{animation:falling-2-east 2.3s infinite linear 1.2s}.wind-east.wind-med .large.weather-2{animation:falling-2-east-med 2.3s infinite linear 1.2s}.wind-east.wind-high .large.weather-2{animation:falling-2-east-high 2.3s infinite linear 1.2s}.wind-west .large.weather-2{animation:falling-2-west 2.3s infinite linear 1.2s}.wind-west.wind-med .large.weather-2{animation:falling-2-west-med 2.3s infinite linear 1.2s}.wind-west.wind-high .large.weather-2{animation:falling-2-west-high 2.3s infinite linear 1.2s}.large.weather-3{animation:falling-3 1.7s infinite linear 1.2s}.wind-east .large.weather-3{animation:falling-3-east 1.7s infinite linear 1.2s}.wind-east.wind-med .large.weather-3{animation:falling-3-east-med 1.7s infinite linear 1.2s}.wind-east.wind-high .large.weather-3{animation:falling-3-east-high 1.7s infinite linear 1.2s}.wind-west .large.weather-3{animation:falling-3-west 1.7s infinite linear 1.2s}.wind-west.wind-med .large.weather-3{animation:falling-3-west-med 1.7s infinite linear 1.2s}.wind-west.wind-high .large.weather-3{animation:falling-3-west-high 1.7s infinite linear 1.2s}.large.weather-4{animation:falling-4 2.1s infinite linear 1.5s}.wind-east .large.weather-4{animation:falling-4-east 2.1s infinite linear 1.5s}.wind-east.wind-med .large.weather-4{animation:falling-4-east-med 2.1s infinite linear 1.5s}.wind-east.wind-high .large.weather-4{animation:falling-4-east-high 2.1s infinite linear 1.5s}.wind-west .large.weather-4{animation:falling-4-west 2.1s infinite linear 1.5s}.wind-west.wind-med .large.weather-4{animation:falling-4-west-med 2.1s infinite linear 1.5s}.wind-west.wind-high .large.weather-4{animation:falling-4-west-high 2.1s infinite linear 1.5s}.large.weather-5{animation:falling-5 1.3s infinite linear 0.4s}.wind-east .large.weather-5{animation:falling-5-east 1.3s infinite linear 0.4s}.wind-east.wind-med .large.weather-5{animation:falling-5-east-med 1.3s infinite linear 0.4s}.wind-east.wind-high .large.weather-5{animation:falling-5-east-high 1.3s infinite linear 0.4s}.wind-west .large.weather-5{animation:falling-5-west 1.3s infinite linear 0.4s}.wind-west.wind-med .large.weather-5{animation:falling-5-west-med 1.3s infinite linear 0.4s}.wind-west.wind-high .large.weather-5{animation:falling-5-west-high 1.3s infinite linear 0.4s}.large.weather-6{animation:falling-6 2.1s infinite linear 1.2s}.wind-east .large.weather-6{animation:falling-6-east 2.1s infinite linear 1.2s}.wind-east.wind-med .large.weather-6{animation:falling-6-east-med 2.1s infinite linear 1.2s}.wind-east.wind-high .large.weather-6{animation:falling-6-east-high 2.1s infinite linear 1.2s}.wind-west .large.weather-6{animation:falling-6-west 2.1s infinite linear 1.2s}.wind-west.wind-med .large.weather-6{animation:falling-6-west-med 2.1s infinite linear 1.2s}.wind-west.wind-high .large.weather-6{animation:falling-6-west-high 2.1s infinite linear 1.2s}.large.weather-7{animation:falling-7 2.2s infinite linear 1.1s}.wind-east .large.weather-7{animation:falling-7-east 2.2s infinite linear 1.1s}.wind-east.wind-med .large.weather-7{animation:falling-7-east-med 2.2s infinite linear 1.1s}.wind-east.wind-high .large.weather-7{animation:falling-7-east-high 2.2s infinite linear 1.1s}.wind-west .large.weather-7{animation:falling-7-west 2.2s infinite linear 1.1s}.wind-west.wind-med .large.weather-7{animation:falling-7-west-med 2.2s infinite linear 1.1s}.wind-west.wind-high .large.weather-7{animation:falling-7-west-high 2.2s infinite linear 1.1s}.large.weather-8{animation:falling-8 1.7s infinite linear 1.1s}.wind-east .large.weather-8{animation:falling-8-east 1.7s infinite linear 1.1s}.wind-east.wind-med .large.weather-8{animation:falling-8-east-med 1.7s infinite linear 1.1s}.wind-east.wind-high .large.weather-8{animation:falling-8-east-high 1.7s infinite linear 1.1s}.wind-west .large.weather-8{animation:falling-8-west 1.7s infinite linear 1.1s}.wind-west.wind-med .large.weather-8{animation:falling-8-west-med 1.7s infinite linear 1.1s}.wind-west.wind-high .large.weather-8{animation:falling-8-west-high 1.7s infinite linear 1.1s}.large.weather-9{animation:falling-9 2.1s infinite linear 1.5s}.wind-east .large.weather-9{animation:falling-9-east 2.1s infinite linear 1.5s}.wind-east.wind-med .large.weather-9{animation:falling-9-east-med 2.1s infinite linear 1.5s}.wind-east.wind-high .large.weather-9{animation:falling-9-east-high 2.1s infinite linear 1.5s}.wind-west .large.weather-9{animation:falling-9-west 2.1s infinite linear 1.5s}.wind-west.wind-med .large.weather-9{animation:falling-9-west-med 2.1s infinite linear 1.5s}.wind-west.wind-high .large.weather-9{animation:falling-9-west-high 2.1s infinite linear 1.5s}.large.weather-10{animation:falling-10 1.6s infinite linear 1.5s}.wind-east .large.weather-10{animation:falling-10-east 1.6s infinite linear 1.5s}.wind-east.wind-med .large.weather-10{animation:falling-10-east-med 1.6s infinite linear 1.5s}.wind-east.wind-high .large.weather-10{animation:falling-10-east-high 1.6s infinite linear 1.5s}.wind-west .large.weather-10{animation:falling-10-west 1.6s infinite linear 1.5s}.wind-west.wind-med .large.weather-10{animation:falling-10-west-med 1.6s infinite linear 1.5s}.wind-west.wind-high .large.weather-10{animation:falling-10-west-high 1.6s infinite linear 1.5s}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],32:[function(require,module,exports){
var css = ".cloud,.puff,.cloud:after,.puff:after{position:absolute;background:hsla(0,0%,100%,.8);border-radius:50%;z-index:7}.light .cloud,.light .puff,.light .cloud:after,.light .puff:after{background:hsla(0,0%,100%,.7);transform:scale(0.7) translateY(-30%)}.heavy .cloud,.heavy .puff,.heavy .cloud:after,.heavy .puff:after{background:hsla(0,0%,100%,.9);transform:scale(1.6) translateY(-30%)}.isFalling .cloud,.isFalling .puff,.isFalling .cloud:after,.isFalling .puff:after{background:hsla(0,0%,100%,.8)}.sunrise.isFalling,.sunrise:not(.mist):not(.smoke),.sunset.isFalling,.sunset:not(.mist):not(.smoke){background:linear-gradient(rgba(255, 170, 85, 0.2), rgba(153, 102, 255, 0.2), #ccf)}.cloud,.cloud:after{height:var(--base-width);filter:blur(calc(var(--base-width) * 0.1))}.puff,.puff:after{height:calc(var(--base-width)*.8);width:calc(var(--base-width)*2.5);filter:blur(calc(var(--base-width) * 0.15))}.cloud.one{top:calc(var(--base-width)*-0.1);left:calc(var(--base-width)*-0.3);width:calc(var(--base-width)*5)}.cloud.one:after{width:calc(var(--base-width)*5)}.cloud.two{top:calc(var(--base-width)*.4);left:calc(var(--base-width)*.8);width:calc(var(--base-width)*3)}.cloud.two:after{width:calc(var(--base-width)*3)}.cloud.three{top:calc(var(--base-width)*.8);left:calc(var(--base-width)*1.8);width:calc(var(--base-width)*4)}.cloud.three:after{width:calc(var(--base-width)*4)}.puff.one{top:calc(var(--base-width)*1.2);left:calc(var(--base-width)*.2)}.puff.two{top:calc(var(--base-width)*1.4);left:calc(var(--base-width)*1.2)}.puff.three{top:calc(var(--base-width)*.5);left:calc(var(--base-width)*3.3)}.isFalling .weather{z-index:6;position:absolute;top:calc(var(--frame-width)/-40);opacity:0;border-radius:50%}.tiny.weather{height:16px;width:8px;background:rgba(100,130,255,.6)}.weather-1{left:36.3636363636px}@keyframes falling-1{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:48.8636363636px}}.wind-east .weather-1{left:36.3636363636px}@keyframes falling-1-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:13.6363636364px}}.wind-east.wind-med .weather-1{left:81.8181818182px}@keyframes falling-1-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-9.0909090909px}}.wind-east.wind-high .weather-1{left:127.2727272727px}@keyframes falling-1-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-54.5454545455px}}.wind-west .weather-1{left:-54.5454545455px}@keyframes falling-1-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.wind-west.wind-med .weather-1{left:-9.0909090909px}@keyframes falling-1-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:81.8181818182px}}.wind-west.wind-high .weather-1{left:-54.5454545455px}@keyframes falling-1-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.weather-2{left:72.7272727273px}@keyframes falling-2{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:85.2272727273px}}.wind-east .weather-2{left:72.7272727273px}@keyframes falling-2-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:50px}}.wind-east.wind-med .weather-2{left:118.1818181818px}@keyframes falling-2-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:27.2727272727px}}.wind-east.wind-high .weather-2{left:163.6363636364px}@keyframes falling-2-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-18.1818181818px}}.wind-west .weather-2{left:-18.1818181818px}@keyframes falling-2-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.wind-west.wind-med .weather-2{left:27.2727272727px}@keyframes falling-2-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:118.1818181818px}}.wind-west.wind-high .weather-2{left:-18.1818181818px}@keyframes falling-2-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.weather-3{left:109.0909090909px}@keyframes falling-3{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:121.5909090909px}}.wind-east .weather-3{left:109.0909090909px}@keyframes falling-3-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:86.3636363636px}}.wind-east.wind-med .weather-3{left:154.5454545455px}@keyframes falling-3-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:63.6363636364px}}.wind-east.wind-high .weather-3{left:200px}@keyframes falling-3-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:18.1818181818px}}.wind-west .weather-3{left:18.1818181818px}@keyframes falling-3-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.wind-west.wind-med .weather-3{left:63.6363636364px}@keyframes falling-3-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:154.5454545455px}}.wind-west.wind-high .weather-3{left:18.1818181818px}@keyframes falling-3-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.weather-4{left:145.4545454545px}@keyframes falling-4{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:157.9545454545px}}.wind-east .weather-4{left:145.4545454545px}@keyframes falling-4-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:122.7272727273px}}.wind-east.wind-med .weather-4{left:190.9090909091px}@keyframes falling-4-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:100px}}.wind-east.wind-high .weather-4{left:236.3636363636px}@keyframes falling-4-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:54.5454545455px}}.wind-west .weather-4{left:54.5454545455px}@keyframes falling-4-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.wind-west.wind-med .weather-4{left:100px}@keyframes falling-4-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:190.9090909091px}}.wind-west.wind-high .weather-4{left:54.5454545455px}@keyframes falling-4-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.weather-5{left:181.8181818182px}@keyframes falling-5{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:194.3181818182px}}.wind-east .weather-5{left:181.8181818182px}@keyframes falling-5-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:159.0909090909px}}.wind-east.wind-med .weather-5{left:227.2727272727px}@keyframes falling-5-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:136.3636363636px}}.wind-east.wind-high .weather-5{left:272.7272727273px}@keyframes falling-5-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:90.9090909091px}}.wind-west .weather-5{left:90.9090909091px}@keyframes falling-5-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.wind-west.wind-med .weather-5{left:136.3636363636px}@keyframes falling-5-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:227.2727272727px}}.wind-west.wind-high .weather-5{left:90.9090909091px}@keyframes falling-5-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.weather-6{left:218.1818181818px}@keyframes falling-6{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:230.6818181818px}}.wind-east .weather-6{left:218.1818181818px}@keyframes falling-6-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:195.4545454545px}}.wind-east.wind-med .weather-6{left:263.6363636364px}@keyframes falling-6-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:172.7272727273px}}.wind-east.wind-high .weather-6{left:309.0909090909px}@keyframes falling-6-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.wind-west .weather-6{left:127.2727272727px}@keyframes falling-6-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:309.0909090909px}}.wind-west.wind-med .weather-6{left:172.7272727273px}@keyframes falling-6-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:263.6363636364px}}.wind-west.wind-high .weather-6{left:127.2727272727px}@keyframes falling-6-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:309.0909090909px}}.weather-7{left:254.5454545455px}@keyframes falling-7{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:267.0454545455px}}.wind-east .weather-7{left:254.5454545455px}@keyframes falling-7-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:231.8181818182px}}.wind-east.wind-med .weather-7{left:300px}@keyframes falling-7-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:209.0909090909px}}.wind-east.wind-high .weather-7{left:345.4545454545px}@keyframes falling-7-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.wind-west .weather-7{left:163.6363636364px}@keyframes falling-7-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:345.4545454545px}}.wind-west.wind-med .weather-7{left:209.0909090909px}@keyframes falling-7-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:300px}}.wind-west.wind-high .weather-7{left:163.6363636364px}@keyframes falling-7-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:345.4545454545px}}.weather-8{left:290.9090909091px}@keyframes falling-8{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:303.4090909091px}}.wind-east .weather-8{left:290.9090909091px}@keyframes falling-8-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:268.1818181818px}}.wind-east.wind-med .weather-8{left:336.3636363636px}@keyframes falling-8-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:245.4545454545px}}.wind-east.wind-high .weather-8{left:381.8181818182px}@keyframes falling-8-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.wind-west .weather-8{left:200px}@keyframes falling-8-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:381.8181818182px}}.wind-west.wind-med .weather-8{left:245.4545454545px}@keyframes falling-8-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:336.3636363636px}}.wind-west.wind-high .weather-8{left:200px}@keyframes falling-8-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:381.8181818182px}}.weather-9{left:327.2727272727px}@keyframes falling-9{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:339.7727272727px}}.wind-east .weather-9{left:327.2727272727px}@keyframes falling-9-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:304.5454545455px}}.wind-east.wind-med .weather-9{left:372.7272727273px}@keyframes falling-9-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:281.8181818182px}}.wind-east.wind-high .weather-9{left:418.1818181818px}@keyframes falling-9-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.wind-west .weather-9{left:236.3636363636px}@keyframes falling-9-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:418.1818181818px}}.wind-west.wind-med .weather-9{left:281.8181818182px}@keyframes falling-9-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:372.7272727273px}}.wind-west.wind-high .weather-9{left:236.3636363636px}@keyframes falling-9-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:418.1818181818px}}.weather-10{left:363.6363636364px}@keyframes falling-10{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:376.1363636364px}}.wind-east .weather-10{left:363.6363636364px}@keyframes falling-10-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:340.9090909091px}}.wind-east.wind-med .weather-10{left:409.0909090909px}@keyframes falling-10-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:318.1818181818px}}.wind-east.wind-high .weather-10{left:454.5454545455px}@keyframes falling-10-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.wind-west .weather-10{left:272.7272727273px}@keyframes falling-10-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:454.5454545455px}}.wind-west.wind-med .weather-10{left:318.1818181818px}@keyframes falling-10-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:409.0909090909px}}.wind-west.wind-high .weather-10{left:272.7272727273px}@keyframes falling-10-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:454.5454545455px}}.tiny.weather-1{animation:falling-1 2.4s infinite linear 1.3s}.wind-east .tiny.weather-1{animation:falling-1-east 2.4s infinite linear 1.3s}.wind-east.wind-med .tiny.weather-1{animation:falling-1-east-med 2.4s infinite linear 1.3s}.wind-east.wind-high .tiny.weather-1{animation:falling-1-east-high 2.4s infinite linear 1.3s}.wind-west .tiny.weather-1{animation:falling-1-west 2.4s infinite linear 1.3s}.wind-west.wind-med .tiny.weather-1{animation:falling-1-west-med 2.4s infinite linear 1.3s}.wind-west.wind-high .tiny.weather-1{animation:falling-1-west-high 2.4s infinite linear 1.3s}.tiny.weather-2{animation:falling-2 2.7s infinite linear 0.6s}.wind-east .tiny.weather-2{animation:falling-2-east 2.7s infinite linear 0.6s}.wind-east.wind-med .tiny.weather-2{animation:falling-2-east-med 2.7s infinite linear 0.6s}.wind-east.wind-high .tiny.weather-2{animation:falling-2-east-high 2.7s infinite linear 0.6s}.wind-west .tiny.weather-2{animation:falling-2-west 2.7s infinite linear 0.6s}.wind-west.wind-med .tiny.weather-2{animation:falling-2-west-med 2.7s infinite linear 0.6s}.wind-west.wind-high .tiny.weather-2{animation:falling-2-west-high 2.7s infinite linear 0.6s}.tiny.weather-3{animation:falling-3 1.2s infinite linear 0.3s}.wind-east .tiny.weather-3{animation:falling-3-east 1.2s infinite linear 0.3s}.wind-east.wind-med .tiny.weather-3{animation:falling-3-east-med 1.2s infinite linear 0.3s}.wind-east.wind-high .tiny.weather-3{animation:falling-3-east-high 1.2s infinite linear 0.3s}.wind-west .tiny.weather-3{animation:falling-3-west 1.2s infinite linear 0.3s}.wind-west.wind-med .tiny.weather-3{animation:falling-3-west-med 1.2s infinite linear 0.3s}.wind-west.wind-high .tiny.weather-3{animation:falling-3-west-high 1.2s infinite linear 0.3s}.tiny.weather-4{animation:falling-4 1.4s infinite linear 0.9s}.wind-east .tiny.weather-4{animation:falling-4-east 1.4s infinite linear 0.9s}.wind-east.wind-med .tiny.weather-4{animation:falling-4-east-med 1.4s infinite linear 0.9s}.wind-east.wind-high .tiny.weather-4{animation:falling-4-east-high 1.4s infinite linear 0.9s}.wind-west .tiny.weather-4{animation:falling-4-west 1.4s infinite linear 0.9s}.wind-west.wind-med .tiny.weather-4{animation:falling-4-west-med 1.4s infinite linear 0.9s}.wind-west.wind-high .tiny.weather-4{animation:falling-4-west-high 1.4s infinite linear 0.9s}.tiny.weather-5{animation:falling-5 2s infinite linear 1.5s}.wind-east .tiny.weather-5{animation:falling-5-east 2s infinite linear 1.5s}.wind-east.wind-med .tiny.weather-5{animation:falling-5-east-med 2s infinite linear 1.5s}.wind-east.wind-high .tiny.weather-5{animation:falling-5-east-high 2s infinite linear 1.5s}.wind-west .tiny.weather-5{animation:falling-5-west 2s infinite linear 1.5s}.wind-west.wind-med .tiny.weather-5{animation:falling-5-west-med 2s infinite linear 1.5s}.wind-west.wind-high .tiny.weather-5{animation:falling-5-west-high 2s infinite linear 1.5s}.tiny.weather-6{animation:falling-6 2.4s infinite linear 1s}.wind-east .tiny.weather-6{animation:falling-6-east 2.4s infinite linear 1s}.wind-east.wind-med .tiny.weather-6{animation:falling-6-east-med 2.4s infinite linear 1s}.wind-east.wind-high .tiny.weather-6{animation:falling-6-east-high 2.4s infinite linear 1s}.wind-west .tiny.weather-6{animation:falling-6-west 2.4s infinite linear 1s}.wind-west.wind-med .tiny.weather-6{animation:falling-6-west-med 2.4s infinite linear 1s}.wind-west.wind-high .tiny.weather-6{animation:falling-6-west-high 2.4s infinite linear 1s}.tiny.weather-7{animation:falling-7 1.9s infinite linear 1.1s}.wind-east .tiny.weather-7{animation:falling-7-east 1.9s infinite linear 1.1s}.wind-east.wind-med .tiny.weather-7{animation:falling-7-east-med 1.9s infinite linear 1.1s}.wind-east.wind-high .tiny.weather-7{animation:falling-7-east-high 1.9s infinite linear 1.1s}.wind-west .tiny.weather-7{animation:falling-7-west 1.9s infinite linear 1.1s}.wind-west.wind-med .tiny.weather-7{animation:falling-7-west-med 1.9s infinite linear 1.1s}.wind-west.wind-high .tiny.weather-7{animation:falling-7-west-high 1.9s infinite linear 1.1s}.tiny.weather-8{animation:falling-8 2.7s infinite linear 0.3s}.wind-east .tiny.weather-8{animation:falling-8-east 2.7s infinite linear 0.3s}.wind-east.wind-med .tiny.weather-8{animation:falling-8-east-med 2.7s infinite linear 0.3s}.wind-east.wind-high .tiny.weather-8{animation:falling-8-east-high 2.7s infinite linear 0.3s}.wind-west .tiny.weather-8{animation:falling-8-west 2.7s infinite linear 0.3s}.wind-west.wind-med .tiny.weather-8{animation:falling-8-west-med 2.7s infinite linear 0.3s}.wind-west.wind-high .tiny.weather-8{animation:falling-8-west-high 2.7s infinite linear 0.3s}.tiny.weather-9{animation:falling-9 2.4s infinite linear 1.1s}.wind-east .tiny.weather-9{animation:falling-9-east 2.4s infinite linear 1.1s}.wind-east.wind-med .tiny.weather-9{animation:falling-9-east-med 2.4s infinite linear 1.1s}.wind-east.wind-high .tiny.weather-9{animation:falling-9-east-high 2.4s infinite linear 1.1s}.wind-west .tiny.weather-9{animation:falling-9-west 2.4s infinite linear 1.1s}.wind-west.wind-med .tiny.weather-9{animation:falling-9-west-med 2.4s infinite linear 1.1s}.wind-west.wind-high .tiny.weather-9{animation:falling-9-west-high 2.4s infinite linear 1.1s}.tiny.weather-10{animation:falling-10 1.7s infinite linear 0.4s}.wind-east .tiny.weather-10{animation:falling-10-east 1.7s infinite linear 0.4s}.wind-east.wind-med .tiny.weather-10{animation:falling-10-east-med 1.7s infinite linear 0.4s}.wind-east.wind-high .tiny.weather-10{animation:falling-10-east-high 1.7s infinite linear 0.4s}.wind-west .tiny.weather-10{animation:falling-10-west 1.7s infinite linear 0.4s}.wind-west.wind-med .tiny.weather-10{animation:falling-10-west-med 1.7s infinite linear 0.4s}.wind-west.wind-high .tiny.weather-10{animation:falling-10-west-high 1.7s infinite linear 0.4s}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],33:[function(require,module,exports){
var css = ".cloud,.puff,.cloud:after,.puff:after{position:absolute;background:hsla(0,0%,100%,.8);border-radius:50%;z-index:7}.light .cloud,.light .puff,.light .cloud:after,.light .puff:after{background:hsla(0,0%,100%,.7);transform:scale(0.7) translateY(-30%)}.heavy .cloud,.heavy .puff,.heavy .cloud:after,.heavy .puff:after{background:hsla(0,0%,100%,.9);transform:scale(1.6) translateY(-30%)}.isFalling .cloud,.isFalling .puff,.isFalling .cloud:after,.isFalling .puff:after{background:hsla(0,0%,100%,.8)}.sunrise.isFalling,.sunrise:not(.mist):not(.smoke),.sunset.isFalling,.sunset:not(.mist):not(.smoke){background:linear-gradient(rgba(255, 170, 85, 0.2), rgba(153, 102, 255, 0.2), #ccf)}.cloud,.cloud:after{height:var(--base-width);filter:blur(calc(var(--base-width) * 0.1))}.puff,.puff:after{height:calc(var(--base-width)*.8);width:calc(var(--base-width)*2.5);filter:blur(calc(var(--base-width) * 0.15))}.cloud.one{top:calc(var(--base-width)*-0.1);left:calc(var(--base-width)*-0.3);width:calc(var(--base-width)*5)}.cloud.one:after{width:calc(var(--base-width)*5)}.cloud.two{top:calc(var(--base-width)*.4);left:calc(var(--base-width)*.8);width:calc(var(--base-width)*3)}.cloud.two:after{width:calc(var(--base-width)*3)}.cloud.three{top:calc(var(--base-width)*.8);left:calc(var(--base-width)*1.8);width:calc(var(--base-width)*4)}.cloud.three:after{width:calc(var(--base-width)*4)}.puff.one{top:calc(var(--base-width)*1.2);left:calc(var(--base-width)*.2)}.puff.two{top:calc(var(--base-width)*1.4);left:calc(var(--base-width)*1.2)}.puff.three{top:calc(var(--base-width)*.5);left:calc(var(--base-width)*3.3)}.isFalling .weather{z-index:6;position:absolute;top:calc(var(--frame-width)/-40);opacity:0;border-radius:50%}.tiny.weather{height:16px;width:8px;background:rgba(100,130,255,.6)}.weather-1{left:36.3636363636px}@keyframes falling-1{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:48.8636363636px}}.wind-east .weather-1{left:36.3636363636px}@keyframes falling-1-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:13.6363636364px}}.wind-east.wind-med .weather-1{left:81.8181818182px}@keyframes falling-1-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-9.0909090909px}}.wind-east.wind-high .weather-1{left:127.2727272727px}@keyframes falling-1-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-54.5454545455px}}.wind-west .weather-1{left:-54.5454545455px}@keyframes falling-1-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.wind-west.wind-med .weather-1{left:-9.0909090909px}@keyframes falling-1-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:81.8181818182px}}.wind-west.wind-high .weather-1{left:-54.5454545455px}@keyframes falling-1-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.weather-2{left:72.7272727273px}@keyframes falling-2{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:85.2272727273px}}.wind-east .weather-2{left:72.7272727273px}@keyframes falling-2-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:50px}}.wind-east.wind-med .weather-2{left:118.1818181818px}@keyframes falling-2-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:27.2727272727px}}.wind-east.wind-high .weather-2{left:163.6363636364px}@keyframes falling-2-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:-18.1818181818px}}.wind-west .weather-2{left:-18.1818181818px}@keyframes falling-2-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.wind-west.wind-med .weather-2{left:27.2727272727px}@keyframes falling-2-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:118.1818181818px}}.wind-west.wind-high .weather-2{left:-18.1818181818px}@keyframes falling-2-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.weather-3{left:109.0909090909px}@keyframes falling-3{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:121.5909090909px}}.wind-east .weather-3{left:109.0909090909px}@keyframes falling-3-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:86.3636363636px}}.wind-east.wind-med .weather-3{left:154.5454545455px}@keyframes falling-3-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:63.6363636364px}}.wind-east.wind-high .weather-3{left:200px}@keyframes falling-3-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:18.1818181818px}}.wind-west .weather-3{left:18.1818181818px}@keyframes falling-3-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.wind-west.wind-med .weather-3{left:63.6363636364px}@keyframes falling-3-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:154.5454545455px}}.wind-west.wind-high .weather-3{left:18.1818181818px}@keyframes falling-3-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.weather-4{left:145.4545454545px}@keyframes falling-4{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:157.9545454545px}}.wind-east .weather-4{left:145.4545454545px}@keyframes falling-4-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:122.7272727273px}}.wind-east.wind-med .weather-4{left:190.9090909091px}@keyframes falling-4-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:100px}}.wind-east.wind-high .weather-4{left:236.3636363636px}@keyframes falling-4-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:54.5454545455px}}.wind-west .weather-4{left:54.5454545455px}@keyframes falling-4-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.wind-west.wind-med .weather-4{left:100px}@keyframes falling-4-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:190.9090909091px}}.wind-west.wind-high .weather-4{left:54.5454545455px}@keyframes falling-4-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.weather-5{left:181.8181818182px}@keyframes falling-5{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:194.3181818182px}}.wind-east .weather-5{left:181.8181818182px}@keyframes falling-5-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:159.0909090909px}}.wind-east.wind-med .weather-5{left:227.2727272727px}@keyframes falling-5-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:136.3636363636px}}.wind-east.wind-high .weather-5{left:272.7272727273px}@keyframes falling-5-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:90.9090909091px}}.wind-west .weather-5{left:90.9090909091px}@keyframes falling-5-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.wind-west.wind-med .weather-5{left:136.3636363636px}@keyframes falling-5-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:227.2727272727px}}.wind-west.wind-high .weather-5{left:90.9090909091px}@keyframes falling-5-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.weather-6{left:218.1818181818px}@keyframes falling-6{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:230.6818181818px}}.wind-east .weather-6{left:218.1818181818px}@keyframes falling-6-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:195.4545454545px}}.wind-east.wind-med .weather-6{left:263.6363636364px}@keyframes falling-6-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:172.7272727273px}}.wind-east.wind-high .weather-6{left:309.0909090909px}@keyframes falling-6-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:127.2727272727px}}.wind-west .weather-6{left:127.2727272727px}@keyframes falling-6-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:309.0909090909px}}.wind-west.wind-med .weather-6{left:172.7272727273px}@keyframes falling-6-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:263.6363636364px}}.wind-west.wind-high .weather-6{left:127.2727272727px}@keyframes falling-6-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:309.0909090909px}}.weather-7{left:254.5454545455px}@keyframes falling-7{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:267.0454545455px}}.wind-east .weather-7{left:254.5454545455px}@keyframes falling-7-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:231.8181818182px}}.wind-east.wind-med .weather-7{left:300px}@keyframes falling-7-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:209.0909090909px}}.wind-east.wind-high .weather-7{left:345.4545454545px}@keyframes falling-7-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:163.6363636364px}}.wind-west .weather-7{left:163.6363636364px}@keyframes falling-7-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:345.4545454545px}}.wind-west.wind-med .weather-7{left:209.0909090909px}@keyframes falling-7-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:300px}}.wind-west.wind-high .weather-7{left:163.6363636364px}@keyframes falling-7-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:345.4545454545px}}.weather-8{left:290.9090909091px}@keyframes falling-8{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:303.4090909091px}}.wind-east .weather-8{left:290.9090909091px}@keyframes falling-8-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:268.1818181818px}}.wind-east.wind-med .weather-8{left:336.3636363636px}@keyframes falling-8-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:245.4545454545px}}.wind-east.wind-high .weather-8{left:381.8181818182px}@keyframes falling-8-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:200px}}.wind-west .weather-8{left:200px}@keyframes falling-8-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:381.8181818182px}}.wind-west.wind-med .weather-8{left:245.4545454545px}@keyframes falling-8-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:336.3636363636px}}.wind-west.wind-high .weather-8{left:200px}@keyframes falling-8-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:381.8181818182px}}.weather-9{left:327.2727272727px}@keyframes falling-9{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:339.7727272727px}}.wind-east .weather-9{left:327.2727272727px}@keyframes falling-9-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:304.5454545455px}}.wind-east.wind-med .weather-9{left:372.7272727273px}@keyframes falling-9-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:281.8181818182px}}.wind-east.wind-high .weather-9{left:418.1818181818px}@keyframes falling-9-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:236.3636363636px}}.wind-west .weather-9{left:236.3636363636px}@keyframes falling-9-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:418.1818181818px}}.wind-west.wind-med .weather-9{left:281.8181818182px}@keyframes falling-9-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:372.7272727273px}}.wind-west.wind-high .weather-9{left:236.3636363636px}@keyframes falling-9-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:418.1818181818px}}.weather-10{left:363.6363636364px}@keyframes falling-10{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:376.1363636364px}}.wind-east .weather-10{left:363.6363636364px}@keyframes falling-10-east{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:340.9090909091px}}.wind-east.wind-med .weather-10{left:409.0909090909px}@keyframes falling-10-east-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:318.1818181818px}}.wind-east.wind-high .weather-10{left:454.5454545455px}@keyframes falling-10-east-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:272.7272727273px}}.wind-west .weather-10{left:272.7272727273px}@keyframes falling-10-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:454.5454545455px}}.wind-west.wind-med .weather-10{left:318.1818181818px}@keyframes falling-10-west-med{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:409.0909090909px}}.wind-west.wind-high .weather-10{left:272.7272727273px}@keyframes falling-10-west-high{100%{opacity:.4;top:calc(var(--weather-height) + var(--weather-height)/4);left:454.5454545455px}}.tiny.weather-1{animation:falling-1 1.2s infinite linear 0.9s}.wind-east .tiny.weather-1{animation:falling-1-east 1.2s infinite linear 0.9s}.wind-east.wind-med .tiny.weather-1{animation:falling-1-east-med 1.2s infinite linear 0.9s}.wind-east.wind-high .tiny.weather-1{animation:falling-1-east-high 1.2s infinite linear 0.9s}.wind-west .tiny.weather-1{animation:falling-1-west 1.2s infinite linear 0.9s}.wind-west.wind-med .tiny.weather-1{animation:falling-1-west-med 1.2s infinite linear 0.9s}.wind-west.wind-high .tiny.weather-1{animation:falling-1-west-high 1.2s infinite linear 0.9s}.tiny.weather-2{animation:falling-2 2.3s infinite linear 1.3s}.wind-east .tiny.weather-2{animation:falling-2-east 2.3s infinite linear 1.3s}.wind-east.wind-med .tiny.weather-2{animation:falling-2-east-med 2.3s infinite linear 1.3s}.wind-east.wind-high .tiny.weather-2{animation:falling-2-east-high 2.3s infinite linear 1.3s}.wind-west .tiny.weather-2{animation:falling-2-west 2.3s infinite linear 1.3s}.wind-west.wind-med .tiny.weather-2{animation:falling-2-west-med 2.3s infinite linear 1.3s}.wind-west.wind-high .tiny.weather-2{animation:falling-2-west-high 2.3s infinite linear 1.3s}.tiny.weather-3{animation:falling-3 1.5s infinite linear 1.2s}.wind-east .tiny.weather-3{animation:falling-3-east 1.5s infinite linear 1.2s}.wind-east.wind-med .tiny.weather-3{animation:falling-3-east-med 1.5s infinite linear 1.2s}.wind-east.wind-high .tiny.weather-3{animation:falling-3-east-high 1.5s infinite linear 1.2s}.wind-west .tiny.weather-3{animation:falling-3-west 1.5s infinite linear 1.2s}.wind-west.wind-med .tiny.weather-3{animation:falling-3-west-med 1.5s infinite linear 1.2s}.wind-west.wind-high .tiny.weather-3{animation:falling-3-west-high 1.5s infinite linear 1.2s}.tiny.weather-4{animation:falling-4 1.4s infinite linear 0.3s}.wind-east .tiny.weather-4{animation:falling-4-east 1.4s infinite linear 0.3s}.wind-east.wind-med .tiny.weather-4{animation:falling-4-east-med 1.4s infinite linear 0.3s}.wind-east.wind-high .tiny.weather-4{animation:falling-4-east-high 1.4s infinite linear 0.3s}.wind-west .tiny.weather-4{animation:falling-4-west 1.4s infinite linear 0.3s}.wind-west.wind-med .tiny.weather-4{animation:falling-4-west-med 1.4s infinite linear 0.3s}.wind-west.wind-high .tiny.weather-4{animation:falling-4-west-high 1.4s infinite linear 0.3s}.tiny.weather-5{animation:falling-5 2.9s infinite linear 0.4s}.wind-east .tiny.weather-5{animation:falling-5-east 2.9s infinite linear 0.4s}.wind-east.wind-med .tiny.weather-5{animation:falling-5-east-med 2.9s infinite linear 0.4s}.wind-east.wind-high .tiny.weather-5{animation:falling-5-east-high 2.9s infinite linear 0.4s}.wind-west .tiny.weather-5{animation:falling-5-west 2.9s infinite linear 0.4s}.wind-west.wind-med .tiny.weather-5{animation:falling-5-west-med 2.9s infinite linear 0.4s}.wind-west.wind-high .tiny.weather-5{animation:falling-5-west-high 2.9s infinite linear 0.4s}.tiny.weather-6{animation:falling-6 2.2s infinite linear 1.3s}.wind-east .tiny.weather-6{animation:falling-6-east 2.2s infinite linear 1.3s}.wind-east.wind-med .tiny.weather-6{animation:falling-6-east-med 2.2s infinite linear 1.3s}.wind-east.wind-high .tiny.weather-6{animation:falling-6-east-high 2.2s infinite linear 1.3s}.wind-west .tiny.weather-6{animation:falling-6-west 2.2s infinite linear 1.3s}.wind-west.wind-med .tiny.weather-6{animation:falling-6-west-med 2.2s infinite linear 1.3s}.wind-west.wind-high .tiny.weather-6{animation:falling-6-west-high 2.2s infinite linear 1.3s}.tiny.weather-7{animation:falling-7 1.3s infinite linear 1s}.wind-east .tiny.weather-7{animation:falling-7-east 1.3s infinite linear 1s}.wind-east.wind-med .tiny.weather-7{animation:falling-7-east-med 1.3s infinite linear 1s}.wind-east.wind-high .tiny.weather-7{animation:falling-7-east-high 1.3s infinite linear 1s}.wind-west .tiny.weather-7{animation:falling-7-west 1.3s infinite linear 1s}.wind-west.wind-med .tiny.weather-7{animation:falling-7-west-med 1.3s infinite linear 1s}.wind-west.wind-high .tiny.weather-7{animation:falling-7-west-high 1.3s infinite linear 1s}.tiny.weather-8{animation:falling-8 2.3s infinite linear 1.5s}.wind-east .tiny.weather-8{animation:falling-8-east 2.3s infinite linear 1.5s}.wind-east.wind-med .tiny.weather-8{animation:falling-8-east-med 2.3s infinite linear 1.5s}.wind-east.wind-high .tiny.weather-8{animation:falling-8-east-high 2.3s infinite linear 1.5s}.wind-west .tiny.weather-8{animation:falling-8-west 2.3s infinite linear 1.5s}.wind-west.wind-med .tiny.weather-8{animation:falling-8-west-med 2.3s infinite linear 1.5s}.wind-west.wind-high .tiny.weather-8{animation:falling-8-west-high 2.3s infinite linear 1.5s}.tiny.weather-9{animation:falling-9 1.8s infinite linear 0.7s}.wind-east .tiny.weather-9{animation:falling-9-east 1.8s infinite linear 0.7s}.wind-east.wind-med .tiny.weather-9{animation:falling-9-east-med 1.8s infinite linear 0.7s}.wind-east.wind-high .tiny.weather-9{animation:falling-9-east-high 1.8s infinite linear 0.7s}.wind-west .tiny.weather-9{animation:falling-9-west 1.8s infinite linear 0.7s}.wind-west.wind-med .tiny.weather-9{animation:falling-9-west-med 1.8s infinite linear 0.7s}.wind-west.wind-high .tiny.weather-9{animation:falling-9-west-high 1.8s infinite linear 0.7s}.tiny.weather-10{animation:falling-10 2s infinite linear 0.5s}.wind-east .tiny.weather-10{animation:falling-10-east 2s infinite linear 0.5s}.wind-east.wind-med .tiny.weather-10{animation:falling-10-east-med 2s infinite linear 0.5s}.wind-east.wind-high .tiny.weather-10{animation:falling-10-east-high 2s infinite linear 0.5s}.wind-west .tiny.weather-10{animation:falling-10-west 2s infinite linear 0.5s}.wind-west.wind-med .tiny.weather-10{animation:falling-10-west-med 2s infinite linear 0.5s}.wind-west.wind-high .tiny.weather-10{animation:falling-10-west-high 2s infinite linear 0.5s}.small.weather{height:26px;width:13px;background:rgba(100,130,255,.75)}.small.weather-1{animation:falling-1 2.2s infinite linear 0.9s}.wind-east .small.weather-1{animation:falling-1-east 2.2s infinite linear 0.9s}.wind-east.wind-med .small.weather-1{animation:falling-1-east-med 2.2s infinite linear 0.9s}.wind-east.wind-high .small.weather-1{animation:falling-1-east-high 2.2s infinite linear 0.9s}.wind-west .small.weather-1{animation:falling-1-west 2.2s infinite linear 0.9s}.wind-west.wind-med .small.weather-1{animation:falling-1-west-med 2.2s infinite linear 0.9s}.wind-west.wind-high .small.weather-1{animation:falling-1-west-high 2.2s infinite linear 0.9s}.small.weather-2{animation:falling-2 2.6s infinite linear 0.8s}.wind-east .small.weather-2{animation:falling-2-east 2.6s infinite linear 0.8s}.wind-east.wind-med .small.weather-2{animation:falling-2-east-med 2.6s infinite linear 0.8s}.wind-east.wind-high .small.weather-2{animation:falling-2-east-high 2.6s infinite linear 0.8s}.wind-west .small.weather-2{animation:falling-2-west 2.6s infinite linear 0.8s}.wind-west.wind-med .small.weather-2{animation:falling-2-west-med 2.6s infinite linear 0.8s}.wind-west.wind-high .small.weather-2{animation:falling-2-west-high 2.6s infinite linear 0.8s}.small.weather-3{animation:falling-3 2.4s infinite linear 0.4s}.wind-east .small.weather-3{animation:falling-3-east 2.4s infinite linear 0.4s}.wind-east.wind-med .small.weather-3{animation:falling-3-east-med 2.4s infinite linear 0.4s}.wind-east.wind-high .small.weather-3{animation:falling-3-east-high 2.4s infinite linear 0.4s}.wind-west .small.weather-3{animation:falling-3-west 2.4s infinite linear 0.4s}.wind-west.wind-med .small.weather-3{animation:falling-3-west-med 2.4s infinite linear 0.4s}.wind-west.wind-high .small.weather-3{animation:falling-3-west-high 2.4s infinite linear 0.4s}.small.weather-4{animation:falling-4 2.8s infinite linear 1.4s}.wind-east .small.weather-4{animation:falling-4-east 2.8s infinite linear 1.4s}.wind-east.wind-med .small.weather-4{animation:falling-4-east-med 2.8s infinite linear 1.4s}.wind-east.wind-high .small.weather-4{animation:falling-4-east-high 2.8s infinite linear 1.4s}.wind-west .small.weather-4{animation:falling-4-west 2.8s infinite linear 1.4s}.wind-west.wind-med .small.weather-4{animation:falling-4-west-med 2.8s infinite linear 1.4s}.wind-west.wind-high .small.weather-4{animation:falling-4-west-high 2.8s infinite linear 1.4s}.small.weather-5{animation:falling-5 2.6s infinite linear 0.2s}.wind-east .small.weather-5{animation:falling-5-east 2.6s infinite linear 0.2s}.wind-east.wind-med .small.weather-5{animation:falling-5-east-med 2.6s infinite linear 0.2s}.wind-east.wind-high .small.weather-5{animation:falling-5-east-high 2.6s infinite linear 0.2s}.wind-west .small.weather-5{animation:falling-5-west 2.6s infinite linear 0.2s}.wind-west.wind-med .small.weather-5{animation:falling-5-west-med 2.6s infinite linear 0.2s}.wind-west.wind-high .small.weather-5{animation:falling-5-west-high 2.6s infinite linear 0.2s}.small.weather-6{animation:falling-6 1.5s infinite linear 1.5s}.wind-east .small.weather-6{animation:falling-6-east 1.5s infinite linear 1.5s}.wind-east.wind-med .small.weather-6{animation:falling-6-east-med 1.5s infinite linear 1.5s}.wind-east.wind-high .small.weather-6{animation:falling-6-east-high 1.5s infinite linear 1.5s}.wind-west .small.weather-6{animation:falling-6-west 1.5s infinite linear 1.5s}.wind-west.wind-med .small.weather-6{animation:falling-6-west-med 1.5s infinite linear 1.5s}.wind-west.wind-high .small.weather-6{animation:falling-6-west-high 1.5s infinite linear 1.5s}.small.weather-7{animation:falling-7 2.9s infinite linear 0.1s}.wind-east .small.weather-7{animation:falling-7-east 2.9s infinite linear 0.1s}.wind-east.wind-med .small.weather-7{animation:falling-7-east-med 2.9s infinite linear 0.1s}.wind-east.wind-high .small.weather-7{animation:falling-7-east-high 2.9s infinite linear 0.1s}.wind-west .small.weather-7{animation:falling-7-west 2.9s infinite linear 0.1s}.wind-west.wind-med .small.weather-7{animation:falling-7-west-med 2.9s infinite linear 0.1s}.wind-west.wind-high .small.weather-7{animation:falling-7-west-high 2.9s infinite linear 0.1s}.small.weather-8{animation:falling-8 2s infinite linear 0.8s}.wind-east .small.weather-8{animation:falling-8-east 2s infinite linear 0.8s}.wind-east.wind-med .small.weather-8{animation:falling-8-east-med 2s infinite linear 0.8s}.wind-east.wind-high .small.weather-8{animation:falling-8-east-high 2s infinite linear 0.8s}.wind-west .small.weather-8{animation:falling-8-west 2s infinite linear 0.8s}.wind-west.wind-med .small.weather-8{animation:falling-8-west-med 2s infinite linear 0.8s}.wind-west.wind-high .small.weather-8{animation:falling-8-west-high 2s infinite linear 0.8s}.small.weather-9{animation:falling-9 2.3s infinite linear 0.1s}.wind-east .small.weather-9{animation:falling-9-east 2.3s infinite linear 0.1s}.wind-east.wind-med .small.weather-9{animation:falling-9-east-med 2.3s infinite linear 0.1s}.wind-east.wind-high .small.weather-9{animation:falling-9-east-high 2.3s infinite linear 0.1s}.wind-west .small.weather-9{animation:falling-9-west 2.3s infinite linear 0.1s}.wind-west.wind-med .small.weather-9{animation:falling-9-west-med 2.3s infinite linear 0.1s}.wind-west.wind-high .small.weather-9{animation:falling-9-west-high 2.3s infinite linear 0.1s}.small.weather-10{animation:falling-10 1.5s infinite linear 0.7s}.wind-east .small.weather-10{animation:falling-10-east 1.5s infinite linear 0.7s}.wind-east.wind-med .small.weather-10{animation:falling-10-east-med 1.5s infinite linear 0.7s}.wind-east.wind-high .small.weather-10{animation:falling-10-east-high 1.5s infinite linear 0.7s}.wind-west .small.weather-10{animation:falling-10-west 1.5s infinite linear 0.7s}.wind-west.wind-med .small.weather-10{animation:falling-10-west-med 1.5s infinite linear 0.7s}.wind-west.wind-high .small.weather-10{animation:falling-10-west-high 1.5s infinite linear 0.7s}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],34:[function(require,module,exports){
var css = ".snow .weather{z-index:6;position:absolute;top:calc(var(--frame-width)/-1);opacity:0;height:300%;width:120%;left:36.3636363636px}@keyframes falling-1{25%{opacity:.1;left:16.3636363636px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:-3.6363636364px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:36.3636363636px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:56.3636363636px}}.snow .weather{left:72.7272727273px}@keyframes falling-2{25%{opacity:.1;left:52.7272727273px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:32.7272727273px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:72.7272727273px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:92.7272727273px}}.snow .weather{left:109.0909090909px}@keyframes falling-3{25%{opacity:.1;left:89.0909090909px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:69.0909090909px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:109.0909090909px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:129.0909090909px}}.snow .weather{left:145.4545454545px}@keyframes falling-4{25%{opacity:.1;left:125.4545454545px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:105.4545454545px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:145.4545454545px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:165.4545454545px}}.snow .weather{left:181.8181818182px}@keyframes falling-5{25%{opacity:.1;left:161.8181818182px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:141.8181818182px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:181.8181818182px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:201.8181818182px}}.snow .weather{left:218.1818181818px}@keyframes falling-6{25%{opacity:.1;left:198.1818181818px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:178.1818181818px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:218.1818181818px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:238.1818181818px}}.snow .weather{left:254.5454545455px}@keyframes falling-7{25%{opacity:.1;left:234.5454545455px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:214.5454545455px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:254.5454545455px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:274.5454545455px}}.snow .weather{left:290.9090909091px}@keyframes falling-8{25%{opacity:.1;left:270.9090909091px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:250.9090909091px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:290.9090909091px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:310.9090909091px}}.snow .weather{left:327.2727272727px}@keyframes falling-9{25%{opacity:.1;left:307.2727272727px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:287.2727272727px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:327.2727272727px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:347.2727272727px}}.snow .weather{left:363.6363636364px}@keyframes falling-10{25%{opacity:.1;left:343.6363636364px;top:calc(var(--weather-height)*.2)}50%{opacity:.4;left:323.6363636364px;top:calc(var(--weather-height)*.5)}75%{opacity:.4;left:363.6363636364px;top:calc(var(--weather-height)*.8)}100%{opacity:.4;top:calc(var(--weather-height)*1.1);left:383.6363636364px}}.snow .weather.tiny{background-image:radial-gradient(#fff 4%, transparent 0);background-size:40px 30px;background-position:0 0,10px 10px}.snow .weather.small{background-image:radial-gradient(#fff 3%, transparent 0);background-size:50px 38px;background-position:0 0,10px 10px}.snow .weather.large{background-image:radial-gradient(#fff 2.5%, transparent 0);background-size:60px 45px;background-position:0 0,10px 10px}.tiny.weather-1{animation:falling-1 6.1s infinite linear 3.5s}.tiny.weather-2{animation:falling-2 3.1s infinite linear 1.9s}.tiny.weather-3{animation:falling-3 6.7s infinite linear 3.3s}.tiny.weather-4{animation:falling-4 4.5s infinite linear 3.8s}.tiny.weather-5{animation:falling-5 6.4s infinite linear 3.7s}.tiny.weather-6{animation:falling-6 4.8s infinite linear 1.5s}.tiny.weather-7{animation:falling-7 3.9s infinite linear 3s}.tiny.weather-8{animation:falling-8 5.6s infinite linear 0.6s}.tiny.weather-9{animation:falling-9 5.3s infinite linear 0.1s}.tiny.weather-10{animation:falling-10 6.9s infinite linear 1s}.small.weather-1{animation:falling-1 5.6s infinite linear 2.2s}.small.weather-2{animation:falling-2 3.7s infinite linear 2.7s}.small.weather-3{animation:falling-3 5.5s infinite linear 0.6s}.small.weather-4{animation:falling-4 5.2s infinite linear 0.7s}.small.weather-5{animation:falling-5 4.2s infinite linear 2.9s}.small.weather-6{animation:falling-6 6.9s infinite linear 3.6s}.small.weather-7{animation:falling-7 3.5s infinite linear 0.6s}.small.weather-8{animation:falling-8 4.5s infinite linear 3.4s}.small.weather-9{animation:falling-9 4.9s infinite linear 3.8s}.small.weather-10{animation:falling-10 5.4s infinite linear 1.3s}.large.weather-1{animation:falling-1 3.3s infinite linear 3.7s}.large.weather-2{animation:falling-2 4.9s infinite linear 1s}.large.weather-3{animation:falling-3 3.6s infinite linear 1.3s}.large.weather-4{animation:falling-4 4.8s infinite linear 3.9s}.large.weather-5{animation:falling-5 5.5s infinite linear 2.8s}.large.weather-6{animation:falling-6 3.9s infinite linear 2.3s}.large.weather-7{animation:falling-7 6.5s infinite linear 0.4s}.large.weather-8{animation:falling-8 5.7s infinite linear 3.7s}.large.weather-9{animation:falling-9 5.2s infinite linear 2.9s}.large.weather-10{animation:falling-10 6.4s infinite linear 3.6s}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],35:[function(require,module,exports){
var css = "#sun,#moon,#sun::after{z-index:2;position:absolute;height:var(--light-size);width:var(--light-size);border-radius:50%}#sun,#moon{top:var(--light-position);left:var(--light-position);transform:rotate(5deg)}#sun::after{content:\"\";z-index:2;position:absolute;height:var(--light-size);width:var(--light-size);border-radius:50%;background:orange;opacity:0}.sunrise:not(.isFalling),.sunset:not(.isFalling){background:linear-gradient(rgba(255, 170, 85, 0.6), rgba(153, 102, 255, 0.6), rgba(102, 153, 255, 0.8), #23a0ff)}.sunrise:not(.isFalling) #sun,.sunset:not(.isFalling) #sun{top:calc(var(--frame-width) - var(--light-position) - var(--light-size)*1.5)}.sunrise:not(.isFalling) #sun::after,.sunset:not(.isFalling) #sun::after{opacity:.3}#weather.night #sun{visibility:hidden}#weather:not(.night) #moon{top:var(--light-position);left:calc(100% - 2*var(--light-position));transform:scale(0.3) rotate(5deg);box-shadow:0 0 0 0;opacity:.5}#sun{background:linear-gradient(yellow, #fc0);box-shadow:0 0 10px orange}#moon{background:#334;box-shadow:0 0 10px 1px #aaa;overflow:hidden;visibility:hidden}#moon.visible{visibility:visible}.light-overlay{position:absolute;z-index:2;top:-1px;left:-1px;height:calc(var(--light-size) + 2px);width:calc(var(--light-size) + 2px);border-radius:50%;background:rgba(235,235,255,.8)}.new .light-overlay{visibility:hidden}.half .light-overlay{height:calc(3*var(--light-size));top:calc(-1*var(--light-size));width:calc(1.2*var(--light-size))}.right.half .light-overlay{left:calc(.45*var(--light-size))}.left.half .light-overlay{left:calc(-0.65*var(--light-size))}.gibbous .light-overlay{height:calc(1.2*var(--light-size));top:calc(-0.1*var(--light-size))}.gibbous.left .light-overlay{left:calc(-0.25*var(--light-size))}.gibbous.right .light-overlay{left:calc(.25*var(--light-size))}.crescent .light-overlay{border-radius:0}.crescent .light-overlay:after{content:\"\";position:absolute;z-index:2;top:calc(-0.1*var(--light-size));height:calc(1.2*var(--light-size));width:var(--light-size);border-radius:50%;background:rgba(50,50,70,.8)}.crescent.right .light-overlay:after{left:calc(-0.25*var(--light-size))}.crescent.left .light-overlay:after{left:calc(.25*var(--light-size))}.dots{position:relative;z-index:1;border-radius:50%;height:100%;width:100%}.dot{background:#001;position:absolute;height:5px;width:5px;border-radius:50%}.dot.one{height:7px;width:7px;top:10px;left:16px}.dot.two{top:40px;left:56px}.dot.three{top:20px;left:16px}.dot.four{height:7px;width:7px;top:50px;left:18px}.dot.five{height:7px;width:7px;top:50px;left:36px}.dot.six{height:10px;width:13px;top:23px;left:42px}.dot.seven{height:10px;width:10px;top:53px;left:20px}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],36:[function(require,module,exports){
var css = ".cloud:after,.puff:after{content:\"\";left:var(--wind-frame-size);visibility:visible}.wind-west .cloud:after,.wind-west .puff:after{left:calc(-1*var(--wind-frame-size))}.wind-low.wind-east .cloud,.wind-low.wind-east .puff{animation:eastWind 60s infinite linear}.wind-low.wind-east.mist .cloud,.wind-low.wind-east.mist .puff{animation:eastWindMist 60s infinite linear}.wind-low.wind-east.smoke .cloud,.wind-low.wind-east.smoke .puff{animation:eastWindSmoke 60s infinite linear}.wind-low.wind-west .cloud,.wind-low.wind-west .puff{animation:westWind 60s infinite linear}.wind-low.wind-west.mist .cloud,.wind-low.wind-west.mist .puff{animation:westWindMist 60s infinite linear}.wind-low.wind-west.smoke .cloud,.wind-low.wind-west.smoke .puff{animation:westWindSmoke 60s infinite linear}.wind-med.wind-east .cloud,.wind-med.wind-east .puff{animation:eastWind 40s infinite linear}.wind-med.wind-east.mist .cloud,.wind-med.wind-east.mist .puff{animation:eastWindMist 40s infinite linear}.wind-med.wind-east.smoke .cloud,.wind-med.wind-east.smoke .puff{animation:eastWindSmoke 40s infinite linear}.wind-med.wind-west .cloud,.wind-med.wind-west .puff{animation:westWind 40s infinite linear}.wind-med.wind-west.mist .cloud,.wind-med.wind-west.mist .puff{animation:westWindMist 40s infinite linear}.wind-med.wind-west.smoke .cloud,.wind-med.wind-west.smoke .puff{animation:westWindSmoke 40s infinite linear}.wind-high.wind-east .cloud,.wind-high.wind-east .puff{animation:eastWind 20s infinite linear}.wind-high.wind-east.mist .cloud,.wind-high.wind-east.mist .puff{animation:eastWindMist 20s infinite linear}.wind-high.wind-east.smoke .cloud,.wind-high.wind-east.smoke .puff{animation:eastWindSmoke 20s infinite linear}.wind-high.wind-west .cloud,.wind-high.wind-west .puff{animation:westWind 20s infinite linear}.wind-high.wind-west.mist .cloud,.wind-high.wind-west.mist .puff{animation:westWindMist 20s infinite linear}.wind-high.wind-west.smoke .cloud,.wind-high.wind-west.smoke .puff{animation:westWindSmoke 20s infinite linear}@keyframes eastWind{100%{transform:translateX(calc(-1 * var(--wind-frame-size)))}}@keyframes westWind{100%{transform:translateX(var(--wind-frame-size))}}@keyframes eastWindMist{100%{transform:translateX(calc(-1 * var(--wind-frame-size))) translateY(140px) scaleY(0.4)}}@keyframes westWindMist{100%{transform:translateX(var(--wind-frame-size)) translateY(140px) scaleY(0.4)}}@keyframes eastWindSmoke{100%{transform:translateX(calc(-1 * var(--wind-frame-size))) translateX(-80px) translateY(30px) scaleY(2.5)}}@keyframes westWindSmoke{100%{transform:translateX(var(--wind-frame-size)) translateX(-80px) translateY(30px) scaleY(2.5)}}"
module.exports = require('scssify').createStyle(css, {})
},{"scssify":1}],37:[function(require,module,exports){
const CARDINAL_WIND_DIRECTIONS = [
    'N',
    'NNE',
    'NE',
    'ENE',
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSW',
    'SW',
    'WSW',
    'W',
    'WNW',
    'NW',
    'NNW',
]
function getCardinalWindDirection(degrees) {
    let cardinal = Math.floor(degrees / 22.5 + 0.5)
    return CARDINAL_WIND_DIRECTIONS[cardinal % 16]
}

module.exports = getCardinalWindDirection

},{}],38:[function(require,module,exports){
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
            return illumination < 10 ? phases.new : phases.waxingCrescent
        case 'First Quarter':
            return illumination < 35 ? phases.waxingCrescent : phases.firstQuarter
        case 'Waxing Gibbous':
            return illumination < 60 ? phases.firstQuarter : phases.waxingGibbous
        case 'Full Moon':
            return illumination < 85 ? phases.waxingGibbous : phases.full
        case 'Waning Gibbous':
            return illumination > 90 ? phases.full : phases.waningGibbous
        case 'Last Quarter':
            return illumination > 65 ? phases.waningGibbous : phases.thirdQuarter
        case 'Waning Crescent':
            return illumination > 40 ? phases.thirdQuarter : phases.waningCrescent
        case 'New Moon':
            return illumination > 15 ? phases.waningCrescent : phases.new
        default:
            throw new Error('unrecognized moon phase')
    }
}

module.exports = getPhase

},{}],39:[function(require,module,exports){
const weather = require('./weatherTypes')

function getWeatherClassName(weatherCode) {
    // https://openweathermap.org/weather-conditions
    if (weatherCode >= 801 || weatherCode == 771) return { baseWeatherType: weather.clouds }
    if (weatherCode == 701 || weatherCode == 721 || weatherCode == 741) return { baseWeatherType: weather.mist }
    if (weatherCode >= 711 && weatherCode <= 762) return { baseWeatherType: weather.smoke }
    if (weatherCode == 800 || weatherCode > 762) return { baseWeatherType: weather.clear }
    if (weatherCode >= 600) return { baseWeatherType: weather.snow }
    if (weatherCode >= 500)
        return {
            baseWeatherType: weather.rain,
            weatherModifier: weather.severity.medium,
        } // 500s rain incl light
    if (weatherCode >= 300)
        return {
            baseWeatherType: weather.rain,
            weatherModifier: weather.severity.light,
        } // drizzle
    if (weatherCode >= 200)
        return {
            baseWeatherType: weather.storm,
            weatherModifier: weather.severity.heavy,
        }

    throw new Error('unrecognized weather code!')
}

module.exports = getWeatherClassName

},{"./weatherTypes":44}],40:[function(require,module,exports){
/**
 * given a unix datetime & UTC offset (in seconds),
 * returns a flag indicating whether the great wheel is currently open.
 * aka-- whether it should be spinning and lit up or an unmoving grey blob.
 */
function isGreatWheelOpen(apiDateTime, offset) {
    // get hour from apiDateTime
    // - the open weather map API returns unix datetimes, which are in seconds.
    // - js time is stored in milliseconds-- hence multiply by 1000 here.
    let date = new Date(apiDateTime * 1000)
    let hour = date.getUTCHours() // eg, 23

    // handle for offset
    hour += 24 // +24 to handle for negative
    offset = offset / 60 / 60
    hour += offset
    hour = hour % 24 // reset value to normal hour value

    // mock business hours
    return hour >= 10 && hour <= 23
}

module.exports = isGreatWheelOpen

},{}],41:[function(require,module,exports){
function isNowInRange(startStr, endStr) {
    const now = Date.now()
    const start = Date.parse(startStr)
    const end = Date.parse(endStr)
    if (Number.isNaN(start) || Number.isNaN(end)) {
        throw new Error('startStr or endStr was not valid! use isNowInPartialRange for partial range')
    }

    return start <= now && now <= end
}

function isNowInPartialRange(startStr, endStr) {
    const now = Date.now()
    const start = Date.parse(startStr)
    const end = Date.parse(endStr)

    if (Number.isNaN(start) && Number.isNaN(end)) return false
    if (Number.isNaN(start)) return now <= end
    if (Number.isNaN(end)) return start <= now

    return start <= now && now <= end
}

function isObjectVisible(riseStr, setStr) {
    const now = Date.now()
    const rise = Date.parse(riseStr)
    const set = Date.parse(setStr)

    if (Number.isNaN(rise) && Number.isNaN(set)) return false
    if (Number.isNaN(rise)) return now < set
    if (Number.isNaN(set)) return rise < now

    // eg, set 10am, now 11am, rise 5pm
    if (rise > set) {
        const isBelowHorizon = set < now && now < rise
        return !isBelowHorizon
    }

    // eg rise 10am, now 11am, set 5pm
    const isAboveHorizon = rise < now && now < set
    return isAboveHorizon
}

module.exports = {
    isNowInRange,
    isNowInPartialRange,
    isObjectVisible,
}

},{}],42:[function(require,module,exports){
const getCustomParams = require('../../data/getCustomParams')
const { setInnerHtmlWhenElementFound } = require('../../data/utils/dom')

/**
 * adds stuff to the DOM -- in a specific pattern
 * @param {*} what the text to add to the element at DOM ID (`where`)
 * @param {*} where a DOM ID with a matching `ID-fetched` element controlling visibility
 */
function addToDom(what, where) {
    if (what === undefined || what === null) return

    const element = document.getElementById(`${where}-fetched`)
    if (element === null) return

    element.innerText = what

    const parent = document.getElementById(where)
    if (parent === null) return

    parent.classList.remove('display-none')
}

/**
 * convert a raw ISO time string from the sunrise/sunset API into a friendlier display value
 *
 * eg, `"2026-01-15T08:01:05+01:00"`
 * to something like `"2026.1.15 8:01am"`
 */
function getFriendlyDateTime(str) {
    if (typeof(str) !== 'string' || str.length === 0) return null

    const date = new Date(Date.parse(str))
    return date.toLocaleString()
}

/** populates URL settings info for debugging purposes */
function populateSettings() {
    const params = getCustomParams()
    if (params) {
        if (params.latitude && params.longitude) {
            addToDom(params.latitude, 'config-latitude')
            addToDom(params.longitude, 'config-longitude')
            addToDom(params.units, 'config-units')
        } else if (window.custom_location || params.zip) {
            addToDom(params.zip, 'config-zip')
            addToDom(params.country, 'config-country')
            addToDom(params.units, 'config-units')
        }
    }
}

/** populates some location/weather details for debugging purposes */
function populateLocation(data) {
    const sunlight = data.sunlight
    addToDom(getFriendlyDateTime(sunlight.sunrise), 'sunrise')
    addToDom(getFriendlyDateTime(sunlight.sunset), 'sunset')
    addToDom(sunlight.localData.isBlueHour ? 'Yes' : 'No', 'blue-hour')
    addToDom(sunlight.localData.isGoldenHour ? 'Yes' : 'No', 'golden-hour')

    const moonlight = data.moon
    addToDom(getFriendlyDateTime(moonlight.moonrise), 'moonrise')
    addToDom(getFriendlyDateTime(moonlight.moonset), 'moonset')
    addToDom(moonlight.moon_phase, 'moon-phase')

    const weather = data.weather
    addToDom(weather.coord.lat ?? moon.lat, 'latitude')
    addToDom(weather.coord.lon ?? moon.lng, 'longitude')
}

function handleUvApiErrors(errorInfo) {
    if (errorInfo === undefined) return

    if (errorInfo.notRequired) {
        setInnerHtmlWhenElementFound(
            'uv-error',
            '<p>UV index fetching was skipped, because it is after sunset at this location. If there is UV light after sunset, you might be in a club.</p>'
        )
    }
}

/** populates detailed error info if the main weather API call experiences issues */
function handleMainApiErrors(errorInfo) {
    if (errorInfo === undefined) return

    const errorElement = document.getElementById('location-error')
    if (errorInfo.defaultLocation) {
        // prompting lat/long due to zip/country constraints in OWM weather API
        // eg incheon 37.461°, 126.705° should work, but kr+5 digit zip does not
        errorElement.innerHTML =
            '<p>Failed to fetch current weather for specified location. Maybe try again with the latitude & longitude? eg <a class="example" href="https://sojeri.github.io/howsTheWeatherSeattle?lat=37.456&long=126.705"><pre>?lat=37.456&long=126.705</pre></a> works for Incheon, Korea when <a class="example" href="https://sojeri.github.io/howsTheWeatherSeattle?country=kr,zip=21000"><pre>?country=kr&zip=21000</pre></a> does not. Or open the browser console to see what errors the weather API returned and adjust from there. For the current display, data was retrieved for the default location in Seattle instead.</p>'
    }

    if (errorInfo.usingFallback) {
        errorElement.innerHTML = `<p>Failed to fetch any current weather (including for default location). This usually indicates one of two things: 1, my free API usage is too high and the request for data was rejected, or 2, you're having internet connectivity issues. For the current display, a fallback weather blob was used. It should have somewhat nonsensical data like 52F and snowing.</p><p>Feel free to open the browser console to further debug the API errors. API limit errors look like: <pre>Error: Unhealthy response returned by API.<br />Response code: 403.</pre>or<pre>Daily API quota exceeded. Add billing details...</pre>Internet connectivity issues look like:<pre>NetworkError when attempting to fetch resource.</pre>or<pre>Cross-Origin Request Blocked:<br />The Same Origin Policy disallows<br />reading the remote resource at<br />https://api.openuv.io/api/v1/...<br />(Reason: CORS request did not succeed).<br />Status code: (null).</pre></p>`
    }

    errorElement.classList.remove('display-none')

    // expand more info by default on error
    const moreInfo = document.getElementById('more-info')
    moreInfo.classList.remove('display-none')
}

function populateMoreInfo(data) {
    populateSettings()
    populateLocation(data)
    handleUvApiErrors(data.uv.localErrors)
    handleMainApiErrors(data.weather.localErrors)
}

module.exports = populateMoreInfo

},{"../../data/getCustomParams":3,"../../data/utils/dom":8}],43:[function(require,module,exports){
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

},{"../../data/getCustomParams":3,"../../data/utils/dom":8,"./populateMoreInfo":42}],44:[function(require,module,exports){
const supportedWeather = {
    clear: 'clear',
    clouds: 'clouds',
    storm: 'storm',
    mist: 'mist',
    night: 'night',
    rain: 'rain',
    smoke: 'smoke',
    snow: 'snow',
    wind: 'wind',
}

const rainyTypes = [supportedWeather.rain, supportedWeather.snow, supportedWeather.storm]

const cloudyTypes = [
    supportedWeather.clouds,
    supportedWeather.mist,
    supportedWeather.smoke,
    supportedWeather.storm,
    ...rainyTypes,
]

const severity = {
    light: 1,
    medium: 2,
    heavy: 3,
}

const weather = {
    ...supportedWeather,
    severity: severity,
    isRainy: t => rainyTypes.includes(t),
    isCloudy: t => cloudyTypes.includes(t),
}

module.exports = weather

},{}]},{},[14]);
