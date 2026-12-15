import type en from '../locales/en.json'

export type Messages = typeof en

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>
}[keyof T & string]

/** Every key of `locales/en.json`, such as `signIn.title.signIn`; a wrong one does not compile. */
export type MessageKey = Paths<Messages>

export type PartialMessages<T = Messages> = {
  [K in keyof T]?: T[K] extends string ? string : PartialMessages<T[K]>
}

export type Named = Record<string, unknown>

/** Translates one key; a number picks the plural form and fills `{count}` and `{n}`. */
export interface Translate {
  (key: MessageKey, named?: Named): string
  (key: MessageKey, count: number): string
  (key: MessageKey, named: Named, count: number): string
}

/** Picks the plural form for a count: the index into the forms of a message, given how many forms it has. */
export type PluralRule = (choice: number, choicesLength: number, orgRule?: PluralRule) => number
