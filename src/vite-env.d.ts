/// <reference types="vite/client" />

declare const __BROWSER__: 'chrome' | 'firefox'

interface ImportMetaEnv {
  readonly VITE_API_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
