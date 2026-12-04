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
