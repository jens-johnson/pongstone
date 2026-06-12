<!-- ===========================================================================
   leagues/[slug].vue — a league dashboard: invite, roster, members

   Commissioners get an invite link + an "add player" form. Members can claim
   an unclaimed roster entry ("This is me"). Game registration lands next.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
// Dynamic route URLs can't be inferred by Nitro's typed fetch, so type the
// responses explicitly from the handler DTOs.
import type { GameSummary } from '~~/server/api/leagues/[slug]/games/types'
import type { LeagueDetail } from '~~/server/api/leagues/types'

// --- Page meta -------------------------------------------------------------
definePageMeta({ middleware: 'auth' })

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { user } = useUserSession()
const origin = useRequestURL().origin

// --- Data fetching ---------------------------------------------------------
const slug = computed(() => String(route.params.slug))
const { data: league, refresh } = await useFetch<LeagueDetail>(() => `/api/leagues/${slug.value}`, {
  key: () => `league-${slug.value}`,
})
const { data: gamesList, refresh: refreshGames } = await useFetch<GameSummary[]>(
  () => `/api/leagues/${slug.value}/games`,
  { key: () => `games-${slug.value}` },
)

// --- Computed --------------------------------------------------------------
const isCommissioner = computed(() => league.value?.role === 'commissioner')
const inviteUrl = computed(() =>
  league.value?.inviteToken ? `${origin}/join/${league.value.inviteToken}` : null,
)
// Has the current user already claimed a roster entry here?
const hasClaimed = computed(() =>
  Boolean(league.value?.roster.some((p) => p.userId === user.value?.id)),
)

// --- State -----------------------------------------------------------------
const playerName = ref('')
const adding = ref(false)
const addError = ref<string | null>(null)
const claiming = ref<string | null>(null)
const copied = ref(false)
// Game management: which game is awaiting delete confirmation / mid-delete.
const pendingDelete = ref<string | null>(null)
const deleting = ref<string | null>(null)
const deleteError = ref<string | null>(null)

// --- Functions -------------------------------------------------------------
async function addPlayer() {
  if (!playerName.value.trim() || adding.value) return
  adding.value = true
  addError.value = null
  try {
    await $fetch(`/api/leagues/${slug.value}/players`, {
      method: 'POST',
      body: { displayName: playerName.value.trim() },
    })
    playerName.value = ''
    await refresh()
  } catch {
    addError.value = t('leagues.addPlayerError')
  } finally {
    adding.value = false
  }
}

async function claim(playerId: string) {
  if (claiming.value) return
  claiming.value = playerId
  try {
    await $fetch(`/api/leagues/${slug.value}/players/${playerId}`, { method: 'PATCH' })
    await refresh()
  } finally {
    claiming.value = null
  }
}

