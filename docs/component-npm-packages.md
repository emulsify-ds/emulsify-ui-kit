# Component npm packages

Start with native HTML and CSS, a Drupal core library, or a small local behavior. When a package earns its place, check its maintenance, ESM support, bundle size, and compatibility with GPL-3.0-or-later, the kit's license. Review its install scripts because npm can run them on install. Check that the component still meets the accessibility baseline and keeps its content available without JavaScript.

## How installation works

The Emulsify CLI copies component source into the consumer's theme. The theme's Emulsify Core build resolves and bundles the package from the theme's `node_modules`. Declare npm packages in `npmDependencies` on the component's `system.emulsify.json` entry. Use `libraryOverrides.dependencies` in the component YAML for Drupal libraries such as `core/once`. [CLI system manifest fields](https://github.com/emulsify-ds/emulsify-cli/blob/c313ac1aed08858ef20e6d969a2253f49be74d0a/docs/systems.md#system-repository-shape)

If install directories nest, every entry whose directory contains the importing file declares the package. The CLI follows `dependency` to install other components and their packages. A component that only depends on another component has no declaration to repeat. Variant directories and files have no `npmDependencies` field.

## Add a package

1. Run `npm install '<package>@<range>'`. Use a caret range on the version you tested for packages with multiple maintainers. For a package with a single maintainer, use `--save-exact` to pin the tested version. Upgrade that pin in its own PR and review the package diff there.
2. Import ESM from the component behavior, and use a bare Sass `@use` for package CSS. See the build limits below.
3. Add the same range to `npmDependencies` on the component's entry. If other entries declare a compatible range for the same package, the CLI selects the narrower range. The root `package.json` uses that exact range string.
4. Name the package in the `## Integration` section of the component's `.docs.js`. Explain how it is used in the supported CMS integrations.
5. Run `npm run validate` and `npm run storybook-build`. Check the emitted assets and verify the component with keyboard input and with JavaScript disabled.
6. In a Drupal starter with Emulsify CLI 2.5.1 or later, install the system from your branch without `--all`. Preview the optional component with `emulsify component install <name> --dry-run`.
7. Name the package in the PR so consumers can review what the installer will add.

Installed stories, docs, and tests can use relative imports, `@emulsify/core` and its subpaths, and the packages declared by their component. Tests can also import Node built-ins. Keep suites that need additional test tools under the repo's `tests/` directory.

Keep Base and Layout runtime imports local, including Sass built-ins. The `src/util/` helpers can also import Emulsify Core. The token build is a Node script with its own development dependency setup. [Rebuild tokens in an installed theme](../README.md#rebuild-tokens-in-an-installed-theme)

## Worked example

Audio Player uses [`@arraypress/waveform-player`](https://docs.waveformplayer.com/) to enhance its native audio controls. Its entry in `system.emulsify.json` declares the package.

```json
{
  "name": "audio-player",
  "structure": "components",
  "dependency": [],
  "npmDependencies": { "@arraypress/waveform-player": "2.1.0" }
}
```

Use the same exact version in the root `package.json`. The waveform package has one maintainer.

```json
{
  "dependencies": { "@arraypress/waveform-player": "2.1.0" }
}
```

`audio-player.js` imports the constructor from the entry that leaves initialization to the component behavior.

```js
import WaveformPlayer from '@arraypress/waveform-player/no-autoinit';
```

`audio-player.scss` includes the package stylesheet in the component's CSS.

```scss
@use '@arraypress/waveform-player/styles.css';
```

The behavior initializes through the static `js-audio-player` hook and restores the native player on unload or if initialization throws. The component's Integration section explains the dependency, asset build, and platform behavior. [Audio Player documentation](../src/components/audio-player/audio-player.docs.js)

## Slider and Swiper

Slider declares `swiper: ^14.4.0` and imports Navigation, A11y, Autoplay, and Pagination from `swiper/modules`. The kit build with Swiper 14.4.0 emits one self-contained JavaScript module at `dist/js/slider/slider.js`. It measures about 96.3 kB minified and 28.8 kB gzipped. Bare Sass imports of `swiper/css` and `swiper/css/a11y` emit the package styles with Slider's rules in `dist/css/slider/slider.css` at about 9.6 kB minified and 2.2 kB gzipped. [Slider documentation](../src/components/slider/slider.docs.js)

When a bundle hoists package code to the top level, load it as a module. Classic script scope can collide with other component bundles. In Drupal SDC, set `libraryOverrides.js` to the deployed script path and give it `attributes: { type: module }`. Keep `core/drupal` and `core/once` as dependencies. In WordPress, enqueue the module after the behavior shim is available.

## Form Input and combobox-nav

Form Input imports `@github/combobox-nav` at `^3.0.2` to handle keyboard navigation for tags and searchable selects. Both `forms` and `forms/form-input` declare the package because Forms installs its nested component. The published package has a standard MIT license and no runtime dependencies, framework peers, install scripts, or stylesheet. The Form Input module retains its MIT notice. Forms' separate behavior handles native range and file inputs with platform APIs. [Form Input documentation](../src/components/forms/form-input/form-input.docs.js)

The kit build emits the Form Input module, including the date and time pickers, at about 26 kB minified and 9 kB gzipped. Its stylesheet is about 32 kB and 4 kB. The Forms script measures 1.7 kB and 0.8 kB, and its stylesheet 63.4 kB and 5.1 kB. The Form Input asset also ships with `combobox-nav.LICENSE.txt` so consuming builds carry the notice beside the component.

## Build limits in Emulsify Core 4.5.2

The build probe with Swiper 11.2.0 produced a self-contained bundle when one component imported Swiper. With two components, both entries imported a shared ES module. Drupal's automatic SDC JavaScript attachment uses classic script attributes. An explicit `libraryOverrides` module attachment also needs a deployed chunk at the expected relative path. Core's mirroring mode moved the entries without moving the shared chunk to that relative location. The contract limits each runtime package to one importing component directory. The same one-importer rule applies to runtime modules in `src/util/`. [Drupal SDC library construction](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Theme%21ComponentPluginManager.php/function/ComponentPluginManager%3A%3AlibraryFromDefinition/11.x)

Bare `@use 'swiper/css'` put the package CSS in the component's emitted stylesheet. `@use 'pkg:swiper/css'` failed to resolve with this configuration. Importing CSS from JavaScript produced a separate stylesheet at the `dist/` root. Attach that stylesheet explicitly in Drupal if you need that form. Storybook loads the extracted stylesheet in its own build.

Inspect the consuming theme's asset paths. This kit's explicit structure configuration emits Twig and YAML under `dist/components/` and component assets under `dist/js/` and `dist/css/`. For a split build, assemble the deployed SDC with its built JavaScript and CSS beside its metadata. This resolves Slider's relative module path and keeps Drupal's automatic stylesheet discovery working.

## Change or remove a package

Update the root `package.json`, lockfile, and manifest together. Remove an unused import and its declaration, and remove the package from `package.json` if nothing else uses it. Update the component docs. Adding a package to an existing component or narrowing its range changes what consumers install, so call it out in the release notes.

## Install a component that uses a package

Use Emulsify CLI 2.5.1 or later with this kit. CLI 2.5.0 introduced support for `npmDependencies`, and versions before that reject manifests that declare npm dependencies. The installer needs a valid `package.json` at the project root.

| Status | Result |
| --- | --- |
| Added | The package was added to `dependencies`. |
| Already in package.json | The existing package spec satisfies the required range. |
| Needs attention | The CLI keeps the existing spec and prints a command for you to review. |

For npm, the CLI runs `npm install` once after adding missing packages. For pnpm, Yarn, or Bun, it saves the dependencies and prints the matching command for you to run. Check the package statuses with `emulsify component install <name> --dry-run`. Use `--skip-npm` with either install command to copy files and review the package command before running it. If you copy source by hand, install the declared packages and ranges in the theme root before building the assets. [CLI npm package documentation](https://github.com/emulsify-ds/emulsify-cli/blob/c313ac1aed08858ef20e6d969a2253f49be74d0a/docs/components.md#npm-packages)
