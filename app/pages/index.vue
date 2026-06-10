<!-- ===========================================================================
   index.vue — public landing page

   Signed-out: a hero with the brand mark + sign-in CTA. Signed-in users are
   sent straight to their leagues (the authed home).
========================================================================== -->
<script setup lang="ts">
// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const { loggedIn } = useUserSession()

// --- Lifecycle -------------------------------------------------------------
// Members don't need the marketing page — bounce them to their leagues.
watchEffect(() => {
  if (loggedIn.value) navigateTo(localePath('/leagues'))
})

// --- SEO -------------------------------------------------------------------
useSeoMeta({
  title: () => t('landing.title'),
  description: () => t('landing.tagline'),
})
</script>

<template>
  <section class="mx-auto flex max-w-2xl flex-col items-center gap-10 py-12 text-center">
    <!-- Dynamic :src so Vite/Vitest don't try to resolve the public asset at
         build/test time; it serves from public/ at runtime. -->
    <img :src="'/logo-amethyst.svg'" alt="" class="h-28 w-auto" />

    <div class="space-y-4">
      <h1 class="font-display text-5xl font-extrabold tracking-tight">{{ t('site.title') }}</h1>
      <p class="text-muted text-xl text-balance">{{ t('landing.tagline') }}</p>
    </div>

    <NuxtLink
      :to="localePath('/login')"
      class="bg-accent text-accent-fg focus-visible:outline-accent font-display rounded-xl px-6 py-3 text-lg font-bold transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {{ t('landing.cta') }}
    </NuxtLink>
  </section>
</template>
