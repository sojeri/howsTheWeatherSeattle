const SEATTLE_LAT = '47.5922116'
const SEATTLE_LONG = '-122.3205388'
const OWM_APPID = '231512774f62e8fcb7d1a19af041b94d'
const WEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5/weather?'

// https://openweathermap.org/current
const WEATHER_ENDPOINT = `${WEATHER_BASE_URL}lat=${SEATTLE_LAT}&lon=${SEATTLE_LONG}&units=imperial&appid=${OWM_APPID}`
const FALLBACK_WEATHER = {
    weather: [{ id: 601 }],
    wind: { speed: 15, deg: 90 },
    main: {
        humidity: 84,
        temp: 52,
        temp_min: 39,
        temp_max: 61,
    },
    sys: { sunrise: 1, sunset: 3 },
    dt: 4,
}

function getWeatherUrl(params) {
    if (params.latitude !== undefined && params.longitude !== undefined) {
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
    moonrise: '2026-11-27T21:02:56+01:00',
    moonset: '2026-11-27T11:21:01+01:00',
    moon_phase: 'Waning Gibbous',
    moon_illumination: 88.33,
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
