<!-- ===========================================================================
   default/index.vue — fallback page layout

   Renders the site chrome (header, main, footer) with a11y landmarks and a
   skip-to-content link. Pages render into the <slot />.
========================================================================== -->
<script setup lang="ts">
// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const { loggedIn, user, clear } = useUserSession()

// --- Functions -------------------------------------------------------------
async function signOut() {
  await clear()
  await navigateTo(localePath('/'))
}
</script>

<template>
  <div class="bg-bg text-fg min-h-screen antialiased">
    <!-- Skip to content link — sr-only by default, visible on keyboard focus -->
    <a
      href="#main"
      class="focus:bg-accent focus:text-accent-fg sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:px-3 focus:py-2"
    >
      {{ t('a11y.skipToContent') }}
    </a>

    <header class="border-muted/20 border-b px-6 py-4">
      <nav
        class="mx-auto flex max-w-5xl items-center justify-between"
        :aria-label="t('a11y.primaryNav')"
      >
        <NuxtLink :to="$localePath('/')" class="font-display text-lg font-semibold">
          {{ t('site.title') }}
        </NuxtLink>
        <div class="flex items-center gap-3">
          <LangSwitcher />
          <template v-if="loggedIn">
            <span class="text-muted hidden text-sm sm:inline">{{ user?.displayName }}</span>
            <Button variant="Ghost" size="Sm" @click="signOut">{{ t('auth.signOut') }}</Button>
          </template>
          <NuxtLink
            v-else
            :to="$localePath('/login')"
            class="bg-accent text-accent-fg rounded px-3 py-1.5 text-sm font-medium transition hover:opacity-90"
          >
            {{ t('auth.signIn') }}
          </NuxtLink>
        </div>
      </nav>
    </header>

    <main id="main" class="mx-auto max-w-5xl px-6 py-12">
      <slot />
    </main>

    <footer class="border-muted/20 text-muted border-t px-6 py-4 text-sm">
      <div class="mx-auto max-w-5xl">
        {{ t('site.footer', { year: new Date().getFullYear() }) }}
      </div>
    </footer>
  </div>
</template>
