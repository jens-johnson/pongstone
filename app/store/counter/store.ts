/* ===========================================================================
 * counter/store.ts — Pinia store for the demo counter
 *
 * Exercises the @pinia/nuxt wiring and gives us something concrete to test
 * in the example unit test. Replace with real stores per project.
 * ========================================================================= */

import { defineStore } from 'pinia'

// ---------------------------------------------------------------------------
// Store definition
// ---------------------------------------------------------------------------

export const useCounterStore = defineStore('counter', () => {
  // State
  const count = ref(0)

  // Derived
  const doubled = computed(() => count.value * 2)

  // Actions
  function increment() {
    count.value += 1
  }

  function decrement() {
    count.value -= 1
  }

  function reset() {
    count.value = 0
  }

  return { count, doubled, increment, decrement, reset }
})
