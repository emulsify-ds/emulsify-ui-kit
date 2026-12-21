# Emulsify UI Kit contributor guide

## What this is

Emulsify UI Kit ships Twig, Storybook and Drupal SDCs. Build with Emulsify Core and install via CLI for Drupal, WordPress or experimental standalone Twig. [System manifest](system.emulsify.json) · [Standalone Twig requirements](README.md#standalone-twig)

## Setup and commands

From the kit root, run `nvm use` to select Node 26 LTS from `.nvmrc` (minimum 26.13.0), then `npm ci`. For browser tests set `PUPPETEER_EXECUTABLE_PATH` to the Chrome executable. [npm 12 setup](README.md#requirements)

At release, install the kit with Emulsify CLI 2.6.0 or later. [Installation commands](README.md#use-the-emulsify-cli)

Until R2, use the Emulsify Core 5.0 draft on `codex/release-5.0.0`. Step 128 temporarily pins `b6b1e1d` for mirrored dynamic imports. After it merges, restore the draft branch in package.json and update deliberately with `npm update @emulsify/core`. Verify the `git+https` URL and SHA in `package-lock.json` and match Core’s exact Storybook patch (11.0.5).

Until R3, CI packs the CLI pinned by `EMULSIFY_CLI_COMMIT` in `.github/workflows/tests.yml`. Update the pin deliberately. The CLI reports the previous version, so leave `minimumCliVersion` unset until the npm release. To use the CI build in this shell, run these commands after `nvm use`.

```sh
pin=$(awk '/^ +EMULSIFY_CLI_COMMIT:/{print $2}' .github/workflows/tests.yml)
scratch=$(mktemp -d)
git clone https://github.com/emulsify-ds/emulsify-cli.git "$scratch/cli"
(cd "$scratch/cli" && git checkout --detach "$pin" && npm ci && npm run build && npm pack --pack-destination "$scratch")
npm install --prefix "$scratch/prefix" "$scratch"/emulsify-cli-*.tgz
export PATH="$scratch/prefix/node_modules/.bin:$PATH"
```

The CLI installs Air and all colorways by default. Use `--skin classic`, `--colorways cast-iron`, or `--skin none --colorways none` at install. Run `npm run tokens:build` in the starter after configuring the [installed project scripts](README.md#rebuild-tokens-in-an-installed-theme). Keep `emulsify.lock.json` across reinstalls.

| Command | Use |
| --- | --- |
| `npm run develop` | Start the asset watcher and Storybook together. |
| `npm run build` | Build Drupal SDCs in `components/` and shared files in `dist/{base,layout,assets}/`. [Deploy without source](docs/migration-2.0.md#deploy-the-drupal-build). |
| `npm run storybook` | Start the Storybook development server on port 6006. |
| `npm run storybook-build` | Build Drupal assets and export static Storybook to `.out/`. |
| `npm run test:storybook-inventory` | [Compare stories and Docs across builds](docs/storybook-conventions.md#compare-storybook-builds). |
| `npm run lint` | Run ESLint and Stylelint. |
| `npm test` | Run the Jest suite with coverage. |
| `npm run test:contract` | Check component contracts, guide links, and the two file size budgets. |
| `npm run test:sass` | Run Sass True assertions and check Sass compilation errors. |
| `npm run validate` | Run lint, skin and component contract checks, release and Sass tests, token contrast checks, and Jest. |
| `npm run inspect:components` | Inspect components with Emulsify Core. |
| `npm run components:index` | Regenerate the full and compact component indexes. |
| `npm run a11y` | Build Storybook, verify the sidebar order, and audit stories, light and dark variants, and contrast in the manager and Docs. |
| `npm run test:motion` | Check paired and reduced motion. |
| `npm run test:states` | Check hover, selection, focus and press. |
| `npm run test:layout` | Check Storybook for layout shift, browser errors and warnings, failed or cross-origin requests, and overflow at 320px. |
| `npm run test:rendered-contrast` | Sample real text and form contrast across skins, colorways and palettes in the built Storybook. [Rendered contrast](docs/styling.md#check-rendered-contrast) |
| `npm run test:palette-reach` | Verify both test palettes in each colorway and variation. |
| `npm run test:skin-settings` | Check page-applied snapshots, drafts, skin isolation and component links in Canvas and Docs. [Skin Settings](docs/styling.md#skin-settings) |
| `npm run test:colorway-builder` | Verify installed choices, isolated role edits, preview, imports and downloads in the static build. [Colorway Builder](docs/styling.md#colorway-builder) |
| `npm run test:storybook-colorways` | Check Canvas and Docs first paint, URLs, skin switches and Air refraction. |
| `npm run skin:list` | List installed skins and how the active skin was selected. |
| `npm run skin:check` | Check package metadata, inheritance, modules, and assets. |
| `npm run skin:use none` | Set the configured skin to Structure only. [Skin commands](docs/styling.md#skins) |
| `npm run colorway:new -- <name>` | Add a DTCG colorway and rebuild the tokens. Use `--from <colorway>` for a specific source colorway. |
| `npm run colorway:remove -- --dry-run` | Preview removal of the named colorways or of all colorways and the palette. [Colorway scripts](docs/styling.md#installed-colorways-and-the-system-fallback) |
| `npm run tokens:build` | Build Base tokens, skin token modules, and colorway metadata from the DTCG source. |
| `npm run tokens:check` | Check colorway contrast and validate CSS skin settings with `--settings <file>`. [Theme files](docs/styling.md#theme-files) · [Skin settings files](docs/styling.md#skin-settings-files) |
| `npm run new:component -- <name>` | Scaffold a component, its render test, and its manifest entry. See the [scaffold options](docs/component-contract.md#refining-a-component). |

[CI](.github/workflows/tests.yml) validates the kit and checks WCAG 2.2 and layout in all skins. Drupal builds cover Air and Classic with all colorways, Air with Cast Iron alone or Sea Salt and Pilot Light, and Structure only with System colors. CI builds WordPress and standalone starters and exercises both editors in a standalone essentials install. It upgrades an edited step-97 Drupal install with both pinned CLIs, rebuilds tokens and checks a second install byte for byte. After a Drupal build, `node scripts/verify-sdc.mjs` checks SDCs and output paths. `node tests/cli/verify-structure.mjs` checks component, Base and layout CSS. CI also checks unlayered CSS in all three skins, skin switches, asset removal and reinstalls. It compares Twig.js with Drupal (strict schemas, Air and Structure only, no `src/`) and WordPress, checking the documented asset paths. Percy runs for relevant changes when configured. GitHub Pages runs `npm run storybook-build`, Create tokens runs `npm run tokens:build` and Release runs `npm run test:release`.

## Directory map

| Path | Purpose |
| --- | --- |
| `src/components/` | Component source, metadata, templates, styles, scripts, docs, stories, and the full and compact component indexes. |
| `src/base/` | Shared styles, Sass utilities, generated tokens, and Base stories. The Storybook editors live in `colorway-builder/` and `skin-settings/`. The Twig namespace is `@base`. Reuse `@base/_editor-controls.twig` for initial and dynamic editor controls. |
| `src/layout/` | The container, grid, and placeholder layout primitives. Include these by path. |
| `src/tokens/` | DTCG foundation sources, the neutral skin contract in `skin.tokens.json`, overlay loading, and the token build and checks. |
| `src/colorways/` | The DTCG palette, named color role mappings, and their order and default. |
| `src/skins/` | Skin metadata, `tokens/` and `lib/` per skin. Edit each component’s look beside its slot in `skins/<skin>/_<name>-skin.scss`. Air uses `air/lib/` for glass and `assets/air/refraction.svg` for filters. |
| `src/util/` | Storybook helpers, theme-file tools, the behaviors shim for projects without Drupal, and runtime modules bundled by their importing component. Only Hero and Teaser share a runtime helper. They load pointer-light.js on demand. Core doesn't build this directory by itself. |
| `src/storybook/` | Welcome, guides, and examples. The `@examples` root and Storybook-only globs keep preview assets in `dist/storybook/<root>/`. Match shared root settings in both manifests. |
| `assets/` | Fonts (Inter for Classic, Mona Sans for Air, and Source Serif 4), icons, images, audio, and video. |
| `config/` | Emulsify Core, Figma links, and Jest configuration. |
| `scripts/` | Component scaffold and repository scripts. |
| `tests/` | Repository-wide contracts, component and layout render tests, markup snapshots, Sass tests, and release checks. |
| `docs/` | [Design decisions](docs/design-decisions.md), [component npm package guide](docs/component-npm-packages.md), and [migration guide](docs/migration-2.0.md). |

Edit source. Regenerate `components/`, `dist/` and `.out/` through the build.

In an installed theme, read `src/components/components.summary.json` to choose a component or layout. Look up only its entry in `src/components/components.json` for its props, slots, styling API, and docs. For example, run `jq '.components[] | select(.name == "teaser")' src/components/components.json`. Check that the component is installed locally. Form its ID as `<theme machine name>:<name>`.

## Component contract

Only `@layout/container/container.twig` emits `data-component-colorway`. Forward `__colorway` and `__colorway__variation` through existing sections. Header, Footer and Offcanvas inherit. Keep System at the root and background paint independent of color selection. [Scope rules](docs/styling.md#container-colorways)

Component changes span the source, schema, docs, stories, and install manifest. Read the [component contract](docs/component-contract.md) before adding, refining, or changing the status of a component.

## Context pointers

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
- Build Storybook and run `npm run test:layout` to check the first paint of all component, layout, and example stories at 1280 and 320 CSS pixels. Keep CLS at or below 0.1. Record the component and planned removal step for a known CLS exception.
- Use the Testing checklist under Accessibility in each component's Docs tab. Check keyboard operation, screen-reader names and states, reflow at 400% zoom, and contrast in light and dark.
- `npm run a11y` checks full pages, dark component and layout stories, section states through Controls and interactions in light and dark, and every colorway in both variations for textured Container and Banner, the Kitchen Sink Form and Teaser background previews, and Announcement's Important and Emergency types. It also measures text on Banner's gradient panels in every colorway and checks nested scopes and native controls. It retries a variant scan once in a fresh browser page after an execution error or timeout. A completed scan with findings fails immediately. Use `storybookContainerContext` with `renderTwig` for the Container Colorway and Container Colorway Variation globals. Keep colors out of story args. Examples holds only full pages. Lock both globals there with `pageGlobals`. Test via `--colorway <slug>` or `--colorway system`, `--variation light` or `dark`, and `--palette custom` or `alternate`. Test interactions and Drupal integrations manually too.

Use `npm run test:layout -- --report <file>` to save per-story measurements and the elements that moved. The layout job attaches the same report to its workflow run.

When changing Air navigation or page chrome, check opened menus and sheets with the keyboard and measure any contrast reviews against the browser-painted surface. Verify that sticky glass leaves the scroll controls, anchor positions, and destination focus visible.

Air is the default skin. Apply glass only through Air's mixins. Use always-on blur for floating UI and contextual blur over texture, the gradient, or media. Use solid surfaces for reading and fields, and keep Reduced Transparency, forced colours, and print working. [Glass rules](docs/design-decisions.md#use-glass-where-it-shows-something)

## Browser support

Target Baseline Widely available. Use newer features as progressive enhancements that preserve today's behavior where support is missing, without polyfills. [Baseline](https://web.dev/baseline) · [Platform features and fallbacks](docs/design-decisions.md#enhance-with-platform-features)

## Git

Use Conventional Commits. Husky runs `lint-staged` and `commitlint`. Keep hooks enabled and never use `--no-verify`.
