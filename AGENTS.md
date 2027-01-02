# Emulsify UI Kit contributor guide

## What this is

Emulsify UI Kit ships Twig, Storybook and Drupal SDCs. Build with Emulsify Core and install via CLI for Drupal, WordPress or experimental standalone Twig. [System manifest](system.emulsify.json) · [Standalone Twig requirements](docs/standalone-twig.md)

## Setup and commands

From the kit root, run `nvm use` to select Node 26 LTS from `.nvmrc` (minimum 26.13.0), then `npm ci`. For browser tests set `PUPPETEER_EXECUTABLE_PATH` to the Chrome executable. [Browser setup](CONTRIBUTING.md#verify-the-change)

Install with [Emulsify CLI 2.6.0 or later](README.md#use-the-emulsify-cli). [Existing projects](docs/existing-projects.md)

Air and all colorways are the defaults. Choose [tools](README.md#choose-storybook-tools) with `--extras tools` or [guides](README.md#choose-storybook-guides) with `--extras guides`. Both are optional. Add one later with `emulsify extra add actions-guide`. [Choose a skin and colorways](README.md#use-the-emulsify-cli), configure the [project scripts](README.md#rebuild-tokens-in-an-installed-theme) and run `npm run tokens:build`. Keep `emulsify.lock.json`.

| Command | Use |
| --- | --- |
| `npm run develop` | Start the asset watcher and Storybook together. |
| `npm run build` | Build Drupal SDCs in `components/` and shared files in `dist/{base,layout,assets}/`. [Deploy without source](docs/migration-2.0.md#deploy-the-drupal-build). |
| `npm run storybook` | Start the Storybook development server on port 6006. |
| `npm run test:storybook-dev` | Import every story file and open both builders in the dev server. |
| `npm run storybook-build` | Build Drupal assets and export static Storybook to `.out/`. |
| `npm run test:visual -- --grep teaser` | [Compare pictures with the base](docs/testing.md#review-visual-changes). Omit the filter for all stories. |
| `npm run visual:gallery` | Build an offline gallery with the skins side by side. |
| `npm run test:storybook-inventory` | [Compare stories and Docs across builds](docs/storybook-conventions.md#compare-storybook-builds). |
| `npm run lint` | Run ESLint and Stylelint. |
| `npm test` | Run the Jest suite with coverage. |
| `npm run test:contract` | Check contracts, guide links and size budgets including CSS. |
| `npm run test:api` | Check the public API. Regenerate with `npm run api:baseline`. |
| `npm run test:sass` | Check Sass assertions and compilation errors. |
| `npm run validate` | Run lint, skin, contract, API, release, Sass, token contrast and Jest checks. |
| `npm run inspect:components` | Inspect components with Emulsify Core. |
| `npm run components:index` | Regenerate both indexes and the [component map](docs/agents/component-map.md). |
| `npm run a11y` | Build Storybook, verify the sidebar order, and audit stories, light and dark variants, and contrast in the manager and Docs. |
| `npm run test:motion` | Check paired and reduced motion. |
| `npm run test:states` | Check hover, selection, focus and press. |
| `npm run test:forced-colors` | Check icons, fields and focus in both contrast themes. |
| `npm run test:text-spacing` | Detect clipping at WCAG 1.4.12 spacing. |
| `npm run test:layout` | Check CLS, console, requests, overflow, font coverage and bytes. |
| `npm run fonts:sync` | [Sync WOFF2 faces](assets/fonts/README.md). |
| `npm run test:rendered-contrast` | [Check text and form contrast](docs/styling.md#check-rendered-contrast) across skins and colorways. |
| `npm run test:palette-reach` | Verify both test palettes in each colorway and variation. |
| `npm run test:skin-builder` | Check edits, toolbar previews and downloads from Air and Classic. [Skin Builder](docs/styling.md#skin-builder) |
| `npm run test:colorway-builder` | Check draft previews and rebuild the download. [Colorway Builder](docs/styling.md#colorway-builder) |
| `npm run test:storybook-colorways` | Check Canvas and Docs first paint, URLs, skin switches and Air refraction. |
| `npm run skin:list` | List installed skins and how the active skin was selected. |
| `npm run skin:new -- --from harbor.skin.json` | Install a Skin Builder download, build its tokens and check the package. |
| `npm run skin:check` | Check package metadata, inheritance, modules, and assets. |
| `npm run skin:use none` | Set the configured skin to Structure only. [Skin commands](docs/styling.md#skins) |
| `npm run colorway:new -- <name>` | Copy a colorway with `--from` or supply five colors with `--seeds`. |
| `npm run colorway:remove -- --dry-run` | Preview removal of the named colorways or of all colorways and the palette. [Colorway scripts](docs/styling.md#installed-colorways-and-the-system-fallback) |
| `npm run tokens:build` | Build Base tokens, skin token modules, and colorway metadata from the DTCG source. |
| `npm run tokens:check` | Check colorway contrast and validate CSS skin settings with `--settings <file>`. [Theme files](docs/styling.md#theme-files) · [Skin settings files](docs/styling.md#skin-settings-files) |
| `npm run new:component -- <name>` | Scaffold a component, its render test, and its manifest entry. See the [scaffold options](docs/component-contract.md#refining-a-component). |

Review Visual changes for each PR. Save inventory and computed style captures for Core and Storybook upgrades. Use the [testing guide](docs/testing.md) to choose local checks, read CI results and rerun a failed job. Add `full-tests` once when a PR changes skins, colors, motion or installs and is ready.

## Prerelease setup (remove in R2)

The kit’s `.npmrc` permits direct Git dependencies. Keep `minimumCliVersion` unset until the CLI reports 2.6.0. From the kit root, use the [CI revision](.github/actions/pack-cli/action.yml) in this shell in place of the published CLI.

```sh
export KIT="$PWD"
pin=$(awk '/^ +EMULSIFY_CLI_COMMIT:/{print $2}' .github/actions/pack-cli/action.yml)
scratch=$(mktemp -d)
git clone https://github.com/emulsify-ds/emulsify-cli.git "$scratch/cli"
(cd "$scratch/cli" && git checkout --detach "$pin" && npm ci && npm run build && npm pack --pack-destination "$scratch")
npm install --prefix "$scratch/prefix" "$scratch"/emulsify-cli-*.tgz
export PATH="$scratch/prefix/node_modules/.bin:$PATH"
```

In the starter, replace the named install with `emulsify system install --repository "$KIT" --checkout release-2.x --all --yes`. The named install resolves to 1.x until publication. Use the kit’s Core revision instead of the npm release. npm 12 needs `--allow-git=root` for this direct Git dependency.

```sh
core=$(node -p "require(process.env.KIT + '/package-lock.json').packages['node_modules/@emulsify/core'].resolved")
npm install --allow-git=root "@emulsify/core@$core"
```

After the last install, check the Core entries in `package.json` and `package-lock.json`, including `resolved`. npm 11 may save a shorthand or SSH URL. Restore the full `git+https` URL and commit from `$core`, then run `npm ci --allow-git=root` and verify the lock stays unchanged.

When updating the kit, pin the head of Core’s `codex/release-5.0.0` by HTTPS commit. Run `npm run audit -- --fix` to align Storybook and Docs, then `npm install` and check both package files as above.

## Directory map

| Path | Purpose |
| --- | --- |
| `src/components/` | Component source, metadata, templates, styles, scripts, docs, stories, and the full and compact component indexes. |
| `src/base/` | Shared styles, Sass utilities, generated tokens, and Base stories. Declare [optional tools](docs/storybook-conventions.md#add-a-tool-or-guide) and their shared files in the system manifest. The Twig namespace is `@base`. Reuse `@base/_editor-controls.twig` for initial and dynamic editor controls. |
| `src/layout/` | The container, grid, and placeholder layout primitives. Include these by path. |
| `src/tokens/` | DTCG foundation sources, the neutral skin contract in `skin.tokens.json`, overlay loading, and the token build and checks. |
| `src/colorways/` | The DTCG palette, named color role mappings, and their order and default. |
| `src/skins/` | Skin metadata, `tokens/` and `lib/` per skin. Edit each component’s look beside its slot in `skins/<skin>/_<name>-skin.scss`. Air uses `air/lib/` for glass and `assets/air/refraction.svg` for filters. |
| `src/util/` | Storybook helpers, theme tools, the behaviors shim and runtime helpers bundled by their importing component. Only Hero and Teaser share a helper, loading pointer-light.js on demand. |
| `src/storybook/` | Welcome, guides, and examples. The `@examples` root and Storybook-only globs keep preview assets in `dist/storybook/<root>/`. Match shared root settings in both manifests. |
| `assets/` | Fonts (Inter for Classic, Mona Sans for Air, and Source Serif 4), icons, images, audio, and video. |
| `config/` | Emulsify Core, Figma links, and Jest configuration. |
| `scripts/` | Component scaffold and repository scripts. |
| `tests/` | Repository-wide contracts, component and layout render tests, markup snapshots, Sass tests, and release checks. |
| `docs/` | [Design decisions](docs/design-decisions.md), [component npm package guide](docs/component-npm-packages.md), and [migration guide](docs/migration-2.0.md). |

Edit source. Regenerate `components/`, `dist/` and `.out/` through the build.

In a theme, [read the installed guide](docs/agents/using-the-kit.md) at `docs/emulsify-ui-kit.md`. Run `emulsify component list --installed`, choose from `src/components/components.summary.json` and read the matching entry in `src/components/components.json` for props, slots, styling and docs. Use `<theme machine name>:<name>`. [Example](README.md#use-installed-components)

## Component contract

Only `@layout/container/container.twig` emits `data-component-colorway`. Forward `__colorway` and `__colorway__variation` through existing sections. Header, Footer and Offcanvas inherit. Keep System at the root and background paint independent of color selection. [Scope rules](docs/styling.md#container-colorways)

Component changes span the source, schema, docs, stories, and install manifest. Read the [component contract](docs/component-contract.md) before adding, refining, or changing the status of a component.

## Context pointers

- [React 19 extras](docs/react.md). Regenerate types with `npm run react:types`.
- Theming. [Create a skin](docs/agents/create-a-skin.md) or [create a colorway](docs/agents/create-a-colorway.md).
- Twig. Read the [Twig conventions](docs/twig-conventions.md) before changing a template or wiring a component into a theme.
- Props and slots. Read the [shared prop contracts](docs/prop-contracts.md) before defining inputs, rendering markup, or composing components.
- JavaScript. Read the [JavaScript documentation](docs/javascript.md) before editing behavior files, runtime helpers, or asset attachments.
- Styling. Read the [styling conventions and Base API](docs/styling.md) before changing Sass, design tokens, or the public styling API.
- Theming refactor. Read the [2.0 theming roadmap](docs/2.0/theming-refactor.md) before starting a structure or skin refactor step.
- Storybook. Read the [Storybook conventions](docs/storybook-conventions.md) before editing stories, previews, interface themes, or icons.
- Packages. Read the [component npm package guide](docs/component-npm-packages.md) before adding, updating, or removing a component dependency.
- Design decisions. Read the [design decisions and reuse index](docs/design-decisions.md) before choosing a component, layout, or platform feature.
- Upgrades. Read the [migration guide](docs/migration-2.0.md) before porting a theme from 1.x or changing a public API.
- Workflow facts: Read [the agent workflow facts](docs/agents/workflow-facts.md) when deciding whether to stop or ask, or diagnosing renderer and build differences.

## Accessibility baseline

Meet WCAG 2.2 AA and follow the WAI-ARIA Authoring Practices for interactive patterns. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)

- Provide a visible focus indicator with at least 3:1 contrast. Keep Base's important focus ring in `emulsify.base.structure` with a 2px minimum. Use `--focus-style: none` on a control whose wrapper draws the ring. [Focus ring policy](docs/styling.md#cascade-layers)
- Gate movement and resizing with `prefers-reduced-motion`. Keep the final state available with reduced motion enabled. Only fades continue on paired controls.
- Size interactive targets to at least 24 × 24 CSS pixels with `target-size(24)` or the larger `target-size(48)`. [Base API](docs/styling.md#base-api)
- Keep content readable without JavaScript. Preserve the inline and expanded views for `@media (scripting: none)`.
- With scripting enabled, use HTML and CSS to paint the state the behavior will set. Attach listeners and update state without moving the layout. Where CSS targets an unattached state, select it by the behavior’s data attribute, such as `data-offcanvas-ready` or `data-menu-mode`. Accordion and Tabs render their initial interactive state in HTML and use `@media (scripting: none)` to show all panels under their headings. Controls that paint early stay inert until their scripts load.
- Build Storybook and run `npm run test:layout` to check first paint at 1280 and 320 CSS pixels. Keep CLS at or below 0.1. Record the component and removal step for a known CLS exception.
- Use the Testing checklist under Accessibility in each component's Docs tab. Check keyboard operation, screen-reader names and states, reflow at 400% zoom, and contrast in light and dark.
- [Audit coverage](docs/testing.md#what-the-accessibility-audit-covers) includes colorway and interaction checks. Test keyboard behavior and the deployed integration by hand. [Storybook conventions](docs/storybook-conventions.md) cover colorway globals and full-page locks.

Save per-story measurements with `npm run test:layout -- --report <file>` or download the CI report.

When changing Air navigation or page chrome, check opened menus and sheets with the keyboard and measure any contrast reviews against the browser-painted surface. Verify that sticky glass leaves the scroll controls, anchor positions, and destination focus visible.

Air is the default. Use only Air's mixins for glass. A glass panel owns the backdrop for the controls in its flow. Blur floating UI and textured, gradient or media backdrops. Keep reading and field surfaces solid. Respect Reduced Transparency, forced colours and print. [Glass rules](docs/design-decisions.md#use-glass-where-it-shows-something)

## Browser support

Target Baseline Widely available. Use newer features as progressive enhancements that preserve today's behavior where support is missing, without polyfills. [Baseline](https://web.dev/baseline) · [Platform features and fallbacks](docs/design-decisions.md#enhance-with-platform-features)

## Git

Use Conventional Commits. Husky runs `lint-staged` and `commitlint`. Keep hooks enabled and never use `--no-verify`.
