// In Firefox, chrome.* APIs don't support Promise-based syntax.
// webextension-polyfill provides a browser.* namespace that normalises
// Promise support across browsers. We point globalThis.chrome at it so
// all existing chrome.* call sites continue to work without changes.
import browser from 'webextension-polyfill'

if (__BROWSER__ === 'firefox') {
  ;(globalThis as unknown as { chrome: typeof browser }).chrome = browser
}
