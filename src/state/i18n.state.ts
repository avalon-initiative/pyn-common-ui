import { createI18n } from 'vue-i18n'
import { effectScope, watch } from 'vue'
import type { Composer, PluralizationRule } from 'vue-i18n'
import type { Ref } from 'vue'
import en from '../locales/en.json'
import { formatNumber, pynLocale } from './locale.state'
import type { PartialMessages, Translate } from '../types/i18n.types'

const locale = pynLocale()
const pluralRules: Record<string, PluralizationRule> = {}
let composer: Composer | undefined

// Created on first use: an app that shows no moved component never loads vue-i18n.
// A private instance, never installed in the app, so it cannot clash with the app's own messages.
function instance(): Composer {
  if (composer) return composer
  const own = createI18n({
    legacy: false,
    locale: locale.value,
    fallbackLocale: 'en',
    messages: { en: structuredClone(en) },
    pluralRules,
    missingWarn: false,
    fallbackWarn: false,
  }).global as unknown as Composer
  composer = own
  effectScope(true).run(() => watch(locale, (next) => (own.locale.value = next), { flush: 'sync' }))
  return own
}

/** Translates a key of the library's messages in the language in use. */
export const translate: Translate = ((key: string, ...rest: unknown[]) =>
  (instance().t as (...a: unknown[]) => string)(key, ...rest)) as Translate

/** The translate function of the library's messages and the language in use; call `t` in a template or a `computed`, never once in setup. */
export function useT(): { t: Translate; n: typeof formatNumber; locale: Ref<string> } {
  return { t: translate, n: formatNumber, locale }
}

/** Replaces single texts of a language, or adds a language; texts left out fall back to English. */
export function addPynMessages(language: string, messages: PartialMessages): void {
  instance().mergeLocaleMessage(language, messages as Record<string, never>)
}

/** Sets how a language picks a plural form, for languages with more than two forms. */
export function setPynPluralRule(language: string, rule: PluralizationRule): void {
  pluralRules[language] = rule
}
