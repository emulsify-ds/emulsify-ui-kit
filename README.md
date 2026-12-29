[![Emulsify Design System](https://user-images.githubusercontent.com/409903/170579210-327abcdd-2c98-4922-87bb-36446a4cc013.svg)](https://www.emulsify.info/)

# Emulsify UI Kit 2.0

Build Drupal themes with Single Directory Components, a shared token system, and Storybook. The same Twig templates work in WordPress with Timber. Standalone Twig support is experimental in 2.0. The kit includes layout primitives, light and dark colorways, and accessible components for content, navigation, and forms.

Air is the default skin, with Mona Sans and glass surfaces. Choose Classic for the original Inter design, or use Structure only as the foundation for your own skin. [Skin selection and authoring](docs/styling.md#skins)

- [Storybook](https://emulsify-ds.github.io/emulsify-ui-kit/)
- [Figma UI Kit](https://www.figma.com/community/file/1141071510618977331)
- [Contributor setup](AGENTS.md)
- [Component contract](docs/component-contract.md)
- [Design decisions](docs/design-decisions.md)
- [Migrating from 1.x](docs/migration-2.0.md)
- [Component npm package guide](docs/component-npm-packages.md)

## Requirements

- Node.js 26.13.0 or later. The repository selects Node 26 LTS in `.nvmrc`.
- Emulsify Core 5.0 or later at release. For prerelease builds, use the [pinned Core draft](#use-the-emulsify-cli) and Storybook 11.1.0.
- For Drupal, use Drupal 11.3 or later in the 11.x series, or Drupal 12, with Emulsify 7.3 and Emulsify Tools 2.2. [Deploy the Drupal build](docs/migration-2.0.md#deploy-the-drupal-build)
- Browsers that support Baseline Widely available features. [Browser support policy](AGENTS.md#browser-support)
- Emulsify CLI 2.6.0 or later at release to install this system and rewrite component IDs. For prerelease builds, [build the pinned CLI](AGENTS.md#setup-and-commands).

Until Core 5 ships, the kit’s project-level `.npmrc` allows direct Git dependencies so npm 12 can install the locked Core revision. For browser checks, install Chrome and set `PUPPETEER_EXECUTABLE_PATH` to its executable. With npm 12, each project controls which dependency install scripts can run. If you rely on Puppeteer to download Chrome, approve its installer in the project running the tests. [Core runtime setup](https://github.com/emulsify-ds/emulsify-core/blob/70bfd97b0582e7dd9f25d4fb6898c7978569a81d/docs/migration-5x.md#upgrade-the-runtime)

## Get started

### Use the Emulsify CLI

The examples below target the 2.0 release. For a prerelease install, [build the pinned CLI locally](AGENTS.md#setup-and-commands), skip the global install and use the kit branch as the checkout.

The kit pins [Core commit `70bfd97`](https://github.com/emulsify-ds/emulsify-core/commit/70bfd97b0582e7dd9f25d4fb6898c7978569a81d) from `codex/release-5.0.0`. To install that exact revision, export `KIT` to the absolute path of the kit checkout. In the starter, replace the Core install command in either example with these commands. The `--allow-git=root` flag lets npm 12 fetch this direct Git dependency for this install.

```sh
core=$(node -p "require(process.env.KIT + '/package-lock.json').packages['node_modules/@emulsify/core'].resolved")
npm install --allow-git=root "@emulsify/core@$core"
```

Choose the design when running `emulsify system install`. The `--all` flag selects components. Skin and colorway choices are independent.

| Install flags | Result |
| --- | --- |
| No design flags | Air and all four colorways |
| `--skin classic` | Classic with Inter and all four colorways |
| `--skin none --colorways none` | Structure only, using System colors with no bundled fonts or textures |
| `--colorways cast-iron` | Air with only Cast Iron |

Use `--colorways cast-iron,sea-salt` for a subset, `--colorways all` for every colorway, or `--colorways none` for System colors. Run the token build after installation and after changing colorways. It regenerates the CSS tokens, schema choices and Twig defaults from the installed files.

For Drupal, start in the directory where you want to create the project.

```sh
npm install -g @emulsify/cli@2.6.0
emulsify init "Emulsify Drupal Starter" . --platform drupal --yes
cd emulsify_drupal_starter
emulsify system install \
  --repository https://github.com/emulsify-ds/emulsify-ui-kit.git \
  --checkout 2.0.0 --all --yes
npm install '@emulsify/core@^5.0.0'
npm install -D 'style-dictionary@^5.8.0'
npm pkg set 'scripts.tokens:build=node ./src/tokens/build-tokens.mjs'
npm run tokens:build
npm run build
```

The Drupal build writes Single Directory Components to `components/`, shared templates and libraries to `dist/base/` and `dist/layout/`, and compiled assets to `dist/assets/`. Deploy those directories with the theme and its `assets/` namespace. Leave `src/` and `dist/storybook/` on the build machine. Before enabling the theme, [configure the Twig namespaces and shared libraries](docs/migration-2.0.md#deploy-the-drupal-build). Check the installed page with and without JavaScript.

Pin a release tag to install the same version across environments. Commit `emulsify.lock.json` with `project.emulsify.json` so reinstalls can preserve edits and restore missing files. [Reinstalling the kit](docs/migration-2.0.md#reinstall-the-kit)

For WordPress, install the Emulsify parent theme and initialize a child theme under `wp-content/themes/`. [Emulsify WordPress](https://github.com/emulsify-ds/emulsify-wordpress)

```sh
npm install -g @emulsify/cli@2.6.0
emulsify init "Emulsify WordPress Starter" . --platform wordpress --yes
cd emulsify-wordpress-starter
emulsify system install \
  --repository https://github.com/emulsify-ds/emulsify-ui-kit.git \
  --checkout 2.0.0 --all --yes
npm install '@emulsify/core@^5.0.0'
npm install -D 'style-dictionary@^5.8.0'
npm pkg set 'scripts.tokens:build=node ./src/tokens/build-tokens.mjs'
npm run tokens:build
npm run build
```

Activate the generated child theme. The system manifest supplies the Twig namespaces for components, layout, Base, and assets such as inline SVG icons.

With the Emulsify WordPress 2.0.0 parent theme, register the Navigation and Forms directories as component roots in the child theme's `functions.php`. Its loader resolves short IDs such as `my_theme:main`, `my_theme:form-input`, and `my_theme:search` against the registered roots.

```php
add_filter('emulsify_theme_project_component_roots', static function (array $roots): array {
    $roots[] = get_stylesheet_directory() . '/src/components/navigation';
    $roots[] = get_stylesheet_directory() . '/src/components/forms';
    return $roots;
});
```

The installer rewrites a source ID such as `'emulsify-ui-kit:cta'` to the project's machine name, such as `'my_theme:cta'`. Use the installed ID in your own templates.

```twig
{{ include('my_theme:cta', {
  cta__text: 'View events',
  cta__url: '/events',
}, with_context: false) }}
```

In an installed theme, use `src/components/components.summary.json` to choose a component or layout. Then read its entry in `src/components/components.json` for props, slots, styling, and docs. For example, run `jq '.components[] | select(.name == "teaser")' src/components/components.json`. Both indexes list the full kit. Check the theme's source to see which entries are installed. [Published summary](https://emulsify-ds.github.io/emulsify-ui-kit/components.summary.json) · [Full component index](https://emulsify-ds.github.io/emulsify-ui-kit/components.json)

In Storybook, browse Components and its Forms and Navigation subgroups, or find Container, Grid, and Placeholder under Layout. Guides → Patterns shows how the pieces work together. [Getting Started](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-getting-started--docs)

Emulsify CLI installs the npm packages a component declares. Audio Player uses `@arraypress/waveform-player` for its waveform and keeps native audio controls available without JavaScript. [Component npm package guide](docs/component-npm-packages.md)

### Standalone Twig

Standalone Twig support is experimental in 2.0. Initialize the project with `emulsify init` and `--platform none`, then run the same system install command from the new project's directory. A reference loader is planned for 2.1. For 2.0, your project supplies the following.

- Twig 3 and a loader with the `components`, `layout`, `base`, and `assets` namespaces pointing to `src/components`, `src/layout`, `src/base`, and `assets`, respectively.
- Resolution of `<machine-name>:<name>` to `<name>.twig` beside `<name>.component.yml`, including nested component directories. For example, `my_theme:main` resolves to `src/components/navigation/main/main.twig`.
- An Emulsify Core-compatible `bem()` that builds the base class or `block__element`, appends `--modifier` classes and caller-supplied extras, and returns attributes that can be passed as the `class` value to `add_attributes()`. Core normalizes and deduplicates the resulting class tokens. [Core's BEM helper](https://github.com/emulsify-ds/emulsify-core/blob/v4.5.2/src/extensions/twig/functions/bem.js)
- An Emulsify Core-compatible `add_attributes()` that merges class values and serializes validated attribute names with escaped values. Core omits `null` attributes and empty class lists. For other attributes, `''` and `[]` serialize as empty quoted values. Return the resulting attribute markup as safe HTML so Twig does not escape it a second time. [Core's attribute helper](https://github.com/emulsify-ds/emulsify-core/blob/v4.5.2/src/extensions/twig/functions/add-attributes.js) · [Attribute serialization](https://github.com/emulsify-ds/emulsify-core/blob/v4.5.2/src/extensions/shared/attributes.js)
- The kit's behavior shim in the head before any built component or layout scripts. [Loading component behaviors](#load-component-behaviors-outside-drupal)

### Load component behaviors outside Drupal

Interactive components register through `Drupal.behaviors` and `once()`. In WordPress and standalone Twig projects, load the kit's `src/util/behaviors.js` script before loading the component scripts.

#### WordPress

Enqueue the shim in the head from the child theme's `functions.php`. The explicit component root puts compiled component scripts in `dist/js/` and styles in `dist/css/`.

```php
add_action( 'wp_enqueue_scripts', static function (): void {
  wp_enqueue_script(
    'emulsify-ui-kit-behaviors',
    get_stylesheet_directory_uri() . '/src/util/behaviors.js',
    array(),
    null,
    array( 'in_footer' => false )
  );
}, 5 );
```

[Register the WordPress asset directories](docs/javascript.md#wordpress-asset-directories) in the same file so the parent discovers those files and the shared Base and Layout libraries.

With the Emulsify WordPress 2.0.0 parent and Timber 2.x, add this filter so Timber reads the helpers' Twig options. This preserves Twig autoescaping and lets the helpers emit their already escaped attribute markup. [Parent theme's Twig registration](https://github.com/emulsify-ds/emulsify-wordpress/blob/2.0.0/includes/Runtime/Twig.php)

```php
add_filter( 'timber/twig/functions', static function ( array $functions ): array {
  foreach ( array( 'bem', 'add_attributes' ) as $name ) {
    foreach ( array( 'needs_context', 'is_safe' ) as $option ) {
      if ( isset( $functions[ $name ][ $option ] ) ) {
        $functions[ $name ]['options'][ $option ] ??= $functions[ $name ][ $option ];
      }
    }
  }

  return $functions;
}, 20 );
```

#### On a standalone page

Serve the shim and place its script tag in the head before any component script tags. Use the URL where your project serves the file.

```html
<script src="/src/util/behaviors.js"></script>
```

### Deploy to Netlify

This will make your own copy of the repo and push the code to Netlify, where you can review the UI kit.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/emulsify-ds/emulsify-ui-kit)

## Connecting components with Figma

First, get your own copy of the [Emulsify UI kit](https://www.figma.com/community/file/1141071510618977331) from the Figma community.

The kit's Design Tokens Community Group (DTCG) files are the source of truth. Color lives in `src/colorways/`. Foundation tokens and the skin token contract live in `src/tokens/`. Each skin supplies its own values under `src/skins/<skin>/tokens/`. After 2.0, Figma and Tokens Studio will be updated from those files.

### Choose colors for a section

Unwrapped content uses System colors and follows the device scheme. Render [Container](docs/styling.md#container-colorways) with `container__colorway: 'sea-salt'` and `container__colorway__variation: 'dark'` to select that pair. Set `container__show_background: true` to paint the surface. Sections such as Banner forward the same options with their own prefix. Omit both colorway props to inherit.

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

Add `src/tokens/brand.tokens.json` for project color and foundation overrides. Put skin token changes in your skin's `tokens/` directory. Run `npm run tokens:build` to regenerate the Base token files, skin token modules, and colorway metadata, then run `npm run tokens:check` before rebuilding your stylesheets. [Token tiers and overlay format](docs/styling.md#token-tiers)

### Preview colorways in Storybook

Base installs **Guides → Colorway Builder** and **Guides → Skin Settings**. The kit requires Emulsify Core 5.0 or later. Add Skin, Container Colorway and Container Colorway Variation in `config/emulsify-core/storybook/preview.js`. Storybook reads the colorway labels, order and default from the generated tokens. With no installed names, the toolbar offers System.

For live draft choices, copy the kit’s [colorway-toolbar directory](config/emulsify-core/storybook/colorway-toolbar) into `config/emulsify-core/storybook/` alongside `main.js`. Keep its two files together. In `main.js`, import `fileURLToPath` from `node:url` and append `fileURLToPath(new URL('./colorway-toolbar/', import.meta.url))` to the existing `addons` array. The kit already includes this addon. Set `colorwayToolbar: true` in `preview.js` when using it. Without the addon, omit that option to keep Storybook’s built-in installed choices.

```js
import { createStorybookTheming } from '../../../src/util/storybook-theming.js';
import * as skins from 'virtual:emulsify-skins';
import { createElement } from 'react';

const theming = createStorybookTheming({ skins, colorwayToolbar: true });
export const { globalTypes, initialGlobals, loaders } = theming;
export const decorators = [
  ...theming.decorators,
  (Story, { parameters, viewMode }) =>
    viewMode === 'story' && !parameters.hasPageMain
      ? createElement('main', null, Story())
      : Story(),
];
```

The last decorator gives a standalone Canvas story a main landmark. Set `parameters.hasPageMain` to `true` on stories that render their own `<main>`. If your project already supplies this landmark, keep just one wrapper. Docs pages manage their own landmarks.

For interactive stories, run `npm install -D -E @drupal/once@1.0.1` in the project. A Storybook iframe runs outside Drupal. Reserve its behavior registry before a direct story import and let Core attach the behaviors. Add these lines to the same preview file if your project does not already provide them.

```js
import once from '../../../node_modules/@drupal/once/src/once.js';
import '../../../src/util/copy-usage.js';

window.Drupal ??= {};
window.Drupal.behaviors ??= {};
window.once = once;
```

To enable component Docs with the pinned Core draft, run `npm install -D -E storybook@11.1.0 @storybook/addon-docs@11.1.0`. Add `'@storybook/addon-docs'` to `configOverrides.addons` in `config/emulsify-core/storybook/main.js`. Keep the starter’s default export and any other addons. Match any Storybook packages your project declares to Core’s exact patch. [Upgrade an existing Storybook](docs/migration-2.0.md#storybook)

When auditing the Embed story in a starter, [serve its sample frames](docs/2.0/160/README.md#make-the-embed-story-testable) alongside Core’s asset directories. For direct iframe previews in the Drupal starter, add `<link rel="icon" href="./favicon.svg">` to `config/emulsify-core/storybook/preview-head.html` to use the bundled icon.

Merge these annotations with any globals and decorators you already export. In **Guides → Colorway Builder**, name a new colorway and choose five seeds. Check both variations, then choose **Apply to Storybook** to try the snapshot in this tab. **Remove Preview** restores the installed choices. Choose **Download**, save `<name>.tokens.json` in `src/colorways/`, run `npm run tokens:build` and restart Storybook. Edit installed mappings in their own files.

Open **Guides → Skin Settings** and choose a skin. Try **Serif**, **Rounded** or your own edits in the specimen. Choose **Apply to Storybook** to preview that snapshot in Canvas and Docs across every colorway in this tab. Switch skins in the toolbar to compare them. **Clear preview** removes only the selected skin's override and keeps the draft. [Colorway Builder](docs/styling.md#colorway-builder) · [Skin Settings](docs/styling.md#skin-settings)

### Start with structure only

[Create a skin](docs/agents/create-a-skin.md) · [Create a colorway](docs/agents/create-a-colorway.md) · [Component map](docs/agents/component-map.md)

For a fresh project, pass `--skin none --colorways none` at install. For an existing install, `emulsify skin use none` turns off the skin while retaining installed packages. To switch from Air to Classic, run `emulsify skin add classic` and `emulsify skin use classic`. Restart the dev build and Storybook. Preview **Structure only** in Storybook's Skin toolbar.

[Rebuild the installed tokens](#rebuild-tokens-in-an-installed-theme), then run `npm run build`. With all 52 components, the [measured Drupal install](docs/2.0/159/README.md) built 242,475 bytes of CSS (49,396 gzipped) and 168,966 bytes of JavaScript (59,916 gzipped) across the whole kit. A page loads its components and the shared entries. System colors, focus, layout, scrolling and native fallbacks work without a skin. The build includes no webfonts, textures or skin effects.

Start with one page. Check its reading order, keyboard focus and narrow layout, then add a skin and set type and color roles before styling individual components. Install colorways separately if you want a named palette.

Edit a component’s look in its own `skins/<skin>/` directory. For example, Air styles Accordion in `src/components/accordion/skins/air/_accordion-skin.scss`. Leave `src/components/accordion/_accordion-skin.scss` as the slot. Skin token sources and shared skin helpers stay in `src/skins/<skin>/`. [Upgrade an earlier install](docs/migration-2.0.md#move-skin-modules-beside-their-slots)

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

Run `npm run skin:use none` to compile structure only and keep the installed skin packages available. Run `npm run skin:use classic` if Classic is installed. Restart the dev build and Storybook after changing the configured skin. Use `npm run skin:clear -- cta teaser` to leave selected components unstyled in the active skin. [Skin commands and authoring](docs/styling.md#skins)

### Use a licensed secondary font

Source Serif 4 is the default secondary font. Air uses it for Pull Quote and Classic also uses it for the [body type roles](docs/styling.md#type-roles). To use a font licensed for your site, serve its files from your theme, declare the available weights with `@font-face`, and set `--ff-secondary` after the Base stylesheet. This example uses a variable font that covers weights 500 and 700.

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

To change the generated default, set `font-family.secondary` in your skin's `tokens/` directory and run `npm run tokens:build`. Keep your licensed font files and `@font-face` rules in your theme. [Skin token overrides](docs/styling.md#skin-tokens)

## Creating a component

Use the [component contract and checklist](docs/component-contract.md#refining-a-component) to scaffold, build, and test a component. When a Figma frame is available, [link it from the story](#connecting-a-components-story-to-the-corresponding-figma-frame).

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

Use the 2.0 token tables to look up current names and map 1.x tokens. Browse the Base stories in Storybook to preview token values and copy their CSS custom properties. [Token tables](docs/migration-2.0.md#tokens) · [Base color stories](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/story/base-colors--cast-iron)

### Connecting a component's story to the corresponding Figma frame

1. In Figma, select the frame to share and activate the Share button (in the upper right hand corner).
2. In the share modal make sure that "Link to selected frame" is checked and activate "Copy link".
3. Open `config/configma.json` and confirm the following:
4. Using this example: `https://www.figma.com/file/[FIGMA_FILE_ID]/[FIGMA_FILE_NAME]?node-id=[NODE_ID]`
5. Confirm that `url` has the correct `FIGMA_FILE_ID` and `FIGMA_FILE_NAME`.
6. Add your component name to the file as a key with the `NODE_ID` being the value.
7. Import `configma.json` into your story.
8. In the parameters of your story, include `figma.$KEY` as shown below.

```js
Spacing.parameters = {
  design: {
    type: 'figma',
    url: figma.url + figma.spacing,
  },
};
```

## Contributing to this UI Kit

Use the [repository setup and commands](AGENTS.md#setup-and-commands) to install the locked dependencies and run the checks. See the [component contract](docs/component-contract.md) for the checks that apply before opening a component pull request.

### Releases

The Release workflow runs when changes are pushed or merged into `main`.
Conventional commits determine the next version: `fix:` creates a patch,
`feat:` creates a minor release, and `feat!:` or a `BREAKING CHANGE:` footer
creates a major release. Other commit types do not create a release by themselves.
For squash merges, use a conventional commit as the pull request title and keep
any breaking change footer in the squash commit message.

The `release-2.x` rollout intentionally creates `2.0.0`, regardless of its merge
commit title. Its one-time release plugin requests a major release while the last
tag is below 2.0.0 and verifies that the result is exactly `2.0.0`. Once that tag
exists, subsequent releases follow conventional commits normally. The bootstrap
plugin can then be removed from `release.config.cjs`.

Before tagging, `@semantic-release/exec` runs `npm version` without creating a
Git tag. The version script rebuilds both component indexes, even when the
branch already has the calculated version. `@semantic-release/git` commits
changes to `package.json`, `package-lock.json` and both indexes on `main` as
`chore(release): VERSION [skip ci]`. The kit publishes only on GitHub.

Configure a repository Actions secret named `RELEASE_TOKEN` with repository
contents, issues, and pull requests write access and permission to bypass `main`'s
required pull request review. The existing branch protection exempts
administrators, so a token owned
by an administrator can push the version commit. The workflow uses this token
for checkout, the version commit, tags, and the GitHub release; it falls back to
`GITHUB_TOKEN` for repositories whose rules already permit the workflow token.

## License

Emulsify UI Kit is free software. You can redistribute it and change it under the terms of the GNU General Public License, version 2 or, at your option, any later version. [GPL-2.0-or-later](LICENSE)

The kit distributes unmodified variable WOFF2 files under the SIL Open Font License 1.1. Air uses GitHub’s [Mona Sans](assets/fonts/mona-sans/OFL.txt). Classic uses [Inter](assets/fonts/inter/OFL.txt) and both skins use [Source Serif 4](assets/fonts/source-serif-4/OFL.txt) from Google Fonts via Fontsource. See the [font inventory and update instructions](assets/fonts/README.md) for versions, checksums and reserved names.

WaveformPlayer is distributed under the MIT License. Audio Player's built stylesheet includes its copyright and license notice. [WaveformPlayer license](https://github.com/WaveformPlayer/waveform-player/blob/main/LICENSE)

### Contributors

<table>
<tr>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/amazingrando>
            <img src=https://avatars.githubusercontent.com/u/409903?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Randy Oest/>
            <br />
            <sub style="font-size:14px"><b>Randy Oest</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/ModulesUnraveled>
            <img src=https://avatars.githubusercontent.com/u/1663810?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Brian Lewis/>
            <br />
            <sub style="font-size:14px"><b>Brian Lewis</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/mariannuar>
            <img src=https://avatars.githubusercontent.com/u/48533432?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Mariana Núñez/>
            <br />
            <sub style="font-size:14px"><b>Mariana Núñez</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/brendan-wu-4K>
            <img src=https://avatars.githubusercontent.com/u/87146740?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=brendan-wu-4K/>
            <br />
            <sub style="font-size:14px"><b>brendan-wu-4K</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/mndonx>
            <img src=https://avatars.githubusercontent.com/u/2343957?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Amanda Luker/>
            <br />
            <sub style="font-size:14px"><b>Amanda Luker</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/ryanhagerty>
            <img src=https://avatars.githubusercontent.com/u/8405274?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Ryan Hagerty/>
            <br />
            <sub style="font-size:14px"><b>Ryan Hagerty</b></sub>
        </a>
    </td>
</tr>
</table>
