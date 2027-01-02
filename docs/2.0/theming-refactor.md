# Emulsify 2.0 · Structure, skins and colorways

**15 December 2026 · [Step 99](integration-checks.md#99-core-5-and-storybook-11) moves the kit to Core 5 and Storybook 11.** Step 98 shipped in 96b. [Step 105](integration-checks.md#integration-after-step-130) rechecked the candidate through step 130.

This roadmap describes the target. The [styling guide](../styling.md) describes the current build. Until each migration lands, use the existing names and commands in the guide. [Copy one implementation prompt](refinement-prompts.md) at a time.

## Purpose

The kit is a pre-styled, accessible component library that teams can use with little or no code in Drupal, WordPress, and other Twig platforms. It is also a starter that projects can rebrand, adjust, reskin, or fork. Both uses must keep their guarantees throughout the refactor.

## Adoption levels

| Level | Guarantee |
| --- | --- |
| Rebrand | A shared palette can rebrand the kit. A colorway can change one Container without changing its neighbors. |
| Adjust | Set a documented hook on any ancestor and it wins without `!important`. |
| Reskin | One command removes the Emulsify design and leaves working components. |
| Fork | Structure and skin stay separately editable and compile through the same component entry. |

## Cascade layers

Every stylesheet repeats the same order statement so loading order cannot change layer precedence. The list runs from lowest to highest priority for normal declarations.

```css
@layer emulsify.platform, emulsify.tokens, emulsify.colorways, emulsify.base.structure,
  emulsify.base.skin, emulsify.components.structure, emulsify.components.skin, emulsify.utilities;
```

The kit leaves `emulsify.platform` empty. Platforms and third parties can put their defaults there so they lose to every kit layer. Layout primitives use the component layers.

Unlayered project CSS takes precedence over all kit layers for normal declarations. A layered `!important` takes precedence over an unlayered `!important`. Set `$layers: false` in `src/base/_config.scss` for compatibility without layers.

## Structure and skin rubric

Ask whether a wholly different brand would keep the rule. Rules a different brand would keep belong in structure. Rules it would change belong in skin.

- **Structure** covers layout, alignment, show/hide states, behavior hooks, accessibility floors and basic spacing that keeps content usable, such as gaps, target size and scroll padding.
- **Skin** covers typography, decorative spacing, shape, motion, visual variants and how it paints with inherited color roles.

Structure reads custom properties with neutral fallbacks where layout math depends on a design value. It never sets a design value. Accessibility floors are literal values. Skins mirror the structure selectors and never use `!important`.

## Stylesheet files

Keep the separate Sass partials. The split lets the boundary lint check ownership and lets Core resolve a different skin without changing component source. Ship Structure in the component's ordinary CSS, even with no skin or colorway installed. Load shared role mappings once in Base. There is no extra Structure request, skin prerequisite or per-component colorway stylesheet.

- Name the partials `_<name>-structure.scss` and `_<name>-skin.scss`. Use hyphens to avoid the Sass namespace collisions caused by dotted names.
- Keep `<name>.scss` as the stable entry point. It contains only `@use` statements, with structure partials first and skin partials second. Treat the entry as fixed after the split.
- Keep the design in a module in each kit skin and load it through the matching slot.
- Use Base's structure, skin, and layer mixins.

## Removing the Emulsify design

`npm run skin:use none` compiles all slots as empty stylesheets while keeping installed skins available. Storybook's **Structure only** control previews the same result. [Skin commands](../styling.md#skins)

## Tokens

| Tier | Contract |
| --- | --- |
| Palette | `--pal-brand-*`, `--pal-accent-*`, `--pal-neutral-*`, and `--pal-support-*` supply palette steps, alongside `--pal-white`, `--pal-black`, and status colors. |
| Roles | Keep short-named role tokens and set them per Container colorway and variation. |
| Hooks | Use `--<block>-<property>[-<state>]`. Skin hooks carry design values, and the skin reads them with a role fallback. Structure hooks carry layout values, such as widths, sizes, offsets, z-index and display, and structure reads them with a fallback that works without the skin. A component never declares its own hooks, so a hook set on any ancestor wins. The Styling API marks each hook's layer. |

Keep the existing short token names. Add `--space-section`, `--bw-focus`, and `--focus-offset`. A component can set `--focus-style` to opt out of the global outline when it supplies its own focus indicator.

The repository owns the tokens in Design Tokens Community Group (DTCG) files. After 2.0, update Figma and Tokens Studio from those files.

## Colorways and skins

### Model

| Part | Responsibility |
| --- | --- |
| Structure | Layout, states, behavior, and accessibility floors. Structure remains unchanged and is always installed. |
| Colorway | A Container's mapping from palette steps to semantic colors in light and dark. It changes no geometry or type. |
| Skin | The design, including fonts, corners, shadows, effects, gradients drawn from roles, hover treatments and how each component is drawn. |
| Foundation | Space, section rhythm, breakpoints, content widths and the focus ring, shared by every skin and colorway. |

Skins read roles. Switching skins preserves the selected colorway and variation. Switching a Container's colors preserves the skin and its settings. Structure only continues to work with named colors or System.

### Container scope

Only [Container](../../src/layout/container/container.twig) establishes a named colorway. Children inherit CSS properties. Sections that own a Container can forward the two inputs to it. Header, Footer and Offcanvas inherit from their enclosing Container. Put a real Container around them when they need an independent selection. Avoid adding wrappers inside components simply to set colors.

| Input | Result |
| --- | --- |
| Neither prop | Inherit the nearest scope. Outside a selection, use Base's System roles and the device scheme. |
| `container__colorway` only | Use that installed name in light. |
| `container__colorway__variation` only | Use the installed default in the requested variation, or System if none is installed. |
| Both | Resolve that pair on this Container. A nested selection resets the complete role set, including inverse, layer and field roles. |
| Gradient | Keep the selected name and force dark for the gradient surface. Preserve the toolbar choice for other sections. |
| Missing or retired name | Validate against installed names. Fall back to the configured default, then the first installed name, then System. Reject invalid names in authoring and schema checks. |

For example, a Sea Salt light section can contain a Blue Plate dark promotion. Its following paragraph stays Sea Salt light. An adjacent Pilot Light section and the page outside both are unchanged. Background paint, texture and width stay separate choices. With no installed names, a selected Container sets just the System variation. See [how to migrate existing selections](../migration-2.0.md#move-color-selection-to-container).

### Public migration

| Through step 97 | Target |
| --- | --- |
| Container Theme · Container Theme Variation | **Container Colorway** · **Container Colorway Variation** |
| `container__theme` · `container__theme__variation` | `container__colorway` · `container__colorway__variation` and matching forwarded section props |
| `data-component-theme="sea-salt dark"` | `data-component-colorway="sea-salt dark"` on Container only |
| `emulsify.themes` · `src/themes/themes.json` | `emulsify.colorways` · `src/colorways/colorways.json` |
| `themes` · `defaultTheme` | `colorways` · `defaultColorway` in kit-owned metadata |
| `theme:new` · `theme:remove` · `--themes` · `emulsify theme` | `colorway:new` · `colorway:remove` · `--colorways` · `emulsify colorway` |
| Theme Builder · Section Themes | **Colorway Builder** · **Container Colorways** |

Migrate the kit's color vocabulary throughout code, exports, UI, tests and guides. Keep Drupal and WordPress theme terminology, Storybook's interface theme, third-party format keys such as Tokens Studio's `$themes`, and historical names. Document old-to-new inputs and conversion of stored settings and project files in the [migration guide](../migration-2.0.md). Make the CLI read existing projects before switching the kit manifest.

### Terms and files

- The installed **colorways** supply one ordered list for Container, Storybook, Colorway Builder and the generated schemas. Ship **Cast Iron** (default), **Sea Salt**, **Blue Plate** and **Pilot Light**. Respect subsets and custom names. System is the fallback when the list is empty.
- A **palette** supplies reusable color ramps. Keep project palette imports and exports. Retire the Basil and Plum samples from the shipped experience.
- A **skin** supplies a package of metadata, tokens and shared Sass plus modules beside the slots. **Skin settings** customize its type, shape, space, motion, effects, and component hooks.
- A **slot** is a component's `_<name>-skin.scss` partial. A **module** is a skin's stylesheet in `skins/<skin>/` beside that slot. The Sass entry and slot URL stay stable.

```text
src/colorways/
  palette.tokens.json
  <colorway>.tokens.json
  colorways.json              optional order and default
src/skins/
  skins.json                  optional default skin
  <skin>/
    skin.json                 name, label, description, extends, assets, hooks
    lib/                      optional skin-specific Sass
    tokens/                   DTCG skin token overrides
src/components/accordion/
  _accordion-skin.scss        slot
  skins/<skin>/_accordion-skin.scss
src/layout/container/skins/<skin>/_container-skin.scss
src/base/skins/<skin>/
  _base-skin.scss
  _fonts.scss
  _tokens-skin.scss           generated
```

### Resolving a skin

Each slot contains `@forward 'emulsify-skin:<path>/<name>-skin';`, where `<path>` is the slot's folder relative to `src`. For the active skin, Core checks `skins/<skin>/_<name>-skin.scss` beside the slot, then `src/skins/<skin>/<path>/_<name>-skin.scss` in the package. Supplying both is an error. If neither exists, Core repeats the lookup for each parent in the `extends` chain. An empty module stops inheritance. With no match or with `none`, the slot emits no CSS. [Accordion example](../styling.md#find-a-skin-module)

Core takes the first available setting in this order.

1. The `EMULSIFY_SKIN` environment variable.
2. `system.skin` in `project.emulsify.json`.
3. The default in `skins.json`.
4. The only installed skin.
5. `none`.

Keep `emulsify-skin:` URLs in slots. Skin modules load Base and each other with relative paths. Each component loads its own module. In a test with 60 entries, a shared skin index took 30 times as long to build. Storybook builds a stylesheet for each installed skin and switches between them live.

**Air** has been the default since step 96j. **Classic** remains installable and supplies a comparison for visual regressions.

### Contracts and token ownership

- A colorway sets every role in both variations and passes `npm run tokens:check`. Source palette and role files move to `src/colorways`. System supplies a complete fallback in Base.
- A skin reads colors from roles and may remap one role to another. It honors documented component hooks, uses the shared token names, meets WCAG AA contrast with every bundled colorway and passes the boundary lint.
- Foundation tokens live in `src/tokens`. The contract in `src/tokens/skin.tokens.json` defines skin token names, neutral values, and typography styles. Values resolve from the contract through the skin's inheritance chain to its own token files. Component hooks keep their existing ownership. [Skin token contract](../styling.md#skin-tokens)

Colorway CSS can override the project's shared palette and target individual Container mappings. Keep a single-colorway edit local to its selected mapping. A skin settings file sets skin tokens, density and documented hooks. Resolve color-dependent hooks at the local scope so an ancestor cannot accidentally freeze the wrong variation.

### Storybook and the editors

The kit previews all three [Storybook tools](../../README.md#choose-storybook-tools). In a theme, choose `--extras tools` during installation or run `emulsify extra add` with one or more tool names. The toolbar, Motion story and installed icon gallery work without the tools.

| Surface | What the person using it can do |
| --- | --- |
| Preview toolbar | Choose **Skin**, **Container Colorway** and **Container Colorway Variation**. Preserve Storybook's own tools. Remove Brand, Settings and Lens. |
| Canvas and Docs | Change preview defaults from the toolbar. Pass values to the Container the story already renders, or use one real preview Container. Keep deliberate mixed examples, comparison pairs and gradients intact. Remove duplicate color and variation controls from stories, including Container's. |
| Colorway Builder | Create a new colorway from five seeds, compare both variations, test a snapshot in this tab and download its own token file. Edit installed mappings in their source files. |
| Skin Builder | Start from Air or Classic, try a named draft across stories in this tab, then download a skin file. Removing the preview keeps the draft. |

Use the kit's Twig components for both editors, including controls added after initial render. Reuse Container, Grid, Forms, Form Input, CTA, Disclosure, Heading, Text, Table and Status. Keep editor-specific orchestration in JavaScript.

- Give each Colorway Builder seed a named picker and a text field showing the hex value.
- Use `form_input__control_attributes` for native field hooks and extra description IDs. Use `status__live` for copy, filter, import and apply feedback. Field errors still belong beside the corresponding input.

Prefer composition when the current components cover the need. For each remaining gap, propose the smallest reusable variation or component with its consumers, inputs, accessibility behavior and tests before adding it.

### The Air skin

Air starts from an independent copy of Classic. It uses the local Mona Sans variable font for body and headings and keeps Source Serif 4 for secondary type. Body copy uses weight 400 and line height 1.5. Bold is 650 and medium is 550.

| Type styles | Leading | Tracking |
| --- | --- | --- |
| Colossus, uber, hero, display | 1.1 | −0.03em |
| H1 and H2 | 1.1 | −0.02em |
| H3 | 1.25 | −0.02em |
| H4 and H5 | 1.25 | −0.01em |

The radius scale is 6, 10, 20 and 24px at a 16px root. Use sm for marks, knobs and tags, md for controls, lg for standalone cards and media, and xl for freestanding panels and centered dialogs. Apply these exceptions even with a rounded preset or a custom radius.

- Keep every Container square, including contained inner surfaces, backgrounds, glass and textures. Check component styles that reach back into Container.
- Keep Offcanvas edge panes square in every direction. Limit the radius hook to centered dialogs. Keep Banner Color Block's joined content and media square in either order and when stacked. Remove inapplicable controls and hooks. Standalone media and floating overlay panels keep their own treatment.
- A partial border must stay straight. Use square corners on that surface or draw a separate straight inset marker inside a rounded surface. Reserve rounded borders for continuous outlines. Preserve a non-color indication of state and an independent focus ring.
- Review every component and layout in Air, including composed and internal components. Fix unintended Classic styling at its source. Document intentional matches in the review.

The violet support ramp has ten steps, from `--pal-support-100` through `--pal-support-1000`. Use the `highlight` role for glows and accents, and `highlight-text` for highlight text. Use `signal` for decorative gold marks and `signal-text` for text. The `deep` and `deep-highlight` roles supply dark surfaces with dark-variation text roles. [Color role mappings and derived defaults](../styling.md#air-color-roles)

Use glass where a surface can reveal what's behind it.

- **Always** on menus and dropdowns, the select picker and combobox list, dialogs, sticky bars, floating controls, and controls over media.
- **Contextual** on card and panel surfaces, Banner and Hero panels, Container's contained style, Accordion groups, Audio Player, the Header bar, and buttons. Blur over textures, the gradient, and media. Keep the tint, rims, and shadow on solid backgrounds.
- **Never** on body text, tables, code, form fields, status messages, Tabs content panels, or the logo.

Use 10px blur for controls and 14px for panels and cards. Set saturation to 160%.

| Surface | Light variation | Dark variation |
| --- | --- | --- |
| Regular | Background role at 66% | Background role at 88% |
| Clear over the gradient | White at 16% with white text | Black at 32% with white text |
| Media controls | Black at 32% over 80% backdrop brightness, with white icons | Black at 32% over 80% backdrop brightness, with white icons |
| Primary | Link role at 90% with background-role text | Link role at 90% with background-role text |
| Inverse | Deep at 86% with inverse text roles | Inverse background at 90% with inverse text roles |
| Photo | Backdrop brightened 1.7×, then background role at 76% | Backdrop darkened to 0.5×, then background role at 80% |

Draw the rims as inset shadows for the tint of the surface. Media always takes the dark set. Inverse panels take the dark set in light and the light set in dark. Carry the inverse scheme’s glass values into Postcard Teasers. The Tabs bar uses regular glass at flat depth. Tabs panels keep the surrounding section’s colorway and glass context. Use a white top highlight at `0 1px 0` and 62% in light or 28% in dark. Primary uses 42%. Use a white bottom edge at `0 -1px 0` and 10%. Draw the white outline at `0 0 0 1px` and 22% in light or 14% in dark. Draw the white inner glow at `0 0 18px` and 8% in light or 5% in dark. With increased contrast, replace the rims with one 1px inset ring in the border role. Primary and media use only their solid fills.

Use an outer black shadow at `0 1px 2px` and 8% plus `0 10px 24px -12px` and 34% in light. In dark, use those same sizes with 30% and 60%. On hover, raise the regular tint by eight percentage points and take clear glass to white 24% in light or black 40% in dark. Primary tint reaches 100% on hover and focus. Draw hairlines in the body color at 16% in light and 18% in dark. Keep buttons and controls free of gloss gradients.

Enable Air's edge refraction automatically wherever Air uses glass, in Storybook and installed sites. There is no switch. Browsers that cannot paint the SVG effect keep ordinary glass. With Reduce Transparency or without backdrop-filter support, use the tint at full strength without blur. Keep a visible boundary on every glass surface in forced colors. Print omits glass.

Keep the logo flat in `currentColor` and center it vertically. Container adds `container__gradient` in step 96e and Banner adds `banner__gradient` in step 96h. Every kit skin draws the gradient, and sections that use it render in the dark variation.

Measure text contrast against the backdrop that actually paints. Meet 4.5:1 for text and 3:1 for large text and boundaries in every colorway and variation. Respect reduced motion on hover. Air buttons and navigation links are at least 44px tall. The 24px and 48px accessibility floors stay in structure.

### Scripts and installation

- Keep `skin:list`, `skin:new`, `skin:use`, `skin:override`, `skin:clear`, `skin:remove` and `skin:check`. Add and remove local colorways with `colorway:new` and `colorway:remove` after 97c.
- The target CLI installs Air and every colorway by default. Use `--skin <name|none>` and `--colorways <all|none|names>`. After install, use `emulsify skin list|use|add|remove` and `emulsify colorway list|add|remove`. Preserve edits tracked by `emulsify.lock.json` through upgrades and reinstalls. Rebuild tokens after changing the selection.
- Set `skins.moduleDirectory` to `skins` so the CLI installs modules for the selected skins and their ancestors beside each installed slot, including nested components. A Structure only install omits them. [Upgrade existing modules](../migration-2.0.md#move-skin-modules-beside-their-slots)
- Keep the tested CLI commit from `feat/skins-and-themes` pinned in CI until R3. Advance that pin deliberately for the new contract. Leave `minimumCliVersion` unset until publication.

### Core 5.0 dependency

For any Core functionality the kit needs, use [Emulsify Core PR #352](https://github.com/emulsify-ds/emulsify-core/pull/352), branch [`codex/release-5.0.0`](https://github.com/emulsify-ds/emulsify-core/tree/codex/release-5.0.0). Base Core fixes on that branch and target it for review. The PR itself targets `develop`.

Step 99 replaces the step-97 `feat/skins` snapshot with [Core `2ae42bf`](https://github.com/emulsify-ds/emulsify-core/commit/2ae42bfad03342a155762ac03c3f0e4b96b9ea8e). Step 103 advances the pin to [Core `a327974`](https://github.com/emulsify-ds/emulsify-core/commit/a327974793c05a572918c9e42d94d63119091e04) for Drupal SDC output. Step 118 pins [Core `e91c966`](https://github.com/emulsify-ds/emulsify-core/commit/e91c966bedae12f41fe34f804c2a787d3b9c8960) for output by root. Use Node ≥26.13.0 and match Core’s exact Storybook patch. For each [companion change](refinement-prompts.md#core-50-companion), reproduce the need with the locked revision and test the PR’s current SHA. Prefer existing Core APIs for kit-specific behavior. Follow the [5.x migration guide](https://github.com/emulsify-ds/emulsify-core/blob/codex/release-5.0.0/docs/migration-5x.md) and lock only tested revisions over HTTPS. Keep the published package switch in R2.

## Accessibility invariants

- Use `target-size(24)` or `target-size(48)` for interactive targets. They enforce `max(24px, 1.5rem)` and `max(48px, 3rem)`, respectively.
- Keep the `!important` focus ring in `emulsify.base.structure`. Its appearance uses `--clr-focus`, `--bw-focus` with a 2px floor, and `--focus-offset`. A control whose wrapper shows focus sets `--focus-style: none`.
- Preserve forced-colors support, reduced-motion behavior, and the views used without JavaScript in both the default and structure-only presentations.

## Parity rule

For each step, build Storybook and capture a computed-style baseline before changing anything. Build again and compare locally at the end. Explain every difference in the step's PR, including any intentional exceptions. Keep captures outside the repository. [Styling conventions](../styling.md)

## Checklist

Mark a step complete only after verifying it. The step links open the corresponding copy-ready prompts.

### Active refinement

No active steps remain. Review the [integration findings and proposed follow-ups](integration-checks.md#open-findings-after-step-143). R1 documents the candidate. R2 and R3 follow the upstream releases, then R6 completes the release review.

### Postponed release work

Nothing publishes until after 1 January 2027. Core 5.0.0 and CLI 2.6.0 publish first. The kit then switches to them and releases 2.0.0 in mid-January. Both starters follow the kit.

R1, R2, R3 and R6 are required for 2.0. Neither starter blocks the kit. Keep the [picture and screen-reader reviews](release-pr.md#before-merging) open for the maintainer. Keep migration notes and usage docs current in each active step.

Release steps use the R prefix, so new refinement steps can take any free number. Earlier PRs call R1, R2 and R3 steps 99, 99a and 99b, and R6 step 100.

- [x] [R1 · Docs](refinement-prompts.md#r1-docs) · `2.0/r1-docs` · [#392](https://github.com/emulsify-ds/emulsify-ui-kit/pull/392) — [Rehearse the starter installs](integration-checks.md#r1-guide-rehearsal), index the [upgrade from 1.x](../migration-2.0.md#upgrade-in-order) and record pending reviews.
- [ ] [R2 · Published Core](refinement-prompts.md#r2-published-core) · `2.0/r2-core-release` — Pin Emulsify Core 5.0 from npm once published.
- [ ] [R3 · Published CLI](refinement-prompts.md#r3-published-cli) · `2.0/r3-cli-release` — Verify colorways, extras and upgrades with published Emulsify CLI 2.6.0 and declare the minimum.
- [ ] [R6 · Release](refinement-prompts.md#r6-release) · `2.0/r6-release` — Complete the release review for [PR #190](https://github.com/emulsify-ds/emulsify-ui-kit/pull/190) after the published dependencies are verified.

### After 2.0: the starters

Release the starters after Core 5.0.0, CLI 2.6.0 and kit 2.0.0.

- [ ] [R4 · Drupal starter](refinement-prompts.md#r4-drupal-starter) · emulsify-drupal — Layer the parent theme's global CSS and allow Emulsify Core 5.0.
- [ ] [R5 · WordPress starter](refinement-prompts.md#r5-wordpress-starter) · emulsify-wordpress — Let child themes layer global styles and allow Emulsify Core 5.0.

### Completed work

- [x] 84 · Parity · `2.0/84-parity`
- [x] 85 · Layers · `2.0/85-layers`
- [x] 86 · Tokens · `2.0/86-tokens`
- [x] 87 · Pilot split · `2.0/87-pilot-split`
- [x] 88 · Split wave A · `2.0/88-split-wave-a`
- [x] 89 · Split wave B1 · `2.0/89-split-wave-b1`
- [x] 90 · Split wave B2 · `2.0/90-split-wave-b2`
- [x] 91 · Split wave C · `2.0/91-split-wave-c`
- [x] 92 · Split forms · `2.0/92-split-forms`
- [x] 93 · Split cleanup · `2.0/93-split-cleanup`
- [x] 94 · Sample brands · `2.0/94-sample-brands`
- [x] 95 · Theme builder · `2.0/95-theme-builder`
- [x] 96 · Theme builder extras · `2.0/96-theme-builder-extras`
- [x] 96a · Themes · `2.0/96a-themes`
- [x] 96b · Skin packages · `2.0/96b-skin-packages`
- [x] 96c · Skin tokens · `2.0/96c-skin-tokens`
- [x] 96d · Air tokens · `2.0/96d-air-tokens`
- [x] 96e · Air glass · `2.0/96e-air-glass`
- [x] 96f · Air forms · `2.0/96f-air-forms`
- [x] 96g · Air teasers · `2.0/96g-air-teasers`
- [x] 96h · Air sections · `2.0/96h-air-sections`
- [x] 96i · Air navigation · `2.0/96i-air-navigation`
- [x] 96j · Air default · `2.0/96j-air-default`
- [x] 97 · Skins and themes through the CLI · `2.0/97-cli-skins-themes`
- [x] [97a · Structure](refinement-prompts.md#97a-structure) · `2.0/97a-structure` · [#302](https://github.com/emulsify-ds/emulsify-ui-kit/pull/302)
- [x] [97b · CLI compatibility](refinement-prompts.md#97b-cli-compatibility) · [CLI #391](https://github.com/emulsify-ds/emulsify-cli/pull/391) at [`b33bc55`](https://github.com/emulsify-ds/emulsify-cli/commit/b33bc5563cc3cccc7b5dc44170862821aa5708fc)
- [x] [97c · Colorway sources](refinement-prompts.md#97c-colorway-sources) · `2.0/97c-colorway-sources` · [#303](https://github.com/emulsify-ds/emulsify-ui-kit/pull/303), [#304](https://github.com/emulsify-ds/emulsify-ui-kit/pull/304)
- [x] [97d · Container scope](refinement-prompts.md#97d-container-scope) · `2.0/97d-container-colorway` · [#305](https://github.com/emulsify-ds/emulsify-ui-kit/pull/305)
- [x] [97e · Storybook controls](refinement-prompts.md#97e-storybook-controls) · `2.0/97e-storybook-colorways` · [#306](https://github.com/emulsify-ds/emulsify-ui-kit/pull/306)
- [x] [97f · Colorway Builder](refinement-prompts.md#97f-colorway-builder) · `2.0/97f-colorway-builder` · [#307](https://github.com/emulsify-ds/emulsify-ui-kit/pull/307)
- [x] [97g · Skin Settings](refinement-prompts.md#97g-skin-settings) · `2.0/97g-skin-settings` · [#308](https://github.com/emulsify-ds/emulsify-ui-kit/pull/308)
- [x] [97h · Editor components](refinement-prompts.md#97h-editor-components) — [Composed both editors from kit components](https://github.com/emulsify-ds/emulsify-ui-kit/pull/312) with native Form Input attributes and live Status feedback.
- [x] [97i · Air refraction](refinement-prompts.md#97i-air-refraction) · `2.0/97i-air-refraction` · [#309](https://github.com/emulsify-ds/emulsify-ui-kit/pull/309)
- [x] [97j · Air edges](refinement-prompts.md#97j-air-edges) · `2.0/97j-air-edges` · [#310](https://github.com/emulsify-ds/emulsify-ui-kit/pull/310)
- [x] [97k · Air coverage](refinement-prompts.md#97k-air-coverage) · `2.0/97k-air-coverage` · [#311](https://github.com/emulsify-ds/emulsify-ui-kit/pull/311) · [review](air-coverage.md)
- [x] [97l · Integration](refinement-prompts.md#97l-integration) — [Verified the kit and upgraded starters](integration-checks.md) and recorded follow-ups in [#313](https://github.com/emulsify-ds/emulsify-ui-kit/pull/313).
- [x] 98 · Core lint preset, folded into 96b
- [x] [99 · Core 5 and Storybook 11](refinement-prompts.md#99-core-5-and-storybook-11) · `2.0/99-core-5-storybook-11` · [#315](https://github.com/emulsify-ds/emulsify-ui-kit/pull/315) — Run on Core 5 with Node 26 and Storybook 11, with the same Storybook features and controls.
- [x] [100 · Example colorways](refinement-prompts.md#100-example-colorways) · `2.0/100-example-colorways` · [#316](https://github.com/emulsify-ds/emulsify-ui-kit/pull/316) — Lock the colorway toolbar on full-page examples and let each section set its colorway.
- [x] [103 · Single-directory components](refinement-prompts.md#103-single-directory-components) · `2.0/103-single-directory-components` · [#319](https://github.com/emulsify-ds/emulsify-ui-kit/pull/319) — Build complete components in `components/`. Uses [Core 5.0.0 change C1](https://github.com/emulsify-ds/emulsify-core/pull/353).
- [x] [101 · News Post example](refinement-prompts.md#101-news-post-example) · `2.0/101-news-post-example` · [#317](https://github.com/emulsify-ds/emulsify-ui-kit/pull/317) — Add a long article page, with a Media Box, from the Emulsify blog.
- [x] [102 · Home example](refinement-prompts.md#102-home-example) · `2.0/102-home-example` · [#318](https://github.com/emulsify-ds/emulsify-ui-kit/pull/318) — Rebuild Home from emulsify.info's sections with kit components only.
- [x] [104 · Skins beside components](refinement-prompts.md#104-skins-beside-components) · `2.0/104-skins-beside-components` · [#320](https://github.com/emulsify-ds/emulsify-ui-kit/pull/320) — Keep each component's skin modules in its own folder. Uses [Core 5.0.0 change C2](https://github.com/emulsify-ds/emulsify-core/pull/354), [CLI change L1](https://github.com/emulsify-ds/emulsify-cli/pull/392) and [nested component filtering](https://github.com/emulsify-ds/emulsify-cli/pull/393).
- [x] [106 · Lean package.json](refinement-prompts.md#106-lean-packagejson) · `2.0/106-lean-package-json` · [#321](https://github.com/emulsify-ds/emulsify-ui-kit/pull/321) — Use Core's copies of shared tools and check that the kit resolves the same packages.
- [x] [107 · Typography group](refinement-prompts.md#107-typography-group) · `2.0/107-typography-group` · [#323](https://github.com/emulsify-ds/emulsify-ui-kit/pull/323) — Group Heading, Text and List under Components → Typography in Storybook.
- [x] [108 · Full-page examples](refinement-prompts.md#108-full-page-examples) · `2.0/108-full-page-examples` · [#324](https://github.com/emulsify-ds/emulsify-ui-kit/pull/324) — Keep only full-page layouts in Examples, and move other coverage to component stories.
- [x] [109 · Plain Disclosure](refinement-prompts.md#109-plain-disclosure) · `2.0/109-plain-disclosure` · [#325](https://github.com/emulsify-ds/emulsify-ui-kit/pull/325) — Style Disclosure like a native details element, with an arrow before its label.
- [x] [110 · Remove Summary Box](refinement-prompts.md#110-remove-summary-box) · `2.0/110-remove-summary-box` · [#326](https://github.com/emulsify-ds/emulsify-ui-kit/pull/326) — Remove Summary Box and compose key points from other components.
- [x] [111 · Gradient options](refinement-prompts.md#111-gradient-options) · `2.0/111-gradient-options` · [#327](https://github.com/emulsify-ds/emulsify-ui-kit/pull/327) — Offer None and three brand gradients on Container, Banner and six more sections.
- [x] [112 · Layered backgrounds](refinement-prompts.md#112-layered-backgrounds) · `2.0/112-layered-backgrounds` · [#328](https://github.com/emulsify-ds/emulsify-ui-kit/pull/328) — Stack texture, then gradient, over background media.
- [x] [113 · Hero redesign](refinement-prompts.md#113-hero-redesign) · `2.0/113-hero-redesign` · [#329](https://github.com/emulsify-ds/emulsify-ui-kit/pull/329) — Make Hero a large, full-bleed page opener with height controls.
- [x] [114 · Reverse motion](refinement-prompts.md#114-reverse-motion) · `2.0/114-reverse-motion` · [#330](https://github.com/emulsify-ds/emulsify-ui-kit/pull/330) — Give every state-triggered animation a matching exit.
- [x] [115 · Tabs panel blocks](refinement-prompts.md#115-tabs-panel-blocks) · `2.0/115-tabs-panel-blocks` · [#331](https://github.com/emulsify-ds/emulsify-ui-kit/pull/331) — Compose Tabs panels from other components through a panel partial and its Twig block.
- [x] [116 · Deep links](refinement-prompts.md#116-deep-links) · `2.0/116-deep-links` · [#332](https://github.com/emulsify-ds/emulsify-ui-kit/pull/332) — Write and follow URL fragments for Tabs and Accordion items.
- [x] [117 · Air Tabs](refinement-prompts.md#117-air-tabs) · `2.0/117-air-tabs` · [#333](https://github.com/emulsify-ds/emulsify-ui-kit/pull/333) — Give Tabs a glass segmented look in Air.
- [x] [118 · Build output layout](refinement-prompts.md#118-build-output-layout) · `2.0/118-build-output-layout` · [#334](https://github.com/emulsify-ds/emulsify-ui-kit/pull/334) — Group shared assets by root and deploy Drupal without source or Storybook files.
- [x] [119 · Storybook theme](refinement-prompts.md#119-storybook-theme) · `2.0/119-storybook-theme` · [#335](https://github.com/emulsify-ds/emulsify-ui-kit/pull/335) — Adopt Core 5.0.0 change C5 and keep only the kit's brand in the theme.
- [x] [120 · Elevation roles](refinement-prompts.md#120-elevation-roles) · `2.0/120-elevation-roles` · [#337](https://github.com/emulsify-ds/emulsify-ui-kit/pull/337) — Give Air five elevation roles, from raised cards to modal dialogs.
- [x] [121 · Motion categories](refinement-prompts.md#121-motion-categories) · `2.0/121-motion-categories` · [#338](https://github.com/emulsify-ds/emulsify-ui-kit/pull/338) — Time motion by purpose, with a restrained settle for spatial moves.
- [x] [122 · Visible hover](refinement-prompts.md#122-visible-hover) · `2.0/122-visible-hover` · [#339](https://github.com/emulsify-ds/emulsify-ui-kit/pull/339) — Make hover visible on every ground with tint, rim and lift together.
- [x] [123 · Pressed state](refinement-prompts.md#123-pressed-state) · `2.0/123-pressed-state` · [#340](https://github.com/emulsify-ds/emulsify-ui-kit/pull/340) — Give every control a pressed state that settles on release.
- [x] [124 · Edges and contrast](refinement-prompts.md#124-edges-and-contrast) · `2.0/124-edges-and-contrast` · [#341](https://github.com/emulsify-ds/emulsify-ui-kit/pull/341) — Strengthen control edges, honour prefers-contrast and show Tabs overflow.
- [x] [125 · Type roles](refinement-prompts.md#125-type-roles) · `2.0/125-type-roles` · [#342](https://github.com/emulsify-ds/emulsify-ui-kit/pull/342) — Name label, subhead and numeric roles, and hyphenate long words.
- [x] [126 · Accordion motion](refinement-prompts.md#126-accordion-motion) · `2.0/126-accordion-motion` · [#343](https://github.com/emulsify-ds/emulsify-ui-kit/pull/343) — Open and close Accordion panels with structural motion.
- [x] [127 · Busy state](refinement-prompts.md#127-busy-state) · `2.0/127-busy-state` · [#344](https://github.com/emulsify-ds/emulsify-ui-kit/pull/344) — Add a busy state to CTA and Search.
- [x] [128 · Reflective light](refinement-prompts.md#128-reflective-light) · `2.0/128-reflective-light` · [#345](https://github.com/emulsify-ds/emulsify-ui-kit/pull/345) — Add opt-in pointer light to Teaser cards and the Hero action.
- [x] [129 · Rolling numerals](refinement-prompts.md#129-rolling-numerals) · `2.0/129-rolling-numerals` · [#346](https://github.com/emulsify-ds/emulsify-ui-kit/pull/346) — Add opt-in rolling numerals to Stats Group.
- [x] [130 · Hero entrance](refinement-prompts.md#130-hero-entrance) · `2.0/130-hero-entrance` · [#347](https://github.com/emulsify-ds/emulsify-ui-kit/pull/347) — Add an opt-in Hero entrance and ambient gradient drift.
- [x] [105 · Integration recheck](refinement-prompts.md#105-integration-recheck) · `2.0/105-integration-recheck-130` · [#348](https://github.com/emulsify-ds/emulsify-ui-kit/pull/348) — [Recheck the candidate](integration-checks.md#integration-after-step-130) after steps 99–130.
- [x] [105 · Integration recheck](refinement-prompts.md#105-integration-recheck) · `2.0/105-integration-recheck` · [#336](https://github.com/emulsify-ds/emulsify-ui-kit/pull/336) — [Recheck the candidate](integration-checks.md#105-integration-recheck) after steps 99–119, including deployed Drupal and both upgrade paths.
- [x] [131 · Release record](refinement-prompts.md#131-release-record) · `2.0/131-release-record` · [#349](https://github.com/emulsify-ds/emulsify-ui-kit/pull/349) — Keep #190's description and merge message in the repo, with a test.
- [x] [132 · Contrast through transitions](refinement-prompts.md#132-contrast-through-transitions) · `2.0/132-contrast-transitions` · [#350](https://github.com/emulsify-ds/emulsify-ui-kit/pull/350) — Measure text mid-transition, and switch paired colors together.
- [x] [133 · Accordion answers](refinement-prompts.md#133-accordion-answers) · `2.0/133-accordion-answers` · [#351](https://github.com/emulsify-ds/emulsify-ui-kit/pull/351) — Keep Accordion answers clear of the focus ring.
- [x] [134 · Hero first paint](refinement-prompts.md#134-hero-first-paint) · `2.0/134-hero-first-paint` · [#352](https://github.com/emulsify-ds/emulsify-ui-kit/pull/352) — Play the opt-in Hero entrance consistently on a cold first paint.
- [x] [135 · Forced colors and spacing](refinement-prompts.md#135-forced-colors-and-spacing) · `2.0/135-forced-colors-and-spacing` · [#353](https://github.com/emulsify-ds/emulsify-ui-kit/pull/353) — Give icons system colors, and check forced colors and text spacing.
- [x] [136 · Fonts](refinement-prompts.md#136-fonts) · `2.0/136-fonts` · [#354](https://github.com/emulsify-ds/emulsify-ui-kit/pull/354) — Use Mona Sans for Air body styles, serve variable Inter and Source Serif 4 by script, match local fallbacks and check coverage and cold font bytes.
- [x] [137 · Press guards](refinement-prompts.md#137-press-guards) · `2.0/137-press-guards` · [#355](https://github.com/emulsify-ds/emulsify-ui-kit/pull/355) — Share hover and press guards across variants and budget raw component CSS in each skin.
- [x] [138 · Unlayered previews](refinement-prompts.md#138-unlayered-previews) · `2.0/138-unlayered-previews` · [#356](https://github.com/emulsify-ds/emulsify-ui-kit/pull/356) — Limit unlayered previews to the built skin and compare them with separate builds.
- [x] [139 · API baseline](refinement-prompts.md#139-api-baseline) · `2.0/139-api-baseline` · [#357](https://github.com/emulsify-ds/emulsify-ui-kit/pull/357) — Record the public API and fail on undeclared breaking changes.
- [x] [140 · Dependency review](refinement-prompts.md#140-dependency-review) · `2.0/140-dependency-review` · [#358](https://github.com/emulsify-ds/emulsify-ui-kit/pull/358) — Clear the high advisories in development tools, and update CI actions.
- [x] [144 · Glass rims](refinement-prompts.md#144-glass-rims) · `2.0/144-glass-rims` · [#359](https://github.com/emulsify-ds/emulsify-ui-kit/pull/359) — Draw rims for each surface's tint, and keep an edge with increased contrast.
- [x] [145 · Glass groups](refinement-prompts.md#145-glass-groups) · `2.0/145-glass-groups` · [#360](https://github.com/emulsify-ds/emulsify-ui-kit/pull/360) — Give each glass panel one backdrop for the controls inside it.
- [x] [146 · Glass edges](refinement-prompts.md#146-glass-edges) · `2.0/146-glass-edges` · [#361](https://github.com/emulsify-ds/emulsify-ui-kit/pull/361) — Match glass edges and depth to each surface's role.
- [x] [147 · Glass feedback](refinement-prompts.md#147-glass-feedback) · `2.0/147-glass-feedback` · [#362](https://github.com/emulsify-ds/emulsify-ui-kit/pull/362) — Press every glass control the same way, and open floating panels with one entrance.
- [x] [148 · Remove Resource List](refinement-prompts.md#148-remove-resource-list) · `2.0/148-remove-resource-list` · [#363](https://github.com/emulsify-ds/emulsify-ui-kit/pull/363) — Remove Resource List and every current reference to it.
- [x] [149 · Motion coverage](refinement-prompts.md#149-motion-coverage) · `2.0/149-motion-coverage` · [#364](https://github.com/emulsify-ds/emulsify-ui-kit/pull/364) — Pair panel entrances and exits in Air and Classic, fade with reduced motion and check component states in Chrome and Firefox.
- [x] [150 · Link underlines](refinement-prompts.md#150-link-underlines) · `2.0/150-link-underlines` · [#365](https://github.com/emulsify-ds/emulsify-ui-kit/pull/365) — Sweep body link underlines and grow label underlines on hover and keyboard focus.
- [x] [151 · Menu closing](refinement-prompts.md#151-menu-closing) · `2.0/151-menu-closing` · [#366](https://github.com/emulsify-ds/emulsify-ui-kit/pull/366) — Keep one Main Navigation menu open at a time, close it from outside, and open each panel under its item.
- [x] [152 · Mega menu](refinement-prompts.md#152-mega-menu) · `2.0/152-mega-menu` · [#367](https://github.com/emulsify-ds/emulsify-ui-kit/pull/367) — Group navigation links in an optional viewport-wide panel, keeping compact disclosures.
- [x] [153 · Table](refinement-prompts.md#153-table) · `2.0/153-table` · [#368](https://github.com/emulsify-ds/emulsify-ui-kit/pull/368) — Compare records by row or column with sticky headers, scroll cues, sort indicators and selected rows.
- [x] [154 · Process List](refinement-prompts.md#154-process-list) · `2.0/154-process-list` · [#369](https://github.com/emulsify-ds/emulsify-ui-kit/pull/369) — Show numbered steps and dated milestones vertically or in columns, with optional alternating timeline entries.
- [x] [155 · Tags](refinement-prompts.md#155-tags) · `2.0/155-tags` · [#370](https://github.com/emulsify-ds/emulsify-ui-kit/pull/370) — Show bold labels in soft, outline and plain styles with a separate filter removal link.
- [x] [156 · Tabs](refinement-prompts.md#156-tabs) · `2.0/156-tabs` · [#371](https://github.com/emulsify-ds/emulsify-ui-kit/pull/371) — Align the heading, introduction and scrolling tab bar above plain panels.
- [x] [157 · Loading](refinement-prompts.md#157-loading) · `2.0/157-loading` · [#372](https://github.com/emulsify-ds/emulsify-ui-kit/pull/372) — Add a Loading component with three rings and a bar.
- [x] [161 · Tab Navigation](refinement-prompts.md#161-tab-navigation) · `2.0/161-tab-navigation` · [#373](https://github.com/emulsify-ds/emulsify-ui-kit/pull/373) — Add Tab Navigation, a bar of links between pages about the same thing.
- [x] [162 · Action Menu](refinement-prompts.md#162-action-menu) · `2.0/162-action-menu` · [#374](https://github.com/emulsify-ds/emulsify-ui-kit/pull/374) — Add Action Menu, a button with a short list of actions, and a danger tone and small size for CTA.
- [x] [162-b · Action card](refinement-prompts.md#162-b-action-card) · `2.0/162-b-action-card` · [#375](https://github.com/emulsify-ds/emulsify-ui-kit/pull/375) — Turn Action Menu's list into a card with an optional header, a line of help for each action and highlighted actions.
- [x] [163 · Drupal 12](refinement-prompts.md#163-drupal-12) · `2.0/163-drupal-12` · [#377](https://github.com/emulsify-ds/emulsify-ui-kit/pull/377) — Run the strict render on Drupal 12 without the Components module, and run the docs' Drupal recipes.
- [x] [158 · Colorway Builder](refinement-prompts.md#158-colorway-builder) · `2.0/158-colorway-builder` · [#378](https://github.com/emulsify-ds/emulsify-ui-kit/pull/378) — Rebuild the guide around creating one new colorway from five seeds.
- [x] [159 · Structure only](refinement-prompts.md#159-structure-only) · `2.0/159-structure-only` · [#379](https://github.com/emulsify-ds/emulsify-ui-kit/pull/379) — [Measure Structure only](159/README.md), move decoration to skins and set CSS budgets.
- [x] [160 · Agent guides](refinement-prompts.md#160-agent-guides) · `2.0/160-agent-guides` · [#380](https://github.com/emulsify-ds/emulsify-ui-kit/pull/380) — [Prove the skin and colorway guides](160/README.md) in two Structure only installs.
- [x] [164 · Faster checks](refinement-prompts.md#164-faster-checks) · `2.0/164-faster-checks` · [#382](https://github.com/emulsify-ds/emulsify-ui-kit/pull/382) — Split [pull request and full tests](164/README.md) and check the timing fixes on one build.
- [x] [165 · Visual tests](refinement-prompts.md#165-visual-tests) · `2.0/165-visual-tests` · [#383](https://github.com/emulsify-ds/emulsify-ui-kit/pull/383) — Compare [Storybook pictures](../testing.md#review-visual-changes) with the base in Playwright and publish a gallery.
- [x] [166 · License](refinement-prompts.md#166-license) · `2.0/166-license` · [#385](https://github.com/emulsify-ds/emulsify-ui-kit/pull/385) — License the kit under GPL-2.0-or-later and [list third-party files and notices](../../README.md#license).
- [x] [167 · Tooltip](refinement-prompts.md#167-tooltip) · `2.0/167-tooltip` · [#386](https://github.com/emulsify-ds/emulsify-ui-kit/pull/386) — Add plain hints and rich explanations, including a name for Action Menu’s icon-only button.
- [x] [168 · Skin Builder](refinement-prompts.md#168-skin-builder) · `2.0/168-skin-builder` · [#387](https://github.com/emulsify-ds/emulsify-ui-kit/pull/387) — Start from Air or Classic in [Skin Builder](../styling.md#skin-builder), preview a draft and download an installable skin.
- [x] [169 · Patterns](refinement-prompts.md#169-patterns) · `2.0/169-patterns` · [#388](https://github.com/emulsify-ds/emulsify-ui-kit/pull/388) — Compare choices and try live examples in eight [Patterns guides](../storybook-conventions.md#patterns).
- [x] [142 · Accessibility status](refinement-prompts.md#142-accessibility-status) · `2.0/142-accessibility-status` · [#389](https://github.com/emulsify-ds/emulsify-ui-kit/pull/389) — Publish the evidence and limitations in Accessibility and script the [screen-reader sessions](screen-reader-sessions.md).
- [x] [143 · Release candidates](refinement-prompts.md#143-release-candidates) · `2.0/143-release-candidates` · [#390](https://github.com/emulsify-ds/emulsify-ui-kit/pull/390) — Pin Core and the CLI and record the [inputs for step 105](integration-checks.md#143-release-candidates).
- [x] [105 · Integration recheck](refinement-prompts.md#105-integration-recheck) · `2.0/105-integration-recheck-143` · [#391](https://github.com/emulsify-ds/emulsify-ui-kit/pull/391) — [Recheck the candidate](integration-checks.md#integration-after-step-143) after steps 131–169.
- [x] [170 · Skin Builder in development](refinement-prompts.md#170-skin-builder-in-development) · `2.0/170-skin-builder-dev` · [#393](https://github.com/emulsify-ds/emulsify-ui-kit/pull/393) — [Fix the photo imports](integration-checks.md#findings-and-fixes) and check every story file on the dev server.
- [x] [171 · GitHub Pages](refinement-prompts.md#171-github-pages) · `2.0/171-github-pages` · [#394](https://github.com/emulsify-ds/emulsify-ui-kit/pull/394) — [Publish Storybook on GitHub Pages](../storybook-conventions.md#github-pages) and check asset URLs under the project folder.
- [x] [172 · Optional Storybook tools](refinement-prompts.md#172-optional-storybook-tools) · `2.0/172-optional-tools` · [#395](https://github.com/emulsify-ds/emulsify-ui-kit/pull/395) — [Choose tools individually](../../README.md#choose-storybook-tools), verify their imports and ownership, and preserve existing installs.
- [x] [173 · Installable Storybook guides](refinement-prompts.md#173-installable-storybook-guides) · `2.0/173-installable-guides` — [Install guides individually](../../README.md#choose-storybook-guides), check live examples and keep preview files out of Drupal.
- [x] 174 · Fluid headings · `2.0/174-headings` — [Scale H1–H4 to their container](../styling.md#type-roles), restore Classic’s H1 size, limit short-word breaks and check example pages in both skins.
- [x] 175 · Fields and examples · `2.0/175-fields-and-examples` — Keep Air’s hints distinct from typed text, [space icons and details in Structure only](../migration-2.0.md#structure-and-skin-partials) and finish the [example pages](../storybook-conventions.md#example-colorways).
- [x] 176 · Lean installs · `2.0/176-lean-installs` — Install only selected components and their [runtime dependencies](../component-contract.md), leave utility tests in the kit and keep [credited sample media](../../README.md#license) under 1 MB.
- [x] 177 · Shipped Storybook setup · `2.0/177-shipped-setup` — Install Docs, the toolbar, Embed frames and preview behaviors with the kit. [Load the setup from two project files](../../README.md#3-enable-storybook-and-build) in Drupal, WordPress and standalone Twig.
- [x] 178 · Real pages · `2.0/178-real-pages` — Compare computed styles in Drupal and WordPress with Storybook, apply the documented [platform layer](../styling.md#platform-defaults) and preserve the WordPress Button block’s fill.
- [x] 179 · Documentation · `2.0/179-docs` — Show live examples first, shorten the [quick start](../../README.md#get-started) and separate [existing projects](../existing-projects.md) from [contributor setup](../../CONTRIBUTING.md).
- [x] 180 · Agent guides for installed themes · `2.0/180-agent-docs` — Install [the theme guide](../agents/using-the-kit.md) alongside the skin and colorway guides. [Two Drupal trials](180/README.md) checked listings, styling and FAQ templates without the kit checkout.
- [x] 181 · Byline · `2.0/181-byline` — Show author credits, dates and reading time with [Byline](../../src/components/byline/byline.docs.js). Place it below the heading in [News Post](../../src/storybook/examples/pages/news-post.twig).
- [x] 182 · Rating · `2.0/182-rating` — Show a score in stars and words with [Rating](../../src/components/rating/rating.docs.js). Ask for one with [Form Input](../../src/components/forms/form-input/form-input.docs.js) radios.
- [x] 183 · Comments · `2.0/183-comments` — Show a discussion, nested replies and the site’s form with [Comments](../../src/components/comments/comments.docs.js). [News Post](../../src/storybook/examples/pages/news-post.twig) shows three comments and a reply.
- [x] 184 · Drupal Canvas · `2.0/184-canvas` — Install seven experimental [page building components](../canvas.md) as one optional extra. Check editor placements and the published page on Drupal CMS.
- [x] 184-a · Canvas schemas · `2.0/184-a-canvas-schemas` — Give nested values explicit types so [Drupal Canvas](../canvas.md#what-canvas-can-discover) can read the theme with or without the extra. Rebuild caches with Canvas enabled in each Drupal render job.
