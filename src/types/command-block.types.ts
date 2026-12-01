/** `prompt` is a typed command (shown after `$`, copied); the rest are its output, never copied. */
export type CommandLineKind = 'prompt' | 'output' | 'error' | 'success'

/** A terminal line in `PynCommandBlock`; error and success lines take the danger and success colours. */
export interface CommandLine {
  text: string
  kind: CommandLineKind
}
