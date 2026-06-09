// ESLint flat config — https://eslint.org/docs/latest/use/configure/configuration-files
//
// Built on @nuxt/eslint, which auto-injects Nuxt-aware rules + the project's
// auto-import globals so we don't fight false positives. Layered on top:
//   - perfectionist (auto-sorts imports + named exports; engineer doesn't pick)
//   - vuejs-accessibility (a11y lint on .vue templates)
//   - @intlify/vue-i18n (catches missing/unused translation keys)
//   - no-warning-comments (TODO/FIXME/HACK must carry a tracking URL)
//   - eslint-config-prettier (turns off rules Prettier handles)
//
// Run: `pnpm lint:eslint`. Autofix: `pnpm fix:eslint`.

import vueI18n from '@intlify/eslint-plugin-vue-i18n'
import prettierConfig from 'eslint-config-prettier'
import perfectionist from 'eslint-plugin-perfectionist'
import vuejsAccessibility from 'eslint-plugin-vuejs-accessibility'

import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  // --- Import sorting + named-export ordering ------------------------------
  // perfectionist auto-sorts imports into Node → external → internal alias →
  // relative groups, with newlines between. Engineers don't pick the order.
  {
    plugins: { perfectionist },
    rules: {
      'perfectionist/sort-imports': [
        'error',
        {
          type: 'natural',
          order: 'asc',
          newlinesBetween: 'always',
          groups: [
            ['builtin', 'builtin-type'],
            ['external', 'external-type'],
            ['internal', 'internal-type'],
            ['parent', 'sibling', 'index', 'parent-type', 'sibling-type', 'index-type'],
            'object',
            'unknown',
          ],
          internalPattern: ['^~/.*', '^@/.*'],
        },
      ],
      'perfectionist/sort-named-imports': ['error', { type: 'natural', order: 'asc' }],
      'perfectionist/sort-named-exports': ['error', { type: 'natural', order: 'asc' }],
    },
  },

  // --- Vue a11y ------------------------------------------------------------
  ...vuejsAccessibility.configs['flat/recommended'],

  // --- vue-i18n ------------------------------------------------------------
  ...vueI18n.configs['flat/recommended'],
  {
    settings: {
      'vue-i18n': {
        localeDir: './i18n/locales/*.{json,yml,yaml}',
        messageSyntaxVersion: '^9.0.0',
      },
    },
    rules: {
      // We use placeholder tokens like {year} in locale files; not interpolations
      // we want flagged.
      '@intlify/vue-i18n/no-raw-text': 'off',
      // Catches the actual bugs we care about:
      '@intlify/vue-i18n/no-missing-keys': 'error',
      '@intlify/vue-i18n/no-unused-keys': ['warn', { extensions: ['.js', '.ts', '.vue'] }],
      '@intlify/vue-i18n/no-duplicate-keys-in-locale': 'error',
    },
  },

  // --- Project rules (TS / Vue only) --------------------------------------
  // Scoped via `files` so rules requiring type info don't try to run on JSON,
  // .mjs scripts, or other config files and crash with "no parser services".
  // .mjs files (e.g. under bin/) are still linted by the @nuxt/eslint defaults
  // — they just don't get the type-aware rules below.
  {
    files: ['**/*.{ts,tsx,vue}'],
    rules: {
      // Prefer `import type` for type-only imports — paired with verbatimModuleSyntax.
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],

      // No unused vars except those prefixed with `_`.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      // `any` is forbidden per CLAUDE.md §4.21. Use `unknown` + a refiner,
      // or `Record<string, unknown>` for truly amorphous JSON.
      '@typescript-eslint/no-explicit-any': 'error',

      // `foo!` is a footgun — warn (not error) so we can still ship code,
      // but reviewers see it in PRs.
      '@typescript-eslint/no-non-null-assertion': 'warn',

      // Vue: enforce PascalCase usage in templates.
      'vue/component-name-in-template-casing': ['error', 'PascalCase'],
      'vue/multi-word-component-names': 'off', // `index.vue` etc. are fine

      // Flag TODO/FIXME/HACK as warnings so they show up in editor
      // diagnostics. The full convention (require a tracking URL) is
      // reviewer-enforced — `no-warning-comments` can't express it.
      'no-warning-comments': ['warn', { terms: ['todo', 'fixme', 'hack'], location: 'anywhere' }],
    },
  },

  // --- Ignored paths -------------------------------------------------------
  {
    ignores: [
      '.nuxt/**',
      '.output/**',
      '.vercel/**',
      'node_modules/**',
      'dist/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'tests/e2e/**/*-snapshots/**',
      '**/*.min.js',
      // JSON / YAML are handled by Prettier; ESLint doesn't lint config files.
      '**/*.json',
      '**/*.{yml,yaml}',
    ],
  },

  // --- Prettier (turn off conflicting rules — must be LAST) ---------------
  prettierConfig,
)
