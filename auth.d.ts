/* ===========================================================================
 * auth.d.ts — augments nuxt-auth-utils' session types
 *
 * Declares the shape of `user` stored in the (sealed) session cookie and
 * surfaced by `useUserSession()` / `setUserSession()`. Keep in sync with
 * SessionUser in server/utils/auth/types.ts.
 * ========================================================================= */

declare module '#auth-utils' {
  interface User {
    id: string
    email: string
    displayName: string
    username: string | null
    avatarUrl: string | null
  }
}

export {}
