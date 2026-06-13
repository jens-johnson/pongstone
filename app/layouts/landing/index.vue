<!-- ===========================================================================
   landing/index.vue — full-bleed shell for the marketing landing

   Unlike the default layout (centered max-width chrome), this lets the hero +
   scroll sections run edge-to-edge. The header floats transparently over the
   hero; the footer sits below the scroll content. Signed-out audience only —
   index.vue bounces members to /leagues.
========================================================================== -->
<script setup lang="ts">
// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
</script>

<template>
  <div class="bg-bg text-fg min-h-screen antialiased">
    <!-- Skip link — sr-only until keyboard-focused -->
    <a
      href="#main"
      class="focus:bg-accent focus:text-accent-fg sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:px-3 focus:py-2"
    >
      {{ t('a11y.skipToContent') }}
    </a>

    <!-- Transparent header floating over the hero -->
    <header class="absolute inset-x-0 top-0 z-50">
      <nav
        class="mx-auto flex max-w-6xl items-center justify-between px-6 py-5"
        :aria-label="t('a11y.primaryNav')"
      >
        <NuxtLink :to="localePath('/')" class="font-display text-lg font-semibold tracking-tight">
          {{ t('site.title') }}
        </NuxtLink>
        <div class="flex items-center gap-3">
          <LangSwitcher />
          <NuxtLink
            :to="localePath('/login')"
            class="border-muted/30 hover:border-accent/60 hover:text-accent rounded-full border px-4 py-1.5 text-sm font-medium transition"
          >
            {{ t('auth.signIn') }}
          </NuxtLink>
        </div>
      </nav>
    </header>

    <main id="main">
      <slot />
    </main>

    <footer class="border-muted/15 text-muted border-t px-6 py-6 text-sm">
      <div class="mx-auto max-w-6xl">
        {{ t('site.footer', { year: new Date().getFullYear() }) }}
      </div>
    </footer>
  </div>
</template>
