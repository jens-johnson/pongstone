import tailwindcss from '@tailwindcss/vite'
// https://nuxt.com/docs/api/configuration/nuxt-config
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',

  // Nuxt 4 defaults to the `app/` directory layout. Be explicit.
  future: {
    compatibilityVersion: 4,
  },

  // SSR enabled by default — explicit for clarity.
  ssr: true,

  // Modules — keep alphabetized for diff-friendliness.
  modules: [
    '@nuxt/eslint',
    '@nuxtjs/google-fonts',
    '@nuxtjs/i18n',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    'nuxt-auth-utils',
    'nuxt-gtag',
  ],

  // Components auto-import — each design-system category gets its own entry
  // so the leaf folder name (e.g. `button/`) drives the component name
  // (`<Button>`), not the path prefix (which would give `<InputsButton>`).
  // `app/widgets/` is for app-specific composed UI that knows about your
  // domain; components/ holds the design-system primitives.
  components: [
    { path: '~/components/containment', extensions: ['vue'] },
    { path: '~/components/data', extensions: ['vue'] },
    { path: '~/components/feedback', extensions: ['vue'] },
    { path: '~/components/inputs', extensions: ['vue'] },
    { path: '~/components/layout', extensions: ['vue'] },
    { path: '~/components/navigation', extensions: ['vue'] },
    { path: '~/components/typography', extensions: ['vue'] },
    { path: '~/widgets', extensions: ['vue'] },
  ],

  // CSS entry — Tailwind v4 is imported here, no JS config file.
  css: ['~/assets/css/main.css'],

  // Vite plugins — Tailwind v4's CSS-first integration.
  vite: {
    plugins: [tailwindcss()],
  },

  // Strict runtime config split.
  runtimeConfig: {
    // Server-only secrets (override via NUXT_* env vars in production).
    // Neon pooled connection string — set DATABASE_URL (or NUXT_DATABASE_URL).
    databaseUrl: process.env.DATABASE_URL ?? '',

    public: {
      // Exposed to the browser. Override via NUXT_PUBLIC_* env vars.
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
      gtagId: process.env.NUXT_PUBLIC_GTAG_ID ?? '',
    },
  },

  // GA4 via nuxt-gtag — no-ops when gtagId is empty.
  gtag: {
    id: process.env.NUXT_PUBLIC_GTAG_ID,
    enabled: Boolean(process.env.NUXT_PUBLIC_GTAG_ID),
  },

  // Google Fonts — Outfit (display/wordmark) + Inter (body/UI). See
  // .claude/resources/branding/brand-spec.md. `download` self-hosts the
  // fonts at build time so there are no runtime requests to Google.
  googleFonts: {
    families: {
      Outfit: [600, 700, 800],
      Inter: [400, 500, 600],
    },
    display: 'swap',
    download: true,
    preconnect: true,
  },

  // Pinia — point at our singular `store/` directory instead of the default
  // `stores/`. Per CLAUDE.md §4.12: directory names that group a category
  // (`store/`, `error/`, `composable/`) are singular.
  pinia: {
    storesDirs: ['~/store/**'],
  },

  // i18n — see §3.18 of project-kickoff.md
  i18n: {
    strategy: 'prefix_except_default',
    defaultLocale: 'en',
    locales: [
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
      { code: 'es', language: 'es-ES', name: 'Español', file: 'es.json' },
    ],
    langDir: 'locales',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root',
    },
    bundle: {
      // Silence the deprecation warning; we don't use the legacy directive.
      optimizeTranslationDirective: false,
    },
  },

  // Build-time SEO defaults the demo home page picks up.
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Gemology-themed ping-pong league, score, and stats tracking.',
        },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  // TypeScript settings — paired with the strict flags in tsconfig.json.
  typescript: {
    strict: true,
    typeCheck: false, // run separately via `pnpm typecheck` to keep dev fast
  },

  // Devtools on by default — flip off if it's distracting.
  devtools: { enabled: true },

  // Nitro / Vercel deployment hints.
  // Nitro / deploy
  // We DON'T hard-code `preset: 'vercel'` here. Vercel sets VERCEL=1 at build
  // time, which Nitro auto-detects to apply the correct preset. Locally,
  // Nitro defaults to `node-server` which `pnpm preview` can serve.
  // To force a preset for testing: `NITRO_PRESET=vercel pnpm build`.
})
