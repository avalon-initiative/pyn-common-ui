import { createI18n } from 'vue-i18n'
import { watch } from 'vue'
import type { Ref, WatchSource } from 'vue'
import en from '../locales/en.json'
import type { PartialMessages, Translate } from '../types/i18n.types'

// A private instance, never installed in the app: nothing to set up, and no clash with the app's own messages.
const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en: structuredClone(en) },
  missingWarn: false,
  fallbackWarn: false,
})
const composer = i18n.global
const locale = composer.locale as Ref<string>

const t = composer.t.bind(composer) as unknown as Translate

/** The translate function and the formatters of the library's messages, following the current language. */
export function useT() {
  return { t, d: composer.d.bind(composer), n: composer.n.bind(composer), locale }
}

export function setPynLocale(next: string): void {
  locale.value = next
}

/** Switches the library to the language of `source` now and whenever it changes, such as the app's own `i18n.global.locale`. */
export function followPynLocale(source: WatchSource<string>): () => void {
  return watch(source, setPynLocale, { immediate: true })
}

/** Replaces single texts of a language, or adds a language; texts left out fall back to English. */
export function addPynMessages(language: string, messages: PartialMessages): void {
  composer.mergeLocaleMessage(language, messages as Record<string, never>)
}
