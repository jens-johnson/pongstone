<!-- ===========================================================================
   leagues/[slug]/games/new.vue — register a retroactive game

   Opal (1v1) and Peridot (1v1v1) for now — pick players from the roster, enter
   final scores, save. Sapphire (teams) + live capture come later.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import type { LeagueDetail } from '~~/server/api/leagues/types'

// --- Page meta -------------------------------------------------------------
definePageMeta({ middleware: 'auth' })

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

// --- Constants -------------------------------------------------------------
const MODES = [
  { value: 'opal', count: 2 },
  { value: 'peridot', count: 3 },
] as const
const TARGETS = [11, 21] as const

// --- Data fetching ---------------------------------------------------------
const slug = computed(() => String(route.params.slug))
const { data: league } = await useFetch<LeagueDetail>(() => `/api/leagues/${slug.value}`, {
  key: () => `league-${slug.value}`,
})

// --- State -----------------------------------------------------------------
const mode = ref<'opal' | 'peridot'>('opal')
const targetScore = ref<(typeof TARGETS)[number]>(11)
const entries = ref<{ playerId: string; score: number | null }[]>([
  { playerId: '', score: null },
  { playerId: '', score: null },
])
const submitting = ref(false)
const error = ref<string | null>(null)

// --- Computed --------------------------------------------------------------
const canSubmit = computed(() => {
  const ids = entries.value.map((e) => e.playerId)
  return (
    ids.every(Boolean) &&
    new Set(ids).size === ids.length &&
    entries.value.every((e) => e.score !== null && e.score >= 0)
  )
})

// --- Watchers --------------------------------------------------------------
// Resize the participant rows to match the mode (2 for Opal, 3 for Peridot).
watch(mode, (m) => {
  const count = m === 'peridot' ? 3 : 2
  entries.value = Array.from(
    { length: count },
    (_, i) => entries.value[i] ?? { playerId: '', score: null },
  )
})

// --- Functions -------------------------------------------------------------
async function submit() {
  if (!canSubmit.value || submitting.value) return
  submitting.value = true
  error.value = null
  try {
    await $fetch(`/api/leagues/${slug.value}/games`, {
      method: 'POST',
      body: {
        mode: mode.value,
        targetScore: targetScore.value,
        participants: entries.value.map((e) => ({ playerId: e.playerId, score: Number(e.score) })),
      },
    })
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

    <form class="space-y-8" @submit.prevent="submit">
      <!-- Mode -->
      <fieldset class="space-y-3">
        <legend class="font-display mb-1 font-semibold">{{ t('games.mode') }}</legend>
        <div class="flex gap-3">
          <button
            v-for="m in MODES"
            :key="m.value"
            type="button"
            class="flex-1 rounded-xl border px-4 py-3 text-left transition"
            :class="
              mode === m.value
                ? 'border-accent bg-accent/10'
                : 'border-muted/25 bg-bg-elevated hover:border-accent/40'
            "
            :aria-pressed="mode === m.value"
            @click="mode = m.value"
          >
            <span class="font-display block font-bold">{{ t(`modes.${m.value}.name`) }}</span>
            <span class="text-muted text-sm">{{ t(`modes.${m.value}.play`) }}</span>
          </button>
        </div>
      </fieldset>

      <!-- Participants -->
      <fieldset class="space-y-3">
        <legend class="font-display mb-1 font-semibold">{{ t('games.players') }}</legend>
        <div v-for="(entry, i) in entries" :key="i" class="flex gap-3">
          <select
            v-model="entry.playerId"
            :aria-label="t('games.playerSeat', { seat: i + 1 })"
            class="bg-bg-elevated border-muted/30 focus-visible:outline-accent flex-1 rounded-lg border px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <option value="" disabled>{{ t('games.selectPlayer') }}</option>
            <option v-for="p in league.roster" :key="p.id" :value="p.id">
              {{ p.displayName }}
            </option>
          </select>
          <input
            v-model.number="entry.score"
            type="number"
            min="0"
            max="99"
            :placeholder="t('games.score')"
            :aria-label="t('games.scoreSeat', { seat: i + 1 })"
            class="bg-bg-elevated border-muted/30 focus-visible:outline-accent w-24 rounded-lg border px-4 py-2 text-center tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>
      </fieldset>

      <!-- Target -->
      <fieldset class="space-y-3">
        <legend class="font-display mb-1 font-semibold">{{ t('games.target') }}</legend>
        <div class="flex gap-3">
          <button
            v-for="n in TARGETS"
            :key="n"
            type="button"
            class="rounded-lg border px-5 py-2 tabular-nums transition"
            :class="
              targetScore === n
                ? 'border-accent bg-accent/10'
                : 'border-muted/25 bg-bg-elevated hover:border-accent/40'
            "
            :aria-pressed="targetScore === n"
            @click="targetScore = n"
          >
            {{ n }}
          </button>
        </div>
      </fieldset>

      <div class="flex items-center gap-4">
        <Button type="submit" :loading="submitting" :disabled="!canSubmit">
          {{ t('games.register') }}
        </Button>
        <NuxtLink :to="localePath(`/leagues/${slug}`)" class="text-muted text-sm">
          {{ t('games.cancel') }}
        </NuxtLink>
      </div>
      <p v-if="error" role="alert" class="text-danger text-sm">{{ error }}</p>
    </form>
  </section>
</template>
