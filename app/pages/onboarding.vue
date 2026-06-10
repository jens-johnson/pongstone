<!-- ===========================================================================
   onboarding.vue — first-login profile step (set a username)

   New users land here after OAuth (the callback redirects when username is
   null). Skippable; users with a username already set are bounced to /leagues.
========================================================================== -->
<script setup lang="ts">
// --- Page meta -------------------------------------------------------------
definePageMeta({ middleware: 'auth' })

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const { user, fetch: refreshSession } = useUserSession()

// --- State -----------------------------------------------------------------
const username = ref('')
const saving = ref(false)
const error = ref<string | null>(null)

// --- Lifecycle -------------------------------------------------------------
// Already onboarded? Nothing to do here.
watchEffect(() => {
  if (user.value?.username) navigateTo(localePath('/leagues'))
})

// --- Functions -------------------------------------------------------------
async function save() {
  if (!username.value.trim() || saving.value) return
  saving.value = true
  error.value = null
  try {
    await $fetch('/api/me', { method: 'PATCH', body: { username: username.value.trim() } })
    await refreshSession()
    await navigateTo(localePath('/leagues'))
  } catch {
    error.value = t('onboarding.error')
    saving.value = false
  }
}

// --- SEO -------------------------------------------------------------------
useSeoMeta({ title: () => t('onboarding.title') })
</script>

<template>
  <section class="mx-auto max-w-md space-y-6 py-12 text-center">
    <h1 class="font-display text-3xl font-bold tracking-tight">{{ t('onboarding.title') }}</h1>
    <p class="text-muted">{{ t('onboarding.subtitle') }}</p>

    <form class="flex gap-3" @submit.prevent="save">
      <input
        v-model="username"
        type="text"
        maxlength="20"
        autocapitalize="none"
        autocomplete="username"
        :placeholder="t('onboarding.usernamePlaceholder')"
        :aria-label="t('onboarding.usernameLabel')"
        class="bg-bg-elevated border-muted/30 focus-visible:outline-accent flex-1 rounded-lg border px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2"
      />
      <Button type="submit" :loading="saving" :disabled="!username.trim()">
        {{ t('onboarding.save') }}
      </Button>
    </form>

    <p v-if="error" role="alert" class="text-danger text-sm">{{ error }}</p>

    <NuxtLink :to="localePath('/leagues')" class="text-muted inline-block text-sm underline">
      {{ t('onboarding.skip') }}
    </NuxtLink>
  </section>
</template>
