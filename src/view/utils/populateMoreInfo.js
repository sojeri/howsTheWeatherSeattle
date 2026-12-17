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
