# Component npm packages

Start with native HTML and CSS, a Drupal core library, or a small local behavior. When a package earns its place, check its maintenance, ESM support and bundle size. Review its install scripts because npm can run them on install. Check that the component still meets the accessibility baseline and keeps its content available without JavaScript.

The kit uses [GPL-2.0-or-later](../LICENSE). Only bundle code whose license lets people use the kit under GPL version 2. Examples include MIT, ISC, BSD-2-Clause and BSD-3-Clause. [Apache-2.0 code requires GPL version 3](https://www.apache.org/licenses/GPL-compatibility.html) when combined with GPL code, so leave it out of component bundles. Keep each package’s copyright and license notice with the code.

## How installation works

The Emulsify CLI copies component source into the consumer's theme. The theme's Emulsify Core build resolves and bundles the package from the theme's `node_modules`. Declare npm packages in `npmDependencies` on the component's `system.emulsify.json` entry. Use `libraryOverrides.dependencies` in the component YAML for Drupal libraries such as `core/once`. [CLI system manifest fields](https://github.com/emulsify-ds/emulsify-cli/blob/595facd5b138279a69f8179e8fdb337375efec6b/docs/systems.md#system-repository-shape)

If install directories nest, every entry whose directory contains the importing file declares the package. The CLI follows `dependency` to install other components and their packages. A component that only depends on another component has no declaration to repeat. Variant directories and files have no `npmDependencies` field.

Only files installed by the [React extras](react.md) may import `react` or `react-dom` in kit component code. List `npm install react@19 react-dom@19` in the `react` group’s setup line. Leave both packages out of Icon’s and CTA’s `npmDependencies`. The CLI would otherwise install React even for projects using only Twig.

## What the kit lists

The kit's root `package.json` lists `@emulsify/core` and the runtime packages declared by components in `system.emulsify.json`. Installed projects keep their starter's own `package.json`. The CLI adds the packages required by the components they choose.

Use Core's versions of shared tools such as Vite, Sass, Jest, ESLint and Stylelint. Core's ESLint configuration checks both package manifests. In `devDependencies`, keep tools the kit needs beyond Core's dependencies, including its browser checks, token build, release tools and Git hooks. Keep React for the preview because Core takes it as a peer. The package scanner uses Babel parser 7 while Core uses 8.

Storybook Docs is a project addon. Pin both `@storybook/addon-docs` and `storybook` to Core's exact Storybook version. Otherwise npm can satisfy the addon's peer range with a newer patch and install a second copy of Storybook.

After a dependency change, run `npm ci`, `npm ls --all` and `npm run test:contract`. The [kit package checks](../tests/core-package-policy.test.mjs) verify that imports and commands borrowed from Core resolve to the same installed copy and reject redundant compatible declarations. When revisiting an override, compare `npm audit` with and without it and keep Core within its declared range.

## Add a package

1. Run `npm install '<package>@<range>'`. Use a caret range on the version you tested for packages with multiple maintainers. For a package with a single maintainer, use `--save-exact` to pin the tested version. Upgrade that pin in its own PR and review the package diff there.
2. Import ESM from the component behavior, and use a bare Sass `@use` for package CSS. See the build limits below.
3. Add the same range to `npmDependencies` on the component's entry. If other entries declare a compatible range for the same package, the CLI selects the narrower range. The root `package.json` uses that exact range string.
4. Name the package in the `## Integration` section of the component's `.docs.js`. Explain how it is used in the supported CMS integrations.
5. Run `npm run validate` and `npm run storybook-build`. Check the emitted assets and verify the component with keyboard input and with JavaScript disabled.
6. In a Drupal starter with Emulsify CLI 2.6.0 or later, install the system from your branch without `--all`. Preview the optional component with `emulsify component install <name> --dry-run`.
7. Name the package in the PR so consumers can review what the installer will add.

Installed stories, docs, and tests can use relative imports, `@emulsify/core` and its subpaths, and the packages declared by their component. Tests can also import Node built-ins. Keep suites that need additional test tools under the repo's `tests/` directory.

Keep Base and Layout runtime imports local, including Sass built-ins. The `src/util/` helpers can also import Emulsify Core. The [CTA story helper](../src/util/storybookCta.js) uses `storybook/preview-api` from the project’s Storybook setup for conditional controls and the busy demo. The token build is a Node script with its own development dependency setup. [Rebuild tokens in an installed theme](../README.md#rebuild-tokens-in-an-installed-theme)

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

Air and Classic include the package CSS through [Audio Player’s shared skin mixin](../src/components/audio-player/_waveform.scss). Structure only supplies the control layout and System states.

```scss
@use 'sass:meta';

@mixin theme {
  @include meta.load-css('@arraypress/waveform-player/styles.css');
}
```

The behavior initializes through the static `js-audio-player` hook and restores the native player on unload or if initialization throws. The component's Integration section explains the dependency, asset build, and platform behavior. [Audio Player documentation](../src/components/audio-player/audio-player.docs.js)

## Slider

Slider uses native scrolling, CSS Scroll Snap, and its own behavior. Installing Slider adds no npm packages. [Slider documentation](../src/components/slider/slider.docs.js)

## Form Input and combobox-nav

Form Input imports `@github/combobox-nav` at `^3.0.2` to handle keyboard navigation for tags and searchable selects. Both `forms` and `forms/form-input` declare the package because Forms installs its nested component. The published package has a standard MIT license and no runtime dependencies, framework peers, install scripts, or stylesheet. The Form Input module retains its MIT notice. Forms' separate behavior handles native range and file inputs with platform APIs. [Form Input documentation](../src/components/forms/form-input/form-input.docs.js)

In the Drupal integration check, Air’s Form Input script and stylesheet measured 28,117 and 79,475 bytes respectively. Forms contributed another 2,565 and 152,922 bytes. Measure production output in the target skin. Form Input ships with `combobox-nav.LICENSE.txt` so consuming builds carry the notice beside the component.

## Build limits in Emulsify Core 5

Drupal SDC builds put the compiled entry beside its Twig and YAML in `components/`. Load the shared entries from `dist/base/` and `dist/layout/`. Core rewrites module imports from component entries to shared chunks in `dist/`. Keep Storybook-only scripts and styles in `dist/storybook/` out of application libraries. [Deploy `components/`, shared `dist/` entries and `assets/` together](migration-2.0.md#deploy-the-drupal-build) and preserve their relative paths.

Two entries importing the same package can produce a shared ES module. [Drupal’s automatic SDC attachment](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Theme%21ComponentPluginManager.php/function/ComponentPluginManager%3A%3AlibraryFromDefinition/11.x) uses classic script attributes, so it cannot execute static imports by default. Limit each runtime package and each runtime module in `src/util/` to one importing component directory.

The only exception is `import('../../util/pointer-light.js')` in `hero.js` and `teaser.js`. In Air and skins that extend it, both entries load as modules and request the shared chunk in `dist/assets/` only when their own markup opts in. Keep both SDCs' `libraryOverrides.js` module attributes and the WordPress module loader. The [deployment check](../tests/render/pointer-light.mjs) loads each built entry with its Drupal and WordPress markup and verifies the shared request on opt-in.

When a bundle hoists package code to the top level, load it as a module to isolate scope. Follow Form Input's `libraryOverrides.js` example and keep `core/drupal` and `core/once` as dependencies. In WordPress, enqueue the module after the behavior shim is available.

Use a bare Sass package import, as in the waveform example, to put the package CSS in the component's emitted stylesheet. Importing CSS from JavaScript can produce a separate stylesheet at the `dist/` root. Attach that stylesheet explicitly in Drupal. Storybook loads the extracted stylesheet in its own build.

## Change or remove a package

Update the root `package.json`, lockfile, and manifest together. Remove an unused import and its declaration, and remove the package from `package.json` if nothing else uses it. Update the component docs. Adding a package to an existing component or narrowing its range changes what consumers install, so call it out in the release notes.

## Install a component that uses a package

Use Emulsify CLI 2.6.0 or later with this kit. CLI 2.5.0 introduced support for `npmDependencies`, and versions before that reject manifests that declare npm dependencies. The installer needs a valid `package.json` at the project root.

| Status | Result |
| --- | --- |
| Added | The package was added to `dependencies`. |
| Already in package.json | The existing package spec satisfies the required range. |
| Needs attention | The CLI keeps the existing spec and prints a command for you to review. |

For npm, the CLI runs `npm install --ignore-scripts` once after adding missing packages. For pnpm, Yarn, or Bun, it saves the dependencies and prints the matching command for you to run. Check the package statuses with `emulsify component install <name> --dry-run`. Use `--skip-npm` with either install command to copy files and review the package command before running it. If you copy source by hand, install the declared packages and ranges in the theme root before building the assets. [CLI npm package documentation](https://github.com/emulsify-ds/emulsify-cli/blob/595facd5b138279a69f8179e8fdb337375efec6b/docs/components.md#npm-packages)
