const assert = require('assert')
const moonModule = require('../../src/data/moon')

describe('moonModule.isMoonVisible', () => {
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

    describe('moonrise before moonset', () => {
        it('returns true if current time is after moonrise and before moonset', () => {
            const result = moonModule.isMoonVisible(oneHourBeforeNow, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns false if current time is before moonrise', () => {
            const result = moonModule.isMoonVisible(oneHourAfterNow, twoHoursAfterNow)
            assert.equal(result, false)
        })

        it('returns false if current time is after moonset', () => {
            const result = moonModule.isMoonVisible(twoHoursBeforeNow, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })

    describe('moonrise after moonset', () => {
        it('returns true if current time is after moonrise', () => {
            const result = moonModule.isMoonVisible(oneHourBeforeNow, twoHoursBeforeNow)
            assert.equal(result, true)
        })

        it('returns true if current time is before moonset', () => {
            const result = moonModule.isMoonVisible(twoHoursAfterNow, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns false if current time is between moonset and moonrise', () => {
            const result = moonModule.isMoonVisible(oneHourAfterNow, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })

    describe('only moonrise is specified', () => {
        it('returns true if current time is after moonrise', () => {
            const result = moonModule.isMoonVisible(oneHourBeforeNow)
            assert.equal(result, true)
        })

        it('returns false if current time is before moonrise', () => {
            const result = moonModule.isMoonVisible(oneHourAfterNow)
            assert.equal(result, false)
        })
    })

    describe('only moonset is specified', () => {
        it('returns true if current time is before moonset', () => {
            const result = moonModule.isMoonVisible(undefined, oneHourAfterNow)
            assert.equal(result, true)
        })

        it('returns false if current time is after moonsets', () => {
            const result = moonModule.isMoonVisible(undefined, oneHourBeforeNow)
            assert.equal(result, false)
        })
    })
})
