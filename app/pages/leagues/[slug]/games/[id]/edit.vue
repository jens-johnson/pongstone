<!-- ===========================================================================
   leagues/[slug]/games/[id]/edit.vue — edit a logged game

   Pre-fills <GameForm> from the game's editable detail (mode locked), patches
   the emitted payload, returns to the dashboard. Only games the caller may
   manage load here; otherwise the API 403/404s and we show a notice.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import type { GameEditDetail } from '~~/server/api/leagues/[slug]/games/types'
import type { LeagueDetail } from '~~/server/api/leagues/types'

import type { GameFormPayload } from '~/widgets/game-form/types'

// --- Page meta -------------------------------------------------------------
definePageMeta({ middleware: 'auth' })

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

// --- Data fetching ---------------------------------------------------------
const slug = computed(() => String(route.params.slug))
const gameId = computed(() => String(route.params.id))
const { data: league } = await useFetch<LeagueDetail>(() => `/api/leagues/${slug.value}`, {
  key: () => `league-${slug.value}`,
})
const { data: game, error: loadError } = await useFetch<GameEditDetail>(
  () => `/api/leagues/${slug.value}/games/${gameId.value}`,
  { key: () => `game-${gameId.value}` },
)

// --- State -----------------------------------------------------------------
const submitting = ref(false)
const error = ref<string | null>(null)

// --- Functions -------------------------------------------------------------
async function save(payload: GameFormPayload) {
  if (submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await $fetch(`/api/leagues/${slug.value}/games/${gameId.value}`, {
      method: 'PATCH',
      body: payload,
    })
    await navigateTo(localePath(`/leagues/${slug.value}`))
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode
    error.value = status === 409 ? t('games.duplicateError') : t('games.error')
    submitting.value = false
  }
}

// --- SEO -------------------------------------------------------------------
useSeoMeta({ title: () => t('games.editTitle') })
</script>

<template>
  <section v-if="league && game" class="mx-auto max-w-xl space-y-8">
    <header class="space-y-1">
      <h1 class="font-display text-3xl font-bold tracking-tight">{{ t('games.editTitle') }}</h1>
      <p class="text-muted">{{ league.name }}</p>
    </header>

    <GameForm
      :league="league"
      :initial="game"
      :submitting="submitting"
      :error="error"
      :submit-label="t('games.saveChanges')"
      :cancel-to="localePath(`/leagues/${slug}`)"
      @submit="save"
    />
  </section>

  <section v-else-if="loadError" class="space-y-4 py-12 text-center">
    <p class="text-muted">{{ t('games.editUnavailable') }}</p>
    <NuxtLink :to="localePath(`/leagues/${slug}`)" class="text-accent inline-block">
      {{ t('leaderboard.backToLeague') }}
    </NuxtLink>
  </section>
</template>
