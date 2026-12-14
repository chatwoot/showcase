# @chatwoot/showcase

A lightweight component explorer for Vue 3 and Vite. It reads your stories without running them, renders them in one reused preview frame, and builds to static files you can host anywhere.

```sh
pnpm add -D @chatwoot/showcase
pnpm showcase dev
```

It picks up your existing `vite.config`, so aliases, plugins, Tailwind and PostCSS work the way they do in your app.

## Why another one

- **No collect step.** Story titles and variants are read from the template syntax tree. Nothing runs in Node, so a story that touches `window`, a store or an ESM-only package cannot break startup.
- **A prebuilt interface.** The explorer UI ships compiled (about 42 KB of JavaScript and 7 KB of CSS, gzipped). Your dev server never compiles it and its styles never meet yours.
- **One preview frame.** Stories load on demand into a single iframe that is reused when you switch, so switching does not reload your CSS or setup.
- **Static output.** `showcase build` writes plain files with relative URLs. Put them on any host, domain or sub-folder.

## Writing stories

Create a file ending in `.story.vue` next to the component. `Story` and `Variant` are available without importing.

```vue
<script setup>
import Button from './Button.vue';
</script>

<template>
  <Story title="Components/Button" :layout="{ type: 'grid', width: 400 }">
    <Variant title="Playground" :component="Button" />

    <Variant title="Sizes">
      <Button label="Small" size="sm" />
      <Button label="Large" size="lg" />
    </Variant>

    <Variant
      title="With state"
      :init-state="{ label: 'Save', disabled: false }"
      :controls="{ color: ['blue', 'ruby'] }"
    >
      <template #default="{ state }">
        <Button v-bind="state" />
      </template>
    </Variant>
  </Story>
</template>

<docs lang="md">
Use a button for the main action in a view.
</docs>
```

- `title` uses `/` to build folders in the sidebar.
- `layout.type` is `grid` (all variants side by side) or `single` (one at a time). `width` and `height` size each card.
- `:component` renders the component and builds controls from its props. Emitted events are logged, and `update:*` events write back to the controls.
- `:init-state` gives a variant editable state, passed to the default slot as `state`.
- `:controls` overrides a control. An array becomes a choice list.
- `:setup-app` on a story or variant receives `{ app, story, variant }`, for one that needs its own plugin or provide.
- A `<docs lang="md">` block, or a `Name.story.md` file beside the story, fills the Docs tab.

Scaffold one from the terminal:

```sh
pnpm showcase add src/components/Button.vue
```

## Every component, with or without a story

List your components and each one without a story gets a generated playground:

```js
export default defineConfig({
  components: ['src/components/**/*.vue'],
});
```

A component counts as covered when a story with the same name sits beside it or in a `story` or `stories` folder next to it. Generated playgrounds render with default props, and required props without a default get a value of their declared type (a string prop gets its own name, an object prop gets `{}`). A component that still cannot render on its own shows why and lists its required props instead of raising an error, and an empty frame says that nothing is visible yet. Set props in Controls or write a story to give it what it needs. Errors a generated playground raises after it has rendered are listed in Events. They stay out of the sidebar until you choose "Show N without a story" at the bottom of it, where they are listed under "Without a story". Search finds them either way.

## Arranging the sidebar

By default the sidebar follows each story's `title`. With many stories that depends on everyone naming things the same way, so you can arrange by folder instead:

```js
export default defineConfig({
  components: ['src/components/**/*.vue'],
  treeBy: 'folder',
});
```

Every entry is then placed where its file lives, written stories and generated playgrounds together. Entries are named after their file, a folder with a single entry shows as that entry, and a chain of single folders is joined into one row. Remove the line to go back to titles; no story file changes either way.

## Setup file

`showcase.setup.js` runs once in the preview. Import your global styles here and install plugins.

```js
import './src/styles.css';
import { defineSetupVue3 } from '@chatwoot/showcase/client';

export const setupVue3 = defineSetupVue3(({ app, globals }) => {
  app.use(i18n);
});
```

`globals` is reactive and holds the toolbar values (`theme`, `dir`, `background`, `outline`) plus any switches you add with the `globals` option.

Log your own events from a story:

```js
import { logEvent } from '@chatwoot/showcase/client';

logEvent('saved', { id: 1 });
```

## Tailwind and plain CSS

Styles are processed by your own Vite pipeline. Tailwind v3 through PostCSS and Tailwind v4 through `@tailwindcss/vite` both work, as do scoped styles and plain CSS files. The theme toggle sets `darkClass` (default `dark`) on the preview's `<html>`, and the direction toggle sets `dir`, so `dark:` and `rtl:` variants respond.

