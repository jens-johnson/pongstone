# CLAUDE.md — agent context for Pongstone

> **You are working in a project bootstrapped from `fullstack-nuxt-ssr-ts-template`.**
> This file is the source of truth for project conventions and footguns. Read it
> before making non-trivial changes. Update it when you discover something an
> agent dropped into this repo cold would benefit from knowing.

---

## 1. What this project is

Gemology-themed ping-pong league, score, and stats tracking.

- **Stack**: Nuxt 4 (SSR) · Vue 3 · TypeScript (strict) · Tailwind v4 · Pinia · i18n
- **Deploys to**: Vercel (via GitHub integration — no deploy step in CI)
- **Package manager**: pnpm (pinned via Corepack in `packageManager`)
- **Node**: see `.nvmrc` (currently Node 24)

---

## 2. Commands

Every action runs through `pnpm`. The most-used:

| Command                    | What it does                                                        |
| -------------------------- | ------------------------------------------------------------------- |
| `pnpm dev`                 | Start the Nuxt dev server (or `bin/dev` for the banner version)     |
| `pnpm build`               | Production build                                                    |
| `pnpm preview`             | Serve the production build locally                                  |
| `pnpm lint`                | Run ESLint + Prettier + Stylelint in parallel                       |
| `pnpm lint:fix`            | Autofix everything that can be autofixed                            |
| `pnpm typecheck`           | Run vue-tsc                                                         |
| `pnpm test:unit`           | Run Vitest unit tests                                               |
| `pnpm test:e2e`            | Run Playwright E2E across mobile/tablet/desktop/dark/reduced-motion |
| `pnpm check`               | The "did I break anything" gate — runs ALL of the above in CI order |
| `pnpm ascii-header --list` | Preview available figlet fonts                                      |
| `pnpm sync-env`            | Diff local `.env` against `.env.example`                            |

**Before pushing**, run `pnpm check`. It mirrors CI exactly.

---

## 3. Directory layout

Folder-per-unit throughout — every component, widget, composable, layout,
and store lives in its own `kebab-case/` folder. Tests live co-located with
source as `*.spec.ts`. See §4.0 for the full pattern.

```
app/
├── app.vue                          Root component
├── assets/css/main.css              Tailwind + design tokens (CSS-first)
├── components/                      Design-system primitives (auto-imported)
│   ├── containment/                 cards, surfaces
│   ├── data/                        tables, avatars, badges, theme-preview
│   ├── feedback/                    toasts, alerts, modals
│   ├── inputs/                      buttons, selects, checkboxes
│   │   └── button/                  ← canonical worked example
│   │       ├── index.vue
│   │       ├── enums.ts
│   │       ├── types.ts
│   │       └── index.spec.ts        co-located test
│   ├── layout/                      Container, Stack
│   ├── navigation/                  nav bars, breadcrumbs
│   └── typography/                  Heading, Text
├── widgets/                         App-specific composed UI (auto-imported)
│   └── counter-card/                ← knows about the counter store (domain)
├── composables/                     Auto-imported (Nuxt)
│   └── use-foo/
│       ├── composable.ts            ← the `useFoo` export
│       ├── composable.spec.ts
│       └── index.ts                 barrel
├── layouts/
│   └── default/index.vue
├── pages/                           File-based routing
├── store/                           Pinia stores
│   └── counter/
│       ├── store.ts                 ← the `defineStore` call
│       ├── store.spec.ts
│       └── index.ts                 barrel
└── types/                           Cross-cutting type modules (flat)
public/                              Static assets served at / (repo ROOT, not app/)
server/api/                          Nitro server routes (feature dirs)
i18n/locales/{en,es}.json            Translation files
tests/e2e/                           Playwright E2E only (unit tests co-located)
bin/                                 Shell + Node wrapper scripts
.claude/                             Agent context (this file's neighbors)
.github/                             Workflows, templates, CODEOWNERS, dependabot
```

---

## 4. Coding conventions

These are CI-enforced where possible (ESLint/Stylelint) and reviewer-enforced
where not. Match the existing code's style — every file in this template is
also a worked example of the conventions below.

