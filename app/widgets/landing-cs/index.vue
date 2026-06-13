<!-- ===========================================================================
   landing-cs/index.vue — "The 4 Cs of Pongstone", revealed on scroll

   Cut / Color / Clarity / Carat — the gemology grading metaphor for a player's
   game. Same reveal pattern as the modes section. Amethyst facet bullets tie
   each card to the brand mark.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import { useScrollReveal } from '~/composables/use-scroll-reveal'

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const { target, visible } = useScrollReveal()

// --- Constants -------------------------------------------------------------
const CS = ['cut', 'color', 'clarity', 'carat'] as const
</script>

<template>
  <section ref="target" class="border-muted/10 bg-bg-elevated/30 border-y">
    <div class="mx-auto max-w-5xl px-6 py-24 sm:py-32">
      <div class="reveal-item mx-auto max-w-2xl text-center" :class="{ 'reveal-in': visible }">
        <h2 class="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          {{ t('landing.cs.heading') }}
        </h2>
        <p class="text-muted mt-4 text-lg text-balance">{{ t('landing.cs.sub') }}</p>
      </div>

      <div class="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="(c, i) in CS"
          :key="c"
          class="reveal-item border-muted/15 bg-bg/60 rounded-2xl border p-6"
          :class="{ 'reveal-in': visible }"
          :style="{ transitionDelay: visible ? `${100 + i * 100}ms` : '0ms' }"
        >
          <svg
            class="text-accent mb-4 h-7 w-7"
            viewBox="0 0 48 48"
            fill="currentColor"
            aria-hidden="true"
          >
            <g>
              <polygon points="16,7 32,7 24,19" opacity="0.95" />
              <polygon points="16,7 24,19 4,19" opacity="0.68" />
              <polygon points="32,7 44,19 24,19" opacity="0.72" />
              <polygon points="4,19 24,19 24,43" opacity="0.5" />
              <polygon points="24,19 44,19 24,43" opacity="0.82" />
            </g>
          </svg>
          <h3 class="font-display text-lg font-bold">{{ t(`landing.cs.${c}.name`) }}</h3>
          <p class="text-muted mt-2 text-sm text-balance">{{ t(`landing.cs.${c}.desc`) }}</p>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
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
