/// <reference types="vitest/config" />
import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import { writeLocales } from './scripts/locales.mjs'

// Puts src/locales/en/*.json together into src/locales/en.json, once and again when one changes.
function locales(): Plugin {
  const root = import.meta.dirname
  const dir = resolve(root, 'src/locales/en')
  return {
    name: 'pyn-locales',
    config: () => void writeLocales(root),
    configureServer(server) {
      server.watcher.add(dir)
      server.watcher.on('all', (_event, file) => {
        if (file.startsWith(dir)) writeLocales(root)
      })
    },
  }
}

// Library build: one ES module with `vue` and the runtime dependencies left
// external and every component's CSS Module extracted into a single dist/style.css.
export default defineConfig({
  plugins: [locales(), vue()],
  css: {
    modules: { generateScopedName: 'pyn_[name]__[local]__[hash:base64:5]' },
  },
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index',
      cssFileName: 'style',
    },
    cssCodeSplit: false,
    sourcemap: true,
    rollupOptions: { external: ['vue', /^(dompurify|highlight\.js|marked|vue-i18n)(\/|$)/] },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
  },
})
