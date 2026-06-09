# `app/widgets/`

App-specific composed UI — things that know about your domain.

- **`app/components/`** = design-system primitives. Generic, project-agnostic.
  A `<Button>` doesn't know what app it's in.
- **`app/widgets/`** = composed pieces that know about your app's domain.
  A `<CounterCard>` knows about the counter store. An Earshot-derived project
  might have `<SongFeedCard>` here.

Widgets are auto-imported by Nuxt (see the `components` array in
`nuxt.config.ts`). Same folder-per-unit conventions as components — each
widget is its own `kebab-case/` folder with an `index.vue` plus any
sub-components, `types.ts`, etc.
