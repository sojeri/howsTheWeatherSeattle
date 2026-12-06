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
