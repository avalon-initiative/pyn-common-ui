import { ref, watch } from 'vue'
import type { Ref, WatchSource } from 'vue'

const locale = ref('en')

/** The language the library's texts and dates are in. */
export function pynLocale(): Ref<string> {
  return locale
}

export function setPynLocale(next: string): void {
  locale.value = next
}

/** Switches the library to the language of `source` now and whenever it changes, such as the app's own `i18n.global.locale`. */
export function followPynLocale(source: WatchSource<string>): () => void {
  return watch(source, setPynLocale, { immediate: true })
}

/** Formats a number in the language in use. */
export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale.value, options).format(value)
}
