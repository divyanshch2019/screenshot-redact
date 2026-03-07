# PixelCloak State Model

## Zustand UI State

```ts
type UIState = {
  theme: 'auto' | 'light' | 'dark'
  isScanning: boolean
  redactions: RedactionBox[]
  mode: 'auto' | 'manual' | 'crop'
}

## Persistent Storage (chrome.storage.local)
type PersistentState = {
  isPremium: boolean
  usageCount: number
  lastUsageDate: string
  themePreference: 'auto' | 'light' | 'dark'
}

## RedactionBox Type
type RedactionBox = {
  x: number
  y: number
  width: number
  height: number
  source: 'auto' | 'manual'
}

## DetectionMatch Type
type DetectionMatch = {
  text: string
  type: 'email' | 'phone' | 'credit_card' | 'ssn' | 'api_key' | 'jwt'
  boundingBox: {
    x: number
    y: number
    width: number
    height: number
  }
}
