// Vitest config — https://vitest.dev/config/
//
// We use @nuxt/test-utils' `defineVitestConfig` so Nuxt-aware imports
// (#app, #imports, useFetch, etc.) resolve correctly in tests. Tests that
// don't need a full Nuxt runtime can opt out by setting
// `// @vitest-environment node` at the top of the file.

import { defineVitestConfig } from '@nuxt/test-utils/config'

export default defineVitestConfig({
  test: {
    // Run files in parallel processes; share within a file is fine.
    pool: 'threads',

    // Default environment — happy-dom is faster than jsdom and Nuxt-tested.
    environment: 'happy-dom',

    // Conventions: tests are CO-LOCATED next to their source as *.spec.ts.
    // (Playwright E2E lives in tests/e2e/ with its own runner — see
    // playwright.config.ts.)
    include: [
      'app/**/*.spec.ts',
      'server/**/*.spec.ts',
      'shared/**/*.spec.ts', // future: shared/ types/utils if ever added
    ],

    // Globals (describe/it/expect) auto-imported; matches Nuxt's own style.
    globals: true,

    // Coverage via v8.
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html'],
      include: ['app/**/*.{ts,vue}', 'server/**/*.ts'],
      exclude: [
        '**/*.spec.ts',
        '**/*.test.ts',
        'app/app.vue', // trivial root, no logic
      ],
      // Provisional floors — the app is now mostly integration code (server
      // routes, pages, auth/db wiring) that's exercised by E2E rather than
      // unit tests, so global unit coverage is low. These guard against
      // regressions; ratchet up as the unit-tested surface grows (or scope
      // `include` to the pure-logic modules and raise them there).
      thresholds: {
        statements: 20,
        branches: 65,
        functions: 40,
        lines: 20,
      },
    },
  },
})
