import { onBeforeUnmount, onMounted, ref } from 'vue'

const fromHash = () => {
  const found = /^#thread-(\d+)$/.exec(window.location.hash)
  return found ? Number(found[1]) : null
}

/** The line thread the address's hash names, if any. */
export function useThreadTarget() {
  const target = ref(fromHash())
  const read = () => (target.value = fromHash())
  onMounted(() => window.addEventListener('hashchange', read))
  onBeforeUnmount(() => window.removeEventListener('hashchange', read))
  return target
}