### 4.0 Module structure (folder-per-unit)

**Every component, widget, composable, layout, and store is its own
`kebab-case/` folder.** The "main" file inside is named for its KIND —
`index.vue` / `composable.ts` / `store.ts` — never the feature name. This
keeps the implementation file and the folder distinct so refactors don't
shuffle filenames every time you rename a feature.

| Kind       | Folder                              | Main file       | Auto-imported? |
| ---------- | ----------------------------------- | --------------- | -------------- |
| Component  | `app/components/<category>/<name>/` | `index.vue`     | Yes (Nuxt)     |
| Widget     | `app/widgets/<name>/`               | `index.vue`     | Yes (Nuxt)     |
| Composable | `app/composables/use-<name>/`       | `composable.ts` | Yes (Nuxt)     |
| Layout     | `app/layouts/<name>/`               | `index.vue`     | Yes (Nuxt)     |
| Store      | `app/store/<name>/`                 | `store.ts`      | Yes (Pinia)    |

**Inside each folder**, add only the siblings that earn their keep:

```
app/components/inputs/button/         # the canonical worked example
├── index.vue                         # the component
├── types.ts                          # ButtonProps, TButtonVariant, TButtonSize
├── enums.ts                          # ButtonVariant, ButtonSize (symmetrical)
├── constants.ts                      # local constants — only if needed
└── index.spec.ts                     # co-located unit test (§4.17)
```

Composables and stores additionally have a tiny `index.ts` barrel so types
can be imported from `~/composables/use-foo` or `~/store/auth`:

```
app/composables/use-counter/
├── composable.ts                     # function useCounter()
├── composable.spec.ts
├── types.ts                          # only if needed
└── index.ts                          # barrel: export { useCounter } from './composable'

app/store/auth/
├── store.ts                          # defineStore('auth', () => { ... })
├── store.spec.ts
├── types.ts                          # AuthUser, AuthSession
└── index.ts                          # barrel: export { useAuthStore } from './store'
```

**Components by category.** Primitives live under one of seven category
folders in `app/components/`:

- `containment/` — wrappers, surfaces, cards
- `data/` — avatars, tables, anything that displays data
- `feedback/` — toasts, alerts, modals, loaders
- `inputs/` — buttons, text fields, selects, anything the user manipulates
- `layout/` — Container, Stack (skip if Tailwind utilities suffice)
- `navigation/` — nav bars, breadcrumbs, the language switcher
- `typography/` — Heading, Text (skip if HTML + utilities suffice)

Each category is listed separately in `nuxt.config.ts` `components`, with
no `pathPrefix`, so a component at `inputs/button/index.vue` auto-imports
as `<Button>` (not `<InputsButton>`).

**Widgets** live in `app/widgets/` and follow the same pattern minus the
category split — widgets are app-specific composed UI that knows about
your domain, so there's no need to taxonomize them.

Server modules share the same shape (no `index.ts` barrel — Nitro reads
the routes directly):

```
server/api/users/
├── index.get.ts        # GET /api/users
├── index.post.ts       # POST /api/users
├── [id].get.ts         # GET /api/users/:id
├── utils.ts            # feature-local helpers
├── types.ts            # User, UserPayload, etc.
├── utils.spec.ts       # co-located test
└── error/              # nested error module (see §4.9)
    ├── construct.ts
    ├── enums.ts
    └── index.ts        # barrel
```

**Rules:**

