import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { copyFileSync } from 'fs'

const browser = (process.env.BROWSER ?? 'chrome') as 'chrome' | 'firefox'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-manifest',
      closeBundle() {
        copyFileSync(
          resolve(__dirname, `public/manifest.${browser}.json`),
          resolve(__dirname, `dist/${browser}/manifest.json`)
        )
      },
    },
  ],
  build: {
    outDir: `dist/${browser}`,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/index.html'),
        editor: resolve(__dirname, 'src/editor/index.html'),
        settings: resolve(__dirname, 'src/settings/index.html'),
        background: resolve(__dirname, 'src/background.ts'),
      },
      output: {
        entryFileNames: '[name].js',
      },
    },
  },
  define: {
    __BROWSER__: JSON.stringify(browser),
  },
})
