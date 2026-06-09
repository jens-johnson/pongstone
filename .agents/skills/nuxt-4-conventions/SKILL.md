---
name: nuxt-4-conventions
description: Use this skill any time you're editing Vue components, composables, Pinia stores, server routes, type modules, or Nuxt config in this repo. Loads the project's conventions for file headers, script-setup organization, the canonical enum→type pattern, comment style, naming, error handling, composable shape, props/emits, styling, and test naming so changes match the existing style. Trigger whenever a task involves modifying `.vue`, `.ts` under `app/` or `server/`, `nuxt.config.ts`, or any file ending in `.mjs` under `bin/`.
---

# Nuxt 4 conventions for Pongstone

> Condensed agent-facing reference. The authoritative version with rationale
> is [AGENTS.md §4](../../../AGENTS.md). Read that first if a section here
> doesn't answer your question.

## Always do this on every edit

1. **Open the file you're editing** to match its existing style.
2. **Check `AGENTS.md`** if you haven't this session.
3. **If you're adding user-facing strings**, add them to BOTH
   `i18n/locales/en.json` and `i18n/locales/es.json`.
4. **Before declaring done**, run `pnpm lint && pnpm typecheck && pnpm test:unit`.

## File headers (REQUIRED)

Every new `.ts` / `.mjs` file opens with a banner naming it and stating its
purpose. Vue files use the HTML-comment variant.

```ts
/* ===========================================================================
 * counter.ts — Pinia store for the demo counter
 *
 * Exposes the counter state + actions used by the demo home page.
 * ========================================================================= */
```

```vue
<!-- ===========================================================================
   ThemePreview.vue — visualizes the design tokens defined in main.css.
========================================================================== -->
```

## `<script setup>` block — fixed order

```vue
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
// --- Props / Emits --------------------------------------------------------
// --- Composables ----------------------------------------------------------
// --- State ----------------------------------------------------------------
// --- Computed -------------------------------------------------------------
// --- Watchers -------------------------------------------------------------
// --- Functions ------------------------------------------------------------
// --- Lifecycle ------------------------------------------------------------
</script>
```

Skip any section the file doesn't use. Section comments are not optional.

## Props / Emits

Type-only generics. Defaults via `withDefaults`. Tuple-style emit signatures.

```ts
interface Props {
  label: string
  size?: 'sm' | 'md' | 'lg'
}
const props = withDefaults(defineProps<Props>(), { size: 'md' })
const emit = defineEmits<{ click: [event: MouseEvent] }>()
```

## Function declarations

- **Top-level / exported**: named `function`.
- **Inline callbacks**: arrow.

```ts
export function useCounter() {
  // named
  const count = ref(0)
  function increment() {
    count.value++
  } // named
  return { count: readonly(count), increment }
}

const doubled = computed(() => count.value * 2) // arrow
items.filter((i) => i.active) // arrow
```

## Composable return shape

Object of named refs. `readonly()` the state; mutations are methods.

```ts
export function useCounter() {
  const count = ref(0)
  function increment() {
    count.value++
  }
  return { count: readonly(count), increment }
}
```

## Enum → type literal (the canonical pattern)

**Symmetrical enum + template-literal type + `Object.keys` guard.** Enum
values MUST equal their keys.

```ts
export enum Role {
  Admin = 'Admin',
  Editor = 'Editor',
  Viewer = 'Viewer',
}

export type TRole = `${Role}` // 'Admin' | 'Editor' | 'Viewer'

export function isRole(value: string): value is TRole {
  return Object.keys(Role).includes(value)
}
```

If you need an enum-like with different keys vs values, that's a sign you
want a different abstraction — ask before deviating.

## Comment style

- **Every execution chunk gets a leading comment.**
- **Phrase or fragment** for obvious chunks; **multi-line block** when the
  "why" needs real explanation.
- Don't narrate the "what" line-by-line.

```ts
async function syncEnv() {
  // Load template + local env
  const template = await parse('.env.example')
  const local = await parse('.env')

  // Diff and surface missing keys
  const missing = [...template.keys()].filter((k) => !local.has(k))
  if (missing.length === 0) return ok('In sync')

  /*
   * Exit non-zero so this can be wired into CI gates. Don't fail on EXTRA
   * keys in local — those are often dev-only debugging vars.
   */
  for (const key of missing) warn(`Missing: ${key}`)
  process.exit(1)
}
```

## TODO / FIXME / HACK

`// {TYPE}(scope): description` + a tracking URL on the next line.

```ts
// TODO(jens): support arbitrary timezones beyond UTC.
// See: https://github.com/jens/site/issues/42
```

All `TODO`/`FIXME`/`HACK` comments raise an ESLint warning. The "must
include a tracking URL" rule is reviewer-enforced for now; expect this to
become a CI failure in a future iteration.

## Error handling

Throw typed errors internally. Catch at boundaries.

