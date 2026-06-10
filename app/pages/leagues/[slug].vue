<!-- ===========================================================================
   leagues/[slug].vue — a league dashboard: roster + members

   Commissioners get an "add player" form. Roster entries show claimed vs
   unclaimed. Claiming + game registration land in later slices.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
// Dynamic route URLs can't be inferred by Nitro's typed fetch, so type the
// response explicitly from the handler's DTO.
import type { LeagueDetail } from '~~/server/api/leagues/types'

// --- Page meta -------------------------------------------------------------
definePageMeta({ middleware: 'auth' })

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

// --- Computed --------------------------------------------------------------
const slug = computed(() => String(route.params.slug))

// --- Data fetching ---------------------------------------------------------
const { data: league, refresh } = await useFetch<LeagueDetail>(() => `/api/leagues/${slug.value}`, {
  key: () => `league-${slug.value}`,
})

const isCommissioner = computed(() => league.value?.role === 'commissioner')

// --- State -----------------------------------------------------------------
const playerName = ref('')
const adding = ref(false)
const addError = ref<string | null>(null)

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

// --- SEO -------------------------------------------------------------------
useSeoMeta({ title: () => league.value?.name ?? t('leagues.title') })
</script>

<template>
  <section v-if="league" class="space-y-10">
    <header class="space-y-1">
      <h1 class="font-display text-3xl font-bold tracking-tight">{{ league.name }}</h1>
      <p v-if="league.description" class="text-muted">{{ league.description }}</p>
    </header>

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
