<!-- ===========================================================================
   index.vue — public landing page

   Glue: the full-bleed landing layout + the hero and scroll sections. Signed-in
   users skip the marketing page and go straight to their leagues.
========================================================================== -->
<script setup lang="ts">
// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const { loggedIn } = useUserSession()

// --- Page meta -------------------------------------------------------------
definePageMeta({ layout: 'landing' })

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
  <div>
    <LandingHero />
    <LandingModes />
    <LandingCs />

    <!-- Closing CTA -->
    <section class="relative isolate overflow-hidden px-6 py-28 text-center sm:py-36">
      <div
        aria-hidden="true"
        class="bg-accent/20 absolute top-1/2 left-1/2 -z-10 h-[40vh] w-[70vw] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
      />
      <h2
        class="font-display mx-auto max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl"
      >
        {{ t('landing.cta2.heading') }}
      </h2>
      <NuxtLink
        :to="localePath('/login')"
        class="bg-accent text-accent-fg focus-visible:outline-accent font-display mt-9 inline-block rounded-full px-8 py-3.5 text-lg font-bold shadow-[0_8px_30px_oklch(70%_0.16_300/0.4)] transition hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {{ t('landing.cta') }}
      </NuxtLink>
    </section>
  </div>
</template>
