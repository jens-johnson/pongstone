<!-- ===========================================================================
   leagues/[slug]/games/new.vue — register a retroactive game

   Glue around <GameForm>: load the league, post the emitted payload, return to
   the dashboard. Opal / Sapphire / Peridot are all handled by the widget.
========================================================================== -->
<script setup lang="ts">
import type { LeagueDetail } from '~~/server/api/leagues/types'

// --- Imports ---------------------------------------------------------------
import type { GameFormPayload } from '~/widgets/game-form/types'

// --- Page meta -------------------------------------------------------------
definePageMeta({ middleware: 'auth' })

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

// --- Data fetching ---------------------------------------------------------
const slug = computed(() => String(route.params.slug))
const { data: league } = await useFetch<LeagueDetail>(() => `/api/leagues/${slug.value}`, {
  key: () => `league-${slug.value}`,
})

// --- State -----------------------------------------------------------------
const submitting = ref(false)
const error = ref<string | null>(null)

// --- Functions -------------------------------------------------------------
async function register(payload: GameFormPayload) {
  if (submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await $fetch(`/api/leagues/${slug.value}/games`, { method: 'POST', body: payload })
    await navigateTo(localePath(`/leagues/${slug.value}`))
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode
    error.value = status === 409 ? t('games.duplicateError') : t('games.error')
    submitting.value = false
  }
}

// --- SEO -------------------------------------------------------------------
useSeoMeta({ title: () => t('games.registerTitle') })
</script>

<template>
  <section v-if="league" class="mx-auto max-w-xl space-y-8">
    <header class="space-y-1">
      <h1 class="font-display text-3xl font-bold tracking-tight">{{ t('games.registerTitle') }}</h1>
      <p class="text-muted">{{ league.name }}</p>
    </header>

    <GameForm
      :league="league"
      :submitting="submitting"
      :error="error"
      :submit-label="t('games.register')"
      :cancel-to="localePath(`/leagues/${slug}`)"
      @submit="register"
    />
  </section>
</template>