async function copyInvite() {
  if (!inviteUrl.value) return
  await navigator.clipboard.writeText(inviteUrl.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}

async function deleteGame(id: string) {
  if (deleting.value) return
  deleting.value = id
  deleteError.value = null
  try {
    await $fetch(`/api/leagues/${slug.value}/games/${id}`, { method: 'DELETE' })
    pendingDelete.value = null
    await refreshGames()
  } catch {
    deleteError.value = t('games.deleteError')
  } finally {
    deleting.value = null
  }
}

// --- SEO -------------------------------------------------------------------
useSeoMeta({ title: () => league.value?.name ?? t('leagues.title') })
</script>

<template>
  <section v-if="league" class="space-y-10">
    <header class="space-y-1">
      <h1 class="font-display text-3xl font-bold tracking-tight">{{ league.name }}</h1>
      <p v-if="league.description" class="text-muted">{{ league.description }}</p>
    </header>

    <!-- Invite link — commissioners only -->
    <div v-if="isCommissioner && inviteUrl" class="space-y-2">
      <h2 class="font-display text-xl font-semibold">{{ t('leagues.invite') }}</h2>
      <p class="text-muted text-sm">{{ t('leagues.inviteHint') }}</p>
      <div class="flex gap-3">
        <input
          :value="inviteUrl"
          readonly
          :aria-label="t('leagues.inviteLinkLabel')"
          class="bg-bg-elevated border-muted/30 flex-1 rounded-lg border px-4 py-2 font-mono text-sm"
        />
        <Button variant="Outlined" size="Sm" @click="copyInvite">
          {{ copied ? t('leagues.copied') : t('leagues.copy') }}
        </Button>
      </div>
    </div>

    <!-- Games -->
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-display text-xl font-semibold">{{ t('games.recent') }}</h2>
        <div class="flex items-center gap-3">
          <NuxtLink :to="localePath(`/leagues/${slug}/leaderboard`)" class="text-accent text-sm">
            {{ t('leaderboard.view') }}
          </NuxtLink>
          <NuxtLink
            :to="localePath(`/leagues/${slug}/games/new`)"
            class="bg-accent text-accent-fg rounded px-3 py-1.5 text-sm font-medium transition hover:opacity-90"
          >
            {{ t('games.registerCta') }}
          </NuxtLink>
        </div>
      </div>
      <ul v-if="gamesList && gamesList.length" class="space-y-2">
        <li
          v-for="g in gamesList"
          :key="g.id"
          class="border-muted/20 bg-bg-elevated rounded-lg border px-4 py-3"
        >
          <div class="flex items-center justify-between gap-3">
            <span class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span
                v-for="p in g.participants"
                :key="p.seat"
                :class="p.isWinner ? 'font-semibold' : 'text-muted'"
              >
                {{ p.displayName }} <span class="tabular-nums">{{ p.finalScore }}</span>
              </span>
            </span>
            <div class="flex shrink-0 items-center gap-3">
              <span class="text-muted text-xs">{{ t(`modes.${g.mode}.name`) }}</span>
              <template v-if="g.canManage">
                <NuxtLink
                  :to="localePath(`/leagues/${slug}/games/${g.id}/edit`)"
                  class="text-accent text-xs"
                >
                  {{ t('games.edit') }}
                </NuxtLink>
                <button
                  type="button"
                  class="text-muted hover:text-danger text-xs transition"
                  @click="pendingDelete = g.id"
                >
                  {{ t('games.delete') }}
                </button>
              </template>
            </div>
          </div>
          <!-- Inline delete confirmation -->
          <div
            v-if="pendingDelete === g.id"
            class="border-muted/15 mt-3 flex items-center justify-end gap-3 border-t pt-3"
          >
            <span class="text-muted text-xs">{{ t('games.deleteConfirm') }}</span>
            <Button
              variant="Danger"
              size="Sm"
              :loading="deleting === g.id"
              @click="deleteGame(g.id)"
            >
              {{ t('games.delete') }}
            </Button>
            <button type="button" class="text-muted text-xs" @click="pendingDelete = null">
              {{ t('games.cancel') }}
            </button>
          </div>
        </li>
      </ul>
      <p v-else class="text-muted">{{ t('games.noGames') }}</p>
      <p v-if="deleteError" role="alert" class="text-danger text-sm">{{ deleteError }}</p>
    </div>

    <!-- Roster -->
    <div class="space-y-4">
      <h2 class="font-display text-xl font-semibold">{{ t('leagues.roster') }}</h2>
      <ul class="grid gap-3 sm:grid-cols-2">
        <li
          v-for="p in league.roster"
          :key="p.id"
          class="border-muted/20 bg-bg-elevated flex items-center justify-between rounded-lg border px-4 py-3"
        >
          <span>{{ p.displayName }}</span>
          <span v-if="p.claimed" class="text-success text-xs font-medium">
            {{ t('leagues.claimed') }}
          </span>
          <Button
            v-else-if="!hasClaimed"
            variant="Text"
            size="Sm"
            :loading="claiming === p.id"
            @click="claim(p.id)"
          >
            {{ t('leagues.claim') }}
          </Button>
          <span v-else class="text-muted text-xs">{{ t('leagues.unclaimed') }}</span>
        </li>
      </ul>

      <!-- Add player — commissioners only -->
      <form v-if="isCommissioner" class="flex gap-3" @submit.prevent="addPlayer">
        <input
          v-model="playerName"
          type="text"
          maxlength="50"
          :placeholder="t('leagues.playerNamePlaceholder')"
          :aria-label="t('leagues.playerNameLabel')"
          class="bg-bg-elevated border-muted/30 focus-visible:outline-accent flex-1 rounded-lg border px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
        />
        <Button
          type="submit"
          variant="Outlined"
          size="Sm"
          :loading="adding"
          :disabled="!playerName.trim()"
        >
          {{ t('leagues.addPlayer') }}
        </Button>
      </form>
      <p v-if="addError" role="alert" class="text-danger text-sm">{{ addError }}</p>
    </div>

    <!-- Members -->
    <div class="space-y-4">
      <h2 class="font-display text-xl font-semibold">{{ t('leagues.members') }}</h2>
      <ul class="space-y-2">
        <li v-for="m in league.members" :key="m.userId" class="flex items-center gap-2">
          <span>{{ m.displayName }}</span>
          <span class="text-muted text-xs">· {{ t(`leagues.role.${m.role}`) }}</span>
        </li>
      </ul>
    </div>
  </section>

  <section v-else class="space-y-4 py-12 text-center">
    <p class="text-muted">{{ t('leagues.notFound') }}</p>
    <NuxtLink :to="localePath('/leagues')" class="text-accent inline-block">
      {{ t('leagues.backToLeagues') }}
    </NuxtLink>
  </section>
</template>
