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
    moonrise: '2026-11-27T21:02:56+01:00',
    moonset: '2026-11-27T11:21:01+01:00',
    moon_phase: 'Waning Gibbous',
    moon_illumination: 88.33,
}
const FALLBACK_MOON_FULL = {
    date: '2026-01-15',
    tzid: 'Europe/Madrid',
    utc_offset: '+01:00',
    lat: 36.7202,
    lng: -4.4203,
    sunrise: '2026-01-15T08:29:18+01:00',
    sunset: '2026-01-15T18:25:09+01:00',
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
        },
        evening: {
            begin: '2026-01-15T17:46:10+01:00',
            end: '2026-01-15T18:42:33+01:00',
        },
    },
    blue_hour: {
        morning: {
            begin: '2026-01-15T08:01:05+01:00',
            end: '2026-01-15T08:11:54+01:00',
        },
        evening: {
            begin: '2026-01-15T18:42:33+01:00',
            end: '2026-01-15T18:53:22+01:00',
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
    moon_phase: 'Waning Crescent',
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