- **Directory names are SINGULAR** for category-level dirs that group one
  role: `store/`, `error/`. (`components/`, `composables/`, `pages/` stay
  plural because they're heterogeneous collections.)
- The main file inside a folder is **named for its kind**, never the folder
  name. `auth/store.ts` — never `auth/auth.ts`.
- Only create siblings (`types.ts`, `enums.ts`, etc.) when they earn their
  keep. An empty `enums.ts` is noise.
- `index.ts` is a barrel — re-exports only. Don't put logic in it.
- Single-file flat utilities (`format-currency.ts`) stay flat. The
  folder-per-unit pattern kicks in the moment a unit needs siblings.

### 4.1 File headers (REQUIRED on every source file)

Every `.ts`, `.mjs`, and `.vue` file opens with a banner comment that names
the file and explains its purpose in 1–2 sentences. Within the file, use the
single-line divider variant to mark sections. This pays off when scanning
long files.

```ts
/* ===========================================================================
 * counter.ts — Pinia store for the demo counter
 *
 * Exposes the counter state + actions used by the demo home page. Replace
 * with real stores per project.
 * ========================================================================= */

import { defineStore } from 'pinia'

// ---------------------------------------------------------------------------
// Store definition
// ---------------------------------------------------------------------------

export const useCounterStore = defineStore('counter', () => {
  // ...
})
```

In `.vue` files, the banner goes inside an HTML comment at the very top of
the file (before `<script setup>`). Keep it short.

```vue
<!-- ===========================================================================
   ThemePreview.vue — visualizes the design tokens defined in main.css.

   Delete or hide once the project's real design lands.
========================================================================== -->
<script setup lang="ts">
// ...
</script>
```

### 4.2 `<script setup>` organization

Fixed order with section comments. Skip any section the file doesn't use.

```vue
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import type { Foo } from '~/types/foo'

// --- Props / Emits ---------------------------------------------------------
interface Props {
  label: string
  size?: 'sm' | 'md' | 'lg'
}
const props = withDefaults(defineProps<Props>(), { size: 'md' })
const emit = defineEmits<{ click: [event: MouseEvent] }>()

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const counter = useCounterStore()

// --- State -----------------------------------------------------------------
const loading = ref(false)

// --- Computed --------------------------------------------------------------
const doubled = computed(() => counter.count * 2)

// --- Watchers --------------------------------------------------------------
watch(loading, (next) => {
  /* ... */
})

// --- Functions -------------------------------------------------------------
function handleClick(event: MouseEvent) {
  emit('click', event)
}

// --- Lifecycle -------------------------------------------------------------
onMounted(() => {
  /* ... */
})
</script>
```

### 4.3 Props and emits

**Type-only generics with `withDefaults`.** Define a `Props` interface
explicitly; use `withDefaults` for default values; type emits via the array
tuple syntax.

```ts
interface Props {
  label: string
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  disabled: false,
})

const emit = defineEmits<{
  click: [event: MouseEvent]
  change: [value: string]
}>()
```

### 4.4 Function declarations

**Named `function` for top-level / exported.** Arrow functions for inline
callbacks where hoisting and stack-trace names don't matter.

```ts
// Top-level — named function
export function useCounter() {
  const count = ref(0)
  function increment() {
    count.value++
  }
  return { count: readonly(count), increment }
}

// Inline callbacks — arrow
const doubled = computed(() => count.value * 2)
watch(count, (next) => {
  /* ... */
})
items.filter((i) => i.active)
```

### 4.5 Composable return shape

**Return an object with named refs; expose mutations as methods. Wrap state
in `readonly()` when the consumer shouldn't mutate it directly.**

```ts
export function useCounter() {
  const count = ref(0)

  function increment() {
    count.value++
  }
  function decrement() {
    count.value--
  }

  return {
    count: readonly(count), // consumer reads; only methods mutate
    increment,
    decrement,
  }
}

// Call site
const { count, increment } = useCounter()
```

### 4.6 Enum → type literal pattern (canonical)

**Symmetrical string enum + template-literal type extraction + `Object.keys`
type guard.** The enum gives ergonomic `Role.Admin` access; the template
literal type gives a string-literal union; `Object.keys` works as a type
guard because the enum is symmetrical (keys === values).

```ts
// ---------------------------------------------------------------------------
// Role — source of truth for both runtime values and the literal-union type.
// ---------------------------------------------------------------------------

export enum Role {
  Admin = 'Admin',
  Editor = 'Editor',
  Viewer = 'Viewer',
}

// Template-literal extraction: 'Admin' | 'Editor' | 'Viewer'.
export type TRole = `${Role}`

// Type guard — narrows a string to TRole.
export function isRole(value: string): value is TRole {
  return Object.keys(Role).includes(value)
}

// Usage
const input: string = JSON.parse(payload).role
if (isRole(input)) {
  // input is now TRole — safe to use as Role values
}
```

**Hard rule: enum values must equal their keys** (`Admin = 'Admin'`, not
`Admin = 'admin'`). The whole pattern relies on this symmetry.

### 4.7 Comment style

**Why over what, but every execution chunk gets a leading comment.** Use a
short phrase or fragment for obvious chunks; expand to a multi-line block
comment when the "why" requires real explanation.

```ts
async function syncEnv() {
  // Load template + local env
  const template = await parse('.env.example')
  const local = await parse('.env')

  // Diff and surface missing keys
  const missing = [...template.keys()].filter((k) => !local.has(k))
  if (missing.length === 0) return ok('In sync')

  /*
   * Exit non-zero on missing keys so this can be wired into CI gates
   * (pre-push hook, deploy preflight). We don't fail on EXTRA keys in
   * local because those are often dev-only debugging vars.
   */
  for (const key of missing) warn(`Missing: ${key}`)
  process.exit(1)
}
```

### 4.8 TODO / FIXME / HACK annotations

**Format**: `// {TODO|FIXME|HACK}(scope): description` plus a tracking link.

```ts
// TODO(jens): support arbitrary timezones beyond UTC.
// See: https://github.com/jens/site/issues/42

// FIXME(WEB-123): swap to streaming response once Nitro supports it on Vercel.

// HACK(jens): bypass auth in dev only — remove before deploying to prod.
// Tracked: https://github.com/jens/site/issues/99
```

- `scope` = your handle (`jens`), a ticket ID (`WEB-123`), or a component
  name (`LangSwitcher`).
- All `TODO`/`FIXME`/`HACK` comments show up as ESLint warnings (visible in
  editor diagnostics) so you don't forget about them. The "must include a
  tracking URL" rule is currently reviewer-enforced — Phase 2 will add a
  custom rule or CI grep to fail bare TODOs.

### 4.9 Error handling

**Every domain module ships a typed error class with a `code` attribute, an
enum of error codes scoped to that module, and a tiny barrel.** Internal
code throws; boundaries (HTTP handlers, top-level composables) catch and
translate. See `server/api/hello/error/` for a living example.

The standard layout for an `error/` submodule:

```
server/api/users/error/
├── index.ts        # barrel — re-exports the class + enum
├── construct.ts    # the error class with .code attribute
├── enums.ts        # UsersErrorCode enum (scoped to this module)
└── constants.ts    # default messages keyed by code (only if needed)
```

```ts
// --- enums.ts ----------------------------------------------------------
// Scoped to this client/module — never share an error-code enum across
// modules. Symmetrical keys=values per the §4.6 enum rule.
export enum UsersErrorCode {
  NotFound = 'NotFound',
  InvalidPayload = 'InvalidPayload',
  Conflict = 'Conflict',
}

// --- construct.ts ------------------------------------------------------
import { UsersErrorCode } from './enums'

// Single primary export — use default per §4.16.
export default class UsersError extends Error {
  readonly code: UsersErrorCode
  readonly cause?: unknown

  constructor(code: UsersErrorCode, message: string, options?: { cause?: unknown }) {
    super(message)
    this.name = 'UsersError'
    this.code = code
    this.cause = options?.cause
  }
}

// --- index.ts (barrel) -------------------------------------------------
export { default as UsersError } from './construct'
export { UsersErrorCode } from './enums'

// --- Internal code throws (server/api/users/utils.ts) ------------------
import { UsersError, UsersErrorCode } from './error'

export function loadUser(id: string) {
  const row = db.users.find(id)
  if (!row) throw new UsersError(UsersErrorCode.NotFound, `User ${id} not found`)
  return row
}

// --- Boundary catches (server/api/users/[id].get.ts) -------------------
import { UsersError, UsersErrorCode } from './error'
import { loadUser } from './utils'

export default defineEventHandler(async (event) => {
  try {
    return loadUser(getRouterParam(event, 'id')!)
  } catch (err) {
    if (err instanceof UsersError && err.code === UsersErrorCode.NotFound) {
      throw createError({ statusCode: 404, statusMessage: err.message })
    }
    throw err // unknown — bubble to Nuxt's error handler
  }
})
```

**Why the code attribute matters:** `instanceof UsersError` tells you the
_module_; the `.code` field tells you the _specific failure_. Combined,
they let boundary code map errors to HTTP codes / UI states without
parsing error message strings.

### 4.10 Styling philosophy

**Tailwind utilities for everything that fits; scoped `<style>` only as a
last resort.** If you can't express it in Tailwind (complex `:has()` selectors,
keyframes, container queries beyond Tailwind's primitives), then scoped is
fine — but treat it as a code smell worth justifying.

```vue
<template>
  <!-- Inline utilities — the common case -->
  <button
    class="bg-accent text-accent-fg focus-visible:outline-accent rounded px-4 py-2 font-medium transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>
<!-- No <style> block. -->
```

### 4.11 Template style

- **Inline attributes** when there are ≤2 and the line stays under 100 chars.
- **Wrap one attribute per line** otherwise (Prettier + ESLint's
  `vue/singleline-html-element-content-newline` enforce most of this).
- **Extract a sub-component** when a visual unit pushes past ~50 template
  lines or grows its own non-trivial state. Pages should be glue, not detail.

```vue
<!-- ≤2 attrs — inline -->
<button class="btn" :disabled="loading">Save</button>

<!-- ≥3 attrs or long — wrap -->
<button
  type="button"
  class="bg-accent text-accent-fg rounded px-4 py-2"
  :disabled="loading"
  :aria-label="t('save')"
  @click="handleSave"
>
  {{ t('save') }}
</button>

<!-- Once a chunk hits ~50 lines, extract -->
<SaveButton :loading="loading" @save="handleSave" />
```

### 4.12 Naming

| Kind                   | Convention                                 | Example                                             |
| ---------------------- | ------------------------------------------ | --------------------------------------------------- |
| Components             | `<category>/<name>/index.vue` (kebab dir)  | `inputs/button/index.vue` → `<Button>`              |
| Widgets                | `<name>/index.vue` (kebab dir)             | `counter-card/index.vue` → `<CounterCard>`          |
| Composables            | `use-<name>/composable.ts` (kebab dir)     | `use-feature-flag/composable.ts` → `useFeatureFlag` |
| Pinia stores           | `<name>/store.ts` (kebab dir)              | `auth/store.ts` → `useAuthStore`                    |
| Layouts                | `<name>/index.vue` (kebab dir)             | `default/index.vue`                                 |
| Utility modules (flat) | `kebab-case.ts`                            | `format-currency.ts`                                |
| Type modules (flat)    | `kebab-case.ts`                            | `role.ts`, `user.ts`                                |
| Server routes          | `[feature]/index.<method>.ts`              | `server/api/users/index.get.ts`                     |
| Functions / vars       | `camelCase`                                | `formatCurrency`, `userId`                          |
| Module-level constants | `UPPER_SNAKE_CASE`                         | `DEFAULT_LOCALE`, `MAX_RETRIES`                     |
| Type aliases           | `PascalCase` (`T` prefix for enum-derived) | `User`, `TRole`                                     |
| Enum members           | `PascalCase` (== string value)             | `Role.Admin = 'Admin'`                              |
| Booleans               | `is*`, `has*`, `can*`, `should*`           | `isLoggedIn`, `hasAccess`                           |

### 4.13 State management

- **Pinia stores** for state shared across multiple components or routes.
- **`useState`** for SSR-friendly state shared within a single page tree.
- **`ref` / `reactive`** for local component state.
- **Never mutate a store's state from outside the store.** Expose actions
  for every mutation.

### 4.14 Server routes

- **Each route is a feature directory** under `server/api/` containing the
  routes themselves plus the module's supporting files (see §4.0):
  ```
  server/api/users/
  ├── index.get.ts       # GET /api/users
  ├── index.post.ts      # POST /api/users
  ├── [id].get.ts        # GET /api/users/:id
  ├── [id].patch.ts      # PATCH /api/users/:id
  ├── utils.ts           # feature-local helpers
  ├── types.ts           # User, UserPayload, etc.
  └── error/            # see §4.9
  ```
- The shared cross-cutting concerns live in `server/utils/` (logger,
  request-id middleware, the root error handler, etc.).
- Route handlers should stay thin — pull non-trivial logic into adjacent
  `utils.ts`. If the handler is more than ~30 lines, that's the signal.
- Default-export `defineEventHandler(...)` from each route file.
- Validate inputs with `zod` (already a dependency). Don't trust
  `await readBody(event)`.
- Throw `createError({ statusCode, statusMessage })` for client-facing
  errors; throw domain errors (from `./error/`) internally and translate
  at the handler boundary (see §4.9).

### 4.15 i18n

- **Every user-facing string goes through `t('...')`.** No hardcoded text.
- **New keys must be added to BOTH `en.json` AND `es.json` in the same PR.**
  The `@intlify/vue-i18n/no-missing-keys` rule fails CI otherwise.
- Keys are dot-namespaced by page/component (`home.heading`,
  `a11y.skipToContent`), not by domain (`auth.login.heading` not
  `headings.login`).

### 4.16 Imports / exports

**Imports:**

- ESLint (with `eslint-plugin-perfectionist`) auto-sorts. Don't hand-order.
- Path alias `~/` → `app/`. Always prefer `~/` over deep relative paths.
- Auto-imports cover composables, components, Vue / Nuxt utilities (`ref`,
  `computed`, `useFetch`, `useState`, etc.) and Pinia (`defineStore`,
  `storeToRefs`). Don't re-import these.
- Type-only imports: `import type { ... }` (enforced).

**Exports:**

- **Single main export per file** → `export default`. This is the case for
  classes, route handlers, and most Vue components.
- **Multiple peer exports** → `export function …` / `export const …`. This
  is the case for utility modules, type modules, error barrels.
- **Composables and stores use named exports** even though they're
  single-export — the `useFoo` import name needs to match for IDE
  ergonomics and predictable refactoring.
- **Barrel files (`index.ts`) re-export only.** Never put logic in a barrel.

```ts
// app/utils/scaffolder/construct.ts — single class
export default class Scaffolder {
  /* ... */
}

// app/utils/format.ts — multiple peer utilities
export function formatCurrency() {
  /* ... */
}
export function formatDate() {
  /* ... */
}

// app/composables/use-counter.ts — named (even though it's single)
export function useCounter() {
  /* ... */
}

// server/api/users/error/index.ts — barrel
export { default as UsersError } from './construct'
export { UsersErrorCode } from './enums'
```

### 4.17 Testing

- **Vitest unit tests are CO-LOCATED with source.** The spec file sits in
  the same folder as the file it covers, named for what it tests:
  - `index.spec.ts` next to `index.vue` (component / widget / layout)
  - `composable.spec.ts` next to `composable.ts`
  - `store.spec.ts` next to `store.ts`
  - `utils.spec.ts` next to `utils.ts`
  - Flat utility / type modules use `<name>.spec.ts` next to `<name>.ts`
    (e.g. `role.spec.ts` next to `role.ts`)
- **Playwright E2E** lives in `tests/e2e/` — it's cross-cutting and doesn't
  belong next to any one source file. Suffix `.e2e.spec.ts`.
- The Vitest config (`vitest.config.ts`) picks up `app/**/*.spec.ts` and
  `server/**/*.spec.ts` automatically; you don't need to register new tests.
- **`describe` = unit under test; `it` = behavior in active voice.**

```ts
describe('useCounter', () => {
  it('starts at zero', () => {
    /* ... */
  })
  it('increments the count', () => {
    /* ... */
  })
  it('throws when decremented below zero', () => {
    /* ... */
  })
})

describe('GET /api/users/:id', () => {
  it('returns 200 with the user payload', () => {
    /* ... */
  })
  it('returns 404 when the user is not found', () => {
    /* ... */
  })
})
```

- **Don't mock what you own.** Prefer real implementations + small in-memory
  fakes. Mock only at the network / process boundary.

### 4.18 Function grouping inside a file

Two different rules depending on file type:

**`.vue` `<script setup>` → group by TYPE.** The fixed-order sections in
§4.2 are the contract. This optimizes for scanning unfamiliar SFCs.

**TS / `.mjs` modules → group by DOMAIN.** When a file has multiple
functions, cluster them by what they do (data fetching, transformations,
validations, etc.), not by call order. Internal helpers can sit above the
public export.

```ts
// app/composables/use-product-search.ts

// ---------------------------------------------------------------------------
// Data fetching
// ---------------------------------------------------------------------------

async function fetchProducts(query: string) {
  /* ... */
}
async function fetchSuggestions(query: string) {
  /* ... */
}

// ---------------------------------------------------------------------------
// Transformations
// ---------------------------------------------------------------------------

function normalizeQuery(raw: string) {
  /* ... */
}
function rankResults(results: Product[]) {
  /* ... */
}

// ---------------------------------------------------------------------------
// Validations
// ---------------------------------------------------------------------------

function isValidQuery(query: string) {
  /* ... */
}

// ---------------------------------------------------------------------------
// Public composable
// ---------------------------------------------------------------------------

export function useProductSearch() {
  // wires the above together
}
```

### 4.19 JSDoc

**Every exported function gets a JSDoc block.** Internal helpers don't
need it unless the parameter intent is non-obvious. The goal isn't to
duplicate the type signature — it's to communicate the _contract_ (what
edge cases are handled, what's documented behavior, what's a side-effect).

