/* ===========================================================================
 * types.ts — typings for the Button component
 * ========================================================================= */

import type { ButtonSize, ButtonVariant } from './enums'

// ---------------------------------------------------------------------------
// Enum-derived literal types
// ---------------------------------------------------------------------------

/**
 * Literal-union of {@link ButtonVariant} values — `'Filled' | 'Outlined' | ...`.
 * @public
 */
export type TButtonVariant = `${ButtonVariant}`

/**
 * Literal-union of {@link ButtonSize} values — `'Sm' | 'Md' | 'Lg'`.
 * @public
 */
export type TButtonSize = `${ButtonSize}`

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

/**
 * Props accepted by the `<Button>` component.
 * @public
 */
export interface ButtonProps {
  /** Visual style. Defaults to `ButtonVariant.Filled`. */
  variant?: TButtonVariant
  /** Size token. Defaults to `ButtonSize.Md`. */
  size?: TButtonSize
  /** Disable interaction. */
  disabled?: boolean
  /** Show a loading state and disable interaction. */
  loading?: boolean
  /** Native `type` attribute on the underlying `<button>`. */
  type?: 'button' | 'submit' | 'reset'
}

// ---------------------------------------------------------------------------
// Emits
// ---------------------------------------------------------------------------

/**
 * Events emitted by `<Button>`.
 * @public
 */
export interface ButtonEmits {
  /** Fires on a successful click. Suppressed while `disabled` or `loading`. */
  (event: 'click', payload: MouseEvent): void
}
