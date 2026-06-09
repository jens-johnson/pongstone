/* ===========================================================================
 * enums.ts — variants + sizes for the Button component
 *
 * Symmetrical keys=values per CLAUDE.md §4.6 so the canonical enum→type
 * pattern (TButtonVariant via `${ButtonVariant}`) holds.
 * ========================================================================= */

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

/**
 * Visual-style variants for `<Button>`, modeled on Material 3 button roles.
 *
 * @public
 * @enum
 * @see https://m3.material.io/components/buttons/overview
 */
export enum ButtonVariant {
  Filled = 'Filled',
  Outlined = 'Outlined',
  Text = 'Text',
  Ghost = 'Ghost',
  Danger = 'Danger',
}

// ---------------------------------------------------------------------------
// Sizes
// ---------------------------------------------------------------------------

/**
 * Size tokens for `<Button>`. Maps onto the design-token spacing scale.
 *
 * @public
 * @enum
 */
export enum ButtonSize {
  Sm = 'Sm',
  Md = 'Md',
  Lg = 'Lg',
}
