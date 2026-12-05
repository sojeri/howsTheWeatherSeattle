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
