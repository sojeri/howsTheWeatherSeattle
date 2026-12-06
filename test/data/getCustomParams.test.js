const assert = require('assert')
const sinon = require('sinon')
const { santizeBool, sanitizeUnit, sanitizeNum } = require('../../src/data/utils/sanitizers')
const getCustomParams = require('../../src/data/getCustomParams')
const windowModule = require('../../src/data/utils/getWindowLocation')

describe('sanitizers used by getCustomParams', () => {
    const defaultNullValueReturn = 'null-value-return'
    describe('sanitizeNum', () => {
        it('returns most number-like string inputs', () => {
            const supportedCases = [
                ['1', 1],
                ['3.14159', 3.14159],
                ['480', 480],
                ['-480', -480],
                ['-3.14159', -3.14159],
                ['-1', -1],
            ]
            supportedCases.forEach(supportedCase => {
                const [input, expectedResult] = supportedCase
                const result = sanitizeNum(input, defaultNullValueReturn)
                assert.equal(result, expectedResult)
            })
        })
        it('does NOT return numbers with commas (because of a `${num}` == inputStr) check', () => {
            const someUnsupportedInputs = ['1,3', '1,300', '3,14159']
            someUnsupportedInputs.forEach(value => {
                const result = sanitizeNum(value, defaultNullValueReturn)
                assert.equal(result, defaultNullValueReturn)
            })
        })
        it('does not return non-number-like inputs', () => {
            const someUnsupportedInputs = ['() => {}', 'forty-seven', 'seattle', '', 'true', undefined, null]
            someUnsupportedInputs.forEach(value => {
                const result = sanitizeNum(value, defaultNullValueReturn)
                assert.equal(result, defaultNullValueReturn)
            })
        })
    })
    describe('sanitizeUnit', () => {
        it('returns specific supported inputs', () => {
            const metricStrResult = sanitizeUnit('metric', defaultNullValueReturn)
            assert.equal(metricStrResult, 'metric')

            const imperialStrResult = sanitizeUnit('imperial', defaultNullValueReturn)
            assert.equal(imperialStrResult, 'imperial')
        })
        it('returns specified null value for all other cases', () => {
            const someUnsupportedInputs = ['kelvin', 'centigrade', 'celsius', 'fahrenheit', '', undefined, null]
            someUnsupportedInputs.forEach(value => {
                const result = sanitizeUnit(value, defaultNullValueReturn)
                assert.equal(result, defaultNullValueReturn)
            })
        })
    })
    describe('sanitizeBool', () => {
        it('returns true for specific truthy inputs', () => {
            const supportedTruthyInputs = ['true', '1']
            supportedTruthyInputs.forEach(value => {
                const result = santizeBool(value, defaultNullValueReturn)
                assert.equal(result, true)
            })

            const unsupportedTruthyVal = santizeBool('truthy', defaultNullValueReturn)
            assert.notEqual(unsupportedTruthyVal, true)
        })
        it('returns false for specific falsy inputs', () => {
            const supportedFalsyInputs = ['false', '0']
            supportedFalsyInputs.forEach(value => {
                const result = santizeBool(value, defaultNullValueReturn)
                assert.equal(result, false)
            })

            const unsupportedFalsyVal = santizeBool(null, defaultNullValueReturn)
            assert.notEqual(unsupportedFalsyVal, false)
        })
        it('returns specified null value for all other cases', () => {
            const someUnsupportedInputs = ['truthy', undefined, null, '']
            someUnsupportedInputs.forEach(value => {
                const result = santizeBool(value, defaultNullValueReturn)
                assert.equal(result, defaultNullValueReturn)
            })
        })
    })
})

describe('getCustomParams', () => {
    it('returns specified value for __country__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?country=potato' })
        const result = getCustomParams()
        assert.equal(result.country, 'potato')
        windowModule.getWindowLocation.restore()
    })
    it('returns specified value for __zip__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?zip=potato' })
        const result = getCustomParams()
        assert.equal(result.zip, 'potato')
        windowModule.getWindowLocation.restore()
    })
    it('returns specified supported value for __units__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?units=metric' })
        const result = getCustomParams()
        assert.equal(result.units, 'metric')
        windowModule.getWindowLocation.restore()
    })
    it('returns `imperial` instead of unsupported specified value for __units__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?units=potato' })
        const result = getCustomParams()
        assert.equal(result.units, 'imperial')
        windowModule.getWindowLocation.restore()
    })
    it('returns specified supported value for __infoOpen__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?info=true' })
        const result = getCustomParams()
        assert.equal(result.infoOpen, true)
        windowModule.getWindowLocation.restore()
    })
    it('returns `false` instead of unsupported specified value for __infoOpen__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?info=potato' })
        const result = getCustomParams()
        assert.equal(result.infoOpen, false)
        windowModule.getWindowLocation.restore()
    })
    it('returns specified supported value for __forecastOpen__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?forecast=1' })
        const result = getCustomParams()
        assert.equal(result.forecastOpen, true)
        windowModule.getWindowLocation.restore()
    })
    it('returns `false` instead of unsupported specified value for __forecastOpen__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?forecast=potato' })
        const result = getCustomParams()
        assert.equal(result.forecastOpen, false)
        windowModule.getWindowLocation.restore()
    })
    it('returns specified numeric value for __lat/long__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?latitude=123&longitude=-123' })
        const result = getCustomParams()
        assert.equal(result.latitude, 123)
        assert.equal(result.longitude, -123)
        windowModule.getWindowLocation.restore()
    })
    it('returns null instead of specified non-numeric value for __lat/long__ when present', () => {
        sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?latitude=potato&longitude=%20' })
        const result = getCustomParams()
        assert.equal(result.latitude, null)
        assert.equal(result.longitude, null)
        windowModule.getWindowLocation.restore()
    })
    describe('non presence in query params', () => {
        it('returns nothing when no params are present', () => {
            sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?' })
            const result = getCustomParams()
            assert.equal(result, undefined)
            windowModule.getWindowLocation.restore()
        })
        it('returns `us` for country when not present', () => {
            sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?units=metric' })
            const result = getCustomParams()
            assert.equal(result.country, 'us')
            windowModule.getWindowLocation.restore()
        })
        it('returns `98108` for zip when not present', () => {
            sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?units=metric' })
            const result = getCustomParams()
            assert.equal(result.zip, '98108')
            windowModule.getWindowLocation.restore()
        })
        it('returns `imperial` for units when not present', () => {
            sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?country=kr' })
            const result = getCustomParams()
            assert.equal(result.units, 'imperial')
            windowModule.getWindowLocation.restore()
        })
        it('returns false for infoOpen when not present', () => {
            sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?country=jp' })
            const result = getCustomParams()
            assert.equal(result.infoOpen, false)
            windowModule.getWindowLocation.restore()
        })
        it('returns null for lat/long when not present', () => {
            sinon.stub(windowModule, 'getWindowLocation').returns({ search: '?zip=12345' })
            const result = getCustomParams()
            assert.equal(result.latitude, null)
            assert.equal(result.longitude, null)
            windowModule.getWindowLocation.restore()
        })
    })
})
