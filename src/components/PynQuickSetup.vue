<script setup lang="ts">
import { computed, ref } from 'vue'
import PynCommandBlock from './PynCommandBlock.vue'
import PynIcon from './PynIcon.vue'
import styles from '../styles/PynQuickSetup.module.scss'
import { useT } from '../state/i18n.state'
import { copyText } from '../utils/copy'

const props = defineProps<{
  name: string
  /** The clone command, for example `pyn clone acme/game`. */
  command?: string
  /** HTTPS clone address; with it the panel shows the address field and the HTTPS / SSH toggle. */
  httpsUrl?: string
  /** SSH clone address; without it the SSH tab says SSH is not supported yet. */
  sshUrl?: string
  /** The repository holds only its policy file, so it is not called empty. */
  policyOnly?: boolean
}>()
const emit = defineEmits<{ copy: [kind: 'https' | 'ssh' | 'commands', text: string] }>()

const { t } = useT()
const tab = ref<'https' | 'ssh'>('https')
const copied = ref(false)
const failed = ref(false)
const tabs = [
  { id: 'https' as const, label: 'HTTPS' },
  { id: 'ssh' as const, label: 'SSH' },
]

const INSTALL =
  'curl -fsSL https://raw.githubusercontent.com/avalon-initiative/pyn/main/scripts/install.sh | bash -s -- --shape cli'
const INSTALL_GUIDE = 'https://github.com/avalon-initiative/pyn/blob/main/docs/install-cli.md'

// The HTTPS address is `<server>/<owner>/<name>`; the server may sit under a path.
const server = computed(() => props.httpsUrl?.replace(/\/[^/]+\/[^/]+\/?$/, '') ?? '<server>')
const install = computed(() => [
  `# ${t('quickSetup.install.comment')}`,
  INSTALL,
  `pyn config set --global server ${server.value}`,
  'pyn login <username>',
])
const clone = computed(() => props.command ?? `pyn clone <server>/<owner>/${props.name}`)
const first = computed(() => [
  `# ${t('quickSetup.first.comment')}`,
  clone.value,
  `cd ${props.name}`,
  'pyn add .',
  'pyn commit -m "First commit"',
  'pyn push',
])
const locking = computed(() => [
  `# ${t('quickSetup.lock.comment')}`,
  'pyn lock <path>',
  `# ${t('quickSetup.lock.release')}`,
  'pyn commit -a -m "Update"',
  'pyn push',
])
const address = computed(() => (tab.value === 'ssh' ? props.sshUrl : props.httpsUrl))

function pick(id: 'https' | 'ssh') {
  tab.value = id
  copied.value = false
  failed.value = false
}
function onKey(e: KeyboardEvent) {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  e.preventDefault()
  pick(tab.value === 'https' ? 'ssh' : 'https')
}
async function copyAddress() {
  if (!address.value) return
  const ok = await copyText(address.value)
  failed.value = !ok
  copied.value = ok
  if (ok) emit('copy', tab.value, address.value)
}
</script>

<template>
  <section :class="styles.box" aria-labelledby="quick-setup-title">
    <div :class="styles.setup">
      <h2 id="quick-setup-title" :class="styles.title">{{ t('quickSetup.title') }}</h2>
      <div v-if="httpsUrl" :class="styles.address">
        <!-- eslint-disable-next-line vuejs-accessibility/interactive-supports-focus -- arrow keys move a roving tab stop among the tabs, which hold focus -->
        <div
          :class="styles.toggle"
          role="tablist"
          :aria-label="t('quickSetup.cloneWith')"
          @keydown="onKey"
        >
          <button
            v-for="item in tabs"
            :key="item.id"
            type="button"
            role="tab"
            :class="styles.tab"
            :aria-selected="tab === item.id"
            :tabindex="tab === item.id ? 0 : -1"
            @click="pick(item.id)"
          >
            {{ item.label }}
          </button>
        </div>
        <div v-if="address" :class="styles.field">
          <input
            :class="styles.input"
            :value="address"
            readonly
            :aria-label="
              tab === 'ssh' ? t('quickSetup.address.ssh') : t('quickSetup.address.https')
            "
          />
          <button
            type="button"
            :class="styles.copy"
            :aria-label="
              tab === 'ssh' ? t('quickSetup.address.copySsh') : t('quickSetup.address.copyHttps')
            "
            :title="copied ? t('quickSetup.address.copied') : t('quickSetup.address.copy')"
            @click="copyAddress"
          >
            <PynIcon :name="copied ? 'check' : 'copy'" />
          </button>
        </div>
        <p v-else :class="styles.notice" role="status" data-ssh-unsupported>
          <PynIcon name="info" />{{ t('quickSetup.sshUnsupported') }}
        </p>
      </div>
      <p v-if="failed" :class="styles.error" role="status">{{ t('quickSetup.address.failed') }}</p>
      <p :class="styles.text">
        {{ policyOnly ? t('quickSetup.policyOnly') : t('quickSetup.empty') }}
      </p>
    </div>
    <div :class="styles.steps">
      <h3 :class="styles.heading">{{ t('quickSetup.install.heading') }}</h3>
      <PynCommandBlock
        :lines="install"
        :label="t('quickSetup.install.label')"
        @copy="emit('copy', 'commands', $event)"
      />
      <p :class="styles.text">
        {{ t('quickSetup.install.other') }}
        <a :href="INSTALL_GUIDE">{{ t('quickSetup.install.guide') }}</a>
      </p>
      <h3 :class="styles.heading">{{ t('quickSetup.first.heading') }}</h3>
      <PynCommandBlock
        :lines="first"
        :label="t('quickSetup.first.label')"
        @copy="emit('copy', 'commands', $event)"
      />
      <h3 :class="styles.heading">{{ t('quickSetup.lock.heading') }}</h3>
      <PynCommandBlock
        :lines="locking"
        :label="t('quickSetup.lock.label')"
        @copy="emit('copy', 'commands', $event)"
      />
    </div>
  </section>
</template>
