// Shared license types used by the extension and website.
// Source of truth: docs/api/license-api-spec.md

export type LicensePlan = 'free' | 'pro'

export type LicenseStatus = 'active' | 'expired' | 'revoked'

export type LicenseErrorCode =
  | 'LICENSE_INVALID'
  | 'LICENSE_EXPIRED'
  | 'LICENSE_REVOKED'
  | 'DEVICE_LIMIT_REACHED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'INTERNAL_ERROR'

// POST /api/license/verify — request body
export type LicenseVerifyRequest = {
  licenseKey: string
  deviceId: string
  deviceName?: string
  extensionVersion?: string
}

// POST /api/license/verify — response
export type LicenseVerifyResponse =
  | {
      valid: true
      plan: LicensePlan
      device: {
        status: 'active'
        slotsUsed: number
        maxDevices: number
      }
      features: {
        unlimitedDownloads: boolean
        customRegex: boolean
        advancedDetection: boolean
        customShortcut: boolean
      }
      reverifyAfterSeconds: number
    }
  | {
      valid: false
      error: LicenseErrorCode
      maxDevices?: number
    }

// GET /api/account/license — response
export type AccountLicense = {
  plan: LicensePlan
  licenseLast4: string
  status: LicenseStatus
  maxDevices: number
}

// GET /api/account/devices — individual device entry
export type LicenseDevice = {
  id: string
  name: string
  lastSeen: string
  status: 'active' | 'inactive'
}
