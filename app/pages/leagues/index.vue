<!-- ===========================================================================
   leagues/index.vue — the authed home: the user's leagues + a create form
========================================================================== -->
<script setup lang="ts">
// --- Page meta -------------------------------------------------------------
definePageMeta({ middleware: 'auth' })

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()

// --- Data fetching ---------------------------------------------------------
const { data: leagues, refresh } = await useFetch('/api/leagues', { key: 'my-leagues' })

// --- State -----------------------------------------------------------------
const name = ref('')
const creating = ref(false)
const error = ref<string | null>(null)

// --- Functions -------------------------------------------------------------
async function createLeague() {
  if (!name.value.trim() || creating.value) return
  creating.value = true
  error.value = null
  try {
    // Create, then jump straight into the new league's dashboard.
    const league = await $fetch('/api/leagues', {
      method: 'POST',
      body: { name: name.value.trim() },
    })
    name.value = ''
    await refresh()
    await navigateTo(localePath(`/leagues/${league.slug}`))
  } catch {
    error.value = t('leagues.createError')
  } finally {
    creating.value = false
  }
}

// --- SEO -------------------------------------------------------------------
useSeoMeta({ title: () => t('leagues.title') })
</script>

<template>
  <section class="space-y-8">
    <h1 class="font-display text-3xl font-bold tracking-tight">{{ t('leagues.title') }}</h1>

    <!-- Create a league -->
    <form
      class="border-muted/20 bg-bg-elevated flex flex-col gap-3 rounded-xl border p-5 sm:flex-row"
      @submit.prevent="createLeague"
    >
      <input
        v-model="name"
        type="text"
        maxlength="50"
        :placeholder="t('leagues.namePlaceholder')"
        :aria-label="t('leagues.nameLabel')"
        class="bg-bg border-muted/30 focus-visible:outline-accent flex-1 rounded-lg border px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
      />
      <Button type="submit" :loading="creating" :disabled="!name.trim()">
        {{ t('leagues.create') }}
      </Button>
    </form>
    <p v-if="error" role="alert" class="text-danger text-sm">{{ error }}</p>

    <!-- My leagues -->
    <ul v-if="leagues && leagues.length" class="grid gap-4 sm:grid-cols-2">
      <li v-for="l in leagues" :key="l.id">
        <NuxtLink
          :to="localePath(`/leagues/${l.slug}`)"
          class="border-muted/20 bg-bg-elevated hover:border-accent/40 block rounded-xl border p-5 transition"
        >
          <span class="font-display block text-lg font-bold">{{ l.name }}</span>
          <span class="text-muted text-sm">{{ t(`leagues.role.${l.role}`) }}</span>
        </NuxtLink>
      </li>
    </ul>
    <p v-else class="text-muted">{{ t('leagues.empty') }}</p>
  </section>
</template>
