# Changelog

## 1.0.0 (2026-06-12)


### Features

* **auth:** Google + GitHub OIDC via nuxt-auth-utils ([f9909e8](https://github.com/jens-johnson/pongstone/commit/f9909e85967234c1e2d067456c7e2e29c0ed4ae8))
* **db:** add Drizzle schema, Neon client, and migrations ([8d6b93b](https://github.com/jens-johnson/pongstone/commit/8d6b93bf417b80ddc57bd815ae40363b48ec9bc5))
* **games:** retroactive Opal/Peridot registration + first-login onboarding ([#17](https://github.com/jens-johnson/pongstone/issues/17)) ([49e5956](https://github.com/jens-johnson/pongstone/commit/49e59562ebc9fe5f73a072d424358e4fd386a90c))
* **games:** Sapphire 2v2 doubles + edit/delete for logged games ([b11cc82](https://github.com/jens-johnson/pongstone/commit/b11cc8221a7736c3810f1c6c98f2c2814434607b))
* **games:** Sapphire 2v2 doubles + edit/delete logged games ([8e7f67c](https://github.com/jens-johnson/pongstone/commit/8e7f67cbb7e0dc6ad2e240285cb0c0ea823146c4))
* **leagues:** create/list leagues, dashboard, roster + real landing ([2d16b86](https://github.com/jens-johnson/pongstone/commit/2d16b86b6a7f00439defc263c4511334725c3940))
* **leagues:** invite links + claim flow; remove demo scaffolding ([#16](https://github.com/jens-johnson/pongstone/issues/16)) ([4701c4b](https://github.com/jens-johnson/pongstone/commit/4701c4b1467b3e83cb43381044a37cf7c45c0c7d))
* promote staging → main (invites/claim, onboarding, games, ratings) ([#19](https://github.com/jens-johnson/pongstone/issues/19)) ([e728392](https://github.com/jens-johnson/pongstone/commit/e72839229d3801377969e1f4e1e517b2f191b413))
* **ratings:** Glicko-2 ratings + clarity-grade leaderboard ([#18](https://github.com/jens-johnson/pongstone/issues/18)) ([6ca2161](https://github.com/jens-johnson/pongstone/commit/6ca2161da75d8453dd90d86df0f46969cd46ecc9))


### Bug Fixes

* **db:** make dedup constraint IMMUTABLE-safe and migrate over HTTP ([2704069](https://github.com/jens-johnson/pongstone/commit/27040696fbcc6f39f77cf8e576255c89b8691c5f))
* **leagues:** render the games/leaderboard pages (move dashboard to [slug]/index.vue) ([#20](https://github.com/jens-johnson/pongstone/issues/20)) ([56eb6be](https://github.com/jens-johnson/pongstone/commit/56eb6be8d613eb8b7616fa1d622f5d59c53c4b4e))
* render game/leaderboard pages on prod (route nesting) ([f104e35](https://github.com/jens-johnson/pongstone/commit/f104e3511a1f3cf33935e737ed7b2601d3b3cb74))
