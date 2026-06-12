<!-- ===========================================================================
   game-form/index.vue — register or edit a retroactive game

   Covers all three modes: Opal (1v1) and Peridot (1v1v1) pick individual
   players; Sapphire (2v2) picks two pairs. Pre-fills from `initial` for editing
   (where the mode is locked). Owns the form state + validation and emits the
   server-shaped payload; the page does the fetch + navigation.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import type { GameEditDetail } from '~~/server/api/leagues/[slug]/games/types'
import type { LeagueDetail } from '~~/server/api/leagues/types'

import type { GameFormMode, GameFormPayload } from './types'

// --- Props / Emits ---------------------------------------------------------
interface Props {
  league: LeagueDetail
  /** Pre-fill for editing an existing game; null/omitted to register a new one. */
  initial?: GameEditDetail | null
  submitting?: boolean
  error?: string | null
  submitLabel: string
  /** Localized path for the cancel link. */
  cancelTo: string
}
const props = withDefaults(defineProps<Props>(), {
  initial: null,
  submitting: false,
  error: null,
})
const emit = defineEmits<{ submit: [payload: GameFormPayload] }>()

// --- Composables -----------------------------------------------------------
const { t } = useI18n()

// --- Constants -------------------------------------------------------------
const MODES: { value: GameFormMode; players: number }[] = [
  { value: 'opal', players: 2 },
  { value: 'sapphire', players: 4 },
  { value: 'peridot', players: 3 },
]
const TARGETS = [11, 21] as const
const INDIVIDUAL_COUNT: Record<'opal' | 'peridot', number> = { opal: 2, peridot: 3 }

// --- State -----------------------------------------------------------------
// Mode is fixed while editing — arity changes are a delete-and-re-register.
const lockMode = computed(() => Boolean(props.initial))
const mode = ref<GameFormMode>(props.initial?.mode ?? 'opal')
const targetScore = ref<11 | 21>((props.initial?.targetScore as 11 | 21) ?? 11)

// Individual modes (Opal/Peridot): one player + score per seat.
const entries = ref<{ playerId: string; score: number | null }[]>(
  props.initial?.participants.length
    ? props.initial.participants.map((p) => ({ playerId: p.playerId, score: p.score }))
    : [
        { playerId: '', score: null },
        { playerId: '', score: null },
      ],
)

// Sapphire: two sides, each a pair of players + a shared score.
const sides = ref<{ playerIds: [string, string]; score: number | null }[]>(
  props.initial?.sides.length
    ? props.initial.sides.map((s) => ({
        playerIds: [s.playerIds[0] ?? '', s.playerIds[1] ?? ''],
        score: s.score,
      }))
    : [
        { playerIds: ['', ''], score: null },
        { playerIds: ['', ''], score: null },
      ],
)

// --- Computed --------------------------------------------------------------
const allPlayerIds = computed(() =>
  mode.value === 'sapphire'
    ? sides.value.flatMap((s) => s.playerIds)
    : entries.value.map((e) => e.playerId),
)
const scoresFilled = computed(() => {
  const list = mode.value === 'sapphire' ? sides.value : entries.value
  return list.every((row) => row.score !== null && row.score >= 0)
})
const canSubmit = computed(() => {
  const ids = allPlayerIds.value
  return ids.every(Boolean) && new Set(ids).size === ids.length && scoresFilled.value
})

// --- Watchers --------------------------------------------------------------
// Resize the individual-mode rows when switching Opal ⇄ Peridot (create only).
watch(mode, (m) => {
  if (m === 'sapphire') return
  const count = INDIVIDUAL_COUNT[m]
  entries.value = Array.from(
    { length: count },
    (_, i) => entries.value[i] ?? { playerId: '', score: null },
  )
})

// --- Functions -------------------------------------------------------------
function submit() {
  if (!canSubmit.value || props.submitting) return
  const payload: GameFormPayload =
    mode.value === 'sapphire'
      ? {
          mode: 'sapphire',
          targetScore: targetScore.value,
          sides: sides.value.map((s) => ({ playerIds: [...s.playerIds], score: Number(s.score) })),
        }
      : {
          mode: mode.value,
          targetScore: targetScore.value,
          participants: entries.value.map((e) => ({
            playerId: e.playerId,
            score: Number(e.score),
          })),
        }
  emit('submit', payload)
}
</script>

<template>
  <form class="space-y-8" @submit.prevent="submit">
    <!-- Mode -->
    <fieldset class="space-y-3">
      <legend class="font-display mb-1 font-semibold">{{ t('games.mode') }}</legend>
      <div v-if="!lockMode" class="flex flex-wrap gap-3">
        <button
          v-for="m in MODES"
          :key="m.value"
          type="button"
          class="min-w-32 flex-1 rounded-xl border px-4 py-3 text-left transition"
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
      <p v-else class="text-muted text-sm">
        {{ t(`modes.${mode}.name`) }} · {{ t(`modes.${mode}.play`) }}
      </p>
    </fieldset>

    <!-- Participants — Sapphire (two teams) -->
    <fieldset v-if="mode === 'sapphire'" class="space-y-3">
      <legend class="font-display mb-1 font-semibold">{{ t('games.teams') }}</legend>
      <div
        v-for="(side, i) in sides"
        :key="i"
        class="border-muted/25 bg-bg-elevated space-y-3 rounded-xl border p-4"
      >
        <div class="flex items-center justify-between gap-3">
          <span class="font-display font-semibold">{{ t('games.team', { n: i + 1 }) }}</span>
          <input
            v-model.number="side.score"
            type="number"
            min="0"
            max="99"
            :placeholder="t('games.score')"
            :aria-label="t('games.scoreTeam', { n: i + 1 })"
            class="bg-bg border-muted/30 focus-visible:outline-accent w-20 rounded-lg border px-3 py-2 text-center tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>
        <select
          v-for="(_, slot) in side.playerIds"
          :key="slot"
          v-model="side.playerIds[slot]"
          :aria-label="t('games.teamPlayer', { n: i + 1, slot: slot + 1 })"
          class="bg-bg border-muted/30 focus-visible:outline-accent w-full rounded-lg border px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <option value="" disabled>{{ t('games.selectPlayer') }}</option>
          <option v-for="p in league.roster" :key="p.id" :value="p.id">
            {{ p.displayName }}
          </option>
        </select>
      </div>
    </fieldset>

    <!-- Participants — individual modes -->
    <fieldset v-else class="space-y-3">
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
      <Button type="submit" :loading="!!submitting" :disabled="!canSubmit">{{
        submitLabel
      }}</Button>
      <NuxtLink :to="cancelTo" class="text-muted text-sm">{{ t('games.cancel') }}</NuxtLink>
    </div>
    <p v-if="error" role="alert" class="text-danger text-sm">{{ error }}</p>
  </form>
</template>