```ts
/**
 * Format a number as a currency string in the user's locale.
 *
 * Uses Intl.NumberFormat; falls back to USD if the locale isn't supported.
 * Non-finite inputs (NaN, Infinity) render as the locale's "—" placeholder.
 *
 * @example
 * formatCurrency(1234.5)            // "$1,234.50" (en-US)
 * formatCurrency(1234.5, 'de-DE')   // "1.234,50 €"
 */
export function formatCurrency(value: number, locale = DEFAULT_LOCALE) {
  // ...
}
```

JSDoc `@example` blocks live in our SKILL doc too — agents lean on them
heavily.

### 4.20 Environment variables (runtime-validated)

- All env vars are declared in `.env.example` with inline docs.
- The Nitro plugin at `server/plugins/validate-env.ts` validates
  `runtimeConfig` against a `zod` schema **at boot**. Missing or
  malformed values throw before the server starts handling requests.
- The schema lives at `server/utils/env.ts` and is the source of truth.
- Public vars (browser-exposed) are prefixed `NUXT_PUBLIC_*`. The schema
  enforces this prefix on the public side.

```ts
// server/utils/env.ts
import { z } from 'zod'

export const envSchema = z.object({
  public: z.object({
    siteUrl: z.string().url(),
    gtagId: z
      .string()
      .regex(/^G-[A-Z0-9]+$/)
      .optional()
      .or(z.literal('')),
  }),
  // Server-only secrets go here when added:
  // apiSecret: z.string().min(32),
})

export type Env = z.infer<typeof envSchema>
```

