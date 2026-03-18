export type SupportedBrowser = 'chrome' | 'edge' | 'opera' | 'firefox' | 'other'

export const STORE_URLS: Record<SupportedBrowser, string> = {
  chrome: 'https://chrome.google.com/webstore/detail/pixelcloak/CHROME_EXTENSION_ID',
  edge: 'https://microsoftedge.microsoft.com/addons/detail/pixelcloak/hnhnekfoiehpfhmjmfialfhicmjbjbji',
  opera: 'https://addons.opera.com/extensions/details/pixelcloak/',
  firefox: 'https://addons.mozilla.org/firefox/addon/pixelcloak/',
  other: 'https://chrome.google.com/webstore/detail/pixelcloak/CHROME_EXTENSION_ID',
}

export const STORE_LABELS: Record<SupportedBrowser, string> = {
  chrome: 'Install on Chrome',
  edge: 'Install on Edge',
  opera: 'Install on Opera',
  firefox: 'Coming soon on Firefox',
  other: 'Install Extension',
}

export function detectBrowser(): SupportedBrowser {
  if (typeof navigator === 'undefined') return 'other'
  const ua = navigator.userAgent
  if (ua.includes('Edg/')) return 'edge'
  if (ua.includes('OPR/')) return 'opera'
  if (ua.includes('Firefox/')) return 'firefox'
  if (ua.includes('Chrome/')) return 'chrome'
  return 'other'
}
