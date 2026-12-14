/// <reference types="vitest/config" />
import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// Library build: one ES module with `vue` and the runtime dependencies left
// external and every component's CSS Module extracted into a single dist/style.css.
export default defineConfig({
  plugins: [vue()],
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