### 4.21 TypeScript strictness

- `tsconfig.json` enables `strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`. **Don't loosen these.**
- `any` is forbidden by `@typescript-eslint/no-explicit-any` (error).
- `unknown` is allowed but discouraged — refine via type guards or zod
  validation before use.
- When strict typing isn't possible yet:
  1. Document the _why_ in a comment.
  2. Start with the loosest accurate type — `object`, `Record<string, unknown>`,
     `unknown[]` — never `any`.
  3. Refine over time as the shape becomes clearer.
- Type guards live in the same file as the type they narrow to.

---

## 5. Accessibility checklist (REQUIRED for new components)

Every UI change must satisfy:

- [ ] Semantic HTML (no `<div role="button">` where `<button>` will do)
- [ ] All images have meaningful `alt` text (or `alt=""` if decorative)
- [ ] Form inputs have associated `<label>` elements
- [ ] Color contrast meets WCAG AA (4.5:1 for body, 3:1 for large text)
- [ ] Focus is visible and follows logical tab order
- [ ] Interactive elements work with keyboard alone
- [ ] Animations honor `prefers-reduced-motion` (use `useReducedMotion()`)
- [ ] `axe` violations: zero serious/critical (Playwright E2E enforces this)

When in doubt: add an `aria-labelledby` linking to a visible heading, and
favor real HTML elements over ARIA roles.

