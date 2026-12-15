import { computed, watch } from 'vue'

/** Emits `dirty` when `values()` first differs from, or returns to, its value at setup. */
export function useDirty(values: () => unknown, emit: (dirty: boolean) => void) {
  const initial = JSON.stringify(values())
  const dirty = computed(() => JSON.stringify(values()) !== initial)
  watch(dirty, emit)
  return dirty
}
