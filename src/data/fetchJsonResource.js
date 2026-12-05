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
