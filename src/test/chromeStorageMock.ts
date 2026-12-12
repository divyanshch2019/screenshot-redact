import { vi } from 'vitest'

type Store = Record<string, unknown>

/**
 * Installs an in-memory stand-in for chrome.storage.local on globalThis.
 * Returns the backing store so tests can seed and inspect values directly.
 */
export function installChromeStorageMock(initial: Store = {}): Store {
  const store: Store = { ...initial }

  const local = {
    get: vi.fn(async (keys?: string | string[]) => {
      if (keys === undefined) return { ...store }
      const list = typeof keys === 'string' ? [keys] : keys
      const result: Store = {}
      for (const key of list) {
        if (key in store) result[key] = store[key]
      }
      return result
    }),
    set: vi.fn(async (values: Store) => {
      Object.assign(store, values)
    }),
  }

  vi.stubGlobal('chrome', { storage: { local } })
  return store
}
