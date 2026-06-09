<!-- ===========================================================================
   index.vue — Button component (canonical primitive)

   The template's worked example of the folder-per-unit pattern (CLAUDE.md
   §4.0). Demonstrates: enum→type pattern in enums.ts/types.ts, JSDoc on
   all public surface, Tailwind-only styling, full a11y on the underlying
   `<button>` element, support for `disabled` + `loading` states.

   Replace with your design system's button when one exists; until then,
   this works fine.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import { ButtonSize, ButtonVariant } from './enums'
import type { ButtonEmits, ButtonProps, TButtonSize, TButtonVariant } from './types'

// --- Props / Emits --------------------------------------------------------
const props = withDefaults(defineProps<ButtonProps>(), {
  variant: ButtonVariant.Filled,
  size: ButtonSize.Md,
  disabled: false,
  loading: false,
  type: 'button',
})

const emit = defineEmits<ButtonEmits>()

// --- Computed -------------------------------------------------------------
// Per-variant classes. Keep keys symmetrical with ButtonVariant — the lookup
// is exhaustive because variant is typed against TButtonVariant.
const VARIANT_CLASSES: Record<TButtonVariant, string> = {
  Filled: 'bg-accent text-accent-fg hover:opacity-90',
  Outlined: 'border border-accent text-accent hover:bg-accent/10',
  Text: 'text-accent hover:bg-accent/10',
  Ghost: 'text-fg hover:bg-muted/10',
  Danger: 'bg-danger text-danger-fg hover:opacity-90',
}

const SIZE_CLASSES: Record<TButtonSize, string> = {
  Sm: 'px-3 py-1.5 text-sm',
  Md: 'px-4 py-2 text-base',
  Lg: 'px-6 py-3 text-lg',
}

const isInteractive = computed(() => !(props.disabled || props.loading))

const buttonClasses = computed(() =>
  [
    'inline-flex items-center justify-center gap-2 rounded font-medium transition',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT_CLASSES[props.variant],
    SIZE_CLASSES[props.size],
  ].join(' '),
)

// --- Functions ------------------------------------------------------------
function handleClick(event: MouseEvent) {
  if (!isInteractive.value) {
    event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

<template>
  <button
    :type="type"
    :class="buttonClasses"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
    @click="handleClick"
  >
    <span
      v-if="loading"
      class="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      role="presentation"
    />
    <slot />
  </button>
</template>
