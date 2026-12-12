import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import vueA11y from 'eslint-plugin-vuejs-accessibility'
import globals from 'globals'

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'storybook-static/**', 'coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // Correctness tier only; the stylistic tiers would reformat working code.
  ...vue.configs['flat/essential'],
  ...vueA11y.configs['flat/recommended'],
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