```ts
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NotFoundError'
  }
}

function loadUser(id: string) {
  const row = db.users.find(id)
  if (!row) throw new NotFoundError(`User ${id} not found`)
  return row
}

export default defineEventHandler(async (event) => {
  try {
    return await loadUser(getRouterParam(event, 'id')!)
  } catch (err) {
    if (err instanceof NotFoundError) {
      throw createError({ statusCode: 404, statusMessage: err.message })
    }
    throw err
  }
})
```

## Styling

Tailwind for everything that fits. `<style>` only when Tailwind can't
express it. No `@apply`-heavy stylesheets.

## Template style

- ≤2 attrs + short line → inline
- ≥3 attrs OR >100 chars → one attr per line
- Visual unit >~50 template lines or has its own state → extract sub-component

## Naming (quick reference)

| Kind           | Convention                                 | Example                                |
| -------------- | ------------------------------------------ | -------------------------------------- |
| Components     | `<category>/<name>/index.vue`              | `inputs/button/index.vue` → `<Button>` |
| Widgets        | `<name>/index.vue`                         | `counter-card/index.vue`               |
| Composables    | `use-<name>/composable.ts` + barrel        | `use-feature-flag/composable.ts`       |
| Stores         | `<name>/store.ts` + barrel                 | `auth/store.ts` → `useAuthStore`       |
| Layouts        | `<name>/index.vue`                         | `default/index.vue`                    |
| Utility (flat) | `kebab-case.ts`                            | `format-currency.ts`                   |
| Type module    | `kebab-case.ts`                            | `role.ts`                              |
| Server routes  | `[feature]/index.<method>.ts`              | `server/api/users/index.get.ts`        |
| Functions/vars | `camelCase`                                | `formatCurrency`                       |
| Constants      | `UPPER_SNAKE_CASE`                         | `DEFAULT_LOCALE`                       |
| Type aliases   | `PascalCase` (`T` prefix for enum-derived) | `User`, `TRole`                        |
| Enum members   | `PascalCase`, value === key                | `Admin = 'Admin'`                      |
| Booleans       | `is*` / `has*` / `can*` / `should*`        | `isLoggedIn`                           |

## Tests

**Co-located with source**, named for what they test:

- `index.spec.ts` next to `index.vue`
- `composable.spec.ts` next to `composable.ts`
- `store.spec.ts` next to `store.ts`
- `utils.spec.ts` next to `utils.ts`

Vitest picks up `app/**/*.spec.ts` + `server/**/*.spec.ts` automatically.
Playwright E2E stays in `tests/e2e/` (cross-cutting).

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
```

- `describe` = the unit under test (function/composable/route).
- `it` = behavior in active voice. No "should".
- Don't mock what you own; mock only at the network/process boundary.

## Module structure (folder-per-unit)

Every component, widget, composable, layout, and store is its OWN
`kebab-case/` folder. The main file is named for its kind:

| Kind       | Folder                              | Main file       |
| ---------- | ----------------------------------- | --------------- |
| Component  | `app/components/<category>/<name>/` | `index.vue`     |
| Widget     | `app/widgets/<name>/`               | `index.vue`     |
| Composable | `app/composables/use-<name>/`       | `composable.ts` |
| Layout     | `app/layouts/<name>/`               | `index.vue`     |
| Store      | `app/store/<name>/`                 | `store.ts`      |

Inside each folder: `types.ts`, `enums.ts`, `constants.ts`, `index.ts`
barrel (composables/stores) — and a **co-located** `*.spec.ts`. Only add
siblings that earn their keep. Empty `enums.ts` is noise.

```
app/components/inputs/button/        # canonical worked example
├── index.vue                        # the component
├── enums.ts                         # ButtonVariant, ButtonSize (symmetrical)
├── types.ts                         # ButtonProps, TButtonVariant
└── index.spec.ts                    # co-located test

app/composables/use-counter/
├── composable.ts                    # function useCounter()
├── composable.spec.ts
└── index.ts                         # barrel: export { useCounter } from './composable'

app/store/auth/
├── store.ts                         # defineStore('auth', () => { ... })  ← never auth.ts
├── store.spec.ts
├── types.ts
└── index.ts                         # barrel

app/widgets/counter-card/            # app-specific composed UI
└── index.vue                        # uses primitives from app/components/

server/api/users/                    # server feature module
├── index.get.ts                     # GET /api/users
├── [id].get.ts
├── utils.ts
├── types.ts
└── error/                           # nested error module
    ├── construct.ts                 # UsersError class with .code attr
    ├── enums.ts                     # UsersErrorCode enum
    └── index.ts                     # barrel
