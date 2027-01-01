# Add the kit to an existing project

Use this guide if you have a custom theme or a starter that still uses Emulsify Core 4. For a [new Core 5 project](../README.md#get-started), the starter supplies the build commands and Storybook configuration.

Before changing files, commit your work and back up any local customizations. For an installed 1.x kit, [upgrade in order](migration-2.0.md#upgrade-in-order) before copying files. If you already have an `emulsify.lock.json`, keep it and follow [Reinstall the kit](migration-2.0.md#reinstall-the-kit).

## Set up the project

Use Node.js 26.13.0 or later, Git and Emulsify CLI 2.6.0. Install the CLI with `npm install -g @emulsify/cli@2.6.0`. Run commands in the directory that contains `project.emulsify.json`.

### 1. Create one project

Skip this if you already have a theme. Otherwise, choose a platform below and run its commands in the destination directory.

| Project | Initialize | Enter the new directory |
| --- | --- | --- |
| Drupal, under `themes/custom/` | `emulsify init "Emulsify Drupal Starter" . --platform drupal --yes` | `cd emulsify_drupal_starter` |
| WordPress, under `wp-content/themes/` | `emulsify init "Emulsify WordPress Starter" . --platform wordpress --yes` | `cd emulsify-wordpress-starter` |
| Standalone Twig | `emulsify init "Emulsify Standalone Starter" . --platform none --yes` | `cd emulsify-standalone-starter` |

### 2. Install the kit and replace the build tools

If you use the older standalone starter, check `assets/icons/menu.svg`. The CLI keeps existing icons. On the original 32 × 32 menu icon, add `viewBox="0 0 32 32"` to the opening `<svg>` tag if it is missing. For a custom icon, use its own coordinates.

Set `node-version` to 26 wherever CI selects Node, including `.github/workflows/contributors.yml` and `semantic-release.yml` in Drupal and standalone. Choose your [install flags](#use-the-emulsify-cli) before running these commands.

```sh
printf '26\n' > .nvmrc
npm pkg set 'engines.node=>=26.13.0'
emulsify system install \
  --repository https://github.com/emulsify-ds/emulsify-ui-kit.git \
  --checkout 2.0.0 --all --yes
npm install '@emulsify/core@^5.0.0'
npm install -D 'style-dictionary@^5.8.0'
npm install -D -E @drupal/once@1.0.1 storybook@11.1.2 @storybook/addon-docs@11.1.2
npm pkg delete scripts.tokens:transform scripts.style-dictionary:build
```

The CLI installs the components' npm dependencies. Match Storybook and Docs to the exact Storybook patch in the installed Core. Merge the [token and colorway scripts](#rebuild-tokens-in-an-installed-theme) into `package.json`, replacing the old `tokens:build`. Add the [skin scripts](#start-with-structure-only) for local skin authoring.

### 3. Enable Storybook and build

The CLI installs the [Storybook setup](storybook-conventions.md#verify-installed-previews) in `config/emulsify-core/storybook/kit/`. If the project doesn’t load that folder yet, put these two files in `config/emulsify-core/storybook/`, alongside `kit/`. If they already load the kit, skip to the build commands. For custom files, [merge the setup with your own configuration](migration-2.0.md#storybook).

**`main.js`**

```js
/** @file Load the kit’s Storybook config when installed. */
import { existsSync } from 'node:fs';

const kit = existsSync(new URL('./kit/main.js', import.meta.url))
  ? await import('./kit/main.js')
  : {};

export const extendConfig = kit.extendConfig ?? ((config) => config);
export default { ...kit.default };
```

**`preview.js`**

```js
/** @file Load the kit’s preview when installed. */
const [kit = {}] = Object.values(
  import.meta.glob('./kit/preview.js', { eager: true }),
);

export const globalTypes = kit.globalTypes ?? {};
export const initialGlobals = kit.initialGlobals ?? {};
export const loaders = kit.loaders ?? [];
export const decorators = [...(kit.decorators ?? [])];
export const parameters = { ...kit.parameters };
export default parameters;
```

From the project root, build the tokens, theme and Storybook.

```sh
npm run tokens:build
npm run tokens:check
npm run build
npm run storybook-build
```

Run `npm run storybook` and try Accordion in Canvas and Docs. Keep `project.emulsify.json`, `emulsify.lock.json` and `package-lock.json` together. The CLI uses its lock to preserve edits and restore missing files on a [reinstall](migration-2.0.md#reinstall-the-kit).

### 4. Wire the project to its platform

**Drupal.** Enable Emulsify Tools 2.2 with Emulsify 7.3. Keep `project.platform` set to `drupal` and `project.singleDirectoryComponents` set to `true` in `project.emulsify.json`. Use the theme’s machine name in place of `emulsify_drupal_starter`. In `emulsify_drupal_starter.info.yml` replace the missing logo path, add the built Twig paths and keep the existing `emulsify_drupal_starter/global` attachment.

```yaml
logo: assets/images/logo-text.svg
components:
  namespaces:
    components: [components]
    layout: [dist/layout]
    base: [dist/base]
    assets: [assets]
```

Replace the version-only entry in `emulsify_drupal_starter.libraries.yml`. Drupal needs assets in the library.

```yaml
global:
  version: VERSION
  css:
    base:
      dist/base/base.css: {}
    layout:
      dist/layout/layout.css: {}
  js:
    dist/layout/container/container.js: {}
  dependencies:
    - core/drupal
    - core/once
```

With the default layered build, unlayered Normalize can hide Accordion answers when JavaScript is off. Copy `core/assets/vendor/normalize-css/normalize.css` and the Emulsify parent’s `dist/css/theme/global.css` into the child theme as `platform/normalize.css` and `platform/parent.css`. Begin each file with this order, then put its CSS inside the block. Adjust relative URLs to the new location.

```css
@layer emulsify.platform, emulsify.tokens, emulsify.colorways, emulsify.base.structure,
  emulsify.base.skin, emulsify.components.structure, emulsify.components.skin, emulsify.utilities;
@layer emulsify.platform {
  /* Contents of the corresponding stylesheet */
}
```

Add these overrides to the child’s `.info.yml` so Drupal loads each file once.

```yaml
libraries-override:
  core/normalize:
    css:
      base:
        assets/vendor/normalize-css/normalize.css: platform/normalize.css
  emulsify/global:
    css:
      theme:
        dist/css/theme/global.css: platform/parent.css
```

Deploy the theme with `components/`, `dist/base/`, `dist/layout/`, `dist/assets/`, `assets/` and `platform/`. Keep the built paths and the icons. Exclude `src/`, `dist/storybook/` and [sample media](migration-2.0.md#deploy-the-drupal-build). Rebuild caches and try a real page with aggregation on and off.

**WordPress.** [Connect the theme to Timber](wordpress.md), register the asset directories and layer the global styles.

**Standalone Twig.** For PHP 8.2 or later and Twig 3, run `emulsify extra add twig-adapter`. [Register the adapter and load the behavior shim](standalone-twig.md).

**Check your page.** Load a section with a heading, a link, an image and an Accordion. Check the network requests for missing files. Tab to a trigger and press Enter, then Space. Follow a link to an item, check visible focus, and reload without JavaScript to confirm the answers are readable. Repeat at 320px.

## Use the Emulsify CLI

Run `emulsify system install` with no arguments for the interactive picker. For a scripted install, add the flags below to `emulsify system install emulsify-ui-kit --yes`. Base and Layout require no components. Choose components individually or use `--all` for the whole kit. CTA adds Icon. Tabs adds Heading, CTA and Icon. Installing a parent such as Forms also copies its nested components. Choose extras separately.

| Install flags | Result |
| --- | --- |
| First install with no flags below | Air, all four colorways and no extras |
| `--skin classic` | Classic with Inter and all four colorways |
| `--skin none --colorways none` | Structure only, using System colors with no bundled fonts or textures |
| `--colorways cast-iron` | Air with only Cast Iron |
| `--extras tools` | Icon Browser, Skin Builder and Colorway Builder |
| `--extras icon-browser` | Icon Browser alone |
| `--extras skin-builder,colorway-builder` | Both builders |
| `--extras guides` | All ten [Storybook guides](#choose-storybook-guides) |
| `--extras actions-guide,navigation-guide` | Two Patterns pages and their live examples |
| `--extras canvas` | Seven experimental [Drupal Canvas wrappers](canvas.md) |
| `--extras twig-adapter` | [Standalone Twig loader and helpers](standalone-twig.md) |
| `--extras all` | All tools, guides, Drupal Canvas wrappers and the Twig adapter |
| `--extras none` | No extras, even on reinstall |

Use `--colorways cast-iron,sea-salt` for a subset, `--colorways all` for every colorway, or `--colorways none` for System colors. Run the token build after installation and after changing colorways. It regenerates the CSS tokens, schema choices and Twig defaults from the installed files.

### Choose Storybook tools

The kit’s own Storybook shows all three tools under **Guides**. In an installed project, run `emulsify extra list` to see your choices. Add one tool with `emulsify extra add icon-browser`, both builders with `emulsify extra add colorway-builder skin-builder` or all three with `emulsify extra add tools`. Restart Storybook after a change.

The CLI installs missing component dependencies and remembers the selection in `emulsify.lock.json`. Run `emulsify extra remove icon-browser` to remove one tool or `emulsify extra remove tools` to remove all three. Components stay installed. Shared files stay while another tool needs them.

### Choose Storybook guides

Add `--extras navigation-guide` at install or run `emulsify extra add navigation-guide` in an existing project. Use `emulsify extra add guides` for all ten. The CLI adds the components each guide uses. It leaves out components the guide only mentions. Links to missing pages read “(not installed)”.

| Storybook page | Install name |
| --- | --- |
| Guides → Patterns → Actions | `actions-guide` |
| Guides → Patterns → Disclosures | `disclosures-guide` |
| Guides → Patterns → Empty States | `empty-states-guide` |
| Guides → Patterns → Forms | `forms-guide` |
| Guides → Patterns → Listing Pages | `listing-pages-guide` |
| Guides → Patterns → Loading and Progress | `loading-and-progress-guide` |
| Guides → Patterns → Navigation | `navigation-guide` |
| Guides → Patterns → Notifications | `notifications-guide` |
| Guides → Theming | `theming-guide` |
| Base → Placement | `placement-guide` |

[Enable Storybook and build](#3-enable-storybook-and-build), then restart Storybook. Docs discovers the pages under `src/storybook/guides/`. In Actions, press **Save draft** and check that the button shows its busy state.

Remove a guide with `emulsify extra remove navigation-guide`. Other guides keep their shared files. Welcome, Examples and the kit’s own project documentation stay in the public Storybook.

## Use installed components

The CLI installs [the theme guide](agents/using-the-kit.md) at `docs/emulsify-ui-kit.md` alongside `docs/create-a-skin.md` and `docs/create-a-colorway.md`. To point an agent there, copy the first instruction from the guide into your project’s `AGENTS.md` or `CLAUDE.md`. Your project owns both files.

The installer rewrites a source ID such as `'emulsify-ui-kit:cta'` to the project's machine name, such as `'my_theme:cta'`. Use the installed ID in your own templates.

```twig
{{ include('my_theme:cta', {
  cta__text: 'View events',
  cta__url: '/events',
}, with_context: false) }}
```

In an installed theme, use `src/components/components.summary.json` to choose a component or layout. Then read its entry in `src/components/components.json` for props, slots, styling, and docs. For example, run `jq '.components[] | select(.name == "teaser")' src/components/components.json`. Both indexes list the full kit. Run `emulsify component list --installed` to see your selection. Check the component directory for nested components that came with a parent. [Published summary](https://emulsify-ds.github.io/emulsify-ui-kit/components.summary.json) · [Full component index](https://emulsify-ds.github.io/emulsify-ui-kit/components.json)

In Storybook, browse Components and its Forms and Navigation subgroups, or find Container, Grid, and Placeholder under Layout. [Getting Started](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-getting-started--docs)

Start with **Guides → Patterns** to choose components for a task. Each page compares the options, shows them working together and ends with checks and CMS notes.

[Actions](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-actions--docs) · [Disclosures](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-disclosures--docs) · [Empty States](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-empty-states--docs) · [Forms](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-forms--docs) · [Listing Pages](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-listing-pages--docs) · [Loading and Progress](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-loading-and-progress--docs) · [Navigation](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-navigation--docs) · [Notifications](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-notifications--docs)

Emulsify CLI installs the npm packages a component declares. Audio Player uses `@arraypress/waveform-player` for its waveform and keeps native audio controls available without JavaScript. [Component npm package guide](component-npm-packages.md)

## Theme the project

### Choose colors for a section

Unwrapped content uses System colors and follows the device scheme. Render [Container](styling.md#container-colorways) with `container__colorway: 'sea-salt'` and `container__colorway__variation: 'dark'` to select that pair. Set `container__show_background: true` to paint the surface. Sections such as Banner forward the same options with their own prefix. Omit both colorway props to inherit.

### Rebuild tokens in an installed theme

Install Style Dictionary in the theme root to run the shared token build.

```sh
npm install -D 'style-dictionary@^5.8.0'
```

Add these scripts to the theme's `package.json`.

```json
{
  "scripts": {
    "colorway:new": "node ./scripts/emulsify-colorway.mjs new",
    "colorway:remove": "node ./scripts/emulsify-colorway.mjs remove",
    "tokens:build": "node ./src/tokens/build-tokens.mjs",
    "tokens:check": "node ./src/tokens/check-tokens.mjs"
  }
}
```

Add `src/tokens/brand.tokens.json` for project color and foundation overrides. Put skin token changes in your skin's `tokens/` directory. Run `npm run tokens:build` to regenerate the Base token files, skin token modules, and colorway metadata, then run `npm run tokens:check` before rebuilding your stylesheets. [Token tiers and overlay format](styling.md#token-tiers)

### Preview colorways in Storybook

[Enable Storybook and build](#3-enable-storybook-and-build), then use **Skin**, **Container Colorway** and **Container Colorway Variation** in the toolbar. With no installed colorways, choose **System**. The toolbar works without the [optional tools](#choose-storybook-tools).

To try both builders, run `emulsify extra add colorway-builder skin-builder` in the project root and restart Storybook.

In **Guides → Colorway Builder**, name a new colorway and choose five seeds. Check both variations, then choose **Apply to Storybook** to try the snapshot in this tab. **Remove Preview** restores the installed choices. Choose **Download**, save `<name>.tokens.json` in `src/colorways/`, run `npm run tokens:build` and restart Storybook. Edit installed mappings in their own files.

Open **Guides → Skin Builder**, start from Air or Classic and name your new skin, for example Harbor. Try a different heading font, corner size and spacing in the live preview. Choose **Apply to Storybook** to try Harbor on other pages in this tab. Use the toolbar to compare skins and colorways. **Remove Preview** keeps your draft.

Choose **Download** and save `harbor.skin.json` beside `package.json`. With the [skin scripts](#start-with-structure-only) and the starting skin installed, run these two commands.

```sh
npm run skin:new -- --from harbor.skin.json
npm run skin:use -- harbor
```

The first command creates `src/skins/harbor/`, builds its tokens and checks the skin. The second selects it. Restart the development build and Storybook. [Colorway Builder](styling.md#colorway-builder) · [Skin Builder](styling.md#skin-builder)

### Start with structure only

[Create a skin](agents/create-a-skin.md) · [Create a colorway](agents/create-a-colorway.md) · [Component map](agents/component-map.md)

For a fresh project, pass `--skin none --colorways none` at install. For an existing install, `emulsify skin use none` turns off the skin while retaining installed packages. To switch from Air to Classic, run `emulsify skin add classic` and `emulsify skin use classic`. Run `npm run tokens:build` after adding or removing a skin. Restart the dev build and Storybook. Preview **Structure only** in Storybook's Skin toolbar.

[Rebuild the installed tokens](#rebuild-tokens-in-an-installed-theme), then run `npm run build`. With all 53 components, the reference Drupal install built 244,804 bytes of CSS (50,193 gzipped) and 175,479 bytes of JavaScript (62,438 gzipped) across the whole kit. A page loads its components and the shared entries. System colors, focus, layout, scrolling and native fallbacks work without a skin. The build includes no webfonts, textures or skin effects.

Start with one page. Check its reading order, keyboard focus and narrow layout, then add a skin and set type and color roles before styling individual components. Install colorways separately if you want a named palette.

Edit a component’s look in its own `skins/<skin>/` directory. For example, Air styles Accordion in `src/components/accordion/skins/air/_accordion-skin.scss`. Leave `src/components/accordion/_accordion-skin.scss` as the slot. Skin token sources and shared skin helpers stay in `src/skins/<skin>/`. [Upgrade an earlier install](migration-2.0.md#move-skin-modules-beside-their-slots)

For local skin development or projects without the CLI, add the kit's skin commands to `package.json`.

```json
{
  "scripts": {
    "skin:check": "node ./scripts/emulsify-skin.mjs check",
    "skin:clear": "node ./scripts/emulsify-skin.mjs clear",
    "skin:list": "node ./scripts/emulsify-skin.mjs list",
    "skin:new": "node ./scripts/emulsify-skin.mjs new",
    "skin:override": "node ./scripts/emulsify-skin.mjs override",
    "skin:remove": "node ./scripts/emulsify-skin.mjs remove",
    "skin:use": "node ./scripts/emulsify-skin.mjs use"
  }
}
```

Run `npm run skin:use none` to compile structure only and keep the installed skin packages available. Run `npm run skin:use classic` if Classic is installed. Restart the dev build and Storybook after changing the configured skin. Use `npm run skin:clear -- cta teaser` to leave selected components unstyled in the active skin. [Skin commands and authoring](styling.md#skins)

### Use a licensed secondary font

Source Serif 4 is the default secondary font. Air uses it for Pull Quote and Classic also uses it for the [body type roles](styling.md#type-roles). To use a font licensed for your site, serve its files from your theme, declare the available weights with `@font-face`, and set `--ff-secondary` after the Base stylesheet. This example uses a variable font that covers weights 500 and 700.

```css
@font-face {
  font-family: 'Theme Serif';
  font-weight: 500 700;
  font-display: swap;
  src: url('/assets/fonts/theme-serif.woff2') format('woff2');
}

:root {
  --ff-secondary: 'Theme Serif', Georgia, serif;
}
```

To change the generated default, set `font-family.secondary` in your skin's `tokens/` directory and run `npm run tokens:build`. Keep your licensed font files and `@font-face` rules in your theme. [Skin token overrides](styling.md#skin-tokens)

## Creating a component

Use the [component contract and checklist](component-contract.md#refining-a-component) to scaffold, build, and test a component. When a Figma frame is available, [link it from the story](#connecting-a-components-story-to-the-corresponding-figma-frame).

## Example component

CTA inherits the surrounding Container colorway. Set its local properties on an ancestor to customize the actions within that section. [CTA documentation](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/components-cta--docs)

```css
.newsletter-actions {
  --cta-background-color: var(--clr-body);
  --cta-color: var(--clr-background);
  --cta-background-color-hover: var(--clr-link);
  --cta-color-hover: var(--clr-background);
}
```

### Use design tokens

Use the 2.0 token tables to look up current names and map 1.x tokens. Browse the Base stories in Storybook to preview token values and copy their CSS custom properties. [Token tables](migration-2.0.md#tokens) · [Base color stories](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/story/base-colors--cast-iron)

## Connecting components with Figma

The [Figma Community file is the 1.x kit](https://www.figma.com/community/file/1141071510618977331). Use it for older projects until the design files are synced.

For 2.0, use the Design Tokens Community Group (DTCG) sources in this repository. Colorways live in `src/colorways/`, foundation tokens and the skin contract in `src/tokens/`, and each skin’s values in `src/skins/<skin>/tokens/`. The [builder exports](styling.md#colorway-builder) provide a starting point for importing values. Updating the shared Figma file and checking the Tokens Studio mappings, light and dark modes and component frames against these sources remain separate work.

### Connecting a component's story to the corresponding Figma frame

Use a frame you have checked against the component. A design link can still point to a 1.x example.

1. In Figma, select the frame, choose **Share**, enable **Link to selected frame** and copy the link.
2. Check that `url` in `config/configma.json` points to the intended file and ends in `?node-id=`. Add a key for the frame with the encoded node ID from the link. Check existing links before changing a shared URL.
3. Import the mapping and set the story’s design parameter. [Spacing](../src/base/spacing/spacing.stories.js) uses this pattern.

```js
import figma from '../../../config/configma.json' with { type: 'json' };

export const Spacing = {
  parameters: { design: { type: 'figma', url: figma.url + figma.spacing } },
};
```
