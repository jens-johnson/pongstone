# Pongstone — Brand Spec

> Direction locked 2026-06-09: **Amethyst-on-Onyx · dark-first · Outfit + Inter.**
> Artifacts in this folder: `theme.css` (drop-in tokens), `logo.svg` (mark),
> `brand-board.html` → `brand-board.png` (visual board). Source concept:
> `../pongstone.sketch`.

## Concept

A gemology lens on competitive ping-pong. The mark is a line-art table-tennis
paddle whose blade face _is_ a brilliant-cut diamond (faceted handle echoes the
cut). Tone: modern, sophisticated, minimal, expensive — jewel tones glowing on
near-black.

## Palette

Master brand accent is **amethyst** (violet) — deliberately _outside_ the three
game-mode hues (blue / green / opal-pearl) so modes read as their own gems and
never clash with the brand. Onyx near-black base. Tokens are OKLCH (Tailwind v4
CSS-first), so hue/chroma stay constant while lightness is tuned for contrast.

| Token         | Dark (default) | Light     | Role                              |
| ------------- | -------------- | --------- | --------------------------------- |
| `bg`          | `#0D0D12`      | `#FBFBFE` | page background (onyx / paper)    |
| `bg-elevated` | `#17171F`      | `#F6F6F9` | cards, modals, raised surfaces    |
| `fg`          | `#EEEEF2`      | `#191924` | primary text                      |
| `muted`       | `#A9A9B7`      | `#595966` | secondary text, borders, dividers |
| `accent`      | `#AE84F2`      | `#7935C6` | amethyst — links, primary actions |
| `accent-fg`   | onyx           | paper     | text on accent surfaces           |

### Game-mode gems

| Mode       | Play             | Dark                                                                   |
| ---------- | ---------------- | ---------------------------------------------------------------------- |
| `opal`     | Singles 1v1      | `#BBD4EE` (pearl-blue; pairs with an iridescent gradient for hero use) |
| `sapphire` | Doubles 2v2      | `#3986E4`                                                              |
| `peridot`  | Cut-throat 1v1v1 | `#ABDE60`                                                              |

### Verified WCAG AA contrast (computed, not eyeballed)

Dark theme: fg/bg **16.8:1**, fg/bg-elev **15.3:1**, muted/bg **8.4:1**,
muted/bg-elev **7.7:1**, accent-fg/accent **6.9:1**, accent/bg **6.9:1**,
mode chips on bg ≥ **5.3:1** (sapphire is the tightest, still clears 4.5 body).
Light theme: all pairs ≥ **6.4:1**. Every pair passes AA; the larger headroom
leaves room for hover/disabled state shifts without dropping below AA.

## Typography (via `@nuxtjs/google-fonts`)

- **Outfit** — display / headings / wordmark. Closest open analog to the
  proprietary _Google Sans_ used in the original Sketch wordmark: sharp,
  even-stroke geometric. Weights 600/700/800.
- **Inter** — body / UI / data. Workhorse legibility for leaderboards, box
  scores, possession logs; enable tabular numerals for stat tables.
- **JetBrains Mono** — code/kbd only (inherited from template).

## Logo usage

- Single-color, `currentColor` (`logo.svg`) so it inherits theme fg/accent.
- Primary lockup: mark above or left of the `PONGSTONE` wordmark (Outfit 800,
  letter-spacing ~0.04em).
- Amethyst mark on onyx is the hero treatment; mono white/onyx for dense or
  small contexts. Favicon = the diamond-in-blade mark alone.

## Material influence

Take Material _principles_ — elevation (bg → bg-elevated), state layers on
interactive surfaces, and motion that respects `prefers-reduced-motion` — but
implement them in the template's own Tailwind component system. No Material
component library (per the template's "build our own primitives" decision).
