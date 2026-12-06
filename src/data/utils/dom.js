function emptyStash(action) {
    const copy = []
    while (action.stash.length > 0) {
        copy.push(action.stash.pop())
    }
    action.timeoutId = null

    while (copy.length > 0) {
        const current = copy.pop()
        domIdAction(current.domId, current.className, action)
    }
}

function domIdAction(domId, className, action) {
    const element = getElement(domId)
    if (element === null) {
        if (action.timeoutId === null) {
            action.timeoutId = setTimeout(() => emptyStash(action), 100)
        }
        action.stash.push({ domId, className })
        return
    }

    return action.actCb(element, className)
}

function getElement(domId) {
    return document.getElementById(domId)
}

function addClassToElement(domElement, className) {
    if (Array.isArray(className)) {
        return className.forEach(c => addClassToElement(domElement, c))
    }

    domElement.classList.add(className)
}

function removeClassFromElement(domElement, className) {
    if (Array.isArray(className)) {
        return className.forEach(c => removeClassFromElement(domElement, c))
    }

    domElement.classList.remove(className)
}

function toggleClassOnElement(domElement, className) {
    if (Array.isArray(className)) {
        return className.forEach(c => toggleClassOnElement(domElement, c))
    }

    if (domElement.classList.has(className)) return removeClassFromElement(domElement, className)
    return addClassToElement(domElement, className)
}

function setInnerHTML(domElement, innerHTML) {
    domElement.innerHTML = innerHTML
}

function setInnerText(domElement, innerText) {
    domElement.innerText = innerText
}

const supportedDomActions = {
    add: {
        actCb: addClassToElement,
        stash: [],
        timeoutId: null,
    },
    remove: {
        actCb: removeClassFromElement,
        stash: [],
        timeoutId: null,
    },
    toggle: {
        actCb: toggleClassOnElement,
        stash: [],
        timeoutId: null,
    },
    setInnerHTML: {
        actCb: setInnerHTML,
        stash: [],
        timeoutId: null,
    },
    setInnerText: {
        actCb: setInnerText,
        stash: [],
        timeoutId: null,
    },
}

function addClassWhenElementFound(domId, className) {
    return domIdAction(domId, className, supportedDomActions.add)
}

function removeClassWhenElementFound(domId, className) {
    return domIdAction(domId, className, supportedDomActions.remove)
}

function toggleClassWhenElementFound(domId, className) {
    return domIdAction(domId, className, supportedDomActions.toggle)
}

function setInnerHtmlWhenElementFound(domId, innerHtml) {
    return domIdAction(domId, innerHtml, supportedDomActions.setInnerHTML)
}

function setInnerTextWhenElementFound(domId, innerHtml) {
    return domIdAction(domId, innerHtml, supportedDomActions.setInnerText)
}

module.exports = {
    getElement,
    // unsafe methods that will throw when element is null
    addClassToElement,
    removeClassFromElement,
    toggleClassOnElement,
    setInnerHTML,
    setInnerText,
    // safer versions of above
    addClassWhenElementFound,
    removeClassWhenElementFound,
    toggleClassWhenElementFound,
    setInnerHtmlWhenElementFound,
    setInnerTextWhenElementFound,
}
