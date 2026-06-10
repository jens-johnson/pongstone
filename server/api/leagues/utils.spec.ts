/* ===========================================================================
 * utils.spec.ts — tests for the pure helpers in /api/leagues/utils
 * ========================================================================= */

import { describe, expect, it } from 'vitest'

import { slugify } from './utils'

describe('slugify', () => {
  it('lowercases and hyphenates a normal name', () => {
    expect(slugify('GIA Carlsbad')).toBe('gia-carlsbad')
  })

  it('collapses runs of non-alphanumerics and trims edges', () => {
    expect(slugify('  The!! Best -- League  ')).toBe('the-best-league')
  })

  it('drops punctuation and accents into hyphens', () => {
    expect(slugify('Déjà Vu')).toBe('d-j-vu')
  })

  it('falls back to "league" when nothing usable remains', () => {
    expect(slugify('🏓🏓')).toBe('league')
  })
})
