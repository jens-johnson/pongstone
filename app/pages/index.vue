<!-- ===========================================================================
   index.vue — demo home page

   Exercises i18n (useI18n + t), server routes (useFetch on /api/hello), Pinia
   (useCounterStore via CounterCard), and the design tokens (via ThemePreview).
   Replace with the real home page; this is canonical example code.
========================================================================== -->
<script setup lang="ts">
// --- Composables -----------------------------------------------------------
const { t } = useI18n()

// --- Data fetching ---------------------------------------------------------
// Fetched during SSR; the result hydrates without a second client call thanks
// to the explicit `key` (otherwise SSR/CSR can de-sync on identical fetches).
const { data: greeting } = await useFetch('/api/hello', { key: 'hello' })

// --- SEO -------------------------------------------------------------------
useSeoMeta({
  title: () => t('home.title'),
  description: () => t('home.description'),
})
</script>

<template>
  <section class="space-y-12">
    <header class="space-y-3">
      <h1 class="font-display text-4xl font-bold tracking-tight">
        {{ t('home.heading') }}
      </h1>
      <p class="text-muted text-lg">
        {{ t('home.subheading') }}
      </p>
    </header>

    <!-- Demo: server route via useFetch -->
    <article
      class="border-muted/20 bg-bg-elevated rounded-lg border p-6 shadow-sm"
      aria-labelledby="api-demo-heading"
    >
      <h2 id="api-demo-heading" class="text-xl font-semibold">
        {{ t('home.apiDemo.heading') }}
      </h2>
      <p class="text-muted mt-2">
        {{ t('home.apiDemo.description') }}
      </p>
      <output
        class="bg-muted/10 mt-4 block rounded p-3 font-mono text-sm"
        aria-live="polite"
        :aria-label="t('home.apiDemo.heading')"
      >
        {{ greeting?.message ?? '…' }}
      </output>
    </article>

    <!-- Demo: Pinia store (extracted to a module — see app/components/CounterCard/) -->
    <CounterCard />

    <!-- Demo: design tokens -->
    <ThemePreview />
  </section>
</template>
