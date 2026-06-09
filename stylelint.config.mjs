// Stylelint config — Tailwind v4 aware.
//
// Run: `pnpm lint:stylelint`. Autofix: `pnpm lint:fix:stylelint`.

export default {
  extends: ['stylelint-config-standard', 'stylelint-config-recommended-vue'],
  rules: {
    // Tailwind directives — don't flag.
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'tailwind',
          'apply',
          'layer',
          'config',
          'screen',
          'variants',
          'responsive',
          'theme',
          'utility',
          'custom-variant',
          'reference',
        ],
      },
    ],
    // OKLCH is current, well-supported — don't whine about it.
    'color-function-notation': null,
    // Tailwind v4 uses CSS vars heavily; allow them in custom-property names.
    'custom-property-pattern': null,
    // No need to enforce class naming when Tailwind utilities dominate.
    'selector-class-pattern': null,
    // Empty `@layer base {}` blocks are fine as scaffolding.
    'block-no-empty': null,
    // Font family names like Menlo, Consolas are conventionally cased; CSS
    // is case-insensitive here and quoting un-shipped names is overkill.
    'value-keyword-case': [
      'lower',
      {
        ignoreProperties: ['/font/i', 'font-family'],
        camelCaseSvgKeywords: true,
      },
    ],
    // OKLCH's third arg is hue in degrees — the spec accepts a bare number.
    // The `hue-degree-notation` rule was written for hsl() and trips here.
    'hue-degree-notation': null,
    // We group tokens by section with blank lines for readability.
    'custom-property-empty-line-before': null,
    // Tailwind v4's documented syntax is `@import 'tailwindcss';` (no url()).
    'import-notation': null,
  },
  ignoreFiles: ['.nuxt/**', '.output/**', 'node_modules/**', 'dist/**', 'coverage/**'],
}
