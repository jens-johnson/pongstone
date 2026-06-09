<!-- ===========================================================================
   theme-preview/index.vue — visualizes the design tokens defined in main.css

   Renders the color palette and type scale so we can verify the @theme block
   visually on first run. Delete or hide once the project's real design lands.
========================================================================== -->
<script setup lang="ts">
// --- Composables -----------------------------------------------------------
const { t } = useI18n()

// --- Constants -------------------------------------------------------------
// Single source of truth for which tokens we render; class strings drive both
// the swatch's background AND its foreground (paired -fg tokens guarantee AA).
const COLOR_TOKENS = [
  { token: 'bg', class: 'bg-bg text-fg border border-muted/30' },
  { token: 'fg', class: 'bg-fg text-bg' },
  { token: 'muted', class: 'bg-muted text-bg' },
  { token: 'accent', class: 'bg-accent text-accent-fg' },
  { token: 'success', class: 'bg-success text-success-fg' },
  { token: 'warning', class: 'bg-warning text-warning-fg' },
  { token: 'danger', class: 'bg-danger text-danger-fg' },
  { token: 'info', class: 'bg-info text-info-fg' },
] as const
</script>

<template>
  <article
    class="border-muted/20 bg-bg-elevated rounded-lg border p-6 shadow-sm"
    aria-labelledby="theme-preview-heading"
  >
    <h2 id="theme-preview-heading" class="text-xl font-semibold">
      {{ t('home.themePreview.heading') }}
    </h2>
    <p class="text-muted mt-2">
      {{ t('home.themePreview.description') }}
    </p>

    <ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <li
        v-for="swatch in COLOR_TOKENS"
        :key="swatch.token"
        :class="['rounded p-3 text-sm', swatch.class]"
      >
        <span class="font-mono">--color-{{ swatch.token }}</span>
      </li>
    </ul>

    <div class="mt-6 space-y-2">
      <p class="font-display text-2xl">
        {{ t('home.themePreview.displaySample') }}
      </p>
      <p class="font-sans text-base">
        {{ t('home.themePreview.sansSample') }}
      </p>
      <p class="font-mono text-sm">
        {{ t('home.themePreview.monoSample') }}
      </p>
    </div>
  </article>
</template>
