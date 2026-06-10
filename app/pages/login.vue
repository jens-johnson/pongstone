<!-- ===========================================================================
   login.vue — sign-in page (route: /login)

   Provider buttons are plain anchors to the server OAuth routes (/auth/*),
   not Nuxt pages — they trigger a full-page navigation to start the flow.
   Bounces home if already signed in.
========================================================================== -->
<script setup lang="ts">
// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const { loggedIn } = useUserSession()

// --- Computed --------------------------------------------------------------
// Map a known ?error code to its i18n key; ignore anything unexpected.
const errorKey = computed(() => {
  const code = route.query.error
  return code === 'oauth' || code === 'email' ? `login.error.${code}` : null
})

// --- Lifecycle -------------------------------------------------------------
// Already authenticated? Don't show the login screen.
watchEffect(() => {
  if (loggedIn.value) navigateTo(localePath('/'))
})

useHead({ title: () => t('login.title') })
</script>

<template>
  <div class="mx-auto flex max-w-sm flex-col items-center gap-8 py-8 text-center">
    <div class="flex flex-col items-center gap-3">
      <!-- Dynamic :src so Vite/Vitest don't try to resolve the public asset
           at build/test time; it serves from public/ at runtime. -->
      <img :src="'/logo-amethyst.svg'" alt="" class="h-20 w-auto" />
      <h1 class="font-display text-3xl font-bold">{{ t('login.title') }}</h1>
      <p class="text-muted">{{ t('login.subtitle') }}</p>
    </div>

    <p
      v-if="errorKey"
      role="alert"
      class="bg-danger/10 text-danger w-full rounded-lg px-4 py-3 text-sm"
    >
      {{ t(errorKey) }}
    </p>

    <div class="flex w-full flex-col gap-3">
      <a
        href="/auth/google"
        class="border-muted/25 bg-bg-elevated hover:border-accent/50 hover:bg-accent/5 focus-visible:outline-accent font-display inline-flex items-center justify-center gap-3 rounded-xl border px-5 py-3 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {{ t('login.continueWith', { provider: 'Google' }) }}
      </a>
      <a
        href="/auth/github"
        class="border-muted/25 bg-bg-elevated hover:border-accent/50 hover:bg-accent/5 focus-visible:outline-accent font-display inline-flex items-center justify-center gap-3 rounded-xl border px-5 py-3 font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {{ t('login.continueWith', { provider: 'GitHub' }) }}
      </a>
    </div>
  </div>
</template>
