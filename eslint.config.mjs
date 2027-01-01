import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import vueA11y from 'eslint-plugin-vuejs-accessibility'
import globals from 'globals'
import vueI18n from '@intlify/eslint-plugin-vue-i18n'
import { RAW_TEXT_RULE, pynTexts } from './scripts/texts-rule.mjs'

export default tseslint.config(
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  { ignores: ['dist/**', 'node_modules/**', 'storybook-static/**', 'coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // Correctness tier only; the stylistic tiers would reformat working code.
  ...vue.configs['flat/essential'],
  ...vueA11y.configs['flat/recommended'],
  ...vueI18n.configs['flat/base'],
  {
    settings: {
      'vue-i18n': { localeDir: './src/locales/*.json', messageSyntaxVersion: '^11.0.0' },
    },
    rules: {
      '@intlify/vue-i18n/no-missing-keys': 'error',
      '@intlify/vue-i18n/no-unused-keys': [
        'error',
        {
          src: './src',
          extensions: ['.ts', '.vue'],
          // PynIssueTimeline picks an event's sentence by kind, which the rule cannot follow.
          ignores: [
            '/^issueTimeline\\.(labeled|unlabeled|assigned|unassigned|selfAssigned|selfUnassigned|completed|notPlanned|duplicate|closed|reopened|retitled|retyped|madeInternal|madePublic|milestoned|demilestoned|commentDeleted|bodyEdited|teamAssigned|teamUnassigned)$/',
          ],
        },
      ],
      '@intlify/vue-i18n/no-dynamic-keys': 'error',
      '@intlify/vue-i18n/valid-message-syntax': 'error',
      '@intlify/vue-i18n/no-duplicate-keys-in-locale': 'error',
      '@intlify/vue-i18n/no-v-html': 'error',
    },
  },
  {
    files: ['src/**/*.vue'],
    plugins: { 'pyn-texts': pynTexts },
    rules: { [RAW_TEXT_RULE]: 'error' },
  },
  {
    files: ['**/*.{js,mjs,cjs,ts,vue}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { parser: tseslint.parser },
    },
    rules: {
      // Styling lives in a co-located .module.scss, never a <style> block.
      'vue/no-restricted-block': ['error', { element: 'style' }],
      'vue/multi-word-component-names': 'off',
      // PynPerson and PynPersonBody render the visible name.
      'vuejs-accessibility/anchor-has-content': [
        'error',
        { accessibleChildren: ['PynPerson', 'PynPersonBody'] },
      ],
      // A label that wraps its control is associated; the default demands an id as well.
      'vuejs-accessibility/label-has-for': ['error', { required: { some: ['nesting', 'id'] } }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/triple-slash-reference': ['error', { types: 'always' }],
    },
  },
)
