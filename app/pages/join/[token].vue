<!-- ===========================================================================
   join/[token].vue — accept a league invite

   Public (no auth middleware): shows a preview of the league so signed-out
   visitors can see what they're joining and sign in. Signed-in users join in
   one click and land on the dashboard.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import type { InvitePreview } from '~~/server/api/leagues/types'

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { loggedIn } = useUserSession()

// --- Data fetching ---------------------------------------------------------
const token = computed(() => String(route.params.token))
const { data: invite } = await useFetch<InvitePreview>(() => `/api/invites/${token.value}`, {
  key: () => `invite-${token.value}`,
})

// --- State -----------------------------------------------------------------
const joining = ref(false)
const error = ref<string | null>(null)

// --- Functions -------------------------------------------------------------
async function acceptInvite() {
  if (joining.value) return
  joining.value = true
  error.value = null
  try {
    const { slug } = await $fetch(`/api/invites/${token.value}`, { method: 'POST' })
    await navigateTo(localePath(`/leagues/${slug}`))
  } catch {
    error.value = t('join.error')
    joining.value = false
  }
}

// --- SEO -------------------------------------------------------------------
useSeoMeta({ title: () => t('join.title') })
</script>

<template>
  <section class="mx-auto max-w-md space-y-6 py-12 text-center">
    <template v-if="invite">
      <h1 class="font-display text-3xl font-bold tracking-tight">{{ t('join.title') }}</h1>
      <p class="text-muted text-lg">{{ t('join.invitedTo', { league: invite.leagueName }) }}</p>

      <NuxtLink
        v-if="invite.alreadyMember"
        :to="localePath(`/leagues/${invite.leagueSlug}`)"
        class="bg-accent text-accent-fg focus-visible:outline-accent font-display inline-block rounded-xl px-6 py-3 font-bold transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {{ t('join.goToLeague') }}
      </NuxtLink>
      <Button v-else-if="loggedIn" :loading="joining" @click="acceptInvite">
        {{ t('join.join') }}
      </Button>
      <NuxtLink
        v-else
        :to="localePath('/login')"
        class="bg-accent text-accent-fg focus-visible:outline-accent font-display inline-block rounded-xl px-6 py-3 font-bold transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {{ t('join.signInToJoin') }}
      </NuxtLink>

      <p v-if="error" role="alert" class="text-danger text-sm">{{ error }}</p>
    </template>

    <template v-else>
      <h1 class="font-display text-2xl font-bold">{{ t('join.notFoundTitle') }}</h1>
      <p class="text-muted">{{ t('join.notFound') }}</p>
      <NuxtLink :to="localePath('/')" class="text-accent inline-block">{{
        t('join.home')
      }}</NuxtLink>
    </template>
  </section>
</template>
