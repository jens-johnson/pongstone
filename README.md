<p align="center">
  <img src=".github/assets/README/nuxt-template.svg" alt="" width="800" />
</p>

# Pongstone

[![CI](https://github.com/jens-johnson/pongstone/actions/workflows/ci.yml/badge.svg)](https://github.com/jens-johnson/pongstone/actions/workflows/ci.yml)
[![CodeQL](https://github.com/jens-johnson/pongstone/actions/workflows/codeql.yml/badge.svg)](https://github.com/jens-johnson/pongstone/actions/workflows/codeql.yml)
[![Vercel](https://img.shields.io/badge/deploys%20on-Vercel-000000?logo=vercel)](https://vercel.com)
[![Node](https://img.shields.io/badge/node-%3E%3D24-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![pnpm](https://img.shields.io/badge/pnpm-%3E%3D10-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)
[![Nuxt 4](https://img.shields.io/badge/Nuxt-4-00DC82?logo=nuxt&logoColor=white)](https://nuxt.com)
[![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> Gemology-themed ping-pong league, score, and stats tracking.

---

<p align="center">
  <img src="./.github/assets/README/nuxt-template.svg" alt="fullstack-nuxt-ssr-ts-template" width="600" />
</p>

## Quick start

```bash
# Clone, install, run
pnpm install
pnpm dev
```

Open <http://localhost:3000>.

> First time on this machine? Run `corepack enable` once to pick up the
> project-pinned pnpm version.

## Project structure

See [CLAUDE.md](CLAUDE.md) for the full convention guide. Tour at a glance:

```
app/         Vue components, pages, composables, stores, layouts
server/api/  Nitro server routes (file-based; one file per endpoint)
i18n/        Locale files (en, es by default)
tests/       Vitest (unit/) + Playwright (e2e/)
bin/         Wrapper scripts (dev, test, check, init-project, etc.)
```

## Common commands

| Command                       | What it does                                           |
| ----------------------------- | ------------------------------------------------------ |
| `pnpm dev`                    | Start the dev server                                   |
| `pnpm build`                  | Production build                                       |
| `pnpm preview`                | Serve the production build locally                     |
| `pnpm lint` / `pnpm lint:fix` | ESLint + Prettier + Stylelint                          |
| `pnpm typecheck`              | Strict TS check                                        |
| `pnpm test:unit`              | Vitest                                                 |
| `pnpm test:e2e`               | Playwright (mobile/tablet/desktop/dark/reduced-motion) |
| `pnpm check`                  | Everything CI runs, in order                           |

## Deployment

This project deploys to **Vercel** via the GitHub integration. Pushes to `main`
go to production; PRs get preview URLs that the Playwright suite can be
pointed at via `PLAYWRIGHT_BASE_URL`.

`vercel.json` pins the framework + region defaults; the Nitro Vercel preset is
configured in `nuxt.config.ts`.

## Contributing

- Use [Conventional Commits](https://www.conventionalcommits.org). Commit
  messages drive `release-please`'s changelog.
- Before pushing: `pnpm check` (mirrors CI).
- PRs land via squash merge with linear history.

## License

MIT © Jens Johnson

---

<sub>Bootstrapped from
[fullstack-nuxt-ssr-ts-template](https://github.com/jens-johnson/fullstack-nuxt-ssr-ts-template).</sub>
