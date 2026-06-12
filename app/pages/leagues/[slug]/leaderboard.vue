<!-- ===========================================================================
   leagues/[slug]/leaderboard.vue — per-mode standings (clarity grade + rating)
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import type { Leaderboard } from '~~/server/api/leagues/[slug]/leaderboard/types'
import type { LeagueDetail } from '~~/server/api/leagues/types'

// --- Page meta -------------------------------------------------------------
definePageMeta({ middleware: 'auth' })

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

// --- Constants -------------------------------------------------------------
const MODES = ['opal', 'sapphire', 'peridot'] as const

// --- Data fetching ---------------------------------------------------------
const slug = computed(() => String(route.params.slug))
const { data: board, refresh } = await useFetch<Leaderboard>(
  () => `/api/leagues/${slug.value}/leaderboard`,
  { key: () => `board-${slug.value}` },
)
const { data: league } = await useFetch<LeagueDetail>(() => `/api/leagues/${slug.value}`, {
  key: () => `league-detail-${slug.value}`,
})

// --- State -----------------------------------------------------------------
const activeMode = ref<(typeof MODES)[number]>('opal')
const recomputing = ref(false)

// --- Computed --------------------------------------------------------------
const rows = computed(() => board.value?.[activeMode.value] ?? [])
const isCommissioner = computed(() => league.value?.role === 'commissioner')
// Sapphire ranks teams; the individual modes rank players.
const entrantLabel = computed(() =>
  activeMode.value === 'sapphire' ? t('leaderboard.team') : t('leaderboard.player'),
)

// --- Functions -------------------------------------------------------------
async function recompute() {
  if (recomputing.value) return
  recomputing.value = true
  try {
    await $fetch(`/api/leagues/${slug.value}/leaderboard/recompute`, { method: 'POST' })
    await refresh()
  } finally {
    recomputing.value = false
  }
}

// --- SEO -------------------------------------------------------------------
useSeoMeta({ title: () => t('leaderboard.title') })
</script>

<template>
  <section v-if="league" class="space-y-8">
    <header class="flex items-start justify-between gap-3">
      <div class="space-y-1">
        <h1 class="font-display text-3xl font-bold tracking-tight">{{ t('leaderboard.title') }}</h1>
        <p class="text-muted">{{ league.name }}</p>
      </div>
      <NuxtLink :to="localePath(`/leagues/${slug}`)" class="text-accent shrink-0 text-sm">
        {{ t('leaderboard.backToLeague') }}
      </NuxtLink>
    </header>

    <!-- Mode tabs -->
    <div class="flex gap-2">
      <button
        v-for="m in MODES"
        :key="m"
        type="button"
        class="rounded-lg border px-4 py-2 text-sm transition"
        :class="
          activeMode === m
            ? 'border-accent bg-accent/10'
            : 'border-muted/25 bg-bg-elevated hover:border-accent/40'
        "
        :aria-pressed="activeMode === m"
        @click="activeMode = m"
      >
        {{ t(`modes.${m}.name`) }}
      </button>
    </div>

    <!-- Standings -->
    <div v-if="rows.length" class="border-muted/20 overflow-hidden rounded-xl border">
      <table class="w-full text-left text-sm">
        <thead class="bg-bg-elevated text-muted">
          <tr>
            <th class="px-4 py-3 font-medium">{{ t('leaderboard.rank') }}</th>
            <th class="px-4 py-3 font-medium">{{ entrantLabel }}</th>
            <th class="px-4 py-3 font-medium">{{ t('leaderboard.grade') }}</th>
            <th class="px-4 py-3 text-right font-medium">{{ t('leaderboard.rating') }}</th>
            <th class="px-4 py-3 text-right font-medium">{{ t('leaderboard.record') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id" class="border-muted/15 border-t">
            <td class="text-muted px-4 py-3 tabular-nums">{{ r.rank }}</td>
            <td class="px-4 py-3 font-medium">{{ r.displayName }}</td>
            <td class="px-4 py-3">
              <span
                v-if="r.grade"
                class="bg-accent/15 text-accent font-display rounded px-2 py-0.5 text-xs font-bold"
              >
                {{ r.grade }}
              </span>
              <span v-else class="text-muted text-xs">{{ t('leaderboard.provisional') }}</span>
            </td>
            <td class="px-4 py-3 text-right tabular-nums">{{ r.rating }}</td>
            <td class="text-muted px-4 py-3 text-right tabular-nums">
              {{ r.wins }}–{{ r.gamesPlayed - r.wins }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="text-muted">{{ t('leaderboard.empty') }}</p>

    <!-- Recompute — commissioners only -->
    <div v-if="isCommissioner" class="space-y-1">
      <Button variant="Ghost" size="Sm" :loading="recomputing" @click="recompute">
        {{ t('leaderboard.recompute') }}
      </Button>
      <p class="text-muted text-xs">{{ t('leaderboard.recomputeHint') }}</p>
    </div>
  </section>
</template>