## Configuration

`showcase.config.js` is optional.

```js
import { defineConfig } from '@chatwoot/showcase';

export default defineConfig({
  root: 'src',
  stories: ['**/*.story.vue'],
  components: ['components/**/*.vue'],
  treeBy: 'folder',
  title: 'Design system',
  logo: { light: 'images/logo.png', dark: 'images/logo-dark.png' },
  accent: '#1f93ff',
  port: 6180,
  defaultLayout: { type: 'grid', width: 480 },
  groups: [{ id: 'components', title: 'Components', include: () => true }],
  globals: [{ id: 'locale', label: 'Locale', options: ['en', 'ar'] }],
  ignoreVitePlugins: ['vite-plugin-pwa'],
  vite: {},
});
```

| Option                     | Default                        | What it does                                                                                                                   |
| -------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `root`                     | project folder                 | Folder that story patterns and the setup file are relative to                                                                  |
| `stories`                  | `**/*.story.vue`               | Story file patterns                                                                                                            |
| `components`               | none                           | Vue components to list even without a story                                                                                    |
| `treeBy`                   | `title`                        | Arrange the sidebar by story `title` or by `folder`                                                                            |
| `ignore`                   | `**/dist/**`                   | Patterns to skip. `node_modules` and dot folders are always skipped                                                            |
| `setupFile`                | `showcase.setup.{js,ts}`       | Runs before any story                                                                                                          |
| `outDir`                   | `dist-showcase`                | Where `build` writes                                                                                                           |
| `title`, `logo`, `accent`  |                                | Branding for the explorer                                                                                                      |
| `darkClass`                | `dark`                         | Class set on the preview's `<html>` in dark theme                                                                              |
| `defaultLayout`            | `{ type: 'grid', width: 480 }` | Layout for stories that do not set one                                                                                         |
| `groups`                   | none                           | Sidebar sections, shown in this order. A story picks one with `group="id"`, or the first `include` that returns true claims it |
| `viewports`, `backgrounds` | common presets                 | Toolbar presets                                                                                                                |
| `globals`                  | none                           | Extra toolbar switches passed to the setup file                                                                                |
| `viteConfigFile`           | auto                           | Vite config to reuse, or `false` for none                                                                                      |
| `ignoreVitePlugins`        | none                           | Plugin names from your Vite config to leave out                                                                                |
| `vite`                     | none                           | Vite options merged last                                                                                                       |

## Commands

```
showcase dev [directory]       Start with live reload
showcase build [directory]     Build static files
showcase preview [directory]   Serve the built files locally
showcase add <component>       Create a story next to a component
```

Options: `--config`, `--port`, `--host`, `--open`, `--outDir`, `--title`.

## Hosting

`showcase build` writes `index.html`, `sandbox.html`, `stories.json`, `meta/` and `assets/`. All URLs are relative and routing uses the URL hash, so no server rewrites are needed. Upload the folder to any static host.

## For scripts and AI tools

- `stories.json` lists every story with its id, title, file and variants. `dynamic` is true when variants are created at runtime (for example with `v-for`), so the list can be incomplete. `hasDocs` says whether the story has notes.
- `meta/<story-id>.json` holds each variant's source and the rendered notes.
- `sandbox.html#/<story-id>/<variant-id>?theme=dark&dir=rtl` renders one variant with no explorer chrome, ready for screenshots or visual tests.

## Coming from Histoire

Story files using `<Story>` and `<Variant>` work unchanged. Then:

1. Rename `histoire.setup.*` to `showcase.setup.*` and import `defineSetupVue3` from `@chatwoot/showcase/client`.
2. Move `histoire.config` options into `showcase.config`: `tree.groups` becomes `groups`, `defaultStoryProps.layout` becomes `defaultLayout`, `viteIgnorePlugins` becomes `ignoreVitePlugins`.
3. Point your scripts at `showcase dev` and `showcase build`.

Differences to know about: controls are generated from state and props rather than written in a `#controls` slot, and story icons are not supported.

## Requirements

Node 20.19 or newer, Vue 3.4 or newer, and Vite 5, 6, 7 or 8. Accessibility checks turn on when `axe-core` 4.5 or newer is installed.

## Layout

In grid view each variant is its own sheet on the bench; solo view shows one variant edge to edge, and you can drag the preview to any size or pick a device preset. On tablets the details panel slides over the preview. On phones the sidebar becomes a drawer, the panel a bottom sheet and the tools a dock along the bottom.
