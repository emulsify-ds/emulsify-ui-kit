# Emulsify UI Kit 1.x → 2.0 migration guide

## Upgrade in order

Work on a branch in a copy of the theme. Keep the original site available for comparison.

1. **Check [requirements](#requirements).** Save local edits and both tracked and untracked files. Select Node 26 in every build environment. If you have Core 4.6, run the [Storybook audit](#storybook) before changing dependencies.
2. **Install with the CLI.** Follow the [1.x upgrade](#upgrade-an-existing-1x-drupal-project) through installation and script setup. Move the old kit files aside first. If you already have `emulsify.lock.json`, follow [Reinstall the kit](#reinstall-the-kit) instead. Review every file the CLI kept.
3. **Reconnect shared styles.** Update [paths and namespaces](#paths-and-namespaces), then check [cascade layers](#cascade-layers) against the site's resets and parent styles. Decide which rules the kit should override.
4. **[Choose a skin](#choose-a-skin) and [scope colors](#move-color-selection-to-container).** Start with Classic to keep Inter, Air for the new design or Structure only for your own styles. Set the page colorway and background explicitly if you need the old page colors.
5. **Rebuild [tokens](#tokens).** Port custom colors and skin settings before replacing old variable names. Run `npm run tokens:build` and `npm run tokens:check`. Review [breakpoints](#breakpoints) and [layout](#layout) at narrow widths.
6. **Port [components and props](#components).** Start with a real page. Update IDs, slots, attributes and behavior hooks in its templates, then apply the same changes to the other callers. Use the [index below](#breaking-change-index) to find replacements.
7. **Update [Storybook](#storybook).** Match addons to Core, merge preview annotations and check saved story links. Repeat the audit, run `npm run build` and `npm run storybook-build`, then open the edited components in Canvas and Docs.
8. **Deploy a test page.** Follow [Deploy the Drupal build](#deploy-the-drupal-build), [WordPress setup](wordpress.md) or [Standalone Twig](#load-scripts-in-standalone-twig). Use the same directories and loader order as production.
9. **[Check the result](#check-the-result).** Repeat the build from a clean checkout before replacing the running theme.

## Breaking-change index

| What your theme uses | Where to make changes |
| --- | --- |
| Older Node, Core, CLI or Drupal versions | [Requirements](#requirements) · [1.x files without a lock](#upgrade-an-existing-1x-drupal-project) · [Reinstalls](#reinstall-the-kit) |
| Foundation imports, Twig namespaces, body scrolling or the old reset | [Base paths](#paths-and-namespaces) · [Cascade layers](#cascade-layers) · [Structure and skin partials](#structure-and-skin-partials) |
| Inter by default, global colors, inherited hooks or skin overrides | [Skin choice](#choose-a-skin) · [Module locations](#move-skin-modules-beside-their-slots) · [Color sources and settings](#migrate-color-sources-and-skin-settings) · [Container](#move-color-selection-to-container) · [Air surfaces](#review-air-surfaces-and-shared-options) · [Corners](#update-corner-overrides) |
| Old token scripts, variables and fonts | [Build](#tokens) · [Spacing](#spacing) · [Color roles](#color-roles) · [Surfaces and fields](#raised-surfaces-and-fields) · [Type](#typography-and-other-properties) · [Motion](#motion) · [Component tokens](#component-tokens) |
| Grid and section presets, wrappers or classes | [Breakpoints](#breakpoints) · [Widths](#width-and-alignment) · [Layout spacing](#spacing-1) · [Composition](#classes-and-composition) |
| Template paths, implicit variables, flags or unescaped markup | [Component IDs](#component-ids) · [Inputs](#template-inputs) · [Booleans](#boolean-props) · [Escaping](#escaping-markup-inputs) · [Media objects](#grouped-media-props) · [Translations](#translatable-labels) |
| Global attributes, DOM selectors or behavior names | [Attributes and classes](#twig-attributes-and-classes) · [JavaScript hooks](#javascript-hooks) · [Once keys](#behavior-names-and-once-keys) |
| Button, Link, Card, Text with Image or Call to Action | [CTA](#button-and-link--cta) · [Teaser](#card--teaser) · [Text with Media](#text-with-image--text-with-media) · [Callout](#call-to-action--callout) |
| Typography, lists, media or embeds | [Heading, Text, Pull Quote and Code](#heading-text-pull-quote-and-code) · [Icon and List](#icon-and-list) · [Image and Video](#image-and-video) · [Media Box](#media-box-1) · [Gallery and Slider](#gallery-and-slider) · [Embed](#embed) · [Audio Player](#audio-player) |
| Content sections, status or data displays | [Banner](#banner-1) · [Announcement](#announcement) · [Stats Group](#stats-group) · [Tags](#tags) · [Status](#status) · [Table](#table) · [Link Group](#link-group) |
| Panels, forms or saved fragments | [Accordion](#accordion) · [Tabs](#tabs) · [Offcanvas](#offcanvas) · [Search](#search) · [Forms](#forms) |
| Navigation and page headers | [Base](#base-navigation) · [Main](#main-navigation) · [Breadcrumbs](#breadcrumbs) · [Jump Menu](#jump-menu) · [Pager](#pager) · [Social](#social-navigation) · [Logo](#logo) · [Hero](#hero-1) · [Header](#header-1) · [Page Title](#page-title) |
| Story URLs, addons, helpers, loaders or package registry configuration | [Storybook](#storybook) · [Drupal assets](#deploy-the-drupal-build) · [Standalone scripts](#load-scripts-in-standalone-twig) · [Removed files and helpers](#removed) |

## Requirements

Use Node.js 26.13.0 or later for local builds, containers, CI and Storybook hosting. Use Emulsify Core 5.0.0 or later and Emulsify CLI 2.6.0 or later.

[Existing projects](existing-projects.md) covers the build and platform settings for Drupal, WordPress and standalone Twig. When upgrading in place, keep your existing project and use its name in the examples.

For Drupal, use Drupal 11.3 or later in the 11.x series, or Drupal 12, with Emulsify 7.3 and Emulsify Tools 2.2 or later. Use 2.3 for [Drupal Canvas](canvas.md). See [Deploy the Drupal build](#deploy-the-drupal-build) for the theme configuration.

For WordPress, use the [Emulsify WordPress 2.1.0 parent](https://github.com/emulsify-ds/emulsify-wordpress/releases/tag/2.1.0) with Timber 2.x. If you use the 2.0.0 parent, upgrade it before removing the two [component lookup and Twig helper workarounds](#component-ids).

The CLI rewrites component IDs to the project's machine name and installs `@arraypress/waveform-player` at `2.1.0` with Audio Player. If you copy source by hand, install `@arraypress/waveform-player@2.1.0` in your theme before building. [Component npm package guide](component-npm-packages.md)

To rebuild tokens in an installed theme, add `style-dictionary` as a development dependency. [Theme token setup](existing-projects.md#rebuild-tokens-in-an-installed-theme)

Emulsify UI Kit 2.0 is distributed under GPL-2.0-or-later. [License text](../LICENSE)

## Paths and namespaces

Move shared style imports from `src/foundation/` to `src/base/`. Use `@use '../../base' as *;` for the public Sass API and adjust the relative path to match the component's depth. The stylesheet entry is `src/base/base.scss`, which builds to `dist/base/base.css`.

Change Twig includes from `@foundation/...` to `@base/...`. Update the project structure implementation and CLI system directory to `base` when adapting an existing theme configuration.

Base leaves page sizing and scrolling to the browser. This removes `height`, `max-width`, `overflow`, `scroll-behavior`, and `scroll-snap-type` from `body`, and removes the `body[data-body-frozen]` rule. Update integrations that relied on these rules. Offcanvas contains wheel and touch scrolling at the dialog and backdrop.

## Cascade layers

Kit CSS now uses the `emulsify.*` cascade layers. Unlayered project CSS overrides normal kit declarations regardless of selector specificity. Layered important declarations outrank unlayered important declarations. Set `$layers: false` in `src/base/_config.scss` and rebuild to emit unlayered CSS.

Review platform and parent theme defaults now that they can take precedence over kit selectors. Place defaults that should yield to kit styles in `emulsify.platform`. Base sets the body font to the body token with system UI and sans-serif fallbacks. Remove integrations' Storybook-only body font overrides to see the same fallback stack as installed themes. [Layer order, compatibility switch, and platform CSS recipe](styling.md#cascade-layers)

In a WordPress child theme, [layer the global styles](styling.md#platform-defaults) generated from `theme.json`. Otherwise, the parent can change heading fonts and sizes and underline link buttons. Check that a core Button block still has its fill. The kit leaves `.wp-element-button` links to WordPress.

The Base stylesheet retains the scoped box sizing from Core's previous build. If a standalone Sass build picked up the old universal border-box reset, add that reset to your project CSS to keep it. Use the Base directory import for the public Sass mixins and functions and the Base stylesheet entry to emit CSS.

### Structure and skin partials

Component stylesheets load `_<name>-structure.scss` and a `_<name>-skin.scss` slot. Keep loading their Sass entries as before. Import `src/layout/layout.scss` if your theme previously targeted Container's, Grid's, or Placeholder's old partials directly. Move layout and interaction rules into structure and project design into [skin modules beside the slots](#move-skin-modules-beside-their-slots). Find the public hooks and their layers in each component's Styling API. [Splitting a component](styling.md#splitting-a-component)

Structure only provides a `0.5em` gap between CTA icons and labels (including Link Group), between Teaser detail labels and values, and above open Disclosure content. Check for duplicate margins in project CSS. Keep any `--cta-gap` overrides and set `--disclosure-padding-block-start` to adjust the space below a summary.

Logo's header and footer variants now honor `--logo-max-width` inherited from an ancestor. If you set it on a broad wrapper, check the Logo width in both variants and scope the value to the intended area.

Banner's `--container-texture-color`, Announcement's `--announcement-accent`, and Tags' `--tags-accent` now honor values inherited from an ancestor. Check the tint and contrast where your theme sets these on a broad wrapper. A custom color supplied in an individual tag's data still takes precedence.

Audio Player's `--audio-player-control-color`, `--audio-player-progress-color`, and `--audio-player-waveform-color` and Slider's `--slider-gap` now also honor inherited values. Scope existing overrides to the players and sliders they should affect.

An inherited `--offcanvas-modal-width` now overrides the width preset selected with `offcanvas__width`. Scope shared width overrides to the modals that should use them.

## Colorways and skins

### Choose a skin

For a custom design, [create a skin](agents/create-a-skin.md) and [create a colorway](agents/create-a-colorway.md). Use the [component map](agents/component-map.md) for the kit revision you installed.

Air is the default skin for builds and Storybook. It uses Mona Sans, glass surfaces, and violet and gold accents from the colorway roles. To keep the 1.x design with Inter, install with `--skin classic`. After a default install, run `emulsify skin add classic` followed by `emulsify skin use classic`. Run `npm run tokens:build` after adding or removing skins. Restart the development build and Storybook. In layered builds, pick **Classic** in the **Skin** toolbar to compare installed skins. With [unlayered CSS](styling.md#cascade-layers), rebuild Storybook for each skin.

The CLI records `system.skin` in `project.emulsify.json`. Use `emulsify skin list` to see available and installed skins, `emulsify skin use none` to disable the design, and `emulsify skin remove classic` to remove an inactive, unmodified Classic and its unshared assets.

Base and Layout no longer install a default set of components. Select the components your templates use, or use `--all` to get every component. The CLI follows runtime dependencies and copies nested components with their parent. The public Storybook keeps its multi-component examples. Installed previews work without those examples.

Install with `--colorways cast-iron,sea-salt` to limit named colorways. Omitting the flag installs all four. Use `--skin none --colorways none` for structure alone on System colors. Manage named colorways with `emulsify colorway list`, `emulsify colorway add blue-plate`, and `emulsify colorway remove blue-plate`. [Set up the token build](existing-projects.md#rebuild-tokens-in-an-installed-theme) and run `npm run tokens:build` after installation and each colorway change.

Each component’s `_<name>-skin.scss` is a slot that Emulsify Core 5.0 or later fills from `skins/<skin>/` beside it. Keep skin metadata, shared Sass and token sources in `src/skins/<skin>/`. Move local design changes into the corresponding modules in your own skin, and make it extend Classic when you want to keep its other styles.

For projects using the kit scripts without the CLI, the former `skin:remove` command is replaced by `skin:use none`, `skin:clear`, and `skin:remove <skin>`. Select `none` to build without skin CSS, clear individual modules to leave components unstyled, or remove an inactive package. If you install by hand, include the [Storybook setup directory](../config/emulsify-core/storybook/kit/) and [enable it in the project](#storybook). [Skin packages and commands](styling.md#skins) · [Storybook controls](existing-projects.md#preview-colorways-in-storybook)

### Upgrade an existing 1.x Drupal project

A 1.11.0 install has no `emulsify.lock.json`. The new CLI protects every differing file, including untouched 1.x sources. A direct reinstall can leave old templates and styles alongside 2.0. For projects that already have a lock, [keep it across reinstalls](#reinstall-the-kit).

1. Save the project, including any untracked customizations. Compare your installed files with the original 1.x tag to identify local edits. Reinstalling 1.11.0 from scratch can fail because its manifest lists a missing `assets/icons/twitter.svg`. Update the project’s Node version in `.nvmrc`, CI and the `engines.node` field of `package.json` if present, then select Node 26 locally. If you have Core 4.6, [run the Storybook readiness audit](#storybook) while the old files are still in place. Keep `project.emulsify.json` and run `emulsify system detach --yes` in the project root with the new CLI.
2. Move the old kit files outside the project. For 1.11.0 these are the installed components under `src/components/`, `src/foundation/`, `src/layout/`, `src/tokens/`, `src/util/`, the kit icons under `assets/icons/`, `config/configma.json` and `config/sd.config.json`. Keep project-owned files separate. Check the old tag’s `system.emulsify.json` for the exact paths.
3. Install into the existing project. These release commands select Air, all colorways and every component. Use `--extras tools` for the three [Storybook tools](existing-projects.md#choose-storybook-tools), `--extras guides` for the ten [Storybook guides](existing-projects.md#choose-storybook-guides) or `--extras tools,guides` for both groups. `--extras all` also selects the [React extras](react.md).

   ```sh
   emulsify system install \
     --repository https://github.com/emulsify-ds/emulsify-ui-kit.git \
     --checkout 2.0.0 --all --yes
   npm install '@emulsify/core@^5.0.0'
   ```

4. Replace the starter’s old token scripts with the [installed token scripts and Style Dictionary](existing-projects.md#rebuild-tokens-in-an-installed-theme). Remove `tokens:transform` and `style-dictionary:build` if they still reference the old files. Install the [Storybook, Docs and once packages](existing-projects.md#2-install-the-kit-and-replace-the-build-tools) and [enable the shipped setup](#storybook).
5. Review any files the CLI kept. Port each customization into the new source, checking the updated component props and namespaces. For example, pass custom wrapper attributes through `accordion__attributes`. If a local edit must target the interactive element itself, port only that edit to the `accordion__inner_attributes` map inside `accordion.twig`. Leave the installed hashes in `emulsify.lock.json` intact.
6. Repeat the [readiness audit](#storybook) with Core 5. Run `npm run tokens:build`, `npm run tokens:check`, `npm run build` and `npm run storybook-build`. Check the edited components in Storybook, then [deploy and test the Drupal page](#deploy-the-drupal-build). Commit the project changes, including both lockfiles and `project.emulsify.json`. An Air-only build can generate `src/base/tokens/tokens.json` differently from the two-skin source. Keep the CLI’s installed hash when reviewing that difference.

The readiness audit scans Sass sources, including unused mixins. On an Air-only install it can flag Inter URLs in `src/base/typography/_webfonts.scss`. Check that every font URL in the compiled CSS resolves to a deployed file. Only Classic calls the Inter mixin in the bundled skins.

### Load scripts in standalone Twig

Load the [behavior shim and compiled scripts](standalone-twig.md) in order. Use `type="module"` for the generated entries. Loading Form Input and Container together as ordinary deferred scripts can overwrite a shared global and stop behavior attachment with `once ID must be a string`.

### Deploy the Drupal build

**Drupal Canvas.** Use Emulsify Tools 2.3 to [offer the kit’s own components](canvas.md). If you tried the earlier `canvas` extra, save the content, remove its placements from every page and disable the seven page building components under **Appearance → Components** before removing the extra. Update the schemas and `config/emulsify-core/vite/plugins.js` together, rebuild and deploy the theme, then run `drush cache:rebuild`. Turn any previously disabled kit components back on under **Appearance → Components**. Recreate the placements using the kit components. Use Disclosure for each Accordion Item. Card, Card Grid and **Expand all** are unavailable.

Enable Emulsify Tools. Its Twig loader reads the theme’s `components.namespaces` settings for all four namespaces below. Drupal 11 sites that use the Components module for their own namespaces can keep it.

Set `platform` to `drupal` and `singleDirectoryComponents` to `true` in the `project` object of `project.emulsify.json`. Keep the structure roots. The CLI uses them to place components in `src/components/`.

Drupal 11.5 and 12 validate prop names as Twig identifiers and reject a `Url` object where the schema expects a string. In preprocess, pass `$url->toString()` to the prop. Keep the original render array when passing a complete link as rendered content.

Treat the theme’s top-level `components/` as generated output. Before the first build, preserve any hand-written components in source control and move their sources into the configured source tree. Retire any post-build assembly step. If `components` is an old symbolic link, verify its target and remove only the link.

Run `npm run build` and deploy `components/` as built. Each directory includes the component YAML, Twig, partials, compiled styles and scripts where present, and local assets. Keep `dist/base/`, `dist/layout/`, `dist/assets/` and any [shared chunks](component-npm-packages.md#build-limits-in-emulsify-core-5) at their built paths. Keep the theme files and `assets/` too. Twig reads individual icons from `@assets`. Exclude `src/`, `dist/storybook/` and any Core mirror status file from deployment. For Drupal and WordPress, also exclude preview media in the source assets tree (`assets/images/example/`, `assets/images/logo-text-white.svg`, `assets/audio/waveform-demo.mp3`, `assets/video/flower.*` and `assets/video/README.md`). Keep the individual icons.

The kit installs [its Vite extension](../config/emulsify-core/vite/plugins.js) in `config/emulsify-core/vite/plugins.js`. If you maintain that file, merge the kit’s plugin with your existing extensions. Refresh the manifest’s Storybook globs, rebuild tokens and make a clean build when changing skins. A bare `--skin none --colorways none` install keeps System roles, skips the rolling numerals script and includes no skin assets. See the [Structure only build limits](styling.md#splitting-a-component).

**Hero and Teaser.** Pointer light defaults to off. When updating a preview install, keep the `type: module` overrides for both entries. Deploy the entire `dist/assets/` directory from the same build. In Air and skins based on Air, both entries import the preload helper even with pointer light off. Opting in also loads their shared pointer light chunk. Other builds omit Teaser’s script and the helper. Hero keeps its height observer. Use the generated SDC metadata for the selected skin. Themes that attach these scripts manually must also load them as modules.

**Earlier 2.0 previews.** Refresh the structure roots in `project.emulsify.json` from the system variant, including the `storybook` lists. Rebuild with Core 5. Change the Base and Layout namespaces and the three global library paths as shown below. Drupal now renders from the build, so you can stop shipping `src/`.

In `<theme>.info.yml`, point `@components` at the built directory and keep your theme machine name in the library attachment. The Drupal starter points at `assets/images/logo.svg`. Replace that path with your own logo or the installed `assets/images/logo-text.svg` shown here.

```yaml
logo: assets/images/logo-text.svg
components:
  namespaces:
    components: [components]
    layout: [dist/layout]
    base: [dist/base]
    assets: [assets]
```

If the theme attaches `<theme>/global`, define its assets in `<theme>.libraries.yml`. A version alone raises a Drupal library error. Merge the shared entries into the existing library.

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

For layered builds, load Drupal Normalize and the parent defaults in [the platform layer](styling.md#platform-defaults). For example, replace the original stylesheets in `core/normalize` and `emulsify/global` with layered copies through the child theme’s `libraries-override`. Preserve the [kit layer order](styling.md#cascade-layers) and resolve relative URLs from the deployed files. Loading Normalize again outside that layer can hide Accordion panels when scripting is off.

Drupal 11.4 and 12.0 use the same Normalize path. With Emulsify 7.3, copy `core/assets/vendor/normalize-css/normalize.css` and the parent theme’s `dist/css/theme/global.css` to `platform/normalize.css` and `platform/parent.css` in the child theme. Start each replacement file with the layer order, then wrap the corresponding stylesheet in `@layer emulsify.platform { … }`. Add these overrides to `<theme>.info.yml` for a layered build. Include the files in your theme deployment. Check the library keys against the installed versions when updating Drupal or the parent theme.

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

Rebuild Drupal caches. Test the deployed theme with `src/` absent. Check a real page with CSS and JavaScript aggregation off, then repeat with both on. Verify that the global files, logo and component assets load. In Air, include a Hero or Teaser with pointer light enabled and check the module requests in the Network panel. Use stable Accordion and item IDs. Open an item with Enter, load its fragment in a fresh window and check that the answer opens in view. Tab to the trigger, close it with Space and check that the path and query remain. Disable scripting and reload to verify that all answers remain visible.

### Reinstall the kit

Commit `emulsify.lock.json` alongside `project.emulsify.json`. The lock records the repository, checkout, installed selections and each file's owner and SHA-256 after the CLI rewrites component IDs. Keep the lock across `emulsify system detach`, then repeat the install with your chosen flags and checkout.

After reinstalling, run `emulsify component list --installed`. The two indexes still describe the whole kit. The CLI adds [the theme guide](agents/using-the-kit.md) at `docs/emulsify-ui-kit.md`, with `docs/create-a-skin.md` and `docs/create-a-colorway.md` beside it. Review any local files at those paths. Add the guide’s opening instruction to your project’s agent instructions if you use them.

**Reinstalling a preview with a default component set.** The CLI keeps your installed components. Installing only Base and Layout leaves optional component files at their previous revisions. Refresh the components you already use to pick up the new WebP, avatar and video paths. Check the saved list before the loop. Compare files the CLI keeps with its cached copies, including schemas changed by previous builds.

```sh
node -p "require('./emulsify.lock.json').installedOwners.filter(name => name.startsWith('component:')).map(name => name.slice(10)).join('\n')" > installed-components.txt
cat installed-components.txt
while IFS= read -r component; do
  emulsify component install "$component" --force --yes || break
done < installed-components.txt
```

**Upgrading an early 2.0 installation.** Keep the same system repository and change its checkout to the target revision. After installing, check `variant.structureImplementations` in `project.emulsify.json` against the system variant. Check that the `components`, `base` and `assets` roots retain their `storybook` lists so preview files stay out of deployed output. Review the [relocated Sass imports](#move-skin-modules-beside-their-slots) and [colorway files](#migrate-color-sources-and-skin-settings) before rebuilding. Replace the old theme scripts with the [colorway and token scripts](existing-projects.md#rebuild-tokens-in-an-installed-theme), then run the build and deployment checks above.

Omit `--extras` to keep the extras tracked in `emulsify.lock.json`. If the tools originally came with Base, run `emulsify extra list` and check that Icon Browser, Skin Builder and Colorway Builder are still installed. Use `emulsify extra remove tools` if you no longer need them.

A reinstall updates unchanged files, restores missing ones and reports edited files with the cached copies to compare. It keeps the last installed hash for edits. A pre-existing file without a lock entry is protected unless it matches the incoming file. Preview a component reinstall with `emulsify component install cta --force --dry-run`. Even with `--force`, the CLI keeps local edits. Use `--discard-changes` only when you intend to replace those files.

To keep a 2.0 preview’s Summary Box as your own component, save its complete source and skin modules before reinstalling. The CLI removes unchanged files and leaves edited and untracked files in place. Delete unwanted leftovers and rebuild from a clean output directory to clear any stale Drupal component.

If you copied the WordPress guides from an earlier 2.0 preview of [News Post](../src/storybook/examples/pages/news-post.twig), switch to [Link Group](../src/components/link-group/link-group.docs.js). In `link_group__items`, rename each item's `title` to `label` and keep its `url`. For links with descriptions, use [Teaser](../src/components/teaser/teaser.docs.js) in a Grid.

### Move skin modules beside their slots

If your skin modules still live under `src/skins/<skin>/components/`, keep `emulsify.lock.json` and [reinstall the same system](#reinstall-the-kit) with the updated CLI and Core. The CLI moves tracked modules for the selected skins to the installed components, layouts and Base. It updates unchanged modules and restores missing ones. It moves an edited module with its contents and last installed hash intact. Untracked files and edited modules without an incoming match stay in place. If the destination already exists, the CLI preserves both files. Compare them, resolve the collision and retry. Core rejects two modules for the same slot and skin.

Review relative Sass loads in preserved edits. For example, Air’s Accordion moves from `src/skins/air/components/accordion/_accordion-skin.scss` to `src/components/accordion/skins/air/_accordion-skin.scss`. Change `@use '../../lib/glass';` to `@use '../../../../skins/air/lib/glass';` there. Its `@use '../../../../base' as *;` still works. Check the depth separately for each nested component.

Project skins can keep modules in their packages. To move one using the [kit scripts](existing-projects.md#start-with-structure-only), run `npm run skin:new -- studio-next --copy studio`. This creates a new skin with modules beside the installed slots and leaves Studio intact. Run `npm run skin:check`, select the copy with `npm run skin:use studio-next`, rebuild tokens and styles, and verify the result before retiring the original. The token build keeps an existing package’s `base/_tokens-skin.scss` in place. For new skins it writes `src/base/skins/<skin>/_tokens-skin.scss`. [Lookup and inheritance](styling.md#find-a-skin-module)

### Migrate color sources and skin settings

If your color sources still live under `src/themes/`, keep `emulsify.lock.json` during the upgrade. The CLI moves the palette, named files and project mappings from `src/themes/` to `src/colorways/`, and moves `themes.json` to `colorways.json`. Resolve reported collisions before rebuilding. Without the CLI, move those files yourself. For older projects, take the sources from `src/tokens/`. Keep `palette.tokens.json` and one `<name>.tokens.json` per colorway.

Rename `themes` to `colorways` and `defaultTheme` to `defaultColorway` in the roster and the overlay's `$extensions["org.emulsify"]`. In the overlay, rename the top-level `themes` group to `colorways` and any `hooks.themes` under `org.emulsify` to `hooks.colorways`. Change references such as `{themes.sea-salt.light.body}` to `{colorways.sea-salt.light.body}`. Keep third-party keys such as Tokens Studio's `$themes`. The build reads old names with warnings and stops on conflicting inputs. It leaves project sources untouched.

Replace `theme:new` and `theme:remove` with the [installed colorway scripts](existing-projects.md#rebuild-tokens-in-an-installed-theme). The CLI accepts `--themes` and `emulsify theme` during migration. Run `npm run tokens:build` and update consumers of `tokens.json` to use `colorways`, `defaultColorway` and `colorwayRoleValues`. Point custom Twig imports at `@base/_colorways.twig`. Update section inputs and CSS selectors together.

### Move color selection to Container

Unwrapped content now uses System and follows the device scheme. To preserve the previous bundled page colors, choose Cast Iron light on a page-level Container and enable its background. A nested selection resets all roles, including inverse colors, focus, layer and field, and sets the native control scheme. Background paint remains a separate option.

| Previous input | Replacement |
| --- | --- |
| `container__theme`, `container__theme__variation` | `container__colorway`, `container__colorway__variation` |
| `banner__theme`, `banner__theme__variation` and other section pairs | Keep the block prefix, for example `banner__colorway` and `banner__colorway__variation`. |
| `standard`, `inverse` | Omit the name and pass variation `light`, `dark` respectively. |
| `default`, `light` or `dark` | Pass only the variation, using `light` for `default`. |
| Combined `sea-salt dark` | Split into `container__colorway: 'sea-salt'` and `container__colorway__variation: 'dark'`. An explicit variation takes priority when converting stored values. |
| Header, Footer or Offcanvas color props | Remove both and [wrap the component in Container](styling.md#container-colorways) if it needs a separate selection. |

Use a name alone for light, a variation alone for the installed default, or neither for inheritance. Validate names against the generated enum before strict rendering. If a name disappears, Container falls back to the installed default, the first installed name or System. Gradients always use dark.

Replace `data-component-theme` in CSS, exported role remaps and observers with `data-component-colorway`. Match the two tokens on the same Container, for example `[data-component-colorway~='sea-salt'][data-component-colorway~='dark']`. Remove attributes from hand-written page and component wrappers. Pass the inputs to Container instead.

In Storybook, remove the Brand registration and `createContainerThemeControls()`. Replace `args=theme:sea-salt;themeVariation:dark` with `globals=colorway:sea-salt;colorwayVariation:dark` in links. Remove equivalent color defaults and argTypes from Docs and stories. Pass `{ context: storybookContainerContext }` to `renderTwig` so the preview uses the selection on its first frame. Actual section props still belong to the Twig template. [Preview setup](existing-projects.md#preview-colorways-in-storybook)

To share a toolbar selection, link to a component or layout story such as `?path=/story/components-tags--tags&args=showColorAccents:!true`. [Full-page examples](storybook-conventions.md#example-colorways) now keep their authored section colors even when old links specify a different colorway. The Skin control still applies to the whole page. Installed component APIs are unchanged.

Replace `--brand none` with `--colorway system` in browser checks. For custom palette coverage use `--palette custom` or `--palette alternate` and run `npm run test:palette-reach`.

The color sources build into `emulsify.colorways`, after `emulsify.tokens` and before `emulsify.base.structure`. Replace `emulsify.themes` in any layer order statement copied into project stylesheets. With no named colorway installed, System supplies light and dark roles from CSS system colors.

The support ramp and six roles are available to every skin. Existing custom colorways can keep their original 19 roles. The token build derives highlight and highlight-text from link, signal from primary, signal-text from heading, deep from dark background, and deep-highlight from dark layer-2. Override those six roles when a colorway needs different colors. [Air color roles](styling.md#air-color-roles)

For the optional builders, run `emulsify extra add colorway-builder skin-builder` and restart Storybook. You can pass either name on its own.

Update bookmarks from `guides-theme-builder--theme-builder` to `guides-colorway-builder--colorway-builder`. [Colorway Builder](styling.md#colorway-builder) creates one new name from five seeds. Set up the [toolbar addon](existing-projects.md#preview-colorways-in-storybook) for tab-local previews. Use **Open a Colorway** with an earlier Builder CSS or JSON export. Conversion takes one new or edited mapping and the compatible settings. Check the resulting colors and choose an unused slug before downloading. Old presets are retired.

Theme files and Colorway Builder exports carry color only. Keep palette overrides on the root and color role remaps on named Container Colorway variations. For a site that cannot rebuild, put other overrides in a separate skin settings stylesheet. [Theme file format](styling.md#theme-files) · [Skin settings file format](styling.md#skin-settings-files)

Type, shape, motion, opacity and elevation tokens belong to the skin. Their names, neutral fallbacks, and shared type style definitions are in `src/tokens/skin.tokens.json`. Move existing skin token values from `src/tokens/brand.tokens.json` to `src/skins/<skin>/tokens/*.tokens.json`, keeping their DTCG paths and types. Spacing, breakpoints, content widths and focus ring measurements remain foundation tokens. A skin can override spacing and content widths and set component hooks through the `settings` map in `skin.json`. A child's entries override its parent's by property. Run `npm run tokens:build` to regenerate every skin's token module. [Skin token overrides](styling.md#skin-tokens)

To start from Air or Classic, open **Guides → Skin Builder** and download a new skin. Save the file at the project root. For example, run `npm run skin:new -- --from harbor.skin.json`, then `npm run skin:use -- harbor`. Keep the parent installed and restart the development build and Storybook. [Skin Builder](styling.md#skin-builder) · [Preview setup](existing-projects.md#preview-colorways-in-storybook)

If a typography override relied on `--lh-normal`, `--lh-tight`, or `--ls-0` to change a primary heading or display style, set that style's own `--lh-*` or `--ls-*` token. Semantic h1–h5 styles take their leading from `--lh-heading-h1` through `--lh-heading-h5`. Classic keeps its existing leading and tracking values.

### Review Air surfaces and shared options

Choose `none` (default), `option-1`, `option-2` or `option-3` for `container__gradient`, `banner__gradient`, `hero__gradient`, `page_title__gradient`, `callout__gradient`, `stats_group__gradient`, `pull_quote__gradient` and `text_with_media__gradient`. In pre-release 2.0 templates, replace `true` on Container and Banner with `'option-1'` to keep the original appearance. Replace `false` with `'none'` or omit the prop. Update selectors for the old `data-component-gradient="true"` to `[data-component-gradient]` for all three or `[data-component-gradient="option-1"]` for the original.

Each [brand gradient](styling.md#brand-gradients) selects the dark variation of the section’s colorway and can sit behind a texture. Banner Overlay now shows decorative images and videos through the gradient. To preserve a gradient-only background from an earlier 2.0 preview, set `banner__media_type: 'none'` and omit the media slot. Color Block keeps its inline media.

Existing sections stay still. For a [first-paint entrance or a moving gradient](styling.md#motion-categories), opt in with `hero__entrance: true` in Air or Classic, or `container__ambient: true` on a gradient Container in Air. Load the existing `dist/layout/container/container.js` behavior for viewport tracking and translate the pause label. Leave the entrance off for Heroes replaced through AJAX.

Both skins support Tags with `color: highlight`. The highlight role tints a soft label or colors a plain dot. The text uses body ink.

Air uses solid fields with visible boundaries and glass for floating option lists and the date picker. Preview form controls on both backgrounds in **Kitchen sink on backgrounds**. Form Input supports `form_input__show_password_toggle: true` on password fields in either skin. The reveal button has a 44px target in Air and appears when JavaScript attaches.

Air uses contextual glass on Teaser and related card surfaces. Existing component hooks still work. Check their values on a plain page, a texture, and a brand gradient in [Teaser → Examples → On backgrounds](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/story/components-teaser-examples--on-backgrounds).

In Air, navigation dropdowns, Offcanvas panels, and the sticky Jump Menu bar use glass. Header’s bar uses contextual glass. If your project sets sticky positioning on Header, include `sticky` in `header__modifiers` to enable blur over the page. Footer keeps its themed surface and uses the dark variation's text roles on its identifier strip. [Glass in Air](styling.md#glass-in-air)

Air now applies [edge refraction](styling.md#automatic-edge-refraction) automatically. Update the Air assets and rebuild the CSS. Remove any old inline filter SVG, Drupal template include or WordPress `wp_body_open` snippet. Remove the `lens` option from `createStorybookTheming` and the global from saved links. The toolbar no longer has a Lens switch.

Remove `--glass-lens` and `--glass-lens-large` from project CSS. The settings checker rejects retired hooks and asset URLs. Blur, tint, saturation and shadow remain adjustable.

Air strengthens small control edges. If you override a border or a glass tint, check the [edge contrast targets](styling.md#control-edges-and-increased-contrast) on light and dark grounds. Supply an opaque fallback for custom glass paint. Air and Classic widen focus rings to 3px when the visitor requests more contrast.

Air adds link color to glass on hover and keyboard focus. Set `--glass-hover-tint` to a percentage to [adjust the mix](styling.md#hover-and-keyboard-focus). Existing component paint and shadow overrides still take precedence.

Air now uses [five elevation roles](styling.md#elevation). For projects using a 2.0 preview, `--local-glass-ambient-shadow` remains a readable alias of `--el-raised` for one release. Move overrides to the appropriate `--el-*` role. Keep `--glass-shadow` to replace the full glass shadow including its rims, or `--teaser-box-shadow-hover` for a stretched-link card's hover and focus shadow.

### Update corner overrides

- Remove `--banner-media-radius` from project CSS and token overlay hooks. Both skins keep the copy and media in Banner’s Color Block square, including when stacked. The floating Overlay panel keeps its own styling.
- Keep `--offcanvas-border-radius` only for centered modals. Panes stay square on every edge.
- Remove project rules that round a Container, including its contained panel and decorative layers. Review Status, Error Summary and boxed Link Group overrides. Their radius hooks now round only the corners opposite the accent. [Corners and accents](styling.md#corners-and-accents)

Remove the retired Banner hook from settings CSS and keep the modal radius. Validate the result with `npm run tokens:check -- --settings ./studio-settings.css`.

## Tokens

Move project color and foundation token changes into a project-owned `brand.tokens.json` overlay. Put design values in your own skin as described in [Colorways and skins](#colorways-and-skins). Run `npm run tokens:build` to regenerate the Sass maps, colorway properties, skin token modules, preview data, and colorway metadata with Style Dictionary. Remove `figma.tokens.json`, `config/sd.config.json`, and `@tokens-studio/sd-transforms` from integrations that used the former build. The old `tokens:transform` and `style-dictionary:build` commands are replaced by `tokens:build`.

Remove loads of the former `src/tokens/tokens.scss` or transitional `src/base/tokens/legacy-1x.scss` stylesheet. Load `src/base/base.scss` for the generated properties and update style references with the tables below.

### Spacing

The previous spacing values match these steps at a 16 px root font size.

| 1.x property | 2.0 Sass API | 2.0 custom property |
| --- | --- | --- |
| `--spacing-xs` | `space(2)` | `--space-2` |
| `--spacing-sm` | `space(4)` | `--space-4` |
| `--spacing-md` | `space(8)` | `--space-8` |
| `--spacing-lg` | `space(16)` | `--space-16` |
| `--spacing-xl` | `space(32)` | `--space-32` |
| `--spacing-2xl` | `space(64)` | `--space-64` |

The former `--size-*` scale uses the same values and can follow the same mapping.

### Color roles

Use `var(--clr-<role>)` within a selected Container. Cast Iron light paints a white background (`#ffffff`) when requested. The table shows the new Cast Iron light values.

| 1.x property or use | 2.0 property | Light value |
| --- | --- | --- |
| `--color-text-body` | `--clr-body` | `#101618` |
| `--color-text-heading` | `--clr-heading` | `#212c31` |
| `--color-white` used as a background | `--clr-background` | `#ffffff` |
| `--color-grays-200` used as a border | `--clr-border` | `#a9afb1` |
| `--color-primary-default` | `--clr-primary` | `#009fe4` |
| `--color-grays-600` used as a secondary color | `--clr-secondary` | `#29373d` |
| `--color-link` | `--clr-link` | `#005f89` |
| `--color-link-hover` | `--clr-link-hover` | `#00202e` |
| `--color-primary-darkest` used as a focus indicator | `--clr-focus` | `#00405b` |
| `--status-color-success-bg` used as a success accent | `--clr-success` | `#337b32` |
| `--status-color-info-bg` used as an info accent | `--clr-info` | `#16bdde` |
| `--status-color-warning-bg` used as a warning accent | `--clr-warning` | `#f6c40f` |
| `--status-color-danger-bg` used as an error accent, or `--color-warning-default` used for a field error | `--clr-error` | `#bd1919` |
| Decorative texture tint | `--clr-texture` | Primary at 20% opacity |

Choose roles by purpose when replacing palette shades or variant colors. Use `color-mix()` for alpha and check the result in both light and dark variations.

### Named colorways and DTCG sources

See [Move color selection to Container](#move-color-selection-to-container) for converting stored 1.x and prerelease values.

| Colorway label | Colorway value | Light background | Dark background |
| --- | --- | --- | --- |
| Cast Iron | `cast-iron` | `#ffffff` | `#212c31` |
| Sea Salt | `sea-salt` | `#e6f5fc` | `#00405b` |
| Blue Plate | `blue-plate` | `#99d9f4` | `#005f89` |
| Pilot Light | `pilot-light` | `#fff6e6` | `#00202e` |

Save the Builder download at `src/colorways/<name>.tokens.json`. Keep its five local ramps and its settings metadata together. Rebuild the tokens and restart Storybook. Edit installed roles in the corresponding file and shared steps in `src/colorways/palette.tokens.json`. Each DTCG colorway source contains light and dark role groups. Manage installed names and the default with the colorway scripts and `colorways.json`, or use the project overlay to select, add, or rename colorways. The build checks the role sets and regenerates the colorway enums and Twig defaults. After 2.0, update Figma and Tokens Studio from the repository's DTCG files. [Token tiers and overlay format](styling.md#token-tiers)

### Raised surfaces and fields

Each colorway variation defines `--clr-layer-1` and `--clr-layer-2` for raised surfaces, and `--clr-field-1` and `--clr-field-2` for form fields. Add all four roles to each variation of a custom colorway. Use `layer-surface` to paint a surface with `--clr-layer` and pass the second layer and field roles to its contents. Use `--clr-field` for field fills. Selecting a colorway resets both contextual roles to the first pair.

Teaser's raised styles, Aside, contained Container, Offcanvas, Callout, Stats Group, Link Group boxes, Main Navigation flyouts, Text with Media Spotlight, and code blocks now use the layer colors. Forms and Search use contextual field fills. Choice tiles and pickers, the Search disclosure, and enhanced field popups use raised surfaces. Banner's Color Block panel uses the layer and field roles from its inverse variation.

Component color overrides such as `--forms-control-border` and `--aside-background` still work. Review overrides against the new fills and stronger borders in both variations. [Theming guide](../src/storybook/guides/Theming.mdx#use-layers-and-fields)

### Typography and other properties

Classic’s H1 now reaches 48px on wide layouts, up from Normalize’s 32px at the default root size. Check line breaks in Page Title and remove workarounds for the smaller H1. Use `heading__level` for the page outline and `heading__modifiers: ['h4']` when an H1 needs the H4 size.

| 1.x property | 2.0 property or Sass API |
| --- | --- |
| `--font-family-{key}` | `--ff-{key}` or `font-family($key)` |
| `--font-size-{key}` | `--fs-{key}` or `font-size($key)` |
| `--font-weight-{key}` | `--fw-{key}` or `font-weight($key)`. Weights use numeric CSS values. |
| `--line-height-{key}` | `--lh-{key}` or `line-height($key)`. Line heights use unitless ratios. |
| `--letter-spacing-{key}` | `--ls-{key}` or `letter-spacing($key)`. The `tight` value is a CSS length. |
| `--font-primary-*`, `--font-secondary-*` composite properties | `@include typography($style)` with keys such as `primary-h1-bold` and `secondary-body-default`. Set color separately. |
| `--radius-{sm,md,lg}` | `--r-{sm,md,lg}` |
| `--border-{sm,md,lg}` | `--bw-{sm,md,lg}` |
| `--opacity-{0…100}` | `--op-{0…100}`. Use decimal ratios in place of percentages. |

The heading mixins use a CSS weight of `700`. The `h1` and `h2` styles use zero tracking, matching the earlier rendered result of their unitless tracking value.

For a pre-release skin, rebuild tokens to pick up the [type roles](styling.md#type-roles). Use `font-size('label')` and `font-size('subhead')` for short labels and compact headings, and `@include numeric;` for changing figures. Keep the page language on `<html>` so browsers can hyphenate headings and labels.

#### Motion

Keep `--mo-duration` for existing project code. It changes from `0.3s` to the structural duration (360 ms in Air and 333 ms in Classic). Use the [motion categories](styling.md#motion-categories) to tune feedback, spatial movement, structural changes and entrances separately. Existing project skins inherit their duration and standard easing until they define the new tokens. `--mo-easing` changes from `ease-in-out` to `cubic-bezier(0.4, 0, 0.2, 1)`. Entrances use `--mo-easing-enter` (`cubic-bezier(0, 0, 0.2, 1)`) and exits use `--mo-easing-exit` (`cubic-bezier(0.4, 0, 1, 1)`). Import these values into Tokens Studio before the next Figma sync.

Use `state-transition` on the resting selector and `state-enter` on the active selector, or `interaction-transition` for hover and keyboard focus. With reduced motion, panels and entrances fade over the feedback duration without movement. The standard `transition`, `transition-start`, `fade`, `animate-show` and `animate-hidden` mixins remain available. Use `slide-in` and `expand-in` for one-time entrances. See [paired motion](styling.md#paired-motion).

Air and Classic now provide [press feedback](styling.md#interaction-states) on enabled controls. Remove any project `:active` transform that moves the click target. Use the skin’s `interaction.press` mixin on custom controls and keep persistent toggle styling on `[aria-pressed="true"]`. Existing markup and component options stay the same.

The [link underline](styling.md#link-underlines) in Air and Classic uses a background image when motion is allowed. If a project paints its own image, apply `link-underline` to the inline label or pass `$transition: false` for a native underline. The existing positional arguments still work.

#### Secondary font

Source Serif 4 replaces the bundled Sentinel fonts in 2.0. The secondary stack is `'Source Serif 4', 'Source Serif 4 Fallback', Georgia, serif`. To use Sentinel under your own license, serve your font files and register their weights with `@font-face` in your theme. Override `--ff-secondary: 'Sentinel', Georgia, serif` or set `font-family.secondary` in the project overlay and rebuild tokens. Type styles emitted by `typography()` read the type custom properties with fallbacks.

Classic replaces the static Inter files and TTF fallbacks with variable Inter 4.001. Its primary, body and heading stacks use `Inter, 'Inter Fallback', system-ui, sans-serif`. Check line breaks in tight layouts, since individual strings can get wider or narrower. Inter and Source Serif 4 now load by script. Remove preloads for old files. If you preload Classic's Latin face, use `inter/inter-latin-wght-normal.woff2` under the deployed font directory once for all weights.

For an earlier 2.0 preview, refresh [the font files](../assets/fonts/README.md), rebuild tokens and deploy the CSS and fonts together. Air now serves Mona Sans at normal width even when a project sets `font-stretch`. Its five body styles from `body-xl` through `body-xs` use Mona Sans. Pull Quote keeps the secondary family. To restore the former serif body styles, set `--ff-body-role: var(--ff-secondary)` after Base.

### Component tokens

The DTCG source omits the old Tokens Studio `components/*`, `storybook`, and WUP sets. Migrate component-specific global properties such as `--status-color-warning-bg`, `--radius-fieldset`, and `--button-primary-*` to local custom-property hooks. Find hooks in each component's Storybook Theming section and inspect shared tokens in **Base → Token Reference**. Override the palette to rebrand, or set usual role properties on a themed wrapper for local changes.

## Breakpoints

`breakpoint()` emits a container query by default. Existing UI Kit calls now query their nearest ancestor size container. The Base stylesheet provides a root fallback for standalone components. Use `@include breakpoint('md', $media: true)` for external rules that should continue to query the viewport.

| 1.x name | 2.0 name | Previous cutoff | New cutoff |
| --- | --- | ---: | ---: |
| `xsmall-down` | `md-down` | 767 px | 768 px |
| `small` | `md` | 767 px | 768 px |
| `small-down` | `lg-down` | 1040 px | 1024 px |
| `medium` | `lg` | 1040 px | 1024 px |
| `medium-down` | `xl-down` | 1280 px | 1280 px |
| `large` | `xl` | 1280 px | 1280 px |
| `xlarge` | `xxl` | 1640 px | 1440 px |
| `xxlarge` | `xxl` | 1920 px | 1440 px |
| `xsmall` | `sm` or `md` | 610 px | 360 or 768 px |

The cutoffs are rem equivalents at a 16 px base. A `-down` query caps the width 0.05rem below its cutoff. The UI Kit maps both legacy `xsmall` calls to `md` so the textfield label spacing and text-focused image sizing begin at 768 px.

Use the named breakpoint API in place of the old Sass width variables. `_legacy-breakpoints.scss` was removed after the layout primitives moved to generated breakpoints.

## Layout

Include `@layout/container/container.twig`, `@layout/grid/grid.twig`, and `@layout/placeholder/placeholder.twig` by path. Pass captured markup as `container__content` or `grid__content`. The CLI installs all three with the `layout` directory.

Container intro links drop URLs with unsupported schemes. Pass a relative link or use `http`, `https`, `mailto`, or `tel`.

### Width and alignment

Rename `container__component_width` to `container__width` and `container__component_alignment` to `container__alignment`. The inner container uses these named widths, subject to the available width of its parent. The width hooks can be set on an ancestor to change its local limits.

| 1.x width | 2.0 width | 2.0 width hook |
| --- | --- | --- |
| `compressed`, `compact`, `narrow` | `narrow` | `--content-width-narrow`, derived from `md` |
| `content`, `standard` | `content` | `--content-width`, derived from `lg` |
| `extended`, `wide`, `max` | `wide` | `--content-width-wide`, derived from `xl` |
| `page`, `full` | `full` | `--content-width-full`, defaults to 100% |

### Spacing

Set `container__spacing` for section padding and `grid__spacing` for the gap. For Page Title, set `page_title__spacing` in place of a spacing modifier. For an embedded Media Box, set `media_box__spacing` to `none` to omit section padding.

| 1.x container class or grid spacing | 2.0 value |
| --- | --- |
| `container--no-spacing` or `no-spacing` | `none` |
| `container--quarter-spacing` or `quarter-spacing` | `quarter` |
| `container--half-spacing`, `grid--half-spacing`, or `half-spacing` | `half` |
| `container--one-spacing`, `one-spacing`, or omitted spacing | `one` |
| `container--two-spacing` or `two-spacing` | `two` |
| `container--three-spacing` or `three-spacing` | `three` |
| `container--four-spacing` or `four-spacing` | `four` |
| `container--no-top` or `container--no-bottom` | `none-top` or `none-bottom` |
| `container--spacing-top` or `container--spacing-bottom` | `one-top` or `one-bottom` |
| `container--half-bottom` | `half-bottom` |
| `container--two-spacing-top` or `container--two-spacing-bottom` | `two-top` or `two-bottom` |
| `container--three-spacing-bottom` | `three-bottom` |

The container's `-top` and `-bottom` variants set the named edge and keep one unit on the opposite edge. `three-bottom` applies three units to the bottom. Section padding and margin-gap mixins use `space(32)` as one unit at `md` and above and 80% of that below `md`. `margin-gap-bottom()` now applies to the last child as well. Scope `--grid-spacing` to override a grid's gap.

### Classes and composition

| 1.x class or markup hook | 2.0 class, prop, or block |
| --- | --- |
| `.container--*-spacing` | `[data-component-spacing]` on the container, set with `container__spacing` |
| `.container--with-bg` | `container__show_background: true` to paint the colorway background |
| `data-component-theme="inverse"` or `"standard"` | `container__colorway__variation: 'dark'` or `'light'` |
| `container__theme: 'default'` | `container__colorway__variation: 'light'` to select the installed default. |
| `container__inner_additional_classes` | `container__inner__additional_classes` |
| `container__prefix__intro` | Use `container__prefix` above the wrapper or `container__content` inside it |
| `container__show_link` | Supply the link label and URL or fill `container__intro__link` |
| `.container--layout-split`, `.container--embedded`, `.container--bordered`, or `.container--view-content` | Express the layout with width, alignment, spacing, or `container__style: 'contained'`. Add project-specific styling where needed. |
| `data-grid-count-class` or `grid__item__count` | Pass `grid__columns` as a ceiling from 1 to 6. Grid handles the active item count. |
| `grid__item__alignment` | `grid__alignment` for the final row and `grid__last_item_alignment` for a separate last row |
| `grid__separators` or `data-grid-separators` | Use item-level borders or project-specific styling. |
| `.place-holder` and `.place-holder__content` | `.placeholder` and `.placeholder__content` |
| `place_holder` and `place_holder__modifiers` | `placeholder__text` and `placeholder__modifiers` |

Keep grid items as direct children of `grid__content`. The heading, prefix, and suffix blocks render outside the tracks. Pass `grid__inner__attributes` for the inner element and `grid__attributes` for the outer element. The Grid Docs tab covers final-row alignment and the focus-column fallback.

Set `container__texture` to `waves`, `blueprint`, `dot-grid`, or `contour` for a decorative background over the colorway background. The default is `none`. The CLI installs the texture files under `assets/textures/`. Copy the directory when migrating an installation by hand. The `contour` option keeps its name and uses `contour.svg` in place of the old WebP. The wave tile and blueprint grid are adapted from the Emulsify website. [Emulsify website texture source](https://github.com/emulsify-ds/emulsify-website/blob/main/src/styles/tailwind.css)

Update Placeholder story links from `layout-place-holder--place-holder` to `layout-placeholder--placeholder`. Use the Base/Placement guide for `grid-tracks()` and `grid-column()` examples.

The updated Emulsify system installs and registers `./src/base/` and `./src/layout/` as build roots. If you upgrade without running the CLI, update `structureImplementations` in your `project.emulsify.json` to keep the Base assets and layout templates discoverable.

`withStorybookContainer()` now paints the active colorway background. Pass `{ showBackground: false }` as its options to keep the story canvas background.

## Components

### Component IDs

Replace includes and embeds of component main templates with quoted IDs. In the kit source, use `'emulsify-ui-kit:<name>'`, where `<name>` is the schema basename. For example, Navigation Main uses `'emulsify-ui-kit:main'`. The CLI rewrites these IDs on installation, so theme templates use IDs such as `'my_theme:main'`.

Keep paths for layout primitives, partials such as `@components/forms/_input.twig`, and Storybook-only templates. Keep the context isolated with `with_context: false` or `only`. Drupal now validates props on nested component IDs. Supply each required prop with the type declared in the schema.

Emulsify WordPress 2.1.0 resolves nested components such as `'my_theme:main'`, `'my_theme:form-input'` and `'my_theme:search'` and supplies the Twig options for `bem` and `add_attributes`. After upgrading the parent, remove the kit’s old `emulsify_theme_project_component_roots` and `timber/twig/functions` callbacks from the child's `functions.php`. Preserve any project-specific registrations. Keep the [behavior shim](wordpress.md) and [asset directories filter](javascript.md#wordpress-asset-directories).

### Template inputs

Main templates read their declared props and slots. Map variables from the integrating template explicitly.

Every declared slot also accepts a variable with the slot's name. Pass custom markup in that variable when including a component. In a Drupal component render array, supply the slot in `#slots`. Drupal themes with `enforce_prop_schemas: true` can render the kit's components. Components composing other components should pass slot variables through `include()`, since Drupal treats blocks inside an `embed` as blocks on the outer component. Theme templates can still override slot blocks.

| Component | Removed fallback input | Pass instead |
| --- | --- | --- |
| Header | `header__menu` | `header__items` |
| Header | `search_form` | `header__search_form_content` |
| Breadcrumbs | `breadcrumbs_items` or `breadcrumb` | `breadcrumbs__items` |
| Pager | `items`, `current`, `ellipses` | `pager__items`, `pager__current`, `pager__ellipses` |
| Pager | `pagination_id` as a landmark name | `pager__label` or `pager__fallback_label`. The English default is `Pagination`. |
| Social Navigation | `items` | `social__items` |
| Search | `search_form` | `search__form_content` |

### Boolean props

Update template inputs and integrations that used the 2.0 preview names. The background flags paint the active colorway's background. Keep `cta__new_tab_label` for the accessible new-tab announcement.

| Earlier 2.0 name | Use in 2.0.0 |
| --- | --- |
| `accordion__bg_color` | `accordion__show_background` |
| `announcement__bg_color` | `announcement__show_background` |
| `banner__bg_color` | `banner__show_background` |
| `callout__bg_color` | `callout__show_background` |
| `container__bg_color` | `container__show_background` |
| `detail_list__bg_color` | `detail_list__show_background` |
| `embed__bg_color` | `embed__show_background` |
| `gallery__bg_color` | `gallery__show_background` |
| `hero__bg_color` | `hero__show_background` |
| `link_group__bg_color` | `link_group__show_background` |
| `media_box__bg_color` | `media_box__show_background` |
| `page_title__bg_color` | `page_title__show_background` |
| `process_list__bg_color` | `process_list__show_background` |
| `pull_quote__bg_color` | `pull_quote__show_background` |
| `slider__bg_color` | `slider__show_background` |
| `stats_group__bg_color` | `stats_group__show_background` |
| `tabs__bg_color` | `tabs__show_background` |
| `text__bg_color` | `text__show_background` |
| `text_with_media__bg_color` | `text_with_media__show_background` |
| `code__copy` | `code__show_copy_button` |
| `cta__new_tab` | `cta__open_in_new_tab` |
| `error_summary__focus` | `error_summary__autofocus` |
| `base__toggle` | `base__collapse_menu` |
| `base__disclosures` | `base__collapse_submenus` |
| `base__scroll` | `base__scroll_overflow` |
| `container__intro__after: true` | `container__intro__position: 'after'`. For false, use `'before'` or omit the prop. |
| `form_input__value: true` or `false` for a checkbox or switch | `form_input__checked: true` or `false`. Use `form_input__value` for a string or number to submit. |

### Escaping markup inputs

Markup props and slots use normal Twig autoescape. A plain HTML string in any of the following inputs is escaped in Drupal and Emulsify WordPress 2.1.0.

| Component | Inputs that formerly printed raw strings |
| --- | --- |
| Container | `container__text` |
| Disclosure | `disclosure__content`, `disclosure__excerpt`, `disclosure__body_content` |
| Embed | `embed__iframe` |
| Process List | `process_list__text`, `process_list__items[].content`, `process_list__items_content` |
| Slider | `slider__items[].content`, `slider__slides_content` |

Pass a rendered field or safe processed text in Drupal. In WordPress, sanitize prose in PHP with `wp_kses_post()` and mark the sanitized result safe inside a Twig capture in the integrating template. For an iframe, use the generated Embed iframe or a provider-specific allowlist. In standalone Twig, use a site-approved sanitizer before capturing the markup.

```twig
{% set intro %}{{ sanitized_intro_html|raw }}{% endset %}
{{ include('@layout/container/container.twig', {
  container__heading: section_title,
  container__text: intro,
}, with_context: false) }}
```

### Grouped media props

Move earlier 2.0 preview inputs into one object per media component. Use the unprefixed key inside the object. In the tables, a path such as `hero__image.src` means the `src` key in the `hero__image` object.

Pass `null` for an empty media object, or omit the object. Image source and alt can also be null individually. Normalize an empty Drupal `file_url()` result to `null` when building an Image object. Omit an unavailable Video title to let the parent use its fallback. Supply nonempty `src` and `alt` for a Logo, or omit the Logo object. Media and branding slots still accept rendered content.

#### Banner

| Earlier 2.0 prop | Object and key |
| --- | --- |
| `banner__image__alt` | `banner__image.alt` |
| `banner__image__decorative` | `banner__image.decorative` |
| `banner__image__fetchpriority` | `banner__image.fetchpriority` |
| `banner__image__height` | `banner__image.height` |
| `banner__image__sizes` | `banner__image.sizes` |
| `banner__image__src` | `banner__image.src` |
| `banner__image__srcset` | `banner__image.srcset` |
| `banner__image__width` | `banner__image.width` |
| `banner__video__pause_label` | `banner__video.pause_label` |
| `banner__video__play_label` | `banner__video.play_label` |
| `banner__video__poster` | `banner__video.poster` |
| `banner__video__show_placeholder` | `banner__video.show_placeholder` |
| `banner__video__sources` | `banner__video.sources` |
| `banner__video__title` | `banner__video.title` |
| `banner__video__tracks` | `banner__video.tracks` |
| `banner__video__unsupported_text` | `banner__video.unsupported_text` |

#### Footer

| Earlier 2.0 prop | Object and key |
| --- | --- |
| `footer__logo__alt` | `footer__logo.alt` |
| `footer__logo__height` | `footer__logo.height` |
| `footer__logo__src` | `footer__logo.src` |
| `footer__logo__url` | `footer__logo.url` |
| `footer__logo__width` | `footer__logo.width` |

#### Header

| Earlier 2.0 prop | Object and key |
| --- | --- |
| `header__logo__alt` | `header__logo.alt` |
| `header__logo__height` | `header__logo.height` |
| `header__logo__src` | `header__logo.src` |
| `header__logo__url` | `header__logo.url` |
| `header__logo__width` | `header__logo.width` |

#### Hero

| Earlier 2.0 input | Replacement |
| --- | --- |
| `hero__height: 'tall'` | `hero__height: 'three-quarters'` (75svh, the new default). Use `auto` explicitly to keep content height. |
| Media beside the copy | Set `hero__layout: 'split'` and keep `hero__media_alignment` for the side. The new default is `overlay`. |
| `hero__image__alt` | `hero__image.alt` |
| `hero__image__caption` | `hero__image.caption` |
| `hero__image__credit` | `hero__image.credit` |
| `hero__image__decorative` | `hero__image.decorative` |
| `hero__image__fetchpriority` | `hero__image.fetchpriority` |
| `hero__image__height` | `hero__image.height` |
| `hero__image__sizes` | `hero__image.sizes` |
| `hero__image__sources` | `hero__image.sources` |
| `hero__image__src` | `hero__image.src` |
| `hero__image__srcset` | `hero__image.srcset` |
| `hero__image__width` | `hero__image.width` |
| `hero__video__aspect_ratio` | `hero__video.aspect_ratio` |
| `hero__video__background` | `hero__video.background` |
| `hero__video__caption` | `hero__video.caption` |
| `hero__video__credit` | `hero__video.credit` |
| `hero__video__embed_url` | `hero__video.embed_url` |
| `hero__video__pause_label` | `hero__video.pause_label` |
| `hero__video__play_label` | `hero__video.play_label` |
| `hero__video__poster` | `hero__video.poster` |
| `hero__video__sources` | `hero__video.sources` |
| `hero__video__title` | `hero__video.title` |
| `hero__video__tracks` | `hero__video.tracks` |
| `hero__video__type` | `hero__video.type` |
| `hero__video__unsupported_text` | `hero__video.unsupported_text` |

#### Media Box

| Earlier 2.0 prop | Object and key |
| --- | --- |
| `media_box__image__alt` | `media_box__image.alt` |
| `media_box__image__caption` | `media_box__image.caption` |
| `media_box__image__credit` | `media_box__image.credit` |
| `media_box__image__decorative` | `media_box__image.decorative` |
| `media_box__image__fetchpriority` | `media_box__image.fetchpriority` |
| `media_box__image__height` | `media_box__image.height` |
| `media_box__image__loading` | `media_box__image.loading` |
| `media_box__image__sizes` | `media_box__image.sizes` |
| `media_box__image__sources` | `media_box__image.sources` |
| `media_box__image__src` | `media_box__image.src` |
| `media_box__image__srcset` | `media_box__image.srcset` |
| `media_box__image__url` | `media_box__image.url` |
| `media_box__image__width` | `media_box__image.width` |
| `media_box__video__aspect_ratio` | `media_box__video.aspect_ratio` |
| `media_box__video__autoplay` | `media_box__video.autoplay` |
| `media_box__video__caption` | `media_box__video.caption` |
| `media_box__video__credit` | `media_box__video.credit` |
| `media_box__video__embed_url` | `media_box__video.embed_url` |
| `media_box__video__loop` | `media_box__video.loop` |
| `media_box__video__pause_label` | `media_box__video.pause_label` |
| `media_box__video__play_label` | `media_box__video.play_label` |
| `media_box__video__poster` | `media_box__video.poster` |
| `media_box__video__sources` | `media_box__video.sources` |
| `media_box__video__title` | `media_box__video.title` |
| `media_box__video__tracks` | `media_box__video.tracks` |
| `media_box__video__type` | `media_box__video.type` |
| `media_box__video__unsupported_text` | `media_box__video.unsupported_text` |

#### Pull Quote

| Earlier 2.0 prop | Object and key |
| --- | --- |
| `pull_quote__image__alt` | `pull_quote__image.alt` |
| `pull_quote__image__height` | `pull_quote__image.height` |
| `pull_quote__image__sizes` | `pull_quote__image.sizes` |
| `pull_quote__image__src` | `pull_quote__image.src` |
| `pull_quote__image__srcset` | `pull_quote__image.srcset` |
| `pull_quote__image__width` | `pull_quote__image.width` |

#### Teaser

| Earlier 2.0 prop | Object and key |
| --- | --- |
| `teaser__image__alt` | `teaser__image.alt` |
| `teaser__image__caption` | `teaser__image.caption` |
| `teaser__image__credit` | `teaser__image.credit` |
| `teaser__image__decorative` | `teaser__image.decorative` |
| `teaser__image__fetchpriority` | `teaser__image.fetchpriority` |
| `teaser__image__height` | `teaser__image.height` |
| `teaser__image__loading` | `teaser__image.loading` |
| `teaser__image__sizes` | `teaser__image.sizes` |
| `teaser__image__sources` | `teaser__image.sources` |
| `teaser__image__src` | `teaser__image.src` |
| `teaser__image__srcset` | `teaser__image.srcset` |
| `teaser__image__title` | `teaser__image.title` |
| `teaser__image__width` | `teaser__image.width` |

#### Text with Media

| Earlier 2.0 prop | Object and key |
| --- | --- |
| `text_with_media__image__alt` | `text_with_media__image.alt` |
| `text_with_media__image__caption` | `text_with_media__image.caption` |
| `text_with_media__image__credit` | `text_with_media__image.credit` |
| `text_with_media__image__decorative` | `text_with_media__image.decorative` |
| `text_with_media__image__fetchpriority` | `text_with_media__image.fetchpriority` |
| `text_with_media__image__height` | `text_with_media__image.height` |
| `text_with_media__image__sizes` | `text_with_media__image.sizes` |
| `text_with_media__image__src` | `text_with_media__image.src` |
| `text_with_media__image__srcset` | `text_with_media__image.srcset` |
| `text_with_media__image__width` | `text_with_media__image.width` |
| `text_with_media__video__aspect_ratio` | `text_with_media__video.aspect_ratio` |
| `text_with_media__video__autoplay` | `text_with_media__video.autoplay` |
| `text_with_media__video__caption` | `text_with_media__video.caption` |
| `text_with_media__video__credit` | `text_with_media__video.credit` |
| `text_with_media__video__embed_url` | `text_with_media__video.embed_url` |
| `text_with_media__video__loop` | `text_with_media__video.loop` |
| `text_with_media__video__pause_label` | `text_with_media__video.pause_label` |
| `text_with_media__video__play_label` | `text_with_media__video.play_label` |
| `text_with_media__video__poster` | `text_with_media__video.poster` |
| `text_with_media__video__sources` | `text_with_media__video.sources` |
| `text_with_media__video__title` | `text_with_media__video.title` |
| `text_with_media__video__tracks` | `text_with_media__video.tracks` |
| `text_with_media__video__type` | `text_with_media__video.type` |
| `text_with_media__video__unsupported_text` | `text_with_media__video.unsupported_text` |

### Gallery and Slider

Gallery always renders a grid. Remove `gallery__type` for grid callers and update any custom selectors that qualify the grid with `[data-gallery-type="grid"]`. The grid keeps `gallery__columns`, `gallery__image_ratio`, image sizing, and larger views.

For callers that previously used `gallery__type: 'slider'`, install Slider and use its SDC ID. Rename the shared section and BEM inputs, the heading and introduction, and the following slider settings from `gallery__` to `slider__`.

- `slides_per_view`, `controls`, `pager`, `loop`, `autoplay`, and `autoplay_delay`
- `label`, `previous_label`, `next_label`, `pause_label`, `play_label`, `slide_label`, `pager_label`, `status_label`, and `keyboard_label`

Render the old image data through Image or Media Box and pass each result as `{ content: rendered_markup }` in `slider__items`. Set crop, sizing, and loading on the slide content. Slider uses “Slides” as its accessible name when the heading is omitted. Supply `slider__roledescription` and `slider__slide_roledescription` to translate the role descriptions.

Slider scrolls natively and uses CSS Scroll Snap. Replace overrides for `.swiper`, `.swiper-wrapper`, `.swiper-slide`, and Swiper's generated controls with the Slider viewport, track, slide, and pager classes and their `js-slider__*` hooks. Use `--slider-gap` for the slide gap. Replace `gallery.js` with the Slider behavior and use `emulsifySlider` and `emulsify-slider` for the behavior name and once key. Load `slider.js` as a regular Drupal behavior or enqueue it after the WordPress behavior shim. The CLI installs Slider with no Swiper package. Remove explicit Swiper CSS and module attachments when they only serve Slider.

The Slider props and `slider__slides_content` slot still apply. Update custom markup that assumes the controls appear only after attachment or that offscreen slides are removed from the keyboard order. The shipped stylesheet hides controls while scripting is disabled so readers can scroll through the slides.

### New components

- **Loading** is experimental in 2.0. Use a ring or bar for a pending task. Pass `loading__value` for known progress. Existing busy CTAs need no changes. [Loading and Drupal progress bars](../src/components/loading/loading.docs.js)
- **Hero** (stable) presents a page introduction with optional media and up to two calls to action. [Hero props](#hero)
- **Teaser** (stable) presents a single linked item in a grid or list, including a card style. [Card migration](#card--teaser)
- **Detail List** (stable) groups labels and values in a description list, with optional decorative icons. Pass facts in `detail_list__items` and follow-up content in `detail_list__suffix_content`. Use the shared container props for the section.
- **Aside** (stable) adds a compact list of supporting facts and up to two CTAs inside an existing layout. Set `aside__label` to distinguish complementary landmarks. Use `aside__list_content` to replace the list while keeping the CTAs.
- **Embed** (stable) presents a titled iframe or trusted widget with an optional aspect ratio. [Embed](#embed)
- **Form Input** is experimental in 2.0. It renders an individual labelled field or choice group, with optional help and validation feedback. [Forms](#forms)
- **Gallery** is experimental in 2.0. It presents image collections as a thumbnail grid with larger views powered by Offcanvas. [Gallery](../src/components/gallery/gallery.docs.js)
- **Page Title** (stable) supplies the page’s main heading with optional breadcrumbs, a lead, and media. [Page Title](#page-title)
- **Byline** is experimental in 2.0. Pass authors in `byline__authors`, publication and update dates in `byline__date` and `byline__updated`, and short details such as reading time in `byline__details`. Set `byline__size` to `small` for teasers and comments. For rendered CMS fields, use `byline__pictures_content`, `byline__authors_content` and `byline__date_content`. Leave “By” out of the names slot. [Byline](../src/components/byline/byline.docs.js)
- **Comments** is experimental in 2.0. Pass a thread in `comments__items` or rendered comments in `comments__items_content`. Keep each comment's ID and the reply link's attributes so permalinks and threaded replies still work. Pass the site's pager and form in `comments__pager_content` and `comments__form_content`. The CMS handles permissions, moderation and spam checks. [Drupal and WordPress examples](../src/components/comments/comments.docs.js)
- **Rating** is experimental in 2.0. Pass a score in `rating__value` and set `rating__max` for a scale other than five. The site rounds the score and supplies a localized review count in `rating__count`. Add `rating__url` to link the count to the reviews. [Rating](../src/components/rating/rating.docs.js)
- **Stats Group** (stable) presents labelled metrics and optional trends. [Stats Group](#stats-group)
- **Tags** (stable) groups topic labels or links, including removable links for applied filters. [Tags](#tags)
- **Slider** is experimental in 2.0. It presents rendered items in a native scroll-snapping row with optional arrows, pager, loop, and autoplay. It uses a local behavior and adds no npm package. [Slider](../src/components/slider/slider.docs.js)
- **Disclosure** is experimental in 2.0. Use its native `details` and `summary` for optional help, a Show More excerpt, or a few short sections without their own headings. A shared name lets one open at a time in supporting browsers. Pass trusted prose through `disclosure__content` and `disclosure__excerpt` for Text formatting. Pass rendered components through `disclosure__body_content` to preserve their styles. [Disclosure](../src/components/disclosure/disclosure.docs.js)
  - If you used an earlier 2.0 preview, install `assets/icons/arrow-down.svg` and check selectors that assumed the icon followed the label. Both styles now put the arrow first. Remove `--disclosure-border-color` from saved settings because the body no longer has a border. `--disclosure-color` sets the summary color and `--disclosure-color-hover` sets the arrow color on hover.
- **Footer** is experimental in 2.0. Place it after the main landmark for site branding, grouped navigation, social links, legal information, and an optional parent organization. Use the row or columns layout and supply normalized link groups through `footer__menus`. Basic and Home now use Footer in place of their Storybook-only partial. [Footer](../src/components/footer/footer.docs.js)
- **Section Navigation** is experimental in 2.0. Install `navigation/section` and pass a normalized tree in `section__items`. The landmark shows up to three levels, identifies the current page, and switches to a disclosure in narrow containers. The current branch starts open, and readers can expand other branches. [Section Navigation](../src/components/navigation/section/section.docs.js)
- **Tooltip** is experimental in 2.0. Give each panel a unique `tooltip__id`. Use a plain
  hint for a named control or a rich explanation for optional details. The icon-only Action
  Menu button uses the plain hint when available. See [Tooltip](../src/components/tooltip/tooltip.docs.js).
- **Action Menu** is experimental in 2.0. Give each card a unique `action_menu__id`. The ID,
  popover and placement now belong to `.action-menu__card`. Its `.action-menu__list` holds the
  actions. Replace the preview’s split button with a separate CTA or link the record title to Edit.
  Pass the title in `action_menu__heading` and use `action_menu__placement: beside` in a listing.
  Set `highlight: true` to move an action to a final band. Danger alone changes its ink.
  See the [dropbutton recipe](../src/components/action-menu/action-menu.docs.js).
- **Tab Navigation** is experimental in 2.0. Install `navigation/tab-navigation` to link related pages. Pass links in `tab_navigation__items` and optional `tab_navigation__secondary_items`. Use `current` for the page and `in_active_trail` for its parent. Keep Tabs for switching panels on one page. [Drupal local tasks and WordPress examples](../src/components/navigation/tab-navigation/tab-navigation.docs.js)
- **Jump Menu** is experimental in 2.0. Install `navigation/jump-menu` to link to headings or sections and mark the current area as readers scroll. Use the default list for formatted text or set `jump_menu__layout: 'bar'` for a sticky row of short links. Use `jump_menu__targets: 'sections'` to scan section elements. Pass `jump_menu__items` for links that also work without JavaScript. [Jump Menu](../src/components/navigation/jump-menu/jump-menu.docs.js)
- **Language Navigation** is experimental in 2.0. Install `navigation/language` for a list, two-language toggle, or dropdown of links to the current page’s translations. Supply endonyms and language tags through `language__items`. Each choice shows a badge with its primary language subtag. [Language Navigation](../src/components/navigation/language/language.docs.js)
- **Back to Top** is experimental in 2.0. Install `back-to-top` and place the fragment link after long content. Add a focusable target before the page’s first keyboard control. Activation scrolls smoothly with JavaScript when the reader allows motion. [Back to Top](../src/components/back-to-top/back-to-top.docs.js)
- **Process List** is experimental in 2.0. Pass step headings and trusted rich text in `process_list__items`. Use the default numbered style for procedures or `process_list__style: 'timeline'` for dated milestones. The default layout stays vertical. Set `process_list__layout` to `horizontal` for two to six steps when each has 13rem plus 1rem between steps. Vertical timelines can alternate sides from 64rem with `process_list__alternate: true`. Keep items in reading order. [Process List](../src/components/process-list/process-list.docs.js)
- **Error Summary** is experimental in 2.0. Pass validation messages and their field IDs in `error_summary__items`. It takes focus after a failed submission and links each message to its control. [Error Summary](../src/components/forms/error-summary/error-summary.docs.js)

### Translatable labels

Set the label or text props in the integration when a page uses a different language. Translate in Drupal with `|t` or in WordPress with `__()` and the theme's text domain. The shared templates supply the English defaults below.

The component Docs tab now calls this section **Integration**. The **Drupal** and **WordPress** subsections cover data mapping, attributes, slots, and translated labels.

#### New props

| Prop | English default |
| --- | --- |
| `announcement__dismiss_label` | Dismiss announcement |
| `announcement__emergency_label` | Emergency |
| `announcement__important_label` | Important |
| `aside__fallback_label` | Related information |
| `audio_player__error_text` | Unable to load audio |
| `audio_player__fallback_link_text` | Your browser does not support audio playback. Open the audio file. |
| `audio_player__mute_label` | Mute |
| `audio_player__pause_label` | Pause |
| `audio_player__play_label` | Play |
| `audio_player__seek_label` | Seek |
| `audio_player__seek_value_label` | `%1$s of %2$s` |
| `audio_player__unsupported_text` | Your browser does not support audio playback. |
| `audio_player__volume_label` | Volume |
| `banner__video.pause_label` | Pause video |
| `banner__video.play_label` | Play video |
| `banner__video.unsupported_text` | Your browser does not support HTML video. |
| `base__submenu_label` | submenu |
| `byline__and_label` | and |
| `byline__by_label` | By |
| `byline__separator_label` | `,` |
| `byline__updated_label` | Updated |
| `code__label` | Code sample |
| `code__copy_label` | Copy |
| `code__copied_label` | Copied |
| `code__copy_failed_label` | Copy failed |
| `code__expand_label` | Show all lines |
| `code__collapse_label` | Show fewer lines |
| `comments__by_label` | By |
| `comments__comment_label` | `Comment by @name` |
| `comments__empty` | No comments yet. |
| `comments__form_heading` | Leave a comment |
| `comments__heading` | Comments |
| `comments__reply_label` | Reply |
| `comments__reply_to_label` | `Reply to @name` |
| `container__pause_label` | Pause background motion |
| `container__placeholder_text` | Placeholder content |
| `cta__new_tab_label` | (opens in a new tab) |
| `disclosure__less_label` | Show less |
| `disclosure__more_label` | Show more |
| `error_summary__heading` | There is a problem |
| `footer__identifier_label` | Parent organization |
| `footer__nav_label` | Footer |
| `footer__social_label` | Social media |
| `forms__required_label` | (required) |
| `header__close_label` | Close |
| `header__search__landmark_label` | Site search |
| `header__search__submit_label` | Search |
| `header__search__toggle_label` | Search |
| `header__submenu_label` | submenu |
| `hero__background_video_label` | Background video |
| `hero__video.pause_label` | Pause video |
| `hero__video.play_label` | Play video |
| `hero__video.unsupported_text` | Your browser does not support HTML video. |
| `hero__video_label` | Hero video |
| `jump_menu__heading` | On this page |
| `main__submenu_label` | submenu |
| `media_box__video.pause_label` | Pause video |
| `media_box__video.play_label` | Play video |
| `media_box__video.unsupported_text` | Your browser does not support HTML video. |
| `offcanvas__close_label` | Close |
| `offcanvas__heading_fallback_text` | Details |
| `pager__fallback_label` | Pagination |
| `pager__first_label` | First page |
| `pager__last_label` | Last page |
| `pager__more_next_label` | More next pages |
| `pager__more_previous_label` | More previous pages |
| `pager__next_label` | Next page |
| `pager__page_label` | Page |
| `pager__previous_label` | Previous page |
| `rating__label` | `@value out of @max` |
| `section__label` | Section navigation |
| `section__toggle_label` | In this section |
| `status__dismiss_label` | Dismiss |
| `status__error_label` | Error |
| `status__info_label` | Information |
| `status__landmark_label` | Status messages |
| `status__success_label` | Success |
| `status__warning_label` | Warning |
| `table__scroll_fallback_label` | Scrollable table |
| `tags__remove_label` | Remove filter: |
| `video__pause_label` | Pause video |
| `video__play_label` | Play video |
| `video__unsupported_text` | Your browser does not support HTML video. |

#### Existing props with English defaults

| Prop | English default |
| --- | --- |
| `accordion__collapse_all_label` | Collapse all |
| `accordion__controls_label` | Accordion controls |
| `accordion__expand_all_label` | Expand all |
| `audio_player__label` | Audio player |
| `audio_player__transcript_label` | Read the transcript |
| `banner__video.title` | Banner video |
| `base__label` | Navigation |
| `base__toggle_label` | Menu |
| `breadcrumbs__label` | Breadcrumb |
| `header__menu_label` | Menu |
| `header__nav_label` | Main navigation |
| `header__search__label` | Search this site |
| `header__skip_label` | Skip to main content |
| `main__label` | Main navigation |
| `main__toggle_label` | Menu |
| `media_box__video.title` | Video player |
| `placeholder__text` | Placeholder |
| `search__label` | Search this site |
| `search__landmark_label` | Site search |
| `search__submit_label` | Search |
| `search__toggle_label` | Search |
| `social__label` | Social media |
| `tabs__label` | Tabbed content |
| `video__title` | Video player |

### Twig attributes and classes

Pass plain attribute maps in the component's own `<block>__attributes` prop, including for nested items and form partials. A Drupal integration converts its Attribute object before including the component ID with an isolated context. WordPress and standalone Twig callers can supply ordinary arrays or maps.

```twig
{{ include('my_theme:offcanvas', {
  offcanvas__attributes: attributes.toArray(),
  offcanvas__heading: node.field_heading.value,
}, with_context: false) }}
```

In a PHP component render array, put the map in `#props`.

```php
$build = [
  '#type' => 'component',
  '#component' => 'my_theme:offcanvas',
  '#props' => [
    'offcanvas__attributes' => $attributes->toArray(),
    'offcanvas__heading' => $heading,
  ],
];
```

Container-based sections put these attributes on the container's outer element. Table puts them on its scroll wrapper. Image and Logo put them on whichever element is outermost in that variant. Update selectors that relied on caller attributes landing on an inner element. A caller-supplied outer ID takes precedence over the generated root ID. Keep component instance ID props unique when they key internal controls or labels.

Set `<block>__blockname` to nest a component or layout primitive under a parent block. For example, `cta__blockname: 'card'` produces `card__cta` and keeps `cta` for the component's own styles. Use `<block>__additional_classes` to append classes without renaming the block.

Set `<block>__base_class` to replace the component's root and element BEM names. Style the new names in the theme. Static `js-` hooks continue to work. Base Navigation adds the shared `base-menu` and `base-menu__*` classes to its extenders for structural styles.

#### JavaScript hooks

Use the new hooks in behaviors and in custom markup that replaces part of a component.

| Component | Previous behavior selector | JavaScript hook |
| --- | --- | --- |
| Accordion | `[data-accordion]`, `[data-accordion-item]`, `[data-accordion-toggle]`, `[data-accordion-controls]`, `[data-accordion-static-heading]` | `.js-accordion`, `.js-accordion__item`, `.js-accordion__toggle`, `.js-accordion__controls`, `.js-accordion__static-heading` |
| Accordion | `button[data-accordion-bulk]` | `.js-accordion__bulk` |
| Announcement | `.announcement`, `[data-announcement-dismiss]` | `.js-announcement` on the outer section, `.js-announcement__dismiss` on the close button |
| Container | `.container` | `.js-container` |
| Header | `[data-header]`, `[data-header-bar]`, `[data-header-drawer]`, `[data-header-menu]`, `[data-header-nav-drawer]`, `[data-header-nav-home]` | `.js-header`, `.js-header__bar`, `.js-header__drawer`, `.js-header__menu`, `.js-header__nav-drawer`, `.js-header__nav-home` |
| Navigation | `[data-menu]`, `[data-menu-root-panel]`, `[data-menu-fallback-label]` | `.js-menu`, `.js-menu__root-panel`, `.js-menu__fallback-label` |
| Navigation | `button[data-menu-toggle]`, `[data-menu-collapse-on-overflow]`, `.base-menu__list`, links discovered by element | `.js-menu__toggle`, `.js-main-nav`, `.js-menu__list`, `.js-menu__link` |
| Offcanvas | `[data-offcanvas]`, `[data-offcanvas-trigger]`, `[data-offcanvas-close]`, `dialog` | `.js-offcanvas`, `.js-offcanvas__trigger`, `.js-offcanvas__close`, `.js-offcanvas__dialog` |
| Search | `[data-search]`, `[data-search-panel]`, `[data-search-toggle]`, inputs discovered by element | `.js-search`, `.js-search__panel`, `.js-search__toggle`, `.js-search__input` |
| Status | `.status`, `.status__message`, `[data-status-dismiss]` | `.js-status`, `.js-status__message`, `.js-status__dismiss` |
| Table | `[data-table-scroll-label]`, `table` | `.js-table__scroll`, `.js-table__table` |
| Tabs | `.tabs[data-tabs-display]`, `.tabs__nav`, `[role="tab"]`, `.tabs__panels`, `[role="tabpanel"]` | `.js-tabs`, `.js-tabs__nav`, `.js-tabs__tab`, `.js-tabs__panels`, `.js-tabs__panel` |
| Tags | `.tags__link[data-tag-custom-color]` | `.js-tags__link` |
| Video | `[data-video-player]` | `.js-video` for the component root and `.js-video__player` for the focus fallback inside it. |
| Video | `.video__media` | `.js-video__media` on the native video or iframe. |
| Video | `[data-video-toggle]` | `.js-video__toggle` for the background play and pause control. Use `.js-video__placeholder` and `.js-video__play` for the optional foreground overlay and its play button. |

BEM styling classes remain available. Keep the data attributes that supply behavior values or state, including `data-accordion-bulk`, `data-menu-toggle`, `data-menu-collapse-on-overflow`, `data-table-scroll-label`, and `data-tag-custom-color`. Where a data attribute served only to locate an element, use the corresponding class in the table.

#### Behavior names and once keys

Update references on `Drupal.behaviors` and calls such as `once.remove()` in themes that override or detach behaviors. The names below use the component's stock `js-` block, including when a theme sets `__base_class`.

| Component | Previous behavior | 2.0 behavior | Previous once key | 2.0 once key |
| --- | --- | --- | --- | --- |
| Accordion | `accordion` | `emulsifyAccordion` | `accordion`, `accordion-fragment`, `accordion-toggle` | `emulsify-accordion`, `emulsify-accordion-fragment`, `emulsify-accordion-toggle` |
| Tooltip | | `emulsifyTooltip` | | `emulsify-tooltip` |
| Action Menu | | `emulsifyActionMenu` | | `emulsify-action-menu` |
| CTA disclosure | | `emulsifyCta` | | `emulsify-cta-toggle` |
| Base Navigation | `menuToggle` | `emulsifyMenu` | `emulsify-menu`, `emulsify-menu-toggle` | `emulsify-menu` |
| Main Navigation | `mainNav` | `emulsifyMainNav` | `emulsify-main-navigation` | `emulsify-main-nav` |
| Search | `headerSearch` | `emulsifySearch` | `emulsify-search` | `emulsify-search` |
| Tabs | `tabs` | `emulsifyTabs` | `emulsify-tabs` | `emulsify-tabs` |
| Tags | `tags` | `emulsifyTags` | `emulsify-tag-color` | `emulsify-tags-color` |
| Forms | New | `emulsifyForms` | New | `emulsify-forms` |
| Form Input | New | `emulsifyFormInput` | New | `emulsify-form-input` |
| Container | `containerViewportState` | `emulsifyContainer` | `container-viewport-state` | `emulsify-container` |

Announcement, Header, Offcanvas, Status, Table, and Video keep their behavior names and once keys.

### Button and Link → CTA

The `cta` schema name is **Call to Action**.

Existing CTAs retain their variant and dimensions. Set `cta__tone: danger` for a destructive action and
`cta__size: small` for a compact one. For Forms submit buttons, pass `button--danger` or `button--small`
in the class list. Explicit CTA props take precedence. Continue to use `--cta-*` hooks for project overrides.

Buttons can opt into `cta__busy` and a translated `cta__busy_label`. Dispatch `emulsify:set-busy` with `detail: { busy }` around requests. [CTA integration](../src/components/cta/cta.docs.js) shows how to avoid a second Drupal AJAX progress indicator and how to clear the state in WordPress.

Use the CTA component ID for calls to action. Use a plain anchor for in-text links and let the Base stylesheet supply the themed underline, hover, and focus styles. Update Storybook links to Components → CTA.

| Button or Link input | CTA input |
| --- | --- |
| `button__content`, `link__content` | `cta__text` for a text label. Override the `cta__content` block for a custom label. |
| `button__href`, `button__attributes.href`, `link__url` | `cta__url` as a URL string. |
| `button__element` | `cta__element` accepts `a`, `button`, or `span`. CTA defaults to `a`, so specify `button` for in-page actions. |
| `button__type` | `cta__button_type` sets the native `type` attribute in place of `button-action`. Use `button`, `submit`, or `reset`. The default `button` does not submit the enclosing form. |
| `button__style`, `button__modifiers`, `link__modifiers`, `link__style` | `cta__modifiers` accepts `primary`, `secondary`, `link`, and `clean` as appearance choices. Use `primary` for a filled button and `link` for a text-style CTA. |
| `button__icon.name`, `button__icon.left`, `button__icon.right` | Pass the icon name to `cta__icon` and use `cta__icon_position: 'left'` or `'right'`. |
| `button__external`, `link__external` | `cta__open_in_new_tab`. CTA adds the target, safe `rel` values, and an accessible new-tab notice. |
| `button__blockname`, `link__blockname` | `cta__blockname` |
| `button__additional_classes`, `link__additional_classes` | `cta__additional_classes`. Use it for any old base class needed by local code. |
| `button__attributes`, `link__attributes`, standalone ARIA values | `cta__attributes`. Use `aria-label` to label an icon-only CTA. Use `disabled` for a disabled button. |

Keep old style-only values such as `filled` out of `cta__button_type`. Set a CTA appearance modifier instead. Use `cta__attributes` for native and ARIA state and the `cta__content` slot for custom label markup. CTA uses the inherited light or dark color roles. Remove inverse or dark appearance modifiers when migrating.

Pass relative URLs or HTTP, HTTPS, email, and telephone URLs in `cta__url`. The `cta__link` render-array prop is removed. Resolve the route, query, and fragment before passing `cta__url`. Pass the link title in `cta__text` and HTML options in the plain `cta__attributes` map. Apply access checks and preserve cache metadata in the Drupal integration. Include the new-tab notice in any accessible name you supply through `aria-label` or `aria-labelledby`. The CTA story that used a render array is now Caller Attributes.

#### CTA disclosure buttons

Pass a region ID in `cta__controls` on a CTA button. The `.js-cta` hook identifies the disclosure. Set `cta__expanded` to start open after enhancement, `cta__collapse` to `until-found` for findable collapsed content, or `cta__close_on_escape` to dismiss and return focus on Escape. The default markup keeps the region visible before attachment. Passing `cta__attributes: { hidden: false }` now shows the button from first paint. Render the region in the matching state and provide a readable fallback when scripting is disabled.

Accordion, Base Navigation, and Search use the shared `emulsifyCta` behavior. Add the built CTA script to custom asset lists that load those components outside Drupal. Use the `emulsify-cta-toggle` once key for shared disclosure state. Component-specific hooks and focus behavior remain available. Dispatch `emulsify:set-expanded` with `detail: { expanded }` on the CTA button when changing disclosure state, and listen to `emulsify:toggle` for the resulting state.

### Heading, Text, Pull Quote, and Code

| 1.x template or prop | 2.0 replacement |
| --- | --- |
| `@components/typography/heading/heading.twig` | `'emulsify-ui-kit:heading'` |
| `heading`, `heading_url`, `heading_link_*` | `heading__content`, `heading__url`, and `heading__link_*` |
| `@components/typography/text/text.twig` and `paragraph.twig` | `@components/text/_text.twig`. Pass `text__element: 'div'` for block markup or `p` for a paragraph. Map `paragraph_*` to the corresponding `text__*` props. |
| `@components/text/text.twig` block `text_content` | `text__formatted_content`. Use processed Drupal markup or a render array in `text__content` for a whole formatted value. |
| `text_field__heading`, `text_field__container_modifiers` | `text__heading`, `text__container__modifiers` |
| `@components/typography/text/blockquote.twig`, `@components/blockquote/blockquote.twig` | `'emulsify-ui-kit:pull-quote'` |
| `blockquote__content`, `blockquote__quote` | `pull_quote__quote` for the prop and `pull_quote__quote_content` for the slot. |
| `blockquote__cite`, `blockquote__attribution` | `pull_quote__name` for a speaker or author. Use `pull_quote__attribution_content` for rendered attribution, including a work title in `<cite>`. |
| `blockquote__style: 'bar-left'` or `'bar-right'` | `pull_quote__style: 'bar'`. The rule sits at the inline start. |
| `blockquote__style: 'quote-left'` | `pull_quote__style: 'quote-mark'`, the new default. |
| `blockquote__aria_label` | Pass `aria-label` through `pull_quote__attributes` when the section needs a name. |
| `@components/typography/text/code.twig` | `'emulsify-ui-kit:code'` |
| `code_content` | `code__content` for literal source and `code__snippet_content` for author-controlled markup. Pass raw source text so the escaping preserves HTML tags and indentation. |

Use `heading__level` for the document outline and a modifier such as `h3` or `display` for visual size. Linked headings use the Base anchor treatment. The `typography` component directory and CLI group have been removed.

The Code block class and `code__attributes` now belong to an outer wrapper. Update `pre.code` selectors to `.code__pre` and target `.code__pre > code` when styling the source. Move the name of the scroll region to `code__label`. Copy is on by default and appears after the Code behavior attaches. Set `code__show_copy_button: false` to omit it. Set `code__max_lines` to cap the initial height of long snippets.

Text applies the shared Table styles to editor-authored tables and formats figure captions. Drupal CKEditor saves tables with native captions. For a table that needs horizontal scrolling in every browser, render it inside a focusable wrapper named by its caption. The Text Docs show the wrapper markup.

The CLI installs Pull Quote as `pull-quote`. It owns a section with content width, one spacing unit, and an inherited colorway by default. The caller's `pull_quote__attributes` go on the outer section, and the `.pull-quote` BEM block styles the figure. Pass a name and subtitle as `pull_quote__name` and `pull_quote__subtitle`. The optional image can be an avatar in the caption or a portrait beside the quotation.

### Icon and List

- Include the Icon component ID in place of the former `@components/icons/_icon.twig`. Icon inlines the SVG file from `assets/icons/`. Register `assets: assets` under `components.namespaces` in your theme's `.info.yml` if the namespace is missing.
- For meaningful icons, set `icon__decorative: false` and supply a title. Set a distinct `icon__id` per rendered instance to derive stable title and description IDs. For decorative icons, use `icon__decorative: true`.
- The kit's interface SVGs use Material Symbols artwork under their existing filenames. Review custom sizing against the redrawn symbols. The Video placeholder play icon and navigation submenu chevrons use 32 px SVG boxes to account for the artwork's padding. Find source and license information in [the icon provenance file](../assets/icons/README.md).
- Change `@components/lists/list.twig` to the List component ID. Change `@components/lists/_list-item.twig` to `@components/list/_list-item.twig`. Rename `list__addition_classes` to `list__additional_classes`. `list__content` and `list__item__content` remain available for embeds.
- Pass list entries as text or `{ content, children? }` objects. A nested list goes in `children` with its own `type`, `items`, and optional `modifiers`. Standalone lists show native markers by default. Scoped navigation lists retain their marker-free treatment.
- The schema now declares `list__items[].children.items` as an array or `null`. Drupal checks the array but no longer checks each nested entry. Pass the same text or objects at every depth and validate nested entries in the application. Existing Twig calls still work.
- Set `list__icon` on an unordered list to use a shared icon. An item's `icon` overrides it and `icon_label` adds text for a meaningful icon. Set `list__icon_status` to assign a status color. Ordered lists keep their numbers.

### Image and Video

Image and Logo sources and Video sources, caption tracks, and posters now accept relative URLs or `http` and `https`. Replace values with other schemes with a supported URL.

| 1.x input | 2.0 replacement |
| --- | --- |
| `responsive-image.twig`, `_responsive-image.twig`, `_image.twig`, `_picture.twig`, `_figure.twig` | Include the Image component ID. Import Storybook examples from `image.component.yml`. |
| `output_image_tag`, `card__image__output_image_tag` | Pass `image__sources` for picture candidates. The Image template picks the appropriate element. |
| `responsive_image_blockname` | `image__blockname` |
| `image__show_caption` | `image__show_caption` controls whether the caption is shown. |
| `image__show_copyright`, `image__copyright` | `image__show_credit`, `image__credit` |
| `video__urls` | `video__sources`, an array of `{ src, type? }` objects. |
| `video_content` HTML or slot, `video_embed` block | Pass a rendered player to `video__media_content`. Use `video__embed_url` and `video__title` to let Video generate the iframe instead. |
| `video__show_placeholder`, `playback-button.twig` | Set `video__show_placeholder: true` for the built-in play overlay. Pass `video__placeholder_src` for its image or use `video__poster` as the fallback. |
| `video__placeholder` block | Move rendered artwork to `video__placeholder_content`. Set `video__show_placeholder: true` and keep Video's built-in play control. |
| `video_object__attributes` for autoplay and loop | Use the dedicated video props. Use `video__attributes` for the outer element. |
| `video__show_caption`, `video__show_copyright`, `video__copyright` | Keep `video__show_caption`, rename `video__show_copyright` to `video__show_credit`, and pass `video__copyright` as `video__credit`. A show flag defaults to true. |
| `video-html5.yml`, `video-embed.yml`, `playback.js`, `video-embed.js` | Use `video.component.yml` and `video.js`. |

Supply `image__src` and non-whitespace `image__alt` when the component generates an informative image. Use `image__decorative: true` for a decorative image, whose alternative can be empty. Both props accept `null` from empty fields. With no source or rendered media, Image renders nothing. Image fills its container and preserves its aspect ratio. Use `image__srcset` and `image__sizes` to supply candidates sized for the widest display. Give videos a descriptive title and supply caption tracks for meaningful audio.

Use `image__fetchpriority` to set `high` or `low` on a generated image. A high-priority image always loads eagerly. Hero defaults the `fetchpriority` key in `hero__image` to `high`. Set it to `auto` to let the browser choose the priority. Banner, Teaser, Media Box, and Text with Media forward `fetchpriority` from their image objects when supplied.

In 1.x, omitted image show flags hid caption and copyright text. In 2.0, both flags default to true. Set a flag to false to keep supplied text or slot content hidden. A shown caption or credit with content creates the figure.

Use `image__media_content` for a trusted, rendered `<img>` or `<picture>` from the integration. The slot replaces the raw media props and may be used without `image__src` or `image__alt`. Image wraps the supplied markup in `image__media` and applies `image__attributes` to the outermost element. The integration owns the safe URLs and alternative text within the rendered markup. Use `image__caption_content` and `image__credit_content` to supply rendered markup in place of the default caption and credit spans. The corresponding show flags apply to both forms. Pass the slot values by name or override their blocks with Twig `embed`.

Use Show Caption and Show Copyright in the Image story to preview its figure. The Image docs and render tests cover decorative images. The `image__decorative` option remains available in templates.

`video__aspect_ratio` now sizes both HTML5 and embedded players and accepts `9:16` along with `16:9`, `4:3`, and `1:1`. Use `video__preload` to set the native player's preload hint and `video__tracks` for timed captions, subtitles, or descriptions. A shown caption or credit with text creates a figure. Update style overrides from `.video__wrap` to `.video__player` and use `.video__figcaption` for the caption and credit group.

Use `video__media_content` for trusted markup from a CMS field formatter or template. Supply one playable `<video>` or `<iframe>` and include its accessible name and any controls or captions in the supplied markup. The slot replaces `video__sources` and `video__embed_url`. Use `video__placeholder_content` for rendered artwork when the foreground overlay is enabled. It replaces the generated preview image, while Video supplies the play button. Pass slot variables by name or override the two blocks with an isolated Twig `embed`. See [Video integration examples](../src/components/video/video.docs.js).

Foreground video uses the player's own controls after the optional overlay is dismissed. Move any selectors for the old play and pause toggle to `.js-video__toggle` for background playback. The overlay now uses `.js-video__play` for one-time activation. The single Video story covers both player types through its Controls panel.

### Card → Teaser

Replace the `card` SDC or `@components/card/card.twig` include with the Teaser component ID. Set `teaser__style: 'card'`.

| Card input | Teaser input |
| --- | --- |
| `card__heading`, `card__subheading` | `teaser__heading`, `teaser__subheading`. Set `teaser__heading_level` to match the page outline. |
| `card__body` | `teaser__content` for plain text, or the `teaser__summary_content` slot for formatted copy. |
| `card__heading__link`, `card__link__url` | `teaser__url`. Use the heading destination when both were set. |
| `card__link__text` | `teaser__ctas: [{ content: 'Read more' }]` for a visible cue to the heading link. |
| `card__image__src`, `card__image__alt`, responsive candidates | Use `src`, `alt`, and responsive image keys in `teaser__image`. For decorative media, set `decorative: true`. |
| `card__img` block | `teaser__media_content` slot. |
| `horizontal` modifier | `teaser__layout: 'inline'`, with `teaser__media__alignment` to place the media. |
| `card__blockname`, `card__modifiers`, `card__extra_classes` | `teaser__blockname`, `teaser__modifiers`, `teaser__additional_classes`. |

The heading carries the primary destination. Move secondary destinations from the old Card subheading to `teaser__links`, or use `teaser__file` for a download. Each adds a separate tab stop. Keep `teaser__ctas` for visual link cues. Omit the media source or set `teaser__show_media: false` to hide the media. Replace custom Card element classes with Teaser selectors and its local custom properties.

Set `teaser__preset` to `event`, `publication`, `navigation`, `profile`, or `result` for content and layout defaults. An omitted preset keeps the standard Teaser. Use Navigation for a card whose whole surface opens one destination. It omits independent actions, uses the image props for media, and treats the summary as plain text. [Teaser presets](../src/components/teaser/teaser.docs.js)

All five styles support both layouts. Inline can place media beside the copy at 40 rem of teaser width. Postcard now takes the inverse surface and gives plain photos a diagonal edge. Spotlight uses a raised panel in the surrounding colorway and overlaps plain photos. Check any theme overrides written for the earlier Postcard and Spotlight surfaces.

For Event, pass `teaser__date: { datetime, label }`. Remove `month` and `day` from prerelease integrations and supply one full localized date in `label`. The visible date now follows the heading and falls back to `datetime` when the label is missing. Replace any styling for the removed `.teaser__date-month`, `.teaser__date-day`, or `.teaser__date-label` selectors with `.teaser__date`.

Update selectors that targeted CTA labels, downloads, or link lists as direct children of `.teaser__content`. They now sit inside `.teaser__actions` when present.

### Media Box

Pass `media_box__heading_level` as an integer from 2 through 6 or null.

- Rename the `media_box__media` slot to `media_box__media_content`. Use `src` and `alt` in `media_box__image` for images. Use `sources` or `embed_url` and a descriptive `title` in `media_box__video` for video. Supply real sources in place of the old demo placeholders. Pass `caption` and `credit` in the matching media object. Include attribution in custom slot markup when overriding the media.

### Text with Image → Text with Media

| 1.x input | 2.0 replacement |
| --- | --- |
| `text-with-image` ID or `@components/text-with-image/text-with-image.twig` | `'emulsify-ui-kit:text-with-media'` |
| `text_with_image__*` props | Use the same suffix with `text_with_media__`. Pass `text_with_media__heading_level` as an integer from 2 through 6 or null. |
| `text_with_image__image` slot | `text_with_media__media_content`, or supply a `text_with_media__image` object. |
| `text_with_image__caption` and `text_with_image__copyright` | Use the `caption` and `credit` keys in `text_with_media__image`. Omit either value to hide it. |
| `text_with_image__show_captions` | Pass only the caption and credit values you want to display. |
| `text_with_image__position` | `text_with_media__media_alignment` with `left` or `right`. Update selectors to `data-media-alignment`. |
| `text_with_image__focus: 'image'` | `text_with_media__focus: 'media'`. Values `equal` and `text` keep their meaning. |
| `text_with_image__width` | Choose `narrow`, `content`, `wide`, or `full` with `text_with_media__width`. |
| `text_with_image__link__content` and `text_with_image__link__url` | An item in `text_with_media__ctas` with `content` and `url`. |

The component's default class is `text-with-media`. Update your block and element selectors. The `__header` and `__body` elements replace the former `__content` wrapper. Use the shared Container props for width, colorway, spacing, and the section anchor.

The heading and overline come first, followed by the media, then body copy and actions. Review integrations that assumed body copy and action links would precede media in reading order and narrow layouts.

Use `text_with_media__display` to choose `side-by-side` (the default), `text-wrap`, or `spotlight`. Use `text_with_media__media_type: 'video'` with a `text_with_media__video` object for a native or embedded video. Image remains the default media type. The `text_with_media__media_content` slot replaces either built-in media type.

### Call to Action → Callout

| Call to Action input | Callout input |
| --- | --- |
| `call-to-action` SDC, `@components/call-to-action/call-to-action.twig` | `'emulsify-ui-kit:callout'` |
| `call_to_action__heading`, `call_to_action__overline`, `call_to_action__text` | Match the suffix under the `callout__` prefix. Set `callout__heading_level` to match the page outline. |
| `call_to_action__button__text`, `call_to_action__button__url` | `callout__ctas[0].content` and `callout__ctas[0].url` |
| `call_to_action__theme: 'white-bg'` or `'light-blue-bg'` | Use `callout__colorway: 'cast-iron'` and `callout__colorway__variation`, with `--callout-background` scoped to the panel for a custom fill. |
| `call_to_action__blockname`, `call_to_action__modifiers` | `callout__blockname`, `callout__modifiers` |

Callout forwards the shared container props and supports two CTAs. Its styles use the `.callout` BEM block.

### Banner

| 1.x input | 2.0 replacement |
| --- | --- |
| `banner__link_items` | `banner__ctas` with up to two items containing `content` and `url`, plus optional `icon` and `icon_position`. A single action uses the filled primary style. Two render as stacked links with their icons on the right. |
| `banner__heading__level` | `banner__heading_level` as an integer from 2 to 6. Set it to 4 to keep the old default level. |
| `banner__image` | Supply a `banner__image` object with `src` and meaningful `alt`. Set its `decorative` key to `true` for decorative images. Image is the default media type. |
| `banner__video` | Use `banner__media_type: 'video'` and a `banner__video` object with `sources` as a list of `{ src, type? }` objects. Supply `title` and caption tracks in the object for meaningful audio. |
| `banner__media` and `banner__media_caption` blocks | `banner__media_content` and `banner__media_caption_content` slots. The media slot takes priority over the selected media type. |
| `banner__container_modifiers` | `banner__container__modifiers` |
| Default narrow width and dark variation | Set `banner__width: 'narrow'` and `banner__colorway__variation: 'dark'` to preserve those defaults. The new default is wide and inherits the surrounding colorway. |

Select `image`, `video`, or `none` with `banner__media_type`. Integrations that previously relied on Banner choosing a video from the presence of sources must select `video` explicitly. In Color Block, video starts paused with native controls. Set `show_placeholder: true` in `banner__video` for a play overlay that uses the poster when available.

`banner__style` defaults to `color-block`. From the medium container breakpoint, media fills about two-thirds of the row to the left of a copy panel in the opposite variation of the same named colorway. At narrower widths, the media sits above the copy. Remove `banner__media_alignment` from integrations drafted against earlier 2.0 prereleases. Use `banner__alignment` to align copy and actions and position the Overlay panel at wider widths. Spacing now defaults to `two`. Pass `banner__spacing: 'one'` for the former 2.0 spacing. Set `banner__texture: 'none'` to turn off the default Dot Grid texture.

Set `banner__style: 'overlay'` with a valid image URL or native video source to fill the outer Container with decorative media. Overlay video loops muted, uses its poster as a fallback, and provides a play and pause control that respects reduced motion. The texture sits above the gradient and media. The copy panel and any caption stay within the configured inner width. Overlay still works with a gradient alone. Without a gradient or a valid source, Banner falls back to Color Block. Custom media always uses Color Block.

Pass a unique `banner__id` for a stable `#section-{id}` anchor and, when a heading is present, its accessible section label. Use Banner’s Media Type control to preview Image, Video, or None.

### Announcement

- Replace `announcement__title` with `announcement__heading` and `announcement__heading__level` with the integer `announcement__heading_level`.
- Replace `announcement__button_text` and `announcement__button_url` with the `content` and `url` fields in `announcement__ctas`. Replace `additional_attributes` with `announcement__attributes`.
- Supply plain text in `announcement__content`. Set `announcement__type` to `normal`, `important`, or `emergency`. Remove `announcement__icon` and `announcement__show_icon`. The types use `circle-info`, `triangle-exclamation`, and `circle-exclamation` respectively.
- Announcement is now a Container section with wide content (`announcement__width: 'wide'`), half spacing (`announcement__spacing: 'half'`), and a painted background (`announcement__show_background: true`). For an existing light or dark notice, use `announcement__colorway__variation` with the corresponding colorway. Omit both colorway props to inherit.
- Replace `announcement__variant` and `announcement__status` with the editorial type. Use Normal for former default and tinted notices and for informational notices that do not require extra emphasis. Choose Important by editorial priority, such as a deadline or service interruption. Move an existing emergency variant to `announcement__type: 'emergency'`.
- Translate the visible `announcement__important_label` and `announcement__emergency_label`. Remove the old info, success, warning, and error label props. Use Status for platform messages, including Drupal's messages block.
- Pass an optional, unique `announcement__id` for the `#section-{id}` anchor and a heading-labelled section. Use `announcement__container__modifiers` to add Container modifiers alongside `announcement`.
- `announcement__attributes`, `.js-announcement`, `data-announcement-type`, and `data-announcement-dismissible` belong to the outer section. Switch selectors from `data-announcement-variant` or `data-announcement-status` to `data-announcement-type` and from `.announcement__status-label` to `.announcement__type-label`. The inner element carries the BEM block, its modifiers, and `announcement__additional_classes`.
- Set `announcement__dismissible: true` for the icon-only close button on Normal or Important. Its accessible name joins `announcement__dismiss_label` with the heading. By default, dismissal lasts for the current page load. Focus moves to the next focusable element, or to the previous one when none follows.
- To remember dismissal for Normal or Important, pass a unique `announcement__id` and set `announcement__remember_dismissal` to `session` or `local`. Change the ID when the message changes so the updated notice appears.
- Emergency remains visible until a publisher removes it. Its foreground uses the generated `--clr-on-error` role. Publish a site-wide notice above the Header or place a page or section notice alongside the affected content. Manage publishing dates and scope in the CMS.

### Stats Group

- Use `stats_group__width` in place of `stats_group__container_width`. Set `stats_group__animate` to opt into motion. The old Twig input `stats_group__motion` is replaced.
- The animated entrance uses the shared slide mixin with the entrance duration (560 ms in Air and 333 ms in Classic) and `--mo-easing-enter`, replacing the 350ms `ease-out` entrance. `--stats-group-duration` still overrides the duration.
- Metrics remain static by default. To roll digits once on first view in Air or Classic, set `stats_group__numerals` to `rolling` and load the Stats Group behavior. Combine it with `stats_group__animate` to start the slide and roll together.
- Pass `stats_group__heading_level` and `stats_group__grid_columns` as integers. Each item's `description` is a plain-text label. Statistics now render as description-list terms and values. Use `stats_group__heading_level` for the section heading.
- Switch the `stats_group__items__block` override to the `stats_group__items_content` slot. Supply complete statistic items in that slot in place of the old `_stats-group-item.twig` partial, and update CSS selectors to `.stats-group__description` and `.stats-group__metric`.
- Add an optional `trend: { direction, text, status? }` to a statistic. It renders as a second description after the metric. Direction chooses the arrow and status chooses the color.

### Tags

- Rename `items` to `tags__items`, the `tags__items` block to `tags__items_content`, and `tags__addition_classes` to `tags__additional_classes`. Use `tags__base_class` to override the BEM block or `tags__additional_classes` to append classes.
- Items keep `title`, `url`, and `color`. Add an optional `icon` by name. A status symbol takes precedence over it. Give every status a visible text label. Status takes precedence over the color accent.
- Choose `tags__appearance: soft` (default), `outline` or `plain`. Both skins show small bold labels. The accent tints the soft fill or colors the leading dot in plain labels. Links have no underline. Hover and focus change the fill, and the focus ring remains visible.
- If your theme uses the previous 2.0 border, set `tags__appearance: outline`. Only that appearance reads `--tags-border-color`, which now defaults to the border role. The other six hooks retain their names. Free-entry Form Input chips share the soft style.
- Use `.tags__link` for the label surface. In the removable style this is now a span. Move link selectors and click handlers to its `.tags__remove` child. Only the × follows the URL.
- Set `tags__style: 'removable'` for applied filters. Pass each item’s removal URL and translate `tags__remove_label` for the accessible name. Existing tags use the default style.

### Status

- Pass Drupal's `message_list` as `status__messages` and any translated `status_headings` as `status__labels`. Use an array of messages for each type. The `status` key maps to success and `danger` maps to error.
- Pass wrapper attributes as `status__attributes`. The `presentational` prop is removed. Update variant selectors from `.status--{type}` to `[data-status-type='{type}']`.
- To offer a dismiss button per group, set `status__dismissible: true` and attach the component behavior with Drupal once.
- For a short client-side update, pass `status__live: true` and set the empty region’s `textContent` after the action. Existing message groups need no changes.
- Success uses `circle-check` in place of `circle-info`. Error uses `circle-exclamation` in place of `triangle-exclamation`. Use the new filenames if you override these icons by name.

### Table

- Replace the `tables` SDC and `@components/tables/tables.twig` with the Table component ID.
- Prefix `caption`, `header`, `rows`, `footer`, `empty`, `header_columns`, and `colgroups` with `table__`. Pass HTML attributes as `table__attributes` on the scroll wrapper. Use `table__base_class` to override the BEM block.
- Use `tag: 'th'` for row headings. The template sets column scope in the header and row scope for other heading cells. Set `scope` explicitly for grouped headers. Use `.table__cell` for cell styling.
- Existing data stays horizontal. For `table__orientation: vertical`, send one body row per field, with its label in the corresponding `table__header` entry. See the [Table prop contract](prop-contracts.md#table).
- Headers now stick by default. Remove competing sticky-header scripts or set `table__sticky_heads: false`. Keep the region free of extra overflow wrappers so a fitting table can stick below a sticky Header. A wide table over 80svh scrolls inside its own region. Set `table__hover: none` to disable pointer highlighting.
- Preserve Drupal's sorting links and current `aria-sort`. Mark other sortable headers with `sort: none` and the bulk checkbox column with `select: true`. Retain the hidden indicator text and Drupal's selection library. [Core and Views recipe](../src/components/table/table.docs.js)
- Attach the Table behavior with Drupal once to enable named keyboard scrolling when the table overflows. Its label defaults to the caption. Set `table__scroll_label` for a distinct name when the table has no caption.

### Embed

- Replace the `embed_content` prop with `embed__iframe` for trusted markup. Rename the `embed_content` slot to `embed__content`. Every iframe needs a descriptive, nonempty `title`; markup containing untitled iframes is omitted.
- Use `embed__src` and `embed__title` to generate an iframe from a URL. Use `embed__container__modifiers` for Container modifiers and `embed__base_class` to override the BEM block.
- Pass `embed__heading_level` as an integer from 2 to 6. Custom aspect ratios take a positive number or two positive numbers separated by a slash, such as `21 / 9`.

### Audio Player

- Rename `audio_content` to `audio_player__sources`. Pass media URLs or `{ src, type? }` objects in playback preference order.
- Replace `preload`, `loop`, `muted`, and `no_download` with their `audio_player__` equivalents. Pass `additional_attributes` as `audio_player__attributes`. Remove `autoplay`; playback starts with the listener.
- Add `audio_player__transcript_url` and an optional `audio_player__transcript_label` to point to the transcript.
- Build the theme with Audio Player's npm dependency to enable the waveform controls. The component still renders a native `<audio controls>` player on the server. Use `audio_player__waveform_style` for its appearance and the `audio_player__show_*` props to control which parts are visible. Pass the title and credited artist for the info row and translate the new labels at the integration boundary.

### Logo

- Pass `logo__src` and `logo__alt` in place of `image_src` and `image_alt`. Both are required, including in Header branding overrides. Use `logo__base_class` to override the BEM block.
- Supply `logo__url: '/'` to keep the former default home link. Omit the URL for a static logo. Logo renders its image directly through Image, and the image alt names the link when present.

### Link Group

- Rename the `link_group__items` slot to `link_group__items_content` and pass complete list items. The `link_group__items` prop remains available and becomes optional.
- Both display variants use CTA anchors. Migrate custom button and link styling to CTA classes. The button variant with a background now uses the shared contained style.
- Set `link_group__nav_label` when the group should be a named navigation landmark.

### Accordion

- Supply a unique `accordion__id` and an `id` for each entry. Replace the item keys `accordion__item__heading` and `accordion__item__content` with `heading` and `content`. Existing generated IDs change to `accordion-{accordion__id}--{item.id}`; use these IDs for item fragments.
- Rename the `accordion__items` slot to `accordion__items_content`. For a custom item partial, pass both IDs and use its `accordion__item__body_content` slot. Replace `accordion__block_name` with `accordion__blockname`.
- Set `accordion__show_controls: true` to retain the expand-all and collapse-all controls that 1.x enabled automatically for two or more items. Each bulk button stays focusable when its action is unavailable and signals that state with `aria-disabled`.
- The toggle headings and configured bulk controls render without `hidden`. Interactive panels render `hidden="until-found"` with their toggles collapsed. Update custom item markup and remove overrides that depend on the initial expanded state or hidden controls. Load Accordion’s stylesheet to display every panel with its static heading when scripting is disabled. A matching fragment opens all enclosing items and tabs. Opening one item replaces the current fragment with the item ID. Closing that item clears its fragment. Bulk controls leave the URL alone.
- The default width is `content` and spacing is `two`. Pass `accordion__width: 'narrow'` and `accordion__spacing: 'one'` to retain the 1.x compact width and normal section spacing, which were also the defaults before the 2.0 redesign. Section and item heading levels are independent of the item headings' H5 visual size. To retain the 1.x heading hierarchy, select section level 2 and item level 3, or use the automatic item level 2 when there is no section heading.
- Enable Show Expand/Collapse Controls in the Accordion story to preview the bulk buttons.
- Keep CTA in charge of `aria-expanded` and `hidden="until-found"`. If you previously animated panel heights in project code, remove that animation when adopting the Air or Classic transition. Keep the panel searchable and let links reveal it immediately.
- Use Accordion for related sections that each need a heading in the page outline. Use Disclosure for one or a few short sections without their own headings. Accordion leaves its panels unformatted. Pass a formatted text field or use Text with `text__spacing: 'none'` and `text__width: 'full'` for prose.

| Previous selector | 2.0 selector |
| --- | --- |
| `.accordion-item` | `.accordion__item` inside the ruled `.accordion__items` list |
| `.accordion-item__heading`, `.accordion__heading` | `.accordion__item__heading`, with `.accordion__item__heading--static` for the heading shown without JavaScript |
| `.accordion-item__toggle`, `.accordion__toggle` | `.accordion__item__cta` |
| `.accordion-item__icon` | `.accordion__item__cta .cta__icon` |
| `.accordion-item__content`, `.accordion__panel` | `.accordion__item__panel`, with `.accordion__item__panel__inner` around `.accordion__item__panel__text` |
| `.accordion__controls__item`, `.accordion__toggle-all` | `.accordion__controls__cta` within `.accordion__controls` |

Override `--accordion-rule-color` on the Accordion to customize its item rules. Behavior hooks continue to use `.js-accordion__*`.

### Tabs

- Replace the `tabs` prop with `tabs__items` and map each `tab__label`, `tab__content`, and `tab__icon` item key to `label`, `content`, and `icon`. Add a unique `id` to each item and a page-unique `tabs__id` to the component.
- Replace the `tab__content` slot with `tabs__panels_content`. Custom panels need the `js-tabs__panel` class, an ID of `tabs-{tabs__id}:panel:{id}`, and `aria-labelledby="tabs-{tabs__id}:tab:{id}"` to match their controls. Update existing tab fragments to the new panel IDs. Pointer and keyboard selection replace the URL fragment with the selected panel ID without adding a history entry. Links to descendants also reveal their containing tabs and accordion items. If a site header is sticky, reserve its height with `scroll-padding-block-start` on the scroll container.
- To compose panels, embed `@components/tabs/_tabs-panel.twig` once per item in `tabs__panels_content`. Put the child components in `tabs__panel__body_content`. Pass the matching IDs and mark the active item selected, falling back to the first. [Tabs and Accordion examples](twig-conventions.md#composing-tabs-and-accordion)
- The tablist and selected panel render visible. In custom markup, give only the selected panel `tabindex="0"`. Set `hidden="until-found"` on each inactive panel and omit its `tabindex`. Update overrides that assume a hidden tablist or initially visible inactive panels. Keep each panel’s heading and load Tabs’ stylesheet to show all headings and panels when scripting is disabled.
- Replace `container__component_width` and `tab__component_theme` inputs with `tabs__width` and the shared Tabs colorway props. The optional `tabs__texture` accepts the Container patterns and defaults to `none`.
- Remove `tabs__display` and selectors that depend on `data-tabs-display`. The single layout scrolls horizontally in every skin when its labels outgrow the section. Remove overrides that assume the row wraps.
- Move alignment selectors from `.tabs__nav[data-tabs-alignment]` to `.tabs[data-tabs-alignment]`. The heading, introduction and bar now follow `tabs__alignment` together. The default is `center` in both skins. Use `left` for inline start or `right` for inline end. Panel content stays at inline start.
- Remove overrides for the raised tab and inverse glass panel. Air applies glass to the scrolling bar instead. Panels have no fill, border or padding and use the section’s colorway. Check nested components against that background. Set `--tabs-border-color` on the bar and `--tabs-border-color-selected` for the short selection accent. The `--tabs-background-color-selected` hook now takes a color for Air’s tile. Classic has no selected tile.
- Use `data-tabs-scroll-start` and `data-tabs-scroll-end` on `.tabs__nav` to target the edges with more tabs. The behavior sets `data-tabs-overflow` whenever the bar can scroll and adds `data-tabs-rtl` on overflowing right-to-left rows.

### Offcanvas

- Keep `offcanvas__content` and `offcanvas__suffix` as props. Rename the old `offcanvas__content` and `offcanvas__suffix` slot overrides to `offcanvas__body_content` and `offcanvas__footer_content`. Rename the `offcanvas__trigger` slot to `offcanvas__trigger_content`.
- Use `offcanvas__heading_level` in place of `offcanvas__heading__level`. Pass a distinct ID for each dialog. Select light or dark on the enclosing Container.
- Attach the Offcanvas Drupal behavior with Drupal once. The pane is non-modal and the modal type uses the browser's modal dialog. The trigger and close action use CTA styles.
- Use `offcanvas__trigger__style` to choose a CTA style for the trigger. Existing triggers keep the `primary` default.
- Pane triggers expose the disclosure state through `aria-expanded` and reference the pane with `aria-controls` when open. Use `.js-offcanvas__trigger` for behavior hooks. Only modal triggers carry `aria-haspopup="dialog"`.
- Panes use the top layer and stay non-modal. Clicking the backdrop dismisses the pane. Left and right panes fill the viewport height. Top and bottom panes fill its width and grow with their content. Use `:popover-open` for the enhanced pane state and remove any `--offcanvas-pane-layer` override. Without JavaScript or the Popover API, the pane displays inline.
- Set `offcanvas__width` to `narrow`, `content`, `wide`, or `full` for modals. Leave it null to use the local `--offcanvas-modal-width` or the 48rem default.
- Pass trusted prose to `offcanvas__content` for Text formatting in `.offcanvas__text`. Move composed components from that prop to `offcanvas__body_content`, which leaves them unformatted. If a body slot relied on Offcanvas to format prose, move the prose to the prop or wrap it in Text with `text__spacing: 'none'` and `text__width: 'full'`. The body wrapper still handles scrolling and padding. Update local typography selectors to target the prose wrapper where needed.

### Base Navigation

- Use Tab Navigation, Jump Menu, Section Navigation, Main Navigation, Language Navigation, Breadcrumbs, Pager, Social Navigation or a labelled Link Group for navigation landmarks. The CLI still installs their internal `navigation/base` dependency. Base has no Storybook story and sets `noUi: true` for page builders that honor it.
- Replace any include of `@components/navigation/base/menu.twig` with the Base component ID in a custom extender. Map `menu__name` to `base__label`, `menu__level_toggle` to `base__collapse_submenus`, `menu__list__type` to `base__list_type`, and `menu__items` or `items` to `base__items`. Change the other `menu__*` arguments to the `base__*` prefix. Use `base__items_content` for complete list items and replace `menu_prefix` and `menu_suffix` with `base__prefix_content` and `base__suffix_content`.
- The root panel renders only when `base__collapse_menu` is enabled. With `base__scroll_overflow`, the list gains a separate scroller and edge controls. Update selectors that assumed a wrapper around every list or an automatically generated landmark ID. Supply a stable `base__id` for disclosure IDs, and stable item keys or IDs to preserve submenu IDs.
- Extenders can set `base__compact_width` for a root disclosure based on the landmark’s width, `base__submenu_start: 'active-trail'` to open the current branch and preserve submenu choices, and `base__max_levels` to limit the rendered tree depth.
- Opt in to `base__scroll_overflow` for a single row of links that must keep its layout when space is tight. Use `base__scroll_start: 'end'` to start at the final link and dispatch `emulsify:menu-reveal` on a link to bring it clear of the controls. [Base Navigation](../src/components/navigation/base/base.docs.js)
- The scripts and styles move from `menu-toggle/menu-toggle.js` and `menu.scss` to `base.js` and `base.scss`. Drupal attaches them when an extender includes Base by component ID. Update external script imports. The behavior name and once keys stay the same.
- Base retains the shared list reset, hidden-state and toggle label styles. Main Navigation owns the menu’s visual styles and the `--base-menu-toggle-background` hook. Breadcrumbs, Pager, Social Navigation and labelled Link Group retain their original BEM classes. Their landmarks gain `base-menu` and `js-menu`, and their top-level lists gain `base-menu__list`, `js-menu__list` and the extender’s `__menu-list--level-0` modifier. Breadcrumbs, Pager and labelled Link Group also gain the extender’s `__menu-list` class.

### Main Navigation

- Pass `main__items` to the Navigation Main component ID. The legacy `items` alias also works. Supply a different `main__id` for each instance on a page, and set `main__label` when the page has multiple navigation landmarks. The shared menu toggle behavior is part of `navigation/base`.
- Submenus open from separate disclosure buttons. Parent links keep their destinations. The default dropdown omits the repeated parent item. Escape closes the open submenu and returns focus to its button.
- Remove any custom outside-press and sibling-closing handlers for inline Main. Its dropdowns align under their own items and flip at the viewport edge. Opening a branch closes its siblings, and an outside press dismisses the menu without consuming the press. Compact branches still open independently.
- Keep `data-menu-exclusive="inline"` on Main and `data-menu-exclusive="true"` on the Language dropdown if you override their templates. Header coordinates both with Search. Custom Base menus keep their behavior unless they [opt in](javascript.md#menu-disclosures).
- To group links in a viewport-wide panel, set `main__submenu_layout: 'mega'` or `header__submenu_layout: 'mega'`. Keep the original tree of `title`, optional `url` and `below` items. The panel starts with the parent title and optional plain text `description`. Set `submenu_layout: 'dropdown'` on a top item to opt out. In Drupal, load at least three levels and expand the branches that should appear. Compact menus retain their disclosures.
- Main switches layouts when its links exceed the available width. Keep the menu in a shrinkable wrapper in a flex header. Use `data-menu-mode` to style the `inline` and `compact` states in place of fixed-breakpoint menu styles.

### Breadcrumbs

- Pass items as `breadcrumbs__items`. Set `breadcrumbs__label` to customize the navigation landmark name.
- Breadcrumbs is in the `Components/Navigation` schema group. Item URLs with unsupported schemes are dropped. Pass relative links or use `http`, `https`, `mailto`, or `tel`.
- The breadcrumb trail stays on one row and scrolls when it overflows. It starts at the current page, and the previous scroll button reveals earlier links. Update any styles that depend on wrapping or on the list being a direct child of its landmark. Use the shared Base scroller and control hooks in place of older scroll overrides. Wrap the trail in Container at the call site when it needs a section width or colorway.

### Jump Menu

- The bar uses Base Navigation’s scroller and edge controls. Move layout overrides from the old scrolling list to the shared scroller. Dispatch `emulsify:menu-reveal` on a link to bring it clear of the controls.

### Pager

- Pass Drupal pager data as `pager__items`, `pager__current`, and `pager__ellipses`. Set `pager__label` to distinguish multiple pagination landmarks on a page.
- Pager is in the `Components/Navigation` schema group. Pass relative links or use `http`, `https`, `mailto`, or `tel`. Page numbers with rejected URLs render as text, and directional controls with rejected URLs are omitted.
- The current page renders as text with `aria-current="page"`. The directional controls have visually hidden names, which can be customized via the item's `label`. Import the Storybook examples from `pager.component.yml` in place of the four `pager-*.yml` files.

### Social Navigation

- Pass `social__items` with a title and a URL string per link. Resolve any URL object to a string in the integration. An empty URL displays the item's title without a link. Pass modifiers with `social__modifiers`. Override `social__items_content` with complete list items in place of extending `_social-list.twig` or overriding `menu_list__content`.
- Icons are decorative. The item title names the link and remains visible when no icon is available. Set `social__label` to distinguish separate landmarks and choose a contrasting colorway on the surrounding Container.

### Search

- For the built-in submit button, use `search__busy` and `search__busy_label` or send the CTA event to the button from the project script. Forms using `search__form_content` handle their own submit state.

- Search moves to `src/components/forms/search` and the CLI name becomes `forms/search`. Update file imports and CLI commands. If a previously installed theme still has `src/components/search`, remove the superseded copy so Drupal discovers one Search SDC. The SDC ID stays `emulsify-ui-kit:search` in this repository and keeps the installed theme's namespace in projects.

- Use `search__label` for the input label and `search__toggle_label` for the optional disclosure. The form is visible by default. Set `search__show_toggle: true` and a page-unique `search__id` to enable the disclosure, and use `search__show_label: false` for a visually hidden input label.
- Set `search__action` and `search__input_name` to the route and query parameter used by your site. Pass a rendered Drupal form to `search__form_content` in place of overriding the old `header__search` block inside Search. Search keeps the form within its landmark at all widths.

### Forms

- Air keeps hints distinct from entered text on hover and keyboard focus. If your theme overrides the field fill, check the hint against it in both schemes at rest, on hover and on focus. Aim for at least 4.5:1 contrast.
- Field and fieldset errors use the shared `circle-exclamation` icon. Advisory warnings keep `triangle-exclamation`.

- `forms.component.yml` defines the Forms SDC. Use Kitchen Sink Form to preview all controls together and the Form Inputs stories to browse individual fields. Pass fields and actions through `forms__fields_content` when using the native wrapper. Keep the wrapper supplied by Drupal for Form API forms.
- The installed Forms templates no longer include `forms/textfields/textfields.twig`. Kitchen Sink Form composes the same partials as the Drupal field overrides. Forward each template’s attributes as a plain array in its prefixed prop, such as `input__attributes: attributes.toArray()` for `_input.twig`. The Forms Integration section lists the partials and their props.
- Remove imports of the old demo templates and data under `forms/checkbox`, `forms/radio`, and `forms/select`. Their Sass partials and the Drupal field partials stay at the same paths. Render individual fields through `emulsify-ui-kit:form-input` with the kit's source ID, or use the installed theme's namespace.
- Forms and Search share compact outlines, subtly tinted fields, smaller labels, and a thicker validation edge. Air uses the body role for the required label. Classic tints it with the error role. Compact checkbox, radio, and switch marks keep 44px targets and support forced colors. Date and time fields pass the active color scheme to the browser's native pickers. Single-select pickers and auto-growing textareas use progressive CSS enhancements. The shared solid keyboard focus ring appears immediately and eases outward on form controls when motion is allowed.
- Compile `forms.scss` to include the five field style groups. Form API and the field partials use native labels, descriptions, required states, and errors. Keep each field's existing `aria-describedby` IDs and append the error ID when adding an inline error. Style colorway variations through the inherited color roles.
- Form Input adds CSV tags, opt-in searchable selects, and contact choices with a thumbnail, name, and description. Tags and searchable multiple selects have sortable chips. The native text input and datalist or select remain available without JavaScript. The CLI installs `@github/combobox-nav` with Forms and Form Input. On Drupal forms built from partials, attach the installed Form Input component library wherever you add `js-form-input__combobox`.
- Set `form_input__type: radios` and `form_input__style: stars` to ask for a score. Supply a question and an option label for each score, such as “1 star” and “2 stars”. Structure only shows the labelled radios. The site saves votes and calculates the average for [Rating](../src/components/rating/rating.docs.js).
- Attach the Forms component library where Form API templates use the range and file hooks from `_input.twig`. The Forms behavior updates range feedback and highlights file drags.
- Form Input enhances Date, Time, and Date and Time with a themed picker in Chromium and WebKit. The same named native field handles typing, constraints, and submission. Firefox and pages without JavaScript use the native fields. The enhanced dialog uses native backdrop dismissal where `closedby` is available and the backdrop click handler elsewhere. It returns focus to the picker button when the browser leaves focus on the body or inside the closed dialog. Translate any supplied `form_input__picker_*_label` props.

### Hero

- Use Hero once as the first section in `main`. The display heading defaults to `hero__heading_level: 1`. Use levels 2–6 within a page that already has a title. Pass up to two `{ content, url, icon?, icon_position? }` items as `hero__ctas`.
- Choose `hero__height` from `auto`, `half`, `three-quarters` (default) and `full`. Load Hero’s behavior to subtract the space above the opener from Full screen. Content can grow beyond each minimum.
- Set `hero__alignment` for the copy and `hero__media_position` for the crop. Hero passes `hero__gradient` and `hero__texture` to its Container. Remove any extra Container used just to add those layers.
- Choose `hero__media_type: 'image'`, `'video'`, or `'none'`. Supply a text alternative for a meaningful image, or leave its alt text empty for decoration. Use `hero__media_content` for composed markup and the shared section props for width, spacing, and colorway.
- Pass `width`, `height` and responsive candidates in `hero__image.srcset` for the eager opener. The default `sizes` is `100vw`. Captions, credits and interactive video use Split.
- Set `background: true` and provide `poster` in `hero__video` for decorative, muted looping video. Include the Video behavior to enable motion-aware playback and a visible pause button. Use a regular video with captions and a title for meaningful media.

### Header

| Earlier input | 2.0 input |
| --- | --- |
| `header__branding` slot | `header__branding_content` or a `header__logo` object. Supply an image source and a text alternative for the default Logo composition. |
| `header__menu` slot | `header__navigation_content`. Pass the menu tree in `header__items`. |
| `header__search` slot | `header__search_content` for the entire search region, or `header__search_form_content` for a rendered form inside Search. |
| `additional_attributes` fallback | Pass `header__attributes: attributes.toArray()` explicitly. Use `header__id` for the instance ID. |
| Custom selectors on `.header__menu` | Use `.header__navigation` for the inline placement. Offcanvas contains the same navigation at smaller container widths. |

Load the Header, Main Navigation, Base Navigation, CTA, Offcanvas, and Search behaviors. Give each Header a stable `header__id`. To enable the skip link, point `header__skip_target` to the bare ID of a `<main>` with `tabindex="-1"`.

Header passes its drawer wrapper through Offcanvas's `offcanvas__body_content` slot, so Main Navigation keeps its own styles in the drawer. Use that slot in custom Header templates that compose the drawer.

With scripting enabled, Header, Main Navigation, Search, and Offcanvas paint their enhanced layout before the behaviors attach. Load the component libraries so the early controls become operable. When scripting is disabled, the inline navigation, search form, and dialog content remain available.

### Page Title

| Earlier input | 2.0 input |
| --- | --- |
| Primary and secondary `page_title__link_*` fields or blocks | Use up to two `page_title__ctas` items with `content`, `url`, and optional `icon` and `icon_position`. The first action uses the primary style and the second uses the secondary style. |
| Tertiary CTA or `page_title__links` block | Move additional links into the page content. |
| `page_title__description` | `page_title__description_content` slot. |
| `page_title__media` block, `page_title__show_media`, separate image and video fields | Compose Image or Video in the `page_title__media_content` slot. Set caption and credit on that child component. Omit the slot for a title without media. |
| `page_title__overline__link_attributes` | The optional overline link uses CTA link styling. Supply its destination with `page_title__overline__url`. |
| `page_title__align_intro` | Use the shared alignment for the section and local styles for copy alignment. Set `page_title__media_alignment` for placement in the inline layout. |

Supply one `page_title__heading` for the page's h1. Pass a rendered navigation trail through `page_title__breadcrumbs_content` when needed. Update styles targeting `.page-title__links`, `.page-title__overline-link`, or the automatic `.container--page-title` class to target the new action wrapper, overline CTA, or explicit Container modifiers.

## Storybook

Before upgrading from Core 4.6, run `npx --no-install emulsify-audit --storybook-11 --json` in the project. Repeat it after the upgrade. [Core 5 migration guide](https://github.com/emulsify-ds/emulsify-core/blob/main/docs/migration-5x.md)

1. Install [Storybook, the Docs addon and `@drupal/once`](existing-projects.md#2-install-the-kit-and-replace-the-build-tools). Match directly declared Storybook packages to Core’s exact patch to avoid a second copy from peer resolution. Check third-party addons for Storybook 11 support. Keep React and React DOM on the same major (18 or 19). Core supplies TypeScript 6.0 for Storybook. Regenerate the project’s npm lockfile.
2. Remove `--no-open` from `storybook dev`. Set toolbar defaults in `initialGlobals` and the starting viewport in `initialGlobals.viewport.value`. Move `parameters.options.storySort` to `storySorts` in the main configuration and `parameters.componentSubtitle` to `parameters.docs.subtitle`.
3. Check for `config/emulsify-core/storybook/kit/` after [reinstalling](#reinstall-the-kit). The CLI leaves the project’s `main.js` and `preview.js` beside it untouched. Use the two files below as a starting point.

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

Keep local addons, globals, loaders, decorators and parameters in the project files. Merge each list or object with the kit’s values. If you extend the main configuration, pass it through the kit’s `extendConfig` and preserve `staticDirs`. Remove the old standalone filter that drops Core’s asset directories.

Retire any previous copies of the kit toolbar and Embed pages once the new setup works. Remove duplicate Docs and toolbar registrations, theming code, preview behavior hooks and landmark wrappers. Keep the [site’s behavior setup](../README.md#load-component-behaviors-outside-drupal) in WordPress and standalone projects.

Check existing story links, controls and Docs in the dev server and the static build. [Verify interactive previews](storybook-conventions.md#verify-installed-previews), including Accordion by keyboard. For browser checks with npm 12, review [Chrome setup and install script approvals](../CONTRIBUTING.md#verify-the-change).

If you use Core’s Jest environment, set `testEnvironment` to `@emulsify/core/jest-environment-jsdom`. Core now supplies jsdom 31. Point test discovery and coverage at source files and exclude generated `components/`.

Emulsify Core has applied the project preview's named annotations automatically since 4.6.0. If you added your project's `preview.js` to `previewAnnotations` in `extendConfig`, remove that registration so its decorators run once. Keep the exports in `preview.js`. [Core 4.6.0 release notes](https://github.com/emulsify-ds/emulsify-core/blob/v4.6.0/docs/releases/4.6.0.md)

Repository Jest suites that use Twig or other test tools now live under `tests/components/` and `tests/layout/`. Run them from the kit repository with `npm test`.

The default install keeps the existing Twig story IDs and adds no JSX. To try [React 19](react.md), run `emulsify extra add react` and `npm install react@19 react-dom@19`. The experimental Icon and CTA stories appear after Twig on each Docs page. Both original stories are now labeled **Twig**. Both CTA stories list the icons from the Icon table. **Busy** replaces the icon picker with a loading indicator that follows **Icon Position**. They share the schema, styles and behavior. Keep JSX stories in `<name>.stories.jsx`. A bare `<name>.jsx` can replace the deployed script.

Replace JSX decorators in `.stories.js` with Twig render callbacks. Sections map the width control and colorway globals to their own props. For other components and layouts, pass a `withStorybookContainer()` callback to `renderTwig()` and map component args inside the callback. [Storybook conventions](storybook-conventions.md)

Move custom Welcome pages and examples from `src/components/docs/` to `src/storybook/`. Use the project's `examples` structure implementation and `@examples` Twig namespace for shared example templates. Mark that root with `"storybook": true`. Example scripts and styles build under `dist/storybook/examples/`. Put standalone MDX documentation in `src/storybook/guides/` and load component docs from the adjacent `.docs.js`.

To bring a guide into a theme, run `emulsify extra add actions-guide` or choose another [guide by install name](existing-projects.md#choose-storybook-guides). Follow [Enable Storybook and build](existing-projects.md#3-enable-storybook-and-build). Core discovers the MDX when Docs is enabled. A theme without guides can leave `src/storybook/` absent. Keep `dist/storybook/` out of the deployed theme.

Guides → Patterns adds Actions, Forms, Loading and Progress, and Navigation alongside Disclosures, Empty States, Listing Pages and Notifications. Existing guide links still work. Each guide starts with a choice table and includes a live example. Examples contains only full pages. Use the Integration section in each component’s Docs for copyable Twig. Use Listing Page and Search Results for [listings](../src/storybook/guides/patterns/ListingPages.mdx). See [News Post](../src/storybook/examples/pages/news-post.twig) for a long article with a lead Media Box, a Jump Menu and copyable code samples.

[Home](../src/storybook/examples/home.twig) keeps the `examples-home--home` story ID. It now recreates the sections of [emulsify.info](https://www.emulsify.info/) with the kit's gradients, textures and local colorways. The old campus menu and footer data have retired with Basic. To build a page shell, adapt the museum [header](../src/storybook/examples/pages/_page-header.twig) and [footer](../src/storybook/examples/pages/_page-footer.twig).

Update bookmarks, embeds, and other links to renamed Storybook entries. Use labelled controls to reproduce previous views. Form Inputs has separate stories for each field family. The table includes IDs from 1.x and earlier 2.0 previews.

| Previous entry ID or prefix | Current entry and control settings |
| --- | --- |
| `docs-cover--cover` | `welcome--docs` |
| `pages-basic--basic`, `examples-basic--basic`, `examples-basic--docs` | Start with `examples-documentation-page--documentation-page` for the page frame and `components-forms-kitchen-sink-form--kitchen-sink-form` for a form. |
| `examples-banner--color-block-gradient`, `examples-banner--color-block-gradient-with-texture` | `components-banner--banner` with Color Block, Brand Gradient set to Option 1 and Banner Texture set to None or Waves. Enable the secondary CTA for both actions. |
| `examples-banner--overlay-gradient`, `examples-banner--overlay-gradient-with-texture` | `components-banner--banner` with Overlay, Brand Gradient set to Option 1 and Banner Texture set to None or Waves. Enable the secondary CTA for both actions. |
| `examples-container--gradient`, `examples-container--gradient-with-texture`, `examples-container--gradient-contained` | `layout-container--container` with Brand Gradient set to Option 1. Enable Show Background Texture for Waves or select Contained for Container Style. |
| `examples-tags--highlight` | `components-tags--tags` with `showColorAccents:!true`. The Family tag uses Highlight. |
| `examples-teaser-grid--workshops`, `examples-teaser-grid--resources` | `components-teaser-examples--workshops` and `components-teaser-examples--resources` retain Width and Teaser Grid Columns. |
| `examples-sections--docs` | Use the full pages in Examples and the Integration section in each component's Docs for Twig. |
| `examples-sections--faq`, `examples-sections--faq-docs` | `components-accordion--accordion` with controls for expanding and collapsing all items. |
| `examples-sections--features`, `examples-sections--features-docs` | `examples-home--home` shows Media Boxes in three-column grids. |
| `examples-sections--contact`, `examples-sections--contact-docs` | Combine `components-text-with-media--text-with-media`, `components-detail-list--detail-list` and the text and email fields and textarea in Form Inputs. |
| `examples-sections--newsletter-sign-up`, `examples-sections--newsletter-sign-up-docs` | Use `components-callout--callout` with one action and `components-forms-form-inputs--textfield` with Email selected and Required on. |
| `examples-sections--logo-grid`, `examples-sections--logo-grid-docs` | See the client grid in `examples-home--home`. Use `components-logo--logo` for the artwork. |
| `examples-sections--testimonials`, `examples-sections--testimonials-docs` | Use `components-pull-quote--pull-quote` with Bar and no image, and `components-slider--slider` with two slides per view, stacked controls and the current and total count. |
| `examples-sections--article-list`, `examples-sections--article-list-docs` | `examples-listing-page--listing-page` shows linked cards and pagination. |
| `examples-sections--empty-results`, `examples-sections--empty-results-docs` | `examples-search-results--search-results` with `args=noResults:!true`. See Guides → Patterns → Empty States. |
| `examples-sections--not-found`, `examples-sections--404-page-docs`, `examples-sections--server-error`, `examples-sections--500-page-docs` | Compose a narrow `components-page-title--page-title` with an overline, Text, `components-forms-search--search` and `components-link-group--link-group` with Boxes. |
| `pages-home--home` | `examples-home--home` |
| `tokens-*` | `base-*`. Use the rows below for merged token topics. |
| `tokens-colors--colors`, `base-colors--colors`, `base-colors--light`, `base-colors--dark` | `base-colors--cast-iron` shows both variations. Each named colorway has its own Base/Colors story. |
| `tokens-type-faces--type-faces`, `tokens-type-scale--type-scale`, `tokens-line-height--line-height`, `base-type-faces--type-faces`, `base-type-scale--type-scale`, `base-line-height--line-height` | `base-typography--typography` |
| `tokens-border-radius--border-radius`, `tokens-borders--borders`, `base-border-radius--border-radius`, `base-borders--borders` | `base-radius--radius` |
| `tokens-sizes--sizes`, `base-sizes--sizes` | `base-spacing--spacing` |
| `layout-container--contained` | `layout-container--container` with Container Style set to Contained |
| `layout-grid--focus` | `layout-grid--grid` with Grid Type set to Focus |
| `layout-place-holder--place-holder` | `layout-placeholder--placeholder` |
| `components-accordion--bulk-controls` | `components-accordion--accordion` with Show Expand/Collapse Controls on |
| `components-announcement--basic`, `components-announcement--light`, `components-announcement--dark`, `components-announcement--no-icon`, `components-announcement--dismissible` | `components-announcement--announcement`. Choose Announcement Type and dismissal for eligible notices. Select Container Colorway and Container Colorway Variation in the toolbar. Each type supplies a fixed icon. |
| `components-aside--default`, `components-aside--split-actions`, `components-aside--embedded` | `components-aside--aside`. Choose Split for Actions Placement or Div for Aside Element. For the embedded example, also turn off Show Label and Show Actions. |
| `components-media-audio-player--audio-player`, `components-audio-player--with-transcript`, `components-audio-player--no-java-script` | `components-audio-player--audio-player`. Turn on Show Transcript Link or turn off Enhance With JavaScript. |
| `components-banner--video`, `components-banner--copy-only` | `components-banner--banner` with Media Type set to Video or None |
| `components-call-to-action--call-to-action`, `components-callout--single-action` | `components-callout--callout`. Turn off Show Secondary CTA to preview one action. |
| `components-cards--card-vertical`, `components-card--card-vertical`, `components-teaser--card` | `components-teaser--teaser` with Teaser Style set to Card |
| `components-cards--card-horizontal`, `components-card--card-horizontal`, `components-teaser--inline` | `components-teaser--teaser` with Teaser Layout set to Inline. The former 2.0 preview also used the Spotlight style. |
| `components-teaser--without-media` | `components-teaser--teaser` with Show Media off |
| `components-button--*`, `components-typography-links--*`, `components-cta--*` story IDs | `components-cta--cta`. Use CTA Style, CTA Icon, Icon Position, CTA Element, or Open in New Tab to preview an action. Base styles plain text anchors. See `components-cta--docs` for caller attributes. |
| `components-detail-list--default`, `components-detail-list--dark` | `components-detail-list--detail-list` with Container Colorway Variation set to Light or Dark |
| `components-embed--map` | `components-embed--embed` with Embed Source set to Map and Aspect Ratio set to 4:3 |
| `components-forms--forms`, `components-forms--textfields-examples` | `components-forms-kitchen-sink-form--kitchen-sink-form` shows a named form with all supported controls. Use `components-forms-form-inputs--textfield` for an isolated field. |
| `components-forms--checkboxes` | `components-forms-form-inputs--checkbox` with Input Type set to Checkboxes |
| `components-forms--radio-buttons` | `components-forms-form-inputs--radio` |
| `components-forms--select-dropdowns` | `components-forms-form-inputs--select` |
| `components-forms-form-input--form-input` | Choose a field family under `components-forms-form-inputs--*`. Use Input Type in Textfield, Checkbox, and Radio to select a variant. |
| `components-header--compact` | `components-header--header` with Header Width set to Narrow |
| `components-heading--heading`, `components-heading--docs` | `components-typography-heading--heading`, `components-typography-heading--docs` |
| `components-typography--headings`, `components-heading--display`, `components-heading--linked` | `components-typography-heading--heading`. Choose Display for Heading Size or turn on Link Heading. |
| `components-hero--background-video`, `components-hero--copy-only` | `components-hero--hero` with Media Type set to Video and Background Video on, or Media Type set to None |
| `components-media-icons--icons`, `components-icons--icons`, `base-icons--library` | `components-icon--icon` lists the kit's SVGs. Run `emulsify extra add icon-browser` and restart Storybook to search Google’s Material Symbols at `guides-icon-browser--icon-browser`. |
| `components-icon--meaningful`, `components-icon--decorative` | `components-icon--icon`. See `components-icon--docs` for meaningful and decorative use. |
| `components-media-image--image`, `components-image--figure`, `components-image--decorative` | `components-image--image`. Use Show Caption and Show Copyright for the figure. The Image docs and render tests cover decorative images. |
| `components-link-group--boxes` | `components-link-group--link-group` with Link Group Display set to Boxes |
| `components-list--list`, `components-list--docs` | `components-typography-list--list`, `components-typography-list--docs` |
| `components-typography-list--unordered`, `components-typography-list--ordered`, `components-list--unordered`, `components-list--ordered`, `components-list--inline` | `components-typography-list--list`. Choose Unordered or Ordered for List Type, or choose Inline for List Style. |
| `components-logo--linked` | `components-logo--logo` with Link to Home on |
| `components-media-box--video` | `components-media-box--media-box` with Media Type set to Video |
| `components-navigation-base--menu` | `components-navigation-main--main` (Base Navigation is internal) |
| `components-navigation-main--compact` | `components-navigation-main--main` with Main Menu Width set to Narrow and Long Item Titles on |
| `components-navigation-pager--basic`, `components-navigation-pager--with-next`, `components-navigation-pager--with-previous`, `components-navigation-pager--with-both`, `components-navigation-pager--with-first-and-last` | `components-navigation-pager--pager`. Use Show Next and Show Previous independently or together. Turn on Show First and Last to add both end links. |
| `components-offcanvas--modal` | `components-offcanvas--offcanvas` with Offcanvas Type set to Modal |
| `components-headers-page-title--*`, `components-page-title--with-breadcrumbs`, `components-page-title--with-media` | `components-page-title--page-title`. Use Show Breadcrumbs or Show Media, and tune the other content controls for the composition. |
| `components-typography--blockquote`, `components-blockquote--bar-left`, `components-blockquote--bar-right`, `components-blockquote--quote-left` | `components-pull-quote--pull-quote` with Pull Quote Style set to Bar or Quote Mark |
| `component-search--search`, `components-search--search`, `components-search--disclosure` | `components-forms-search--search`. For the disclosure, turn on Show Toggle and turn off Show Label. |
| `components-stats-group--dark` | `components-stats-group--stats-group` with Container Colorway Variation set to Dark |
| `components-status--status-examples`, `components-status--dismissible` | `components-status--status` with Dismissible off or on |
| `components-typography--tables`, `components-table--wide` | `components-table--table`. Choose Table Preview → Wide for 14 columns or set Columns to 7 in Horizontal. |
| `components-tabs--narrow` | `components-tabs--tabs` with Tabs Width set to Narrow, Show Heading and Show Introduction off, and Active Tab set to Building Access |
| `components-tags--color-accents` | `components-tags--tags` with Show Color Accents on |
| `components-text--text`, `components-text--docs` | `components-typography-text--text`, `components-typography-text--docs` |
| `components-typography--random`, `components-text--inline-elements`, `components-text--single-element` | `components-typography-text--text` with Text Example set to Inline Elements or Single Element |
| `components-text-with-image--text-with-image`, `components-text-with-image--image-right` | `components-text-with-media--text-with-media`. Set Media Type to Image. Choose Right for Media Alignment and Media for Text with Media Focus to preview the former right-aligned composition. |
| `components-typography--code`, `components-typography--preformatted` | `components-code--code` |
| `components-media-video--video-embed`, `components-media-video--video-html-5`, `components-video--video-embed`, `components-video--video-html-5` | `components-video--video` with Video Type set to Embed or HTML5 |

## Removed

- Remove the old token-transformer output and direct imports of global component token properties. The shared Base build expands composite tokens and emits role properties. [Token migration tables](#tokens)
- Remove the old private package registry settings from any copied `.npmrc`. The kit uses packages from the public npm registry.
- Replace raw global `attributes` wiring and former JavaScript-only data selectors with explicit component props and static hook classes. [Twig and behavior migration](#twig-attributes-and-classes)
- Replace the Button and Link SDCs, Twig includes, and Sass imports with CTA or the Base link styles. The Deprecated stories are removed. [CTA prop mappings](#button-and-link--cta)
- Seed Storybook fixtures with `argsFromSchema()` and use `withStorybookContainer()` for previews that do not render their own section. These replace `mapDataToTwig()`, `controlData.yml`, and `withStorybookPadding()`.

## Check the result

- On a test deployment, check the Network panel for missing styles, fonts, images and scripts. Compare a real page with the original. Check narrow and wide layouts in light and dark, including any custom palette.
- Use Tab, Shift+Tab, Enter, Space and Escape on the navigation and form controls. Follow a saved Accordion or Tabs link. Check visible focus, then reload without JavaScript and confirm you can still read the content.
- Save the theme source, `project.emulsify.json`, `emulsify.lock.json` and `package-lock.json` together. In a fresh checkout run `npm ci`, rebuild and check tokens, then repeat both builds. Resolve unexpected generated changes before deploying.