```

**Component categories** (auto-imported per `nuxt.config.ts` `components`):
`containment`, `data`, `feedback`, `inputs`, `layout`, `navigation`,
`typography`. `pathPrefix` is off so `inputs/button/index.vue` → `<Button>`.

**Widgets vs components.** Components are domain-agnostic primitives
(`<Button>`); widgets compose them with app-specific knowledge
(`<CounterCard>` knows the counter store).

**Singular vs plural directories.** Singular for category dirs holding one
role: `store/`, `error/`. Plural for heterogeneous collections:
`components/`, `composables/`, `pages/`.

**Flat utilities stay flat.** A single-file helper (`format-currency.ts`)
doesn't need a folder. Promote to folder-per-unit when it grows siblings.

## Error pattern (per module)

```ts
// enums.ts
export enum UsersErrorCode {
  NotFound = 'NotFound',
  InvalidPayload = 'InvalidPayload',
}

// construct.ts
import { UsersErrorCode } from './enums'

export default class UsersError extends Error {
  readonly code: UsersErrorCode
  constructor(code: UsersErrorCode, message: string) {
    super(message)
    this.name = 'UsersError'
    this.code = code
  }
}

// index.ts (barrel)
export { default as UsersError } from './construct'
export { UsersErrorCode } from './enums'

// Internal code throws
throw new UsersError(UsersErrorCode.NotFound, `User ${id} not found`)

// Boundary catches
catch (err) {
  if (err instanceof UsersError && err.code === UsersErrorCode.NotFound) {
    throw createError({ statusCode: 404, statusMessage: err.message })
  }
  throw err
}
```

## Exports

| File contains             | Export style                                    |
| ------------------------- | ----------------------------------------------- |
| Class (e.g. `Scaffolder`) | `export default class …`                        |
| Vue component             | (always default — Vue requirement)              |
| Multiple peer utilities   | `export function foo`, `export function bar`    |
| Composable / store        | `export function useFoo` (named for ergonomics) |
| Type module               | `export interface User`, `export type Role`     |
| Barrel (`index.ts`)       | Re-exports only — never logic                   |

## Function grouping

- **`.vue` SFCs** → group by type per §4.2 (`// --- State`, `// --- Computed`, etc.)
- **TS modules** → group by domain (data fetching / transformations / validations / public surface)

## JSDoc

Every exported function gets a JSDoc block. Internal helpers only if non-obvious.
Don't restate the type signature — communicate the contract (edge cases,
side-effects, examples).

```ts
/**
 * Format a number as a currency string in the user's locale.
 *
 * Falls back to USD if the locale isn't supported. Non-finite values
 * render as the locale's "—" placeholder.
 *
 * @example
 * formatCurrency(1234.5)            // "$1,234.50" (en-US)
 */
export function formatCurrency(value: number, locale = DEFAULT_LOCALE) {}
```

## TypeScript strictness

- `any` is forbidden (`no-explicit-any` ESLint error).
- `unknown` allowed but discouraged — refine via type guards or zod.
- When strict typing isn't possible yet:
  1. Document the _why_ in a comment.
  2. Use the loosest accurate type (`object`, `Record<string, unknown>`).
  3. Refine over time.

## Environment variables

- Declare in `.env.example` with inline docs.
- Schema in `server/utils/env.ts` (zod) — source of truth.
- `server/plugins/validate-env.ts` boots-time validates `runtimeConfig`.
- Public vars: `NUXT_PUBLIC_*` prefix.

## Common edits → where they go

| Want to              | Touch                                                                      |
| -------------------- | -------------------------------------------------------------------------- |
| Add a page           | `app/pages/<name>.vue` + locale strings                                    |
| Add a component      | `app/components/<category>/<name>/index.vue` + co-located `index.spec.ts`  |
| Add a widget         | `app/widgets/<name>/index.vue` + co-located `index.spec.ts`                |
| Add a composable     | `app/composables/use-<name>/{composable.ts, index.ts, composable.spec.ts}` |
| Add a store          | `app/store/<name>/{store.ts, index.ts, store.spec.ts}`                     |
| Add a layout         | `app/layouts/<name>/index.vue`                                             |
| Add a server feature | `server/api/<feature>/{index.get.ts, utils.ts, error/}`                    |
| Add an enum + type   | `app/types/<name>.ts` (symmetrical enum + `T` type)                        |
| Add a domain error   | `<module>/error/{construct.ts, enums.ts, index.ts}`                        |
| Add a design token   | `app/assets/css/main.css` `@theme` block                                   |
| Add a locale string  | `i18n/locales/en.json` + `i18n/locales/es.json`                            |
| Add an env var       | `.env.example` + `server/utils/env.ts` schema + `runtimeConfig`            |

## Done-check before declaring an edit complete

- [ ] File header on any new file
- [ ] Script-setup sections labeled (Vue) or domain-grouped (TS)
- [ ] JSDoc on new exported functions
- [ ] `pnpm lint` clean (no `any`, no bare TODOs)
- [ ] `pnpm typecheck` clean
- [ ] New behavior covered by a test
- [ ] User-facing strings translated in both locales
- [ ] axe-clean (run `pnpm test:e2e` if UI changed)
- [ ] New env vars added to schema + `.env.example`
