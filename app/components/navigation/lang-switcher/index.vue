<!-- ===========================================================================
   lang-switcher/index.vue — locale picker for the header nav

   Renders a button per non-active locale; clicking swaps the i18n locale.
========================================================================== -->
<script setup lang="ts">
// --- Composables -----------------------------------------------------------
const { locale, locales, setLocale, t } = useI18n()

// --- Types -----------------------------------------------------------------
// Pull the literal-union argument type back out of setLocale so the v-for
// narrows correctly to the configured locales (e.g. 'en' | 'es').
type LocaleCode = Parameters<ReturnType<typeof useI18n>['setLocale']>[0]

// --- Computed --------------------------------------------------------------
const availableLocales = computed(() =>
  (locales.value as Array<{ code: LocaleCode; name: string }>).filter(
    (l) => l.code !== locale.value,
  ),
)
</script>

<template>
  <div class="flex items-center gap-2 text-sm">
    <span id="lang-switcher-label" class="text-muted"> {{ t('a11y.languageSwitcher') }}: </span>
    <ul class="flex gap-2" aria-labelledby="lang-switcher-label">
      <li v-for="l in availableLocales" :key="l.code">
        <button
          type="button"
          class="focus-visible:outline-accent rounded px-2 py-1 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          @click="setLocale(l.code)"
        >
          {{ l.name }}
        </button>
      </li>
    </ul>
  </div>
</template>
