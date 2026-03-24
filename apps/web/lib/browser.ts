export type SupportedBrowser = 'chrome' | 'edge' | 'opera' | 'firefox' | 'other'

export const STORE_URLS: Record<SupportedBrowser, string> = {
  chrome: 'https://chromewebstore.google.com/detail/pixelcloak/higgjhajecfcmdkejpcibicolddgfldi',
  edge: 'https://microsoftedge.microsoft.com/addons/detail/pixelcloak/hnhnekfoiehpfhmjmfialfhicmjbjbji',
  opera: 'https://addons.opera.com/en/search/?query=pixelcloak',
  firefox: 'https://addons.mozilla.org/en-US/firefox/addon/pixelcloak-redact/',
  other: 'https://chromewebstore.google.com/detail/pixelcloak/higgjhajecfcmdkejpcibicolddgfldi',
}

export const STORE_LABELS: Record<SupportedBrowser, string> = {
  chrome: 'Install on Chrome',
  edge: 'Install on Edge',
  opera: 'Install on Opera',
  firefox: 'Install on Firefox',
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
