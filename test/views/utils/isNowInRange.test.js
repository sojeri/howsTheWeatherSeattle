const assert = require('assert')
const { isNowInRange, isNowInPartialRange, isObjectVisible } = require('../../../src/view/utils/isNowInRange')

/** ie, 8am */
const now = new Date()
/** 7am */
const oneHourBeforeNow = new Date(new Date().setHours(now.getHours() - 1))
/** 6am */
const twoHoursBeforeNow = new Date(new Date().setHours(now.getHours() - 2))
/** 9am */
const oneHourAfterNow = new Date(new Date().setHours(now.getHours() + 1))
/** 10am */
const twoHoursAfterNow = new Date(new Date().setHours(now.getHours() + 2))

describe('isNowInRange', () => {
    describe('first before second', () => {
        it('returns TRUE if current time is after first and before second', () => {
            const result = isNowInRange(oneHourBeforeNow, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns FALSE if current time is before first', () => {
            const result = isNowInRange(oneHourAfterNow, twoHoursAfterNow)
            assert.equal(result, false)
        })

        it('returns FALSE if current time is after second', () => {
            const result = isNowInRange(twoHoursBeforeNow, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })
    describe('only first is specified', () => {
        it('throws an error', () => {
            assert.throws(() => isNowInRange(oneHourBeforeNow))
        })
    })
    describe('only second is specified', () => {
        it('throws an error', () => {
            assert.throws(() => isNowInRange(undefined, oneHourBeforeNow))
        })
    })
})
describe('isNowInPartialRange', () => {
    describe('first before second', () => {
        it('returns TRUE if current time is after first and before second', () => {
            const result = isNowInPartialRange(oneHourBeforeNow, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns FALSE if current time is before first', () => {
            const result = isNowInPartialRange(oneHourAfterNow, twoHoursAfterNow)
            assert.equal(result, false)
        })

        it('returns FALSE if current time is after second', () => {
            const result = isNowInPartialRange(twoHoursBeforeNow, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })
    describe('only first is specified', () => {
        it('returns TRUE if current time is after first', () => {
            const result = isNowInPartialRange(oneHourBeforeNow)
            assert.equal(result, true)
        })

        it('returns FALSE if current time is before first', () => {
            const result = isNowInPartialRange(oneHourAfterNow)
            assert.equal(result, false)
        })
    })
    describe('only second is specified', () => {
        it('returns TRUE if current time is before second', () => {
            const result = isNowInPartialRange(undefined, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns FALSE if current time is after second', () => {
            const result = isNowInPartialRange(undefined, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })
})
describe('isObjectVisible', () => {
    describe('rise before set', () => {
        it('returns true if current time is after rise and before set', () => {
            const result = isObjectVisible(oneHourBeforeNow, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns false if current time is before rise', () => {
            const result = isObjectVisible(oneHourAfterNow, twoHoursAfterNow)
            assert.equal(result, false)
        })

        it('returns false if current time is after set', () => {
            const result = isObjectVisible(twoHoursBeforeNow, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })

    describe('rise after set', () => {
        it('returns true if current time is after rise', () => {
            const result = isObjectVisible(oneHourBeforeNow, twoHoursBeforeNow)
            assert.equal(result, true)
        })

        it('returns true if current time is before set', () => {
            const result = isObjectVisible(twoHoursAfterNow, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns false if current time is between set and rise', () => {
            const result = isObjectVisible(oneHourAfterNow, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })

    describe('only rise is specified', () => {
        it('returns true if current time is after rise', () => {
            const result = isObjectVisible(oneHourBeforeNow)
            assert.equal(result, true)
        })

        it('returns false if current time is before rise', () => {
            const result = isObjectVisible(oneHourAfterNow)
            assert.equal(result, false)
        })
    })

    describe('only set is specified', () => {
        it('returns true if current time is before set', () => {
            const result = isObjectVisible(undefined, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns false if current time is after sets', () => {
            const result = isObjectVisible(undefined, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })
})
