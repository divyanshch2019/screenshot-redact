// Symmetric AES-256-GCM helpers for reversible license key storage.
//
// LICENSE_ENCRYPTION_KEY must be a base64-encoded 32-byte (256-bit) value.
// Generate one with: openssl rand -base64 32
//
// Storage format: base64(12-byte IV || AES-GCM ciphertext)
// A fresh random IV is used on every encryption so repeated encryptions of the
// same key produce different ciphertexts — this is expected and safe.

function base64Encode(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64Decode(b64: string): Uint8Array {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function importKey(keyBase64: string, usage: KeyUsage[]): Promise<CryptoKey> {
  const keyBytes = base64Decode(keyBase64)
  return crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, usage)
}

export async function encryptLicense(raw: string, keyBase64: string): Promise<string> {
  const key = await importKey(keyBase64, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = new TextEncoder().encode(raw)
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)
  const combined = new Uint8Array(12 + ciphertext.byteLength)
  combined.set(iv)
  combined.set(new Uint8Array(ciphertext), 12)
  return base64Encode(combined)
}

export async function decryptLicense(encrypted: string, keyBase64: string): Promise<string> {
  const key = await importKey(keyBase64, ['decrypt'])
  const combined = base64Decode(encrypted)
  const iv = combined.slice(0, 12)
  const ciphertext = combined.slice(12)
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
  return new TextDecoder().decode(plaintext)
}