---

## 5.5 Visual snapshots (Playwright)

Playwright stores baselines under `tests/e2e/home.e2e.spec.ts-snapshots/`,
keyed by OS (`-darwin.png`, `-linux.png`, `-win32.png`). The `.gitignore`
**only commits `-linux.png` baselines** — those are CI's source of truth.

**The E2E `webServer` boots the full Nitro app** (`pnpm build && pnpm preview`),
so `validate-env` must be satisfied or the server never comes up and every test
fails before a snapshot is compared. The CI E2E job passes throwaway `NUXT_*`
env for this (`NUXT_DATABASE_URL`, `NUXT_SESSION_PASSWORD`, `NUXT_OAUTH_*` — the
public landing page never queries the DB, so the dummy DSN is never dialed). Set
the same locally if you run E2E without a real `.env`.

Workflows:

- **Local dev (Mac/Windows):** Baselines regenerate on first `pnpm test:e2e`
  via the `'missing'` policy. They live untracked and are not authoritative.
- **CI:** Runs against the committed `-linux.png` baselines on **`ubuntu-latest`**
  (not a container). If they don't exist (new project, or after a
  baseline-invalidating change), CI fails on the snapshot test.
- **Regenerating Linux baselines:** generate them on **`ubuntu-latest`** so the
  font rendering matches the CI runner — NOT the `mcr.microsoft.com/playwright`
  container (its rendering differs from the runner and yields baselines that
  fail in CI). Docker isn't usable in the sandbox anyway. The reliable path is a
  throwaway `workflow_dispatch`/push GitHub Action that runs
  `PW_UPDATE=1 pnpm exec playwright test` (the `PW_UPDATE=1` hook in
  `playwright.config.ts` forces `updateSnapshots: 'all'`) with the dummy env
  above, uploads `tests/e2e/**/*-linux.png` as an artifact; then
  `gh run download` it, `git add` the PNGs, and remove the temp workflow.

