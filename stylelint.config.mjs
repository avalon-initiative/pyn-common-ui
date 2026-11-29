const rawColourFunctions = [
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
  'light-dark',
]

export default {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    // Colours come from --pyn-* tokens; only tokens.css holds raw values.
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': rawColourFunctions,
    // Module classes are read as styles.camelCase; snake_case ones mirror API state values.
    'selector-class-pattern': [
      '^[a-z][a-zA-Z0-9]*(_[a-z][a-zA-Z0-9]*)*$',
      { message: 'Expected class "%s" to be camelCase' },
    ],
    'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],
    // Mixin includes sit in the declaration list without blank lines around them.
    'declaration-empty-line-before': null,
    'at-rule-empty-line-before': [
      'always',
      { except: ['first-nested'], ignore: ['after-comment'], ignoreAtRules: ['include', 'else'] },
    ],
    // min-/max- queries match the existing ones and every supported browser.
    'media-feature-range-notation': 'prefix',
  },
  overrides: [
    {
      files: ['src/styles/tokens.css'],
      rules: {
        'color-no-hex': null,
        'color-named': null,
        'function-disallowed-list': null,
        // Public global classes hosts put on their markup.
        'selector-class-pattern': null,
        // Font family names keep their published casing.
        'value-keyword-case': [
          'lower',
          {
            ignoreKeywords: ['BlinkMacSystemFont', 'Helvetica', 'Arial', 'Menlo', 'Consolas'],
          },
        ],
      },
    },
    {
      // highlight.js owns these class names.
      files: ['src/styles/_mixins.scss'],
      rules: { 'selector-class-pattern': null },
    },
  ],
}
