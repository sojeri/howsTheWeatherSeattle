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
