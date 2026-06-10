/* ===========================================================================
 * auth.ts — route middleware: require a signed-in user
 *
 * Apply per-page via `definePageMeta({ middleware: 'auth' })`. Server routes
 * enforce their own `requireUserSession`; this just keeps unauthenticated
 * users from landing on a protected page shell.
 * ========================================================================= */

export default defineNuxtRouteMiddleware(() => {
  const { loggedIn } = useUserSession()
  if (!loggedIn.value) {
    return navigateTo(useLocalePath()('/login'))
  }
})
