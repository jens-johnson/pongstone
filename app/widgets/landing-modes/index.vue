<!-- ===========================================================================
   landing-modes/index.vue — the three game-mode gems, revealed on scroll

   Opal / Sapphire / Peridot, each a faceted gem in its own jewel tone. The
   section fades + rises into view (IntersectionObserver via useScrollReveal),
   with the cards staggering in. Reduced-motion reveals everything at once.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import { useScrollReveal } from '~/composables/use-scroll-reveal'

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const { target, visible } = useScrollReveal()

// --- Constants -------------------------------------------------------------
const MODES = [
  { key: 'opal', tint: 'text-opal' },
  { key: 'sapphire', tint: 'text-sapphire' },
  { key: 'peridot', tint: 'text-peridot' },
] as const
</script>

<template>
  <section ref="target" class="mx-auto max-w-5xl px-6 py-24 sm:py-32">
    <div class="reveal-item mx-auto max-w-2xl text-center" :class="{ 'reveal-in': visible }">
      <h2 class="font-display text-4xl font-bold tracking-tight sm:text-5xl">
        {{ t('landing.modes.heading') }}
      </h2>
      <p class="text-muted mt-4 text-lg text-balance">{{ t('landing.modes.sub') }}</p>
    </div>

    <div class="mt-14 grid gap-6 sm:grid-cols-3">
      <article
        v-for="(m, i) in MODES"
        :key="m.key"
        class="reveal-item border-muted/15 bg-bg-elevated/60 flex flex-col items-center rounded-2xl border px-6 py-10 text-center backdrop-blur-sm transition-colors"
        :class="{ 'reveal-in': visible }"
        :style="{ transitionDelay: visible ? `${120 + i * 130}ms` : '0ms' }"
      >
        <div class="relative mb-5">
          <div
            aria-hidden="true"
            class="absolute top-1/2 left-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current opacity-20 blur-2xl"
            :class="m.tint"
          />
          <svg
            class="relative h-14 w-14"
            :class="m.tint"
            viewBox="0 0 48 48"
            role="img"
            :aria-label="t(`modes.${m.key}.name`)"
          >
            <g fill="currentColor">
              <polygon points="16,7 32,7 24,19" opacity="0.95" />
              <polygon points="16,7 24,19 4,19" opacity="0.68" />
              <polygon points="32,7 44,19 24,19" opacity="0.72" />
              <polygon points="4,19 24,19 24,43" opacity="0.5" />
              <polygon points="24,19 44,19 24,43" opacity="0.82" />
            </g>
          </svg>
        </div>
        <h3 class="font-display text-xl font-bold">{{ t(`modes.${m.key}.name`) }}</h3>
        <p class="text-muted mt-1 text-sm tracking-wide uppercase">
          {{ t(`modes.${m.key}.play`) }}
        </p>
        <p class="text-muted/90 mt-3 text-balance">{{ t(`landing.modes.${m.key}`) }}</p>
      </article>
    </div>
  </section>
</template>

<style scoped>
/* Reveal — hidden + lowered until `.reveal-in`. The global reduced-motion rule
   collapses the transition so content appears without movement. */
.reveal-item {
  opacity: 0;
  transform: translateY(26px);
  transition:
    opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
}

.reveal-in {
  opacity: 1;
  transform: none;
}
</style>
