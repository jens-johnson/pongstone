<!-- ===========================================================================
   counter-card/index.vue — demo widget that uses the counter store

   Lives in app/widgets/ because it KNOWS about the counter store (domain),
   making it app-specific. The `<Button>` primitives it composes live in
   app/components/inputs/button/ and are domain-agnostic.

   This is the canonical example of widget-composes-primitives per
   CLAUDE.md §4.0.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import { useCounterStore } from '~/store/counter'

// --- Composables ----------------------------------------------------------
const { t } = useI18n()
const counter = useCounterStore()
</script>

<template>
  <article
    class="border-muted/20 bg-bg-elevated rounded-lg border p-6 shadow-sm"
    aria-labelledby="store-demo-heading"
  >
    <h2 id="store-demo-heading" class="text-xl font-semibold">
      {{ t('home.storeDemo.heading') }}
    </h2>
    <p class="text-muted mt-2">
      {{ t('home.storeDemo.description') }}
    </p>
    <div class="mt-4 flex items-center gap-3">
      <Button
        variant="Outlined"
        size="Sm"
        :aria-label="t('home.storeDemo.decrement')"
        @click="counter.decrement()"
      >
        −
      </Button>
      <output
        class="min-w-[3ch] text-center font-mono text-2xl"
        aria-live="polite"
        :aria-label="t('home.storeDemo.countLabel', { count: counter.count })"
      >
        {{ counter.count }}
      </output>
      <Button
        variant="Filled"
        size="Sm"
        :aria-label="t('home.storeDemo.increment')"
        @click="counter.increment()"
      >
        +
      </Button>
    </div>
  </article>
</template>
