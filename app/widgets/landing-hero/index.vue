<!-- ===========================================================================
   landing-hero/index.vue — the landing's full-viewport hero

   "Refraction": a faceted amethyst diamond floating in an onyx void, with a
   drifting jewel-tone aurora behind it, a light glint sweeping its facets, and
   parallax gem-shards. Wordmark + tagline + CTA stack below. All motion is CSS
   keyframes (neutralized by the global prefers-reduced-motion rule) plus a
   reduced-motion-aware parallax offset.
========================================================================== -->
<script setup lang="ts">
// --- Imports ---------------------------------------------------------------
import { useParallax } from '~/composables/use-parallax'

// --- Composables -----------------------------------------------------------
const { t } = useI18n()
const localePath = useLocalePath()
const { offset } = useParallax()

// --- Constants -------------------------------------------------------------
// Decorative gem-shards: position, tint, and spin-phase offset. The whole
// layer parallaxes together; each shard spins on its own phase.
const SHARDS = [
  { class: 'left-[10%] top-[24%] h-10 w-10', color: 'text-accent/30', delay: '0s' },
  { class: 'right-[12%] top-[30%] h-7 w-7', color: 'text-sapphire/30', delay: '-3s' },
  { class: 'left-[18%] bottom-[22%] h-6 w-6', color: 'text-peridot/25', delay: '-6s' },
  { class: 'right-[16%] bottom-[26%] h-9 w-9', color: 'text-accent/20', delay: '-1.5s' },
] as const
</script>

<template>
  <section
    class="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center"
  >
    <!-- Aurora — drifting jewel-tone light, blurred -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
      <div
        class="hero-aurora bg-accent/35 absolute top-[-10%] left-[15%] h-[55vh] w-[55vh] rounded-full blur-[110px]"
      />
      <div
        class="hero-aurora hero-aurora--slow bg-sapphire/25 absolute right-[10%] bottom-[5%] h-[50vh] w-[50vh] rounded-full blur-[120px]"
      />
      <div
        class="hero-aurora hero-aurora--slower bg-peridot/15 absolute top-[30%] right-[28%] h-[35vh] w-[35vh] rounded-full blur-[120px]"
      />
    </div>

    <!-- Parallax gem-shards -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 -z-10"
      :style="{ transform: `translateY(${offset(0.2)}px)` }"
    >
      <svg
        v-for="(s, i) in SHARDS"
        :key="i"
        class="hero-shard absolute"
        :class="[s.class, s.color]"
        :style="{ animationDelay: s.delay }"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1"
      >
        <polygon points="8,3 16,3 22,10 12,22 2,10" />
      </svg>
    </div>

    <!-- Vignette — focus the centre -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_45%,var(--color-bg)_92%)]"
    />

    <!-- The gem (outer = entrance, inner = float, so the two transforms don't
         clobber each other) -->
    <div class="hero-enter relative mb-2" style="animation-delay: 0s">
      <div class="hero-gem relative">
        <div
          aria-hidden="true"
          class="bg-accent/25 absolute top-1/2 left-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[70px]"
        />
        <svg
          class="relative h-44 w-auto drop-shadow-[0_8px_40px_oklch(70%_0.16_300/0.45)]"
          viewBox="0 0 200 240"
          role="img"
          :aria-label="t('site.title')"
        >
          <defs>
            <clipPath id="hero-gem-clip">
              <polygon points="78,50 122,50 178,98 100,226 22,98" />
            </clipPath>
            <linearGradient id="hero-glint-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stop-color="#fff" stop-opacity="0" />
              <stop offset="0.5" stop-color="#fff" stop-opacity="0.55" />
              <stop offset="1" stop-color="#fff" stop-opacity="0" />
            </linearGradient>
          </defs>

          <!-- Facets -->
          <g stroke="#EADFFF" stroke-opacity="0.35" stroke-width="0.75" stroke-linejoin="round">
            <polygon points="78,50 122,50 130,98 70,98" fill="#CBAEFF" />
            <polygon points="78,50 70,98 22,98" fill="#A883EE" />
            <polygon points="122,50 178,98 130,98" fill="#B795F5" />
            <polygon points="22,98 70,98 100,226" fill="#6B4FB6" />
            <polygon points="70,98 100,98 100,226" fill="#9270E0" />
            <polygon points="100,98 130,98 100,226" fill="#7C5CC7" />
            <polygon points="130,98 178,98 100,226" fill="#8A68D6" />
          </g>

          <!-- Light glint, clipped to the gem -->
          <g clip-path="url(#hero-gem-clip)">
            <rect
              class="hero-glint"
              x="-46"
              y="0"
              width="46"
              height="240"
              fill="url(#hero-glint-grad)"
            />
          </g>
        </svg>
      </div>
    </div>

    <!-- Wordmark + tagline + CTA -->
    <h1
      class="hero-enter font-display via-accent bg-gradient-to-b from-[#EADDFF] to-[#8A63D6] bg-clip-text text-6xl font-extrabold tracking-tight text-transparent sm:text-7xl"
      style="animation-delay: 0.12s"
    >
      {{ t('site.title') }}
    </h1>
    <p
      class="hero-enter text-muted mt-5 max-w-xl text-lg text-balance sm:text-xl"
      style="animation-delay: 0.24s"
    >
      {{ t('landing.tagline') }}
    </p>
    <NuxtLink
      :to="localePath('/login')"
      class="hero-enter bg-accent text-accent-fg focus-visible:outline-accent font-display mt-9 rounded-full px-8 py-3.5 text-lg font-bold shadow-[0_8px_30px_oklch(70%_0.16_300/0.4)] transition hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2"
      style="animation-delay: 0.36s"
    >
      {{ t('landing.cta') }}
    </NuxtLink>

    <!-- Scroll cue -->
    <div
      aria-hidden="true"
      class="hero-enter text-muted absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1"
      style="animation-delay: 0.8s"
    >
      <span class="text-xs tracking-widest uppercase">{{ t('landing.scroll') }}</span>
      <svg
        class="hero-bounce h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <polyline points="6,9 12,15 18,9" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </div>
  </section>
