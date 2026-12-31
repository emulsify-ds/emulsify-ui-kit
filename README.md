[![Emulsify Design System](https://user-images.githubusercontent.com/409903/170579210-327abcdd-2c98-4922-87bb-36446a4cc013.svg)](https://www.emulsify.info/)

# Emulsify UI Kit 2.0

Build Drupal themes with Single Directory Components, a shared token system, and Storybook. The same Twig templates work in WordPress with Timber. Standalone Twig support is experimental in 2.0. The kit includes layout primitives, light and dark colorways, and accessible components for content, navigation, and forms.

Air is the default skin, with Mona Sans and glass surfaces. Choose Classic for the original Inter design, or use Structure only as the foundation for your own skin. [Skin selection and authoring](docs/styling.md#skins)

- [Storybook](https://emulsify-ds.github.io/emulsify-ui-kit/)
- [Figma Community kit for 1.x](https://www.figma.com/community/file/1141071510618977331)
- [Contributor setup](AGENTS.md)
- [Component contract](docs/component-contract.md)
- [Design decisions](docs/design-decisions.md)
- [Migrating from 1.x](docs/migration-2.0.md)
- [Component npm package guide](docs/component-npm-packages.md)

## Requirements

- Node.js 26.13.0 or later. The repository selects Node 26 LTS in `.nvmrc`.
- Emulsify Core 5.0 or later at release. For prerelease builds, use the [pinned Core candidate](#use-the-emulsify-cli) and Storybook 11.1.2.
- For Drupal, use Drupal 11.3 or later in the 11.x series, or Drupal 12, with Emulsify 7.3 and Emulsify Tools 2.2. [Deploy the Drupal build](docs/migration-2.0.md#deploy-the-drupal-build)
- Browsers that support Baseline Widely available features. [Browser support policy](AGENTS.md#browser-support)
- Emulsify CLI 2.6.0 or later at release to install this system and rewrite component IDs. For prerelease builds, [build the pinned CLI](AGENTS.md#setup-and-commands).

Until Core 5 ships, the kit’s project-level `.npmrc` allows direct Git dependencies so npm 12 can install the locked Core revision. For browser checks, install Chrome and set `PUPPETEER_EXECUTABLE_PATH` to its executable. With npm 12, each project controls which dependency install scripts can run. If you rely on Puppeteer to download Chrome, approve its installer in the project running the tests. [Core runtime setup](https://github.com/emulsify-ds/emulsify-core/blob/4a205b18a3ec8c66c7b4ed58ea0457908f0e7413/docs/migration-5x.md#upgrade-the-runtime)

## Get started

### Use the Emulsify CLI

The examples below target the 2.0 release. Until R2 and R3, the kit pins [Core `4a205b1`](https://github.com/emulsify-ds/emulsify-core/commit/4a205b18a3ec8c66c7b4ed58ea0457908f0e7413) from `codex/release-5.0.0` and CI builds [CLI `ddbb317`](https://github.com/emulsify-ds/emulsify-cli/commit/ddbb317b66d418dba5e25f40b8127c53babf17ef). For a prerelease install, [build the same CLI locally](AGENTS.md#setup-and-commands), skip the global install and use the kit branch as the checkout.

To install the same Core revision, export `KIT` to the absolute path of the kit checkout. In the starter, replace the Core install command below with these commands. The `--allow-git=root` flag lets npm 12 fetch this direct Git dependency for this install.

```sh
core=$(node -p "require(process.env.KIT + '/package-lock.json').packages['node_modules/@emulsify/core'].resolved")
npm install --allow-git=root "@emulsify/core@$core"
```

After the last npm install, check `package.json` and the root entry and Core `resolved` URL in `package-lock.json` against `$core`. npm 11 can turn the HTTPS URL into a GitHub shorthand or an SSH URL. Restore the full `git+https` URL with the pinned commit in those fields if needed, then run `npm ci --allow-git=root` and check that the lock stays unchanged.

Choose the design, tools and guides when running `emulsify system install`. Base and Layout require no components. Choose components individually or use `--all` for the whole kit. CTA adds Icon. Tabs adds Heading, CTA and Icon. Installing a parent such as Forms also copies its nested components. Choose Storybook extras separately.

| Install flags | Result |
| --- | --- |
| First install with no flags below | Air, all four colorways and no optional tools or guides |
| `--skin classic` | Classic with Inter and all four colorways |
| `--skin none --colorways none` | Structure only, using System colors with no bundled fonts or textures |
| `--colorways cast-iron` | Air with only Cast Iron |
| `--extras tools` | Icon Browser, Skin Builder and Colorway Builder |
| `--extras icon-browser` | Icon Browser alone |
| `--extras skin-builder,colorway-builder` | Both builders |
| `--extras guides` | All ten [Storybook guides](#choose-storybook-guides) |
| `--extras actions-guide,navigation-guide` | Two Patterns pages and their live examples |
| `--extras all` | All three tools and all ten guides |
| `--extras none` | No tools or guides, even on reinstall |

Use `--colorways cast-iron,sea-salt` for a subset, `--colorways all` for every colorway, or `--colorways none` for System colors. Run the token build after installation and after changing colorways. It regenerates the CSS tokens, schema choices and Twig defaults from the installed files.

#### Choose Storybook tools

The kit’s own Storybook shows all three tools under **Guides**. In an installed project, run `emulsify extra list` to see your choices. Add one tool with `emulsify extra add icon-browser`, both builders with `emulsify extra add colorway-builder skin-builder` or all three with `emulsify extra add tools`. Restart Storybook after a change.

The CLI installs missing component dependencies and remembers the selection in `emulsify.lock.json`. Run `emulsify extra remove icon-browser` to remove one tool or `emulsify extra remove tools` to remove all three. Components stay installed. Shared files stay while another tool needs them.

#### Choose Storybook guides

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

[Enable Storybook and build](#3-enable-storybook-and-build), then restart Storybook. Docs discovers the pages under `src/storybook/guides/`. The live examples need the behavior setup, including the attachment decorator outside Drupal. In Actions, press **Save draft** and check that the button shows its busy state.

Remove a guide with `emulsify extra remove navigation-guide`. Other guides keep their shared files. Welcome, Examples and the kit’s own project documentation stay in the public Storybook.

### Start from today's starters

Use these steps with the current [Drupal, WordPress and standalone starters](docs/2.0/integration-checks.md#published-starters-and-upgrades). They still target Node 24 and Core 4. The next starter releases will take care of this setup. For an existing theme, [upgrade in order](docs/migration-2.0.md#upgrade-in-order) before installing over edited files.

#### 1. Create one project

Select Node 26.13.0 or later. For the release, run `npm install -g @emulsify/cli@2.6.0`. For a candidate build use the [pinned CLI and Core](#use-the-emulsify-cli) instead. Run **one** pair of commands in the destination directory.

| Project | Initialize | Enter the new directory |
| --- | --- | --- |
| Drupal, under `themes/custom/` | `emulsify init "Emulsify Drupal Starter" . --platform drupal --yes` | `cd emulsify_drupal_starter` |
| WordPress, under `wp-content/themes/` | `emulsify init "Emulsify WordPress Starter" . --platform wordpress --yes` | `cd emulsify-wordpress-starter` |
| Standalone Twig, experimental | `emulsify init "Emulsify Standalone Starter" . --platform none --yes` | `cd emulsify-standalone-starter` |

#### 2. Install the kit and replace the build tools

Set `node-version` to 26 wherever CI selects Node, including `.github/workflows/contributors.yml` and `semantic-release.yml` in Drupal and standalone. For the release, run the commands below in the project root. To test before publication, replace `2.0.0` with `release-2.x` and substitute the pinned Core command above for the Core install.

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

#### 3. Enable Storybook and build

In `config/emulsify-core/storybook/`, add the [theming and behavior snippets](#preview-colorways-in-storybook) to `preview.js`. WordPress and standalone also need the [attachment decorator](#attach-preview-behaviors-outside-drupal). For the installed choices, use `createStorybookTheming({ skins })`. To apply drafts, copy the toolbar directory and enable the addon as described below. The static build can succeed without Docs or a working keyboard preview, so check both.

Register Docs in `main.js`. With the toolbar installed, replace the empty `configOverrides` declaration with this block. Keep `export default configOverrides`. For installed choices alone keep the import and use `addons: ['@storybook/addon-docs']`.

```js
import { fileURLToPath } from 'node:url';

const configOverrides = {
  addons: [
    '@storybook/addon-docs',
    fileURLToPath(new URL('./colorway-toolbar/', import.meta.url)),
  ],
};
```

Copy [Embed’s two HTML files](src/storybook/static/embed) into `config/emulsify-core/storybook/embed/`. Add this function to `main.js` in Drupal and WordPress. In standalone, **replace** the existing `extendConfig` function. Its filter drops the asset directories, so Teaser and Hero images and Embed video fail to load.

```js
export function extendConfig(config) {
  return {
    ...config,
    staticDirs: [
      ...(config.staticDirs ?? []),
      { from: fileURLToPath(new URL('./embed/', import.meta.url)), to: '/embed' },
    ],
  };
}
```

Add `<link rel="icon" href="./favicon.svg">` to `preview-head.html` in the same directory. This prevents a missing favicon request on direct iframe visits. For accessibility scans, [load axe inside both frames](docs/2.0/160/README.md#make-the-embed-story-testable).

```sh
npm run tokens:build
npm run tokens:check
npm run build
npm run storybook-build
```

Run `npm run storybook` and try Accordion in Canvas and Docs. Keep `project.emulsify.json`, `emulsify.lock.json` and `package-lock.json` together. The CLI uses its lock to preserve edits and restore missing files on a [reinstall](docs/migration-2.0.md#reinstall-the-kit).

#### 4. Wire the project to its platform

**Drupal.** Enable Emulsify Tools 2.2 with Emulsify 7.3. Keep `project.platform` set to `drupal` and `project.singleDirectoryComponents` set to `true` in `project.emulsify.json`. In `emulsify_drupal_starter.info.yml` replace the missing logo path, add the built Twig paths and keep the existing `emulsify_drupal_starter/global` attachment.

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

Deploy the theme with `components/`, `dist/base/`, `dist/layout/`, `dist/assets/`, `assets/` and `platform/`. Keep the built paths and the icons. Exclude `src/`, `dist/storybook/` and [sample media](docs/migration-2.0.md#deploy-the-drupal-build). Rebuild caches and try a real page with aggregation on and off.

**WordPress.** Install the [Emulsify WordPress 2.0.0 parent](https://github.com/emulsify-ds/emulsify-wordpress) with Timber 2.x and activate the child. In the child’s `functions.php` register the two nested component roots so short IDs resolve. Add the [behavior shim, asset directories and Timber options](#wordpress) below to the same file. Keep the Twig sources and assets, and load the built entries as modules.


```php
add_filter('emulsify_theme_project_component_roots', static function (array $roots): array {
    $roots[] = get_stylesheet_directory() . '/src/components/navigation';
    $roots[] = get_stylesheet_directory() . '/src/components/forms';
    return $roots;
});
```

**Standalone Twig.** Supply the [Twig loader and helpers](#standalone-twig) and load [the shim and module scripts](#on-a-standalone-page) in order. Ordinary deferred entries for Container and Form Input can overwrite each other's bindings and prevent the controls from responding.

**Check your page.** Load a section with a heading, a link, an image and an Accordion. Check the network requests for missing files. Tab to a trigger and press Enter, then Space. Follow a link to an item, check visible focus, and reload without JavaScript to confirm the answers are readable. Repeat at 320px.

### Use installed components

The installer rewrites a source ID such as `'emulsify-ui-kit:cta'` to the project's machine name, such as `'my_theme:cta'`. Use the installed ID in your own templates.

```twig
{{ include('my_theme:cta', {
  cta__text: 'View events',
  cta__url: '/events',
}, with_context: false) }}
```

In an installed theme, use `src/components/components.summary.json` to choose a component or layout. Then read its entry in `src/components/components.json` for props, slots, styling, and docs. For example, run `jq '.components[] | select(.name == "teaser")' src/components/components.json`. Both indexes list the full kit. Check the theme's source to see which entries are installed. [Published summary](https://emulsify-ds.github.io/emulsify-ui-kit/components.summary.json) · [Full component index](https://emulsify-ds.github.io/emulsify-ui-kit/components.json)

In Storybook, browse Components and its Forms and Navigation subgroups, or find Container, Grid, and Placeholder under Layout. [Getting Started](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-getting-started--docs)

Start with **Guides → Patterns** to choose components for a task. Each page compares the options, shows them working together and ends with checks and CMS notes.

[Actions](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-actions--docs) · [Disclosures](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-disclosures--docs) · [Empty States](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-empty-states--docs) · [Forms](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-forms--docs) · [Listing Pages](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-listing-pages--docs) · [Loading and Progress](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-loading-and-progress--docs) · [Navigation](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-navigation--docs) · [Notifications](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/guides-patterns-notifications--docs)

Emulsify CLI installs the npm packages a component declares. Audio Player uses `@arraypress/waveform-player` for its waveform and keeps native audio controls available without JavaScript. [Component npm package guide](docs/component-npm-packages.md)

### Standalone Twig

Standalone Twig support is experimental in 2.0. Initialize the project with `emulsify init` and `--platform none`, then run the same system install command from the new project's directory. A reference loader is planned for 2.1. For 2.0, your project supplies the following.

- Twig 3 and a loader with the `components`, `layout`, `base`, and `assets` namespaces pointing to `src/components`, `src/layout`, `src/base`, and `assets`, respectively.
- Resolution of `<machine-name>:<name>` to `<name>.twig` beside `<name>.component.yml`, including nested component directories. For example, `my_theme:main` resolves to `src/components/navigation/main/main.twig`.
- An Emulsify Core-compatible `bem()` that builds the base class or `block__element`, appends `--modifier` classes and caller-supplied extras, and returns attributes that can be passed as the `class` value to `add_attributes()`. Core normalizes and deduplicates the resulting class tokens. [Core's BEM helper](https://github.com/emulsify-ds/emulsify-core/blob/4a205b18a3ec8c66c7b4ed58ea0457908f0e7413/src/extensions/twig/functions/bem.js)
- An Emulsify Core-compatible `add_attributes()` that merges class values and serializes validated attribute names with escaped values. Core omits `null` attributes and empty class lists. For other attributes, `''` and `[]` serialize as empty quoted values. Return the resulting attribute markup as safe HTML so Twig does not escape it a second time. [Core's attribute helper](https://github.com/emulsify-ds/emulsify-core/blob/4a205b18a3ec8c66c7b4ed58ea0457908f0e7413/src/extensions/twig/functions/add-attributes.js) · [Attribute serialization](https://github.com/emulsify-ds/emulsify-core/blob/4a205b18a3ec8c66c7b4ed58ea0457908f0e7413/src/extensions/shared/attributes.js)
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

In the same file, [register the asset directories](docs/javascript.md#wordpress-asset-directories) so the parent discovers both pairs of directories. Keep `dist/storybook/` out of the search.

```php
add_filter(
  'emulsify_theme_asset_directories',
  static function ( array $directories, string $directory ): array {
    $paths = match ( $directory ) {
      'dist/global' => array( '/dist/base', '/dist/layout' ),
      'dist/components' => array( '/dist/css', '/dist/js' ),
      default => array(),
    };

    foreach ( $paths as $path ) {
      $directories[] = array(
        'path' => get_stylesheet_directory() . $path,
        'uri' => get_stylesheet_directory_uri() . $path,
        'source' => 'child',
        'priority' => 0,
      );
    }

    return $directories;
  },
  10,
  2
);
```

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

Load the shim first as a regular script in the head. Load the generated scripts as modules so their local names stay separate. This example loads Container, Forms and Form Input. Use the URLs from your build and include only the components on the page.

```html
<script src="/src/util/behaviors.js"></script>
<script type="module" src="/dist/layout/container/container.js"></script>
<script type="module" src="/dist/js/forms/forms.js"></script>
<script type="module" src="/dist/js/forms/form-input/form-input.js"></script>
```

### Publish your own copy on GitHub Pages

Fork this repository. In your fork, go to **Settings → Pages** and choose **GitHub Actions** as the source. Open the **Actions** tab and enable workflows. Select **Deploy Emulsify site to Pages** and run it on the default branch.

## Connecting components with Figma

The [Figma Community file is the 1.x kit](https://www.figma.com/community/file/1141071510618977331). Use it for older projects until the design files are synced.

For 2.0, use the Design Tokens Community Group (DTCG) sources in this repository. Colorways live in `src/colorways/`, foundation tokens and the skin contract in `src/tokens/`, and each skin’s values in `src/skins/<skin>/tokens/`. The [builder exports](docs/styling.md#colorway-builder) provide a starting point for importing values. Updating the shared Figma file and checking the Tokens Studio mappings, light and dark modes and component frames against these sources remain separate work.

## Theme the project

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

The toolbar works with or without the [optional Storybook tools](#choose-storybook-tools). Add Skin, Container Colorway and Container Colorway Variation in `config/emulsify-core/storybook/preview.js`. Storybook reads the colorway labels, order and default from the generated tokens. With no installed names, the toolbar offers System.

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

The last decorator gives a standalone Canvas story a main landmark. Set `parameters.hasPageMain` to `true` on stories that render their own `<main>`. If your project supplies this landmark, keep just one wrapper. Docs pages manage their own landmarks.

For interactive stories, run `npm install -D -E @drupal/once@1.0.1` in the project. A Storybook iframe runs outside Drupal. Reserve its behavior registry before a direct story import. Core attaches the behaviors automatically for Drupal. Add these lines to the same preview file if your project does not already provide them.

```js
import once from '../../../node_modules/@drupal/once/src/once.js';
import '../../../src/util/copy-usage.js';

window.Drupal ??= {};
window.Drupal.behaviors ??= {};
window.once = once;
```

#### Attach preview behaviors outside Drupal

For **WordPress and standalone only**, add this after the two snippets in `preview.js`. Core skips Drupal attachment on these platforms. The kit’s shim supplies the registry and attachment methods. Storybook’s effect runs after rendering, including when Controls replace the markup.

```js
import { useEffect } from 'storybook/preview-api';
import '../../../src/util/behaviors.js';

decorators.push((Story, { args }) => {
  useEffect(() => {
    window.Drupal.attachBehaviors();
  }, [args]);
  return Story();
});
```

Open Accordion directly, change its heading in Controls, switch stories and return. Enter and Space should work each time and on its Docs page. This preview setup is separate from [loading scripts on the site](#load-component-behaviors-outside-drupal).

#### Enable Docs and preview changes

To enable component Docs with the pinned Core draft, run `npm install -D -E storybook@11.1.2 @storybook/addon-docs@11.1.2`. Add `'@storybook/addon-docs'` to `configOverrides.addons` in `config/emulsify-core/storybook/main.js`. Keep the starter’s default export and any other addons. Match any Storybook packages your project declares to Core’s exact patch. [Upgrade an existing Storybook](docs/migration-2.0.md#storybook)

Keep Core’s static directories when adding the [starter’s Embed frames and favicon](#3-enable-storybook-and-build).

Merge these annotations with any globals and decorators you already export. To try both builders, run `emulsify extra add colorway-builder skin-builder` in the project root and restart Storybook.

In **Guides → Colorway Builder**, name a new colorway and choose five seeds. Check both variations, then choose **Apply to Storybook** to try the snapshot in this tab. **Remove Preview** restores the installed choices. Choose **Download**, save `<name>.tokens.json` in `src/colorways/`, run `npm run tokens:build` and restart Storybook. Edit installed mappings in their own files.

Open **Guides → Skin Builder**, start from Air or Classic and name your new skin, for example Harbor. Try a different heading font, corner size and spacing in the live preview. Choose **Apply to Storybook** to try Harbor on other pages in this tab. Use the toolbar to compare skins and colorways. **Remove Preview** keeps your draft.

Choose **Download** and save `harbor.skin.json` beside `package.json`. With the [skin scripts](#start-with-structure-only) and the starting skin installed, run these two commands.

```sh
npm run skin:new -- --from harbor.skin.json
npm run skin:use -- harbor
```

The first command creates `src/skins/harbor/`, builds its tokens and checks the skin. The second selects it. Restart the development build and Storybook. [Colorway Builder](docs/styling.md#colorway-builder) · [Skin Builder](docs/styling.md#skin-builder)

### Start with structure only

[Create a skin](docs/agents/create-a-skin.md) · [Create a colorway](docs/agents/create-a-colorway.md) · [Component map](docs/agents/component-map.md)

For a fresh project, pass `--skin none --colorways none` at install. For an existing install, `emulsify skin use none` turns off the skin while retaining installed packages. To switch from Air to Classic, run `emulsify skin add classic` and `emulsify skin use classic`. Run `npm run tokens:build` after adding or removing a skin. Restart the dev build and Storybook. Preview **Structure only** in Storybook's Skin toolbar.

[Rebuild the installed tokens](#rebuild-tokens-in-an-installed-theme), then run `npm run build`. With all 53 components, the [candidate Drupal install](docs/2.0/integration-checks.md#published-starters-and-upgrades) built 244,804 bytes of CSS (50,193 gzipped) and 175,479 bytes of JavaScript (62,438 gzipped) across the whole kit. A page loads its components and the shared entries. System colors, focus, layout, scrolling and native fallbacks work without a skin. The build includes no webfonts, textures or skin effects.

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

Use a frame you have checked against the component. A design link can still point to a 1.x example.

1. In Figma, select the frame, choose **Share**, enable **Link to selected frame** and copy the link.
2. Check that `url` in `config/configma.json` points to the intended file and ends in `?node-id=`. Add a key for the frame with the encoded node ID from the link. Check existing links before changing a shared URL.
3. Import the mapping and set the story’s design parameter. [Spacing](src/base/spacing/spacing.stories.js) uses this pattern.

```js
import figma from '../../../config/configma.json' with { type: 'json' };

export const Spacing = {
  parameters: { design: { type: 'figma', url: figma.url + figma.spacing } },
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

### Third-party files and notices

Third-party files keep their own terms. To reuse an icon, find its filename in the [icon inventory](assets/icons/README.md). For example, `edit.svg` uses the Material Symbols notice, while `facebook.svg` needs the Font Awesome credit. The linked inventories give the source of each file. **Unverified** means the original source or permission to reuse the file still needs confirmation.

| Files | Source | License or status | Notice |
| --- | --- | --- | --- |
| 40 interface SVGs in `assets/icons/` and the [two password icons](src/components/forms/form-input/_password-reveal.twig) | Google [Material Symbols Outlined](assets/icons/README.md#interface-icons) | Apache-2.0 | [Material Symbols license](assets/icons/LICENSE-Material-Symbols.txt). The kit removes sizing attributes from the standalone SVGs. |
| `facebook.svg`, `instagram.svg`, `linkedin.svg` and `x.svg` in `assets/icons/` | [Font Awesome Free](assets/icons/README.md#brand-icons) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Credit Fonticons, Inc. and note the normalized SVG wrappers. Trademarks belong to their owners. |
| `outlined-400.woff2` and `outlined.codepoints` in `src/util/material-symbols/` | [Google’s Material Symbols catalogue](src/util/material-symbols/README.md) | Apache-2.0 | [Catalogue license](src/util/material-symbols/LICENSE) |
| Air’s two Mona Sans WOFF2 files | [GitHub, v2.0.27](assets/fonts/README.md#mona-sans) | OFL-1.1 | [Mona Sans Project Authors](assets/fonts/mona-sans/OFL.txt). Reserved name “Mona”. |
| Classic’s seven Inter WOFF2 files | [Google Fonts via Fontsource](assets/fonts/README.md#inter) | OFL-1.1 | [Inter Project Authors](assets/fonts/inter/OFL.txt) |
| Six Source Serif 4 WOFF2 files in both skins | [Google Fonts via Fontsource](assets/fonts/README.md#source-serif-4) | OFL-1.1 | [Adobe](assets/fonts/source-serif-4/OFL.txt). Reserved name “Source”. |
| Audio Player’s WaveformPlayer JS and CSS | [@arraypress/waveform-player 2.1.0](https://www.npmjs.com/package/@arraypress/waveform-player/v/2.1.0) | MIT | [ArrayPress Limited, 2025–2026](src/components/audio-player/_audio-player-structure.scss). The built stylesheet carries the notice. |
| Form Input’s combobox navigation JS | [@github/combobox-nav 3.0.2](https://www.npmjs.com/package/@github/combobox-nav/v/3.0.2) | MIT | [GitHub, 2018](src/components/forms/form-input/combobox-nav.LICENSE.txt) |
| React in Storybook’s [Welcome cover](src/storybook/welcome/welcome-cover.js) | [React](https://www.npmjs.com/package/react) | MIT | [Meta Platforms, Inc. and affiliates](https://github.com/react/react/blob/main/LICENSE) |
| Twig.js in the Storybook Welcome bundle | [Twig.js](https://www.npmjs.com/package/twig) | BSD-2-Clause | [John Roepke and the Twig.js contributors](https://github.com/twigjs/twig.js/blob/master/LICENSE) |
| [Base reset](src/base/utility/_normalize-reset.scss) | [normalize.css 8.0.1](https://github.com/necolas/normalize.css/tree/8.0.1) | MIT | [Nicolas Gallagher and Jonathan Neal](src/base/normalize.LICENSE.md) |
| [Base rem conversion helpers](src/base/utility/_rem-calc.scss) | Adapted from [Foundation for Sites](https://github.com/foundation/foundation-sites/blob/v6.9.0/scss/util/_unit.scss) | MIT | [ZURB, Inc., upstream notice](https://github.com/foundation/foundation-sites/blob/v6.9.0/LICENSE). The original revision is unrecorded. |
| [Color conversion matrices](src/util/color.js) | [sRGB to Oklab and back](https://bottosson.github.io/posts/oklab/#converting-from-linear-srgb-to-oklab) | Public domain or MIT | Björn Ottosson, January 2021 revision |
| Eight Gallery photos and their thumbnails in `assets/images/example/gallery/` | [NASA astronaut photographs and frame IDs](assets/images/example/gallery/README.md) | [Public domain](https://science.nasa.gov/earth/earth-observatory/human-spaceflight-factsheet/) | [Credit the Earth Science and Remote Sensing Unit, NASA Johnson Space Center](https://eol.jsc.nasa.gov/FAQ/). Resized, with a crop for Mount St. Helens. |
| `assets/video/flower.mp4`, `flower.webm` and `assets/images/example/flower-poster.jpg` | [MDN Interactive Examples](assets/video/README.md) | [CC0-1.0](https://github.com/mdn/interactive-examples/blob/main/LICENSE) | The poster comes from the first frame of the MP4. |
| `assets/audio/ball.mp3` and `ball.ogg` | The [original credit](https://github.com/emulsify-ds/emulsify-ui-kit/blob/aea667f190584cb72b7790d50c09acb4933d6016/src/components/components/audio-player/audio-player.yml#L1) names marini24 | Unverified | “CC 3.0” omits the license variant. [Ball 2](https://freesound.org/people/marini24/sounds/98715/) matches the author and duration, but the credit gives no recording ID. |
| `hero.jpg`, `watch-Image.png`, `watch-Image-1.png`, `watch-Image-2.png` and `celebrating-Image-1.png` through `celebrating-Image-4.png` in `assets/images/example/` | [Example images added in #90](https://github.com/emulsify-ds/emulsify-ui-kit/pull/90) | Unverified | Original sources and licenses unknown. |
| `assets/images/example/basic-camera-image.png` | [Example added in #123](https://github.com/emulsify-ds/emulsify-ui-kit/pull/123) | Unverified | Original source and license unknown. |
| `announcement-icon--dark.svg` and `announcement-icon--light.svg` in `assets/images/example/` | [Announcement artwork](https://github.com/emulsify-ds/emulsify-ui-kit/commit/df1ad0a1) | Unverified | Neither star has a creator or license credit. |
| `assets/textures/contour.webp` | [Grain texture added in #226](https://github.com/emulsify-ds/emulsify-ui-kit/pull/226) | Unverified | Original source and license unknown. |
| `assets/textures/waves.png` and the Container blueprint grid | [Emulsify website](https://github.com/emulsify-ds/emulsify-website/blob/3ced9852654373242a29007502b6b6d1745fce6c/public/images/wave.png) | Unverified | The [skin credits the website](src/layout/container/skins/air/_container-textures-skin.scss). No reuse terms found. |
| `4K-CI-style badge.svg` and `4k-logo-light-bkg.svg` in `assets/images/` | [Four Kitchens badge](https://github.com/emulsify-ds/emulsify-ui-kit/commit/77dbf735) and [logo](https://github.com/emulsify-ds/emulsify-ui-kit/commit/34d73484) | Unverified | No separate artwork license found. |
| `logo.png`, `logo.svg`, `logo-text.svg`, `logo-text-monochrome.svg`, `logo-text-white.svg` and `example/logo-text-black.svg` in `assets/images/` | [Emulsify branding](https://www.emulsify.info/) | Unverified | Emulsify is a Four Kitchens trademark. No separate artwork license found. |

The kit supplies its own [waveform demo](assets/audio/waveform-demo.mp3), [English captions](assets/video/flower.en.vtt), [dot grid](assets/textures/dot-grid.svg) and [Air refraction filters](assets/air/refraction.svg).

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