---

## 6. Don't do this (footguns)

- **Don't use Nuxt 2 / Nuxt 3 patterns.** This project is Nuxt 4 with the
  `app/` directory layout. Examples that changed:
  - `pages/` is now `app/pages/`
  - `components/` is now `app/components/`
  - `assets/` is now `app/assets/`
  - **but `public/` stays at the repo ROOT** (`<rootDir>/public`), NOT
    `app/public/`. Nuxt 4 doesn't move static assets under the srcDir; files
    in `app/public/` are silently not served. Reference them as `/file.svg`.
- **Don't add a `tailwind.config.js`.** Tailwind v4 is CSS-first; all config
  lives in `app/assets/css/main.css` under `@theme`.
- **Don't write `import { ref } from 'vue'`** in `.vue` files — auto-imported.
- **Don't bypass commitlint** unless absolutely necessary. `release-please`
  depends on Conventional Commits to generate the changelog.
- **Don't commit `.env`** (gitignored, but worth saying).
- **Don't run `pnpm install --no-frozen-lockfile` in CI.** The lockfile is
  the contract.
- **Don't reach for `dangerouslySetInnerHTML` / `v-html`** — sanitize first
  or use a real renderer (we don't ship one yet; add when needed).

---

## 7. Adding new conventions

When you discover a new convention worth enforcing, add it here in the
relevant section AND consider whether it should also become:

- A lint rule (`eslint.config.mjs`)
- A test (`tests/unit/` or `tests/e2e/`)
- A skill in `.claude/skills/` (for richer agent context)

The goal: convention violations should fail CI, not depend on humans noticing.

---

## 8. Where to look next

- `.claude/project-planning/` — kickoff doc, RFCs, design notes
- `.claude/skills/` — bundled agent skills with deeper context per area
- `.github/workflows/` — what CI checks; mirror locally with `pnpm check`
- `nuxt.config.ts` — module configuration and runtime config split