</template>

<style scoped>
/* Entrance — fade + rise. `forwards` keeps the end state when the global
   reduced-motion rule collapses the duration to ~0. */
.hero-enter {
  opacity: 0;
  animation: hero-enter 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes hero-enter {
  from {
    opacity: 0;
    transform: translateY(18px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Gem float */
.hero-gem {
  animation: hero-float 7s ease-in-out infinite;
}

@keyframes hero-float {
  0%,
  100% {
    transform: translateY(-8px);
  }

  50% {
    transform: translateY(8px);
  }
}

/* Glint sweep across the facets */
.hero-glint {
  animation: hero-glint 6s ease-in-out 1.4s infinite;
}

@keyframes hero-glint {
  0% {
    transform: translateX(0);
  }

  55%,
  100% {
    transform: translateX(252px);
  }
}

/* Aurora drift */
.hero-aurora {
  animation: hero-aurora 22s ease-in-out infinite;
}

.hero-aurora--slow {
  animation-duration: 30s;
  animation-direction: reverse;
}

.hero-aurora--slower {
  animation-duration: 38s;
}

@keyframes hero-aurora {
  0%,
  100% {
    transform: translate(0, 0) scale(1);
  }

  50% {
    transform: translate(6%, -5%) scale(1.12);
  }
}

/* Shard slow spin */
.hero-shard {
  animation: hero-spin 24s linear infinite;
}

@keyframes hero-spin {
  to {
    transform: rotate(360deg);
  }
}

/* Scroll-cue bounce */
.hero-bounce {
  animation: hero-bounce 1.8s ease-in-out infinite;
}

@keyframes hero-bounce {
  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(5px);
  }
}
</style>
