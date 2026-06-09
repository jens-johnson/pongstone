# Project Kickoff — Pongstone

> Status: **Branding locked · repo scaffolded · data model built (schema + migrations)**
> Author: Claude (Opus 4.8) + Jens
> Date: 2026-06-09

Pongstone is a gemology-themed ping-pong league + score/stats tracker for the
GIA Carlsbad campus. Full brief:
[`../conversation-history/2026-06-09T19:10:49.187Z.md`](../conversation-history/2026-06-09T19:10:49.187Z.md).
Bootstrapped from `fullstack-nuxt-ssr-ts-template` — its `AGENTS.md` is the
source of truth for conventions.

---

## 1. Locked decisions (2026-06-09)

| Area           | Decision                                                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Brand**      | Amethyst-on-Onyx, **dark-first**. Outfit (display) + Inter (body) via `@nuxtjs/google-fonts`. Tokens + verified-AA palette + logo in [`../resources/branding/`](../resources/branding/). |
| **Repo**       | `jens-johnson/pongstone` on GitHub.                                                                                                                                                      |
| **Game modes** | Opal (1v1), Sapphire (2v2), Peridot (1v1v1 cut-throat). Games to 11 or 21, win by 2.                                                                                                     |
| **Live games** | Single-device capture for MVP. Multi-device live sync (spectators) = later phase.                                                                                                        |
| **Material**   | Material _principles_ (elevation, state layers, motion) in our own Tailwind component system — no Material component library.                                                            |
| **DB / Auth**  | NeonDB + Drizzle; OIDC via `nuxt-auth-utils` (Google + GitHub). Both deferred by the template — Pongstone builds them first (candidates to backport).                                    |

---

## 2. Domain model (built — `server/database/schema.ts`)

### 2.1 User vs Player (the key split)

- **User** — an authenticated account (Google/GitHub OIDC). Has profile attrs
  (first/last/email/username).
- **Player (a.k.a. league member)** — a roster entry _within a league_. A
  commissioner can create a Player before that person ever signs in
  ("unclaimed"), then it's **claimed**/linked to a User on auth. This is what
  makes "admins add players" work without forcing everyone to onboard first.

### 2.2 Core entities (sketch)

```
User ─< LeagueMembership >─ League        (role: commissioner | player)
League ─< Player (roster entry; optional userId once claimed)
League ─< Team (Sapphire pairs; optional alias) ─< Player (2)
League ─< Game
Game ─< GameParticipant (player or team; seat/role; final score)
Game ─< RallyEvent (live games only; the event-sourced log)
Player/Team ─ Rating (per mode; Glicko-2 μ/φ/σ) → Pongstone Report (§3)
```

### 2.3 One Game schema, three shapes

Discriminate on `mode` (Opal/Sapphire/Peridot). Avoid hard-coded
`player_a/player_b` columns — use `GameParticipant` rows carrying a
**seat/role** (e.g. Peridot's rotating "server" vs the two who can't score).
This keeps 1v1, 2v2-teams, and 1v1v1-rotating in one table.

### 2.4 Live = event-sourced rally log

Live capture writes one `RallyEvent` per possession (point scorer, server,
let, airball, …). Box score, run-time stats, and all future advanced stats are
**projections** over this log — gives the "self-improving app" property cheaply.
Retroactive games store only the final score (optionally a synthesized minimal
log) and are flagged `summary-only`.

### 2.5 Atomicity / dedup (5-minute window)

"Same player-set + mode within 5 min = the same game." Implemented as a
Postgres **EXCLUDE constraint** (`games_dedupe_window_excl`, migration 0001):
a normalized `dedupe_key` (sorted participant ids + mode) with `=`, plus a
forward `tstzrange(started_at, started_at + 5min)` with `&&` overlap — two
games share a key only if started < 5 min apart. Declarative and race-proof,
so no advisory locks needed (works with the stateless Neon HTTP driver).
Abandoned games are exempt. App computes `dedupe_key` at insert time.

---

## 3. "The 4 Cs of Pongstone" (rating system)

Engine: **Glicko-2** per mode (rating μ, deviation φ, volatility σ). Peridot
(3-way) decomposes each game into pairwise/placement results.

**Headline rank = a GIA clarity-grade ladder** (per Jens's GIA 4Cs reference):

`Flawless (FL) → Internally Flawless (IF) → VVS → VS → SI → I` (descending),
derived from the overall rating. New/low players start at **I**.

**The "Pongstone Report"** — a GIA-style grading report per player/team, four
facets:

| C           | Means                                      | Driven by                                                       | Graded as              |
| ----------- | ------------------------------------------ | --------------------------------------------------------------- | ---------------------- |
| **Cut**     | Skill (the marquee C, as in real diamonds) | Glicko rating                                                   | Excellent → Poor       |
| **Color**   | Dominance / manner of winning              | point margin, blowout rate                                      | D (colorless/best) → Z |
| **Clarity** | Consistency / few "inclusions"             | result variance + box-score errors (airballs, self-caused lets) | FL → I                 |
| **Carat**   | Weight / body of work                      | games + points logged; rating confidence (inverse RD)           | a growing carat number |

Note: capture rally-log + box-score data from day one so Color and Clarity are
computable even though the full Report may ship after MVP. Gem-themed
achievements tie in (e.g. "Flawless" = win 11–0).

---

## 4. MVP scope & phasing

**MVP**: auth (Google/GitHub) → leagues + roster (User/Player claim) → register
games (retroactive + single-device live with box score) → per-league
leaderboards + basic stats → clarity-grade ranks. Mobile-first, a11y, PWA-ready.

**Later**: full 4 Cs Report, multi-device live sync (SSE/WebSocket) + spectator
"table-mode" scoreboard, tournaments/brackets (Opal/Sapphire), seasons,
rivalry pages, offline-capture-then-sync.

---

## 5. Open questions

- Rating math for Peridot: pairwise-decomposition vs a free-for-all Glicko
  extension — validate with sample data once games exist.
- Seasons: per-league season resets vs all-time only for MVP?
- Neon branching per Vercel preview deploy (nice DX) — wire now or later?
