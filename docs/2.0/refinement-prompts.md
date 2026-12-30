# Emulsify UI Kit 2.0 implementation prompts

Use the [roadmap checklist](theming-refactor.md#checklist) to pick the next step. Copy one fenced block into a new coding session with the kit checkout available. Use the CLI checkout for 97b. Use the starter checkouts for R4 and R5. Keep this file and the roadmap available to the implementing agent. Release steps R1–R6 are [postponed](#postponed-prompts).

The sequence keeps each change testable. The CLI must understand the new manifest before 97c switches it. If that work is pending, [97j](#97j-air-edges) can proceed independently after 97a. Recheck any edited settings controls when 97g and 97h land.

## Working agreement

- Read `AGENTS.md`, [the roadmap](theming-refactor.md) and the guides for the affected files. Check the checkout and preceding work. Use the current `release-2.x` as the kit base. Preserve local work, including these planning files. Keep the step reviewable on its own, with the suggested branch name below.
- Implement and verify just that step. Leave unrelated changes, publication, merges and [release PR #190](https://github.com/emulsify-ds/emulsify-ui-kit/pull/190) alone. For a local handoff, include a proposed Conventional Commit and review notes. If asked to commit or open a PR, keep hooks enabled and target the correct base.
- For Core needs, follow [the Core prompt](#core-50-companion) against **`emulsify-ds/emulsify-core` → `codex/release-5.0.0`** ([#352](https://github.com/emulsify-ds/emulsify-core/pull/352)). Keep kit behavior in the kit whenever the existing API supports it. Record the dependency revision tested. A new Core requirement does not resume R2.
- Keep touched code, schemas, stories, usage and migration docs, tests, agent instructions, scaffolding and the install manifest in sync. Regenerate affected files with `npm run tokens:build` and `npm run components:index` as applicable. Check that a second run is clean. Use the project's Node version and locked installation.
- Update the [release description](release-pr.md) and [squash message](release-merge-message.md) whenever a step changes what they say. Run `npm run test:release`. R6 finalizes both files.
- Use [Testing the UI Kit](../testing.md#before-pushing) to choose local checks for the change. Run `npm run validate`. For a component, run `npm run a11y` and the affected checks in one skin. CI covers the other skins. Read the [visual report](../testing.md#review-visual-changes), explain differences and leave approval to the reviewer. Only Core and Storybook upgrades need before and after [style parity](../styling.md#check-computed-style-parity) and [inventory](../storybook-conventions.md#compare-storybook-builds) captures. Check keyboard and screen-reader behavior, 320px reflow, reduced preferences, forced colors and no-script views where relevant.
- Before pushing, run `npm run tokens:build` and `npm run components:index` and commit any differences. Add the `full-tests` label once when a PR changing skins, colors, motion or installs is ready. Read the results and fix failures.
- Report what changed, exact checks and results, before/after evidence for visible changes, migration impact and unresolved work. Mark only a verified step complete in the kit checklist. Hand off companion results to the kit. Stop at the step boundary.

## Core 5.0 companion

Use this prompt for a Core dependency. [Step 99](integration-checks.md#99-core-5-and-storybook-11) moved the kit from `feat/skins` to the [Core 5 draft](https://github.com/emulsify-ds/emulsify-core/blob/codex/release-5.0.0/docs/migration-5x.md).

**C1** (complete component output for 103), **C2** (skin resolution beside components for 104), **C4** (organized build output for 118) and **C5** (the Storybook theme for 119) are Core 5.0.0 changes on `codex/release-5.0.0`. **L1** (installation of those skin modules for 104) is a CLI change on `feat/skins-and-themes`.

```text
Reproduce the UI Kit dependency against the kit's locked Core and the current
head of https://github.com/emulsify-ds/emulsify-core/pull/352. Record the SHAs.
Use codex/release-5.0.0 as both the base for Core work and the target of any
Core follow-up PR. Use a topic branch. Leave develop, feat/skins and the
integration branch itself untouched.

Check the public APIs first. If the draft already solves it, demonstrate that
in a small kit fixture. Otherwise add a failing Core regression test, implement
the smallest general fix, and run the relevant Core tests. Pack the candidate
and exercise the actual kit use case, dev and static Storybook, and a starter.
Keep colorway names, editor state and Air design decisions in the kit.

If the kit needs a newer draft, prepare a separate kit compatibility
change against release-2.x. Follow Core's docs/migration-5x.md. Verify its
Node floor (currently 26.13.0), match the exact Storybook 11 patch used by
Emulsify Core 5 and check overrides, scripts, CI and starter runtimes.
Only adopt a tested integration-branch revision over HTTPS with a matching
lockfile. Report the reproduction, fix or existing API, tested SHA, checks and
any pending integration. Leave the published npm switch for postponed R2.
```

## Refinement prompts

### 97a Structure

```text
Implement only 97a on 2.0/97a-structure. Follow the working agreement in
docs/2.0/refinement-prompts.md. Start from step 97. For a Core gap, use
codex/release-5.0.0 (emulsify-ds/emulsify-core#352).

Prove Structure ships with each styled component. Inspect the entries,
tests/split-styles.test.mjs and the installed CSS. Keep <name>.scss loading
_<name>-structure.scss first and the existing skin slot second. Keep shared
Base and layout entry points. Avoid a new bundle, loader or colorway partial.

Check layout, alignment, meaningful gaps, show/hide and first paint with no
skin. Include a disclosure, navigation, form and a section. Move only rules
needed for basic function out of skins. Keep design spacing, type, decoration
and effects in skins. Preserve neutral fallbacks and the Base focus ring.

Exercise normal and unlayered builds with Air, Classic and none, including a
minimal install without named colors. Add a built-output regression check
where current source checks miss a failure. If coverage and output already
suffice, report the evidence and document the boundary without Sass churn.
```

### 97b CLI compatibility

```text
Implement only 97b in emulsify-ds/emulsify-cli. Read its contributor guidance
and the UI Kit docs/2.0/theming-refactor.md migration table. Base the CLI
work on feat/skins-and-themes, using a focused topic branch. Keep the kit
manifest unchanged until 97c. Any separate Core work targets
codex/release-5.0.0 (emulsify-ds/emulsify-core#352).

Support the colorways manifest, --colorways all|none|<comma-separated names>
and emulsify colorway list|add|remove, including remove --all. Preserve skin
selection. Read step-97 themes manifests and locks, accept the old command
and flag as migration aliases, and diagnose conflicting input. Keep platform
theme terminology. Cover help, shell completion where present and rebuild
guidance. Make colorway terminology canonical in new data.

Test a step-97 reinstall after editing a tracked mapping and the palette,
adding a custom mapping and removing a tracked file. Migrate paths and hash
ownership safely. Preserve user edits, restore missing files as appropriate,
report collisions without overwriting and make a second run idempotent.
Check subsets, none, unknown names, add/remove and skin switches.

Run the CLI suite and build. Pack the CLI and test it against the existing
kit and a proposed colorways fixture. Return the tested revision, tarball
test results and the exact contract for 97c. Leave publishing for later.
```

### 97c Colorway sources

```text
Implement only 97c on 2.0/97c-colorway-sources. Follow the working agreement
in docs/2.0/refinement-prompts.md. Confirm a tested 97b CLI revision is
available to CI before switching the manifest. Keep Core on its existing pin
unless the Core companion proves a need for codex/release-5.0.0 (#352).

Migrate src/themes to src/colorways, themes.json to colorways.json and the
kit metadata to colorways/defaultColorway. Update system.emulsify.json,
DTCG loading and overlays, build/check scripts, generated metadata, Sass
layer order, Twig helpers, npm colorway:new and colorway:remove, installed
scripts and CLI checks. Translate legacy files on input with clear diagnostics.
Keep current renderers working until the coordinated selector change in 97d.

Derive order, labels, defaults and valid names from the installed files.
Verify Cast Iron, Sea Salt, Blue Plate and Pilot Light, a custom name, a
subset missing Cast Iron and an empty install. Test both variations and
System, including unlayered CSS. Preserve third-party schema keys.

Update EMULSIFY_CLI_COMMIT deliberately to the verified HTTPS-accessible
revision. Exercise the packed CLI, tests/cli and token rebuilds in Drupal,
WordPress and standalone starters. Check reinstallation with edited files.
Keep minimumCliVersion unset and the published CLI switch postponed.
```

### 97d Container scope

```text
Implement only 97d on 2.0/97d-container-colorway. Follow the working agreement
in docs/2.0/refinement-prompts.md and the roadmap's Container scope table.
Any Core dependency targets codex/release-5.0.0 (emulsify-ds/emulsify-core#352).

Make @layout/container/container.twig the only source of named color scopes.
Replace container__theme and container__theme__variation with
container__colorway and container__colorway__variation. Forward the analogous
section props to their existing Container. Emit data-component-colorway with
the name and variation there. Move Header, Footer and Offcanvas to inheritance
and document how to wrap them. Keep landmarks, widths, anchors, sticky
positioning, dialog focus and trigger behavior intact.

Set System at the root and named roles only on a selected Container. Reset
the complete set at a new boundary, including inverse, layer, field, focus
and color-scheme values. Keep background paint independent. Migrate Base,
the token generator, both skins, runtime observers, CSS parsing and exports,
examples, specimens, preview wrappers, fixtures, schemas and public docs in
lockstep. Preserve existing story args as adapters only until 97e. Document
conversion of old props, standard/inverse and combined name/variation values.

Test unwrapped content, each input alone, neither, missing names, nested and
sibling selections, dark gradients and native controls. Change one section
and assert its neighbors' computed colors are unchanged. Verify Audio Player
waveform repaint, highlight Tags in Blue Plate dark and a custom slug.
Compare Twig.js with strict Drupal and WordPress render cases. Confirm no
other template or JS renderer stamps its own named scope.
```

### 97e Storybook controls

```text
Implement only 97e on 2.0/97e-storybook-colorways. Follow the working
agreement in docs/2.0/refinement-prompts.md. Use Core's renderTwig context
callback and storyContext.globals first. For missing Core functionality,
target codex/release-5.0.0 (emulsify-ds/emulsify-core#352).

Keep Skin including Structure only. Replace Brand with Container Colorway
and Container Colorway Variation (light/dark) globals in the preview config
and shared helpers. Use the installed roster and default. Support System
when empty and retain a way to exercise System in tests. Keep Storybook's
own toolbar tools. Settings and Lens are removed in 97g and 97i.

Route globals before first paint through the real preview Container or
directly to the section's existing Container. Preserve authored mixed
examples, both-variation specimens and forced-dark gradients. Remove theme,
themeVariation and equivalent color controls and defaults from all story
args, shared controls, Docs controls and scaffolds. Keep actual Twig props,
width, background, texture, alignment and spacing. Migrate guide links and
handle stale globals without selecting nonexistent entries.

Remove Basil and Plum from the preview registration. Replace toolbar-driven
CI and snapshot cases with installed colorways and a test-only custom
overlay. Keep Builder-specific preset fixtures until 97f.
Update AGENTS.md, Storybook conventions, scripts/storybook-globals.mjs,
a11y variants, layout, parity, rendered contrast, palette reach, snapshots and
CI together. Replace checks based on old args with assertions about what
painted. Exercise Canvas and Docs, direct URLs, refresh, switching stories
and switching skins. Verify no duplicate wrappers, no first-paint flash,
and equal or better light/dark and custom-palette coverage.
```

### 97f Colorway Builder

```text
Implement only 97f on 2.0/97f-colorway-builder. Follow the working agreement
in docs/2.0/refinement-prompts.md. Keep editor logic in the kit.

Rename Theme Builder to Colorway Builder, including the guide, sidebar,
story IDs and links, source paths, helpers, data hooks, accessible labels,
generated snippets, tests and exports. Use Container Colorway and Container
Colorway Variation consistently. Remove Basil and Plum from Builder presets,
shipped assets and examples. Update Builder-specific tests and snapshots
to cover installed choices and custom drafts.

Initialize from the same installed list as Container. Preserve create, copy,
rename, remove, both variations, role remapping, contrast, preview/clear,
import and CSS, DTCG, Figma and Tokens Studio exports. Distinguish edits to
a shared palette from a remap for one colorway. Keep draft-only names local
until rebuilt. Validate and convert existing drafts and imports, including
old selectors. Give actionable feedback on invalid or retired values.

Prove a one-colorway edit leaves siblings unchanged in the specimen, in
Storybook and after CSS export. Round-trip a custom mapping through tokens,
test subsets and an empty install, and verify all links and downloads.
Keep external file format keys intact. Use kit components for new controls
and leave the shared editor conversion to 97h.
```

### 97g Skin Settings

```text
Implement only 97g on 2.0/97g-skin-settings. Follow the working agreement in
docs/2.0/refinement-prompts.md. Remove the toolbar Settings control and its
global, including "Apply settings to the current skin and theme." Move any
useful presets, including Serif and Rounded, to Skin Settings.

Give the page Apply to Storybook and Clear preview actions and a visible,
announced applied state. Keep saved edits separate from the last valid
applied snapshot. Apply settings globally to that skin across Canvas, Docs,
navigation, reload and every colorway in this browser tab. Switching skins
must never leak settings. Restore the matching snapshot on return. Structure
only stays clean. Clear removes the active override without losing the draft.

Handle unavailable storage, invalid imports, stale settings URLs and
component deep links. Preserve local font privacy, density, hook filtering,
downloads and the ability to preview edits before applying them. Make sure
color-based hook values resolve in each Container. Update browser fixtures
to exercise the page-driven state without a hidden toolbar dependency.

Test apply, edit without applying, switch colorways and skins, reload, clear
and reset. Check that invalid edits leave the last valid preview intact.
Verify neither editor clears the other's applied changes.
```

### 97h Editor components

```text
Implement only 97h on 2.0/97h-editor-components. Follow the working agreement
in docs/2.0/refinement-prompts.md. Read docs/component-contract.md and the
reuse index. Inspect the current component indexes and both editor pages,
including fields, feedback and matrix rows created after initial render.

Map each UI element to an existing component or variation. Compose real
Twig includes for Forms, Form Input, CTA, Disclosure, Heading, Text, Table
and Status where appropriate, and use Container and Grid for layout.
Reuse the existing specimen pattern. Replace hand-written lookalikes and
JS HTML strings with rendered kit components or reusable Twig templates.
Keep JavaScript responsible for data, events and updates. Preserve escaping,
unique IDs, native input attributes, keyboard focus and associated errors.

For genuine gaps, propose the smallest reusable component or variation
with an API, two use cases where available, accessible markup and tests.
Evaluate a named Color Swatch for Base Colors and Colorway Builder and a
compact live Status for both pages. Check whether Form Input can pass the
needed attributes to the native control. Avoid adding new public components
for needs already met. Report any gap needing a follow-up explicitly.

Check installed dependencies, behaviors and icons in sparse installs as
well as the full kit. Verify keyboard navigation, focus after dynamic edits,
announcements, exports, narrow screens and both variations. Inspect both
templates and the interactive DOM for duplicate implementations.
```

### 97i Air refraction

```text
Implement only 97i on 2.0/97i-air-refraction. Follow the working agreement
in docs/2.0/refinement-prompts.md. For a demonstrated asset delivery gap
in Core, target codex/release-5.0.0 (emulsify-ds/emulsify-core#352).

Remove the "Preview Air’s edge refraction in supported browsers" toolbar
button, Lens global, stored toggles and opt-in instructions. Make refraction
automatic on eligible Air glass via the existing mixins. Supply the control
and panel SVG filters once per document, in Canvas, Docs and installed
Drupal, WordPress and standalone builds. Test multiple instances and skin
switches. Avoid duplicate IDs, missing resources and Air dependencies on
Classic-only or skinless installs.

Keep the ordinary blur and tint where SVG filters cannot paint, including
engines that only parse the URL. Retain opaque fallbacks, reduced transparency,
forced colors and print. Avoid polyfills and per-browser user controls.
Retire obsolete lens settings hooks, update metadata, settings import and
guidance, and keep the CSS URL allowlist strict.

Verify by inspecting the painted effect in a supporting browser and the
fallback on an unsupported path, including open menus and panels, with
no user action. Measure contrast over solid, textured and media surfaces.
Confirm the toolbar now offers only Skin, Container Colorway and Container
Colorway Variation as kit appearance controls.
```

### 97j Air edges

```text
Implement only 97j on 2.0/97j-air-edges. Follow the working agreement in
docs/2.0/refinement-prompts.md. Capture the problem states first.

Fix Jump Menu list and bar current states for both :target-current and
aria-current, Stats Group's top accent and grouped Status message accents.
Inspect Section Navigation and other one-sided borders too. Use square
corners or a separate straight inset marker. Keep continuous outlines,
non-color cues, focus rings, forced-color states and sticky offsets intact.

Keep every Container square across skins, including contained inner panels,
glass and texture pseudo-elements and Banner and Announcement overrides.
Remove radius controls and radius effects for Offcanvas panes on all four
edges and Banner Color Block's copy and media. Check actual image, picture
and video descendants in both orders and stacked. Scope any remaining
--offcanvas-border-radius to the centered modal. Retire --banner-media-radius
where no valid consumer remains. Preserve freestanding dialogs, overlay
panels, CTA buttons and standalone media. Update hook metadata, indexes,
Skin Settings, docs and migration guidance.

Verify computed corner radii and screenshots with default, Rounded and
custom values, at narrow and wide widths, in both directions and variations.
Exercise keyboard and pointer states, scroll targets, open and close,
focus return and no-script views. Verify no visible curls or seam gaps.
```

### 97k Air coverage

```text
Implement only 97k on 2.0/97k-air-coverage. Follow the working agreement in
docs/2.0/refinement-prompts.md. Use that file's 97k coverage groups for
reviewable batches. Reconcile them with components.summary.json, Base,
layout and skin slots, including any additions from 97h. Include internal
components via their consumers. Finish every group.

Inspect rendered states and computed styles alongside each Air module.
Find unintended Classic typography, spacing, decoration, borders, radii,
icons, surfaces, shadows and interaction styles. Fix the owning Air module
or shared Air recipe. Keep reading and form surfaces solid, use glass only
where specified, and preserve the Structure contract. Keep purposeful shared
behavior. Avoid a global override sheet or gratuitous visual differences.

For each entry report the stories or compositions checked, the states
exercised and either the fix or why the result is intentional. Test resting,
hover, keyboard focus, active, selected, open, disabled, error and loading
states as applicable. Inspect actual menus, sheets and scrolled pages.
Check the full roster in light and dark, on narrow and wide layouts,
including texture, gradients and media where applicable. Provide before
and after evidence and explain any Classic or Structure only differences.
```

#### Coverage groups

These are the 51 components and three layouts indexed at step 97. Use the [current index](../../src/components/components.summary.json) for the final count.

| Group | Machine names |
| --- | --- |
| Navigation and page controls | `base`, `main`, `section`, `language`, `social`, `breadcrumbs`, `pager`, `jump-menu`, `link-group`, `back-to-top`, `header`, `footer`, `logo` |
| Interaction and feedback | `cta`, `forms`, `form-input`, `search`, `error-summary`, `status`, `announcement`, `accordion`, `disclosure`, `tabs`, `offcanvas` |
| Sections and collections | `banner`, `hero`, `callout`, `aside`, `summary-box`, `stats-group`, `resource-list`, `teaser`, `text-with-media`, `page-title` |
| Content and data | `heading`, `text`, `list`, `detail-list`, `process-list`, `pull-quote`, `table`, `code`, `tags`, `icon` |
| Media | `image`, `video`, `audio-player`, `embed`, `gallery`, `slider`, `media-box` |
| Layout | `container`, `grid`, `placeholder` |

### 97l Integration

```text
Implement only 97l on 2.0/97l-refinement-checks. Follow the working agreement
in docs/2.0/refinement-prompts.md. Verify steps 97a–97k and any refinement
steps added after them as one release-2.x candidate. If a Core defect
appears, target codex/release-5.0.0 (#352).

Check fresh and upgraded Drupal, WordPress and standalone installs with the
pinned CLI. Cover defaults, single and no colorways, a custom name, skin
switches, none/none, edits and reinstalls. Run the strict platform render
checks, normal and unlayered builds, token checks, release tests and index
regeneration. Verify Canvas, Docs and real installed pages. Run validation,
a11y, layout, parity and painted contrast across skins, colorways, variations,
System, custom palettes and page-applied settings. Check CLS <= 0.1 at 320
and 1280px. Account for every 97k entry and review the visual differences.

Search source, docs, scaffold output, generated assets, URLs, snapshots and
workflows for old kit terminology, stale toolbar controls, stray color scopes
and orphaned hooks. Explain the platform, format, migration and historical
exceptions. Fix regressions and missing coverage. Report checks, gaps, manual
reviews and the exact dependency revisions. Stop here. Keep R1–R6
postponed even if all checks pass.
```

### 99 Core 5 and Storybook 11

```text
Implement only 99 on 2.0/99-core-5-storybook-11. Follow the working agreement
in docs/2.0/refinement-prompts.md. Capture the Storybook 10 inventory and
style parity first. Follow Core's docs/migration-5x.md. Move the kit to Node
26, lock the tested codex/release-5.0.0 revision over HTTPS and match Core's
exact Storybook 11 patch, including Docs. Keep the CLI pin.

Compare the sidebar, story IDs, Docs, controls, addons and toolbar before
and after. Exercise both editors, skin switches and links in dev and static
Storybook. Check CI and starter compatibility. Record the SHA, differences
and any work left for R4 and R5. Keep R1–R6 postponed.
```

### 100 Example colorways

```text
Implement only 100 on 2.0/100-example-colorways. Follow the working
agreement in docs/2.0/refinement-prompts.md. Lock Container Colorway and
Container Colorway Variation on full-page examples. Let each section set
its own colorway through its existing Container. Keep Skin available.

Check Canvas, Docs, direct links and reloads. Change one section and verify
its neighbors keep their colors. Return to an ordinary story and check
that both toolbar controls work with the previous selection.
```

### 101 News Post example

```text
Implement only 101 on 2.0/101-news-post-example. Follow the working agreement
in docs/2.0/refinement-prompts.md. Choose a long article from the Emulsify
blog, link to the source and build a News Post page under Examples. Include
a Media Box and follow the full-page colorway pattern from 100.

Check heading order, reading flow, media alternatives and narrow layouts.
Verify the page and its Docs in each skin.
```

### 102 Home example

```text
Implement only 102 on 2.0/102-home-example. Follow the working agreement in
docs/2.0/refinement-prompts.md. Review emulsify.info and rebuild the Home
example from its sections using kit components only. Follow 100 for section
colorways and keep the existing Home story link working.

Check the section order, landmarks, keyboard navigation and responsive
layout. Compare the rebuilt page in each skin and explain visible changes.
```

### 103 Single-directory components

```text
Implement only 103 on 2.0/103-single-directory-components. Follow the
working agreement in docs/2.0/refinement-prompts.md. Verify Core 5.0.0
change C1 on codex/release-5.0.0 and lock the tested revision. Build
complete components in components/ with their Twig, metadata and compiled
styles and scripts where present.

Inspect the build and installed output. Verify discovery, asset loading and
interactive behavior on a Drupal page. Check WordPress, standalone Twig and
Storybook. Update deployment instructions and output checks together.
```

### 104 Skins beside components

```text
Implement only 104 on 2.0/104-skins-beside-components. Follow the working
agreement in docs/2.0/refinement-prompts.md. Verify Core 5.0.0 change C2 on
codex/release-5.0.0 and CLI change L1 on feat/skins-and-themes. Pin the
tested revisions. Keep each component's skin modules in its own folder.

Update the scaffold, manifest, checks and migration guide. Verify skin
inheritance, Structure only and live switches. Test full and sparse
installs, upgrades and reinstalls with edited component and skin files.
```

### 106 Lean package.json

```text
Implement only 106 on 2.0/106-lean-package-json. Follow the working
agreement in docs/2.0/refinement-prompts.md. Leave shared build and
test tools to Core. Keep the component runtime packages, kit-specific
tools and the exact Storybook and Docs pair.

Check package resolution from the kit and Core, review overrides with
npm audit and compare the dependency tree, lint warnings, three skin
baselines and Storybook inventory. Keep installed projects unchanged.
```

### 107 Typography group

```text
Implement only 107 on 2.0/107-typography-group. Follow the working
agreement in docs/2.0/refinement-prompts.md. Group Heading, Text and List
under Components → Typography in the sidebar. Keep the source folders,
component IDs and story exports unchanged.

Check sidebar order. Update links, tests and the migration table. Compare
the inventory and parity across the renamed stories and Docs pages.
```

### 108 Full-page examples

```text
Implement only 108 on 2.0/108-full-page-examples. Follow the working
agreement in docs/2.0/refinement-prompts.md. Keep full-page layouts under
Examples. Move section and component previews to the stories for the
components they demonstrate.

Update links and story IDs. Compare the inventory, visual snapshots and
accessibility checks to verify that each preview still has coverage. Check
that only full pages lock the colorway controls.
```

### 109 Plain Disclosure

```text
Implement only 109 on 2.0/109-plain-disclosure. Follow the working
agreement in docs/2.0/refinement-prompts.md. Style Disclosure like a native
details element. Place the arrow before the label and show whether the
content is open or closed.

Check keyboard operation, focus, long labels and the expanded state with
and without JavaScript. Verify the examples that use Disclosure.
```

### 110 Remove Summary Box

```text
Implement only 110 on 2.0/110-remove-summary-box. Follow the working
agreement in docs/2.0/refinement-prompts.md. Replace Summary Box with
compositions of existing components that present the same key points.
Remove Summary Box from the kit and install manifest.

Show how to migrate an existing use. Check headings, reading order and
links in each replacement and verify the installed component index.
```

### 111 Gradient options

```text
Implement only 111 on 2.0/111-gradient-options. Follow the working
agreement in docs/2.0/refinement-prompts.md. Offer None and three brand
gradients on Container, Banner and six more sections. Keep the choices
consistent in Twig, schemas, stories and documentation.

Check each choice in both skins and Structure only. Verify colorway
inheritance, contrast and migration from the existing gradient option.
```

### 112 Layered backgrounds

```text
Implement only 112 on 2.0/112-layered-backgrounds. Follow the working
agreement in docs/2.0/refinement-prompts.md. Layer section backgrounds with
texture on top, gradient in the middle and media underneath. Keep the
section content above all three layers.

Check each layer alone and in combination. Measure text and control
contrast over bright and dark media and when the media fails to load.
```

### 113 Hero redesign

```text
Implement only 113 on 2.0/113-hero-redesign. Follow the working agreement
in docs/2.0/refinement-prompts.md. Make Hero a large, full-bleed page
opener. Expose height controls and demonstrate the choices in Storybook.

Check long headings, actions and media at narrow and wide widths. Verify
that content stays visible at each height on the pages that use Hero.
```

### 114 Reverse motion

```text
Implement only 114 on 2.0/114-reverse-motion. Follow the working agreement
in docs/2.0/refinement-prompts.md. Review every animation triggered by a
state change. Give each entrance a matching exit when the state reverses.

Test both directions and rapid reversals with keyboard and pointer input.
Verify the final state, focus and visibility with reduced motion enabled.
```

### 115 Tabs panel blocks

```text
Implement only 115 on 2.0/115-tabs-panel-blocks. Follow the working
agreement in docs/2.0/refinement-prompts.md. Give Tabs a panel partial with
a Twig block so authors can compose each panel from other components. Show
the composition in Storybook.

Check panel labels, keyboard navigation and the no-script view. Verify the
same composition in Twig.js, Drupal and WordPress.
```

### 116 Deep links

```text
Implement only 116 on 2.0/116-deep-links. Follow the working agreement in
docs/2.0/refinement-prompts.md. Write URL fragments for Tabs and Accordion
items and follow those fragments to reveal the matching panel.

Test direct links, refresh, Back and Forward, and multiple instances on one
page. Check keyboard focus, scrolling and unrelated fragments.
```

### 117 Air Tabs

```text
Implement only 117 on 2.0/117-air-tabs. Follow the working agreement in
docs/2.0/refinement-prompts.md. Give Tabs a glass segmented look in Air
using the shared Air glass mixins. Preserve the tab semantics and keyboard
behavior.

Check selection, focus, contrast and long labels on narrow screens. Verify
reduced transparency, forced colors and print. Compare Classic and
Structure only for unintended changes.
```

### 118 Build output layout

```text
Implement only 118 on 2.0/118-build-output-layout. Follow the working
agreement in docs/2.0/refinement-prompts.md. Verify Core 5.0.0 change C4 on
codex/release-5.0.0 and lock the tested revision. Remove src/ from output
paths and keep Storybook-only files out of the application build.

Inspect kit and installed builds. Check component directories, shared
assets and URLs in the application, development server and static
Storybook. Update output checks and deployment instructions.
```

### 119 Storybook theme

```text
Implement only 119 on 2.0/119-storybook-theme. Follow the working agreement
in docs/2.0/refinement-prompts.md. Verify Core 5.0.0 change C5 on
codex/release-5.0.0 and lock the tested revision. Use Core's Storybook
theme and keep only the kit's branding in the project theme.

Check the sidebar, toolbar, addon panels and Docs in development and static
builds. Compare the inventory and verify focus and contrast.
```

### 120 Elevation roles

```text
Implement only 120 on 2.0/120-elevation-roles. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Add flat, raised, lifted, floating and modal to the skin token contract.
Compose Air's glass rims and outer shadows separately. Preserve the glass
and Teaser overrides and the old ambient alias for one release.

Show the roles in Base. Compare plain surfaces, textures, gradients and
photos in both variations. Keep Classic and Structure only unchanged.
```

### 121 Motion categories

```text
Implement only 121 on 2.0/121-motion-categories. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Group motion by what changes. Use a restrained settle for spatial moves.
Check interrupted interactions, matching exits and reduced motion.
```

### 122 Visible hover

```text
Implement only 122 on 2.0/122-visible-hover. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Combine tint, rim and lift to show hover over plain, textured, gradient
and photo backgrounds. Verify light and dark surfaces, keyboard focus
and disabled controls.
```

### 123 Pressed state

```text
Implement only 123 on 2.0/123-pressed-state. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Show when a control is pressed and let it settle on release. Exercise
keyboard and pointer input, cancellation and reduced motion. Keep
selection and focus distinct.
```

### 124 Edges and contrast

```text
Implement only 124 on 2.0/124-edges-and-contrast. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Strengthen control boundaries and respect prefers-contrast. Make Tabs
overflow visible. Check both ends at narrow widths, in both directions,
and preserve focus and forced colors.
```

### 125 Type roles

```text
Implement only 125 on 2.0/125-type-roles. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Define type roles for labels, subheads and numbers. Allow long words to
hyphenate. Check labels, figures and long translations at narrow widths
and high zoom.
```

### 126 Accordion motion

```text
Implement only 126 on 2.0/126-accordion-motion. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Animate the change in panel size when Accordion opens and closes.
Test reversals, nested items, reduced motion and the expanded view
without JavaScript.
```

### 127 Busy state

```text
Implement only 127 on 2.0/127-busy-state. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Add a busy state to CTA and Search. Check how it is announced, what
happens to focus and how controls recover when work ends.
```

### 128 Reflective light

```text
Implement only 128 on 2.0/128-reflective-light. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Add a pointer light to Teaser cards and the Hero action. Keep the
option off by default. Verify contrast, keyboard use and reduced motion
with the effect enabled.
```

### 129 Rolling numerals

```text
Implement only 129 on 2.0/129-rolling-numerals. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Offer rolling numerals in Stats Group. Keep the option off by default.
Check the final values without scripting and with reduced motion.
Preserve stable layout and readable numbers for assistive technology.
```

### 130 Hero entrance

```text
Implement only 130 on 2.0/130-hero-entrance. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Offer a Hero entrance and ambient gradient drift. Keep the option off
by default. Check first paint, loading priority, reduced motion and the
ability to pause continuous movement.
```

### 131 Release record

```text
Implement only 131 on 2.0/131-release-record. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Write docs/2.0/release-pr.md and docs/2.0/release-merge-message.md from
the current code and migration guide. Test the Node floor, names, counts
and statuses. Verify the release notes keep the highlights and every
footer. Leave #190 unchanged.
```

### 132 Contrast through transitions

```text
Implement only 132 on 2.0/132-contrast-transitions. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Reproduce the Emergency action's loss of contrast during focus. Measure
painted text throughout the transition in light and dark. Change paired
colors together and check both directions.
```

### 133 Accordion answers

```text
Implement only 133 on 2.0/133-accordion-answers. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Open an item with the keyboard. Keep the first answer line clear of the
toggle's focus ring without weakening the ring. Check short and wrapped
headings at narrow and wide widths.
```

### 134 Hero first paint

```text
Implement only 134 on 2.0/134-hero-first-paint. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Reproduce the missed Hero entrance with a cold cache. Check that the
opt-in motion runs once, keeps the heading and media visible and respects
reduced motion. Repeat the loading checks.
```

### 135 Forced colors and spacing

```text
Implement only 135 on 2.0/135-forced-colors-and-spacing. Follow the
working agreement in docs/2.0/refinement-prompts.md.

Make icons follow system colors in forced colors mode. Check controls,
legibility and focus there and with increased text spacing. Record any
clipping or loss of content.
```

### 136 Fonts

```text
Implement only 136 on 2.0/136-fonts. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Use Mona Sans for Air's body styles and keep the serif for Pull Quote
and the Serif headings preset. Drop the unused Roman width axis and
retain optical sizing in both faces. Serve Google's variable Inter and
Source Serif 4 WOFF2s by script, without TTFs. Sync published files and
ranges, document licenses and hashes, and match local fallback metrics.
Check every story's character coverage, budget cold font bytes per
Example and compare line breaks and layout during loading.
```

### 137 Press guards

```text
Implement only 137 on 2.0/137-press-guards. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Consolidate hover and press selectors per component. Keep disabled and
busy controls guarded. Verify interaction states and compare resting
styles in every skin.
```

### 138 Unlayered previews

```text
Implement only 138 on 2.0/138-unlayered-previews. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Reproduce the unlayered skin leak from the recheck. Limit skin choices to
what that build renders correctly. Check Canvas, Docs and both editors,
and keep layered switching intact.
```

### 139 API baseline

```text
Implement only 139 on 2.0/139-api-baseline. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Record the kit's public API and document how to declare a breaking
change. Prove the check fails on an undeclared removal and passes on the
reviewed baseline.
```

### 140 Dependency review

```text
Implement only 140 on 2.0/140-dependency-review. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Trace high development advisories to their direct dependencies. Clear
them, update CI actions and verify the lockfile, clean install and
affected workflows.
```

### 144 Glass rims

```text
Implement only 144 on 2.0/144-glass-rims. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Draw Air's glass rims for each surface's own tint: media always takes
the dark set and inverse the set of its tint. Carry the inverse scheme's
glass values into inverse scopes, and keep a border-role edge with
increased contrast. Add npm run test:glass.
```

### 145 Glass groups

```text
Implement only 145 on 2.0/145-glass-groups. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Let a glass panel own the backdrop for the controls in its flow, so they
keep their tint, rims and depth without a second backdrop filter. Keep
floating descendants and controls over scrolling content blurred.
```

### 146 Glass edges

```text
Implement only 146 on 2.0/146-glass-edges. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Give floating and modal glass panels the glass hairline, glass controls
the control edge and resting bars flat depth. Paint Process List markers
flat and the Aside with panel glass.
```

### 147 Glass feedback

```text
Implement only 147 on 2.0/147-glass-feedback. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Give every glass control Air's press feedback, with no change in size.
Open the Main, Language, Search, Select and Combobox panels with one
entrance from their trigger.
```

### 148 Remove Resource List

```text
Implement only 148 on 2.0/148-remove-resource-list. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Remove Resource List and every current reference to it.
```

### 149 Motion coverage

```text
Implement only 149 on 2.0/149-motion-coverage. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Give every state change in Air and Classic a transition that also runs
in Safari and Firefox, and a fade with reduced motion.
```

### 150 Link underlines

```text
Implement only 150 on 2.0/150-link-underlines. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Animate link underlines on hover and focus.
```

### 151 Menu closing

```text
Implement only 151 on 2.0/151-menu-closing. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Keep one Main Navigation menu open at a time, close it from outside, and
open each panel under its item.
```

### 152 Mega menu

```text
Implement only 152 on 2.0/152-mega-menu. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Add a full-width menu layout that shows three levels.
```

### 153 Table

```text
Implement only 153 on 2.0/153-table. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Add orientation, hover, sticky heads and scroll shadows to Table.
```

### 154 Process List

```text
Implement only 154 on 2.0/154-process-list. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Redesign the steps and timeline, with vertical and horizontal layouts.
```

### 155 Tags

```text
Implement only 155 on 2.0/155-tags. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Restyle Tags as quiet labels that don't look like buttons.
```

### 156 Tabs

```text
Implement only 156 on 2.0/156-tabs. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Move the tabs into a bar above plain panels, and align the heading with
them.
```

### 157 Loading

```text
Implement only 157 on 2.0/157-loading. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Add a Loading component with three rings and a bar.
```

### 161 Tab Navigation

```text
Implement only 161 on 2.0/161-tab-navigation. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Add Tab Navigation, a bar of links between pages about the same thing.
```

### 162 Action Menu

```text
Implement only 162 on 2.0/162-action-menu. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Add Action Menu, a button with a short list of actions, and a danger
tone and small size for CTA.
```

### 162-b Action card

```text
Implement only 162-b on 2.0/162-b-action-card. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Turn Action Menu's list into a card with an optional header, a line of
help for each action and highlighted actions.
```

### 163 Drupal 12

```text
Implement only 163 on 2.0/163-drupal-12. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Run the strict render on Drupal 12 without the Components module, and
run the docs' Drupal recipes.
```

### 158 Colorway Builder

```text
Implement only 158 on 2.0/158-colorway-builder. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Rebuild the guide around creating one new colorway from five seeds.
```

### 159 Structure only

```text
Implement only 159 on 2.0/159-structure-only. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Measure Structure only, remove what isn't function, and hold it with
budgets.
```

### 160 Agent guides

```text
Implement only 160 on 2.0/160-agent-guides. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Write and prove agent guides for creating a skin and a colorway.
```

### 164 Faster checks

```text
Implement only 164 on 2.0/164-faster-checks. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Give a pull request its result in about 15 minutes, and run the deeper
checks after each merge or on a label.
```

### 165 Visual tests

```text
Implement only 165 on 2.0/165-visual-tests. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Compare Storybook's pictures with the base branch in Playwright and
remove the old snapshot service.
```

### 166 License

```text
Implement only 166 on 2.0/166-license. Follow the working agreement in
docs/2.0/refinement-prompts.md.

License the kit under GPL-2.0-or-later, and list every third-party file.
```

### 167 Tooltip

```text
Implement only 167 on 2.0/167-tooltip. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Add an experimental Tooltip, with a plain and a rich type.
```

### 168 Skin Builder

```text
Implement only 168 on 2.0/168-skin-builder. Follow the working agreement
in docs/2.0/refinement-prompts.md.

Turn Skin Settings into a builder that starts from Air or Classic and
downloads a new skin.
```

### 169 Patterns

```text
Implement only 169 on 2.0/169-patterns. Follow the working agreement in
docs/2.0/refinement-prompts.md.

Add patterns for actions, forms, loading and navigation, and a quick way
to choose on every page.
```

### 142 Accessibility status

```text
Implement only 142 on 2.0/142-accessibility-status. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Publish an Accessibility status that separates verified results from open
checks. Script the VoiceOver and NVDA sessions and link the script
directly from the single G4 item in docs/2.0/release-pr.md.
```

### 143 Release candidates

```text
Implement only 143 on 2.0/143-release-candidates. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Verify the Core and CLI companion work (C6, C7, L2 and L3). Track Core's
release branch and the CLI candidate. Record the exact tested revisions
and lockfile for 105. Leave npm switches to R2 and R3.
```

### 105 Integration recheck

```text
Implement only 105 on 2.0/105-integration-recheck-143. Follow the working
agreement in docs/2.0/refinement-prompts.md. Rerun the 97l integration
prompt and the matrix in docs/2.0/integration-checks.md on the exact
release-2.x candidate after 143. Cover steps 99–169.

Verify the Storybook theme, inventory and full-page examples. Check the
updated components, backgrounds, motion and deep links. Inspect installed
component output and skin modules. Repeat the deployed Drupal and upgrade
checks. Revisit the audit findings and record the tested Core and CLI
revisions, results, visual differences and open reviews separately from
97l and the rechecks after 119 and 130. Keep R1–R6 postponed.
```

### 170 Skin Builder in development

```text
Implement only 170 on 2.0/170-skin-builder-dev. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Open Skin Builder with its installed photos in the Storybook dev server.
Keep the bundled photos in standalone builds. Check every indexed file
and both builders in development on pull requests. Record the finding
after the step 105 recheck and leave static asset routing to Core.
```

### 171 GitHub Pages

```text
Implement only 171 on 2.0/171-github-pages. Follow the working
agreement in docs/2.0/refinement-prompts.md.

Publish Storybook only through the GitHub Pages workflow. Fix the
Header example logo and check layout under /emulsify-ui-kit/. Remove
the unused deployment script and package. Run the workflow on the
feature branch and verify that it uploads the build, skips deployment
and leaves the live site unchanged.
```

### 172 Optional Storybook tools

```text
Implement only 172 on 2.0/172-optional-tools. Follow the working agreement
in docs/2.0/refinement-prompts.md. Confirm that 171 is merged here, and
that L5 and L6 are merged into the CLI's feat/skins-and-themes. Then move
EMULSIFY_CLI_COMMIT to that CLI revision.

GOAL

Install Icon Browser, Skin Builder and Colorway Builder only when a
project picks them. Today every project gets all three with src/base and
src/util. Leave the files where they are and keep the story IDs. The CLI
leaves a file out of a folder copy when an extra declares it.

MANIFEST

Add `extras` to system.emulsify.json with a `tools` group and these items.
The CLI's docs/systems.md describes the format.

icon-browser needs cta, forms, heading and list
  src/base/icons/icons.stories.js
  src/base/icons/material-symbols.twig
  src/base/icons/sb-material-symbols.scss
  src/util/material-symbols-browser.js
  src/util/material-symbols/

skin-builder needs forms
  src/base/skin-builder/
  src/util/skin-builder.js
  src/util/skin-builder-design-exports.js and its test
  src/util/skin-builder-fields.js and its test
  src/util/skin-builder-fonts.js and its test
  the shared helpers

colorway-builder needs forms
  src/base/colorway-builder/
  src/util/colorway-builder.js
  src/util/colorway-builder-design-exports.js and its test
  src/util/storybook-colorway-builder-transfer.js
  src/util/storybook-colorway-file.js and its test
  the shared helpers

Both builders declare the shared helpers
  src/util/storybook-download.js
  src/util/storybook-theming-specimen.js
  src/util/zip-store.js and its test

Three files look like part of a tool, but every project needs them
  src/base/icons/icons.twig, for the Icon component's story
  src/base/_editor-controls.twig, for Base's Motion story and
    src/util/storybook-editor-controls.js
  src/util/behaviors.js, for WordPress and standalone sites

Rename src/base/icons/_material-symbols.scss to sb-material-symbols.scss
and remove its @use from sb-icons.scss. Otherwise Sass fails in a project
without the Icon Browser.

CONTRACT TEST

Add a test that reads the manifest and follows imports in JavaScript, MDX,
Twig and Sass. It protects projects each time someone adds an extra. Fail
when:

- a file that every project gets imports a file that an extra declares
- an extra imports a file that isn't its own, isn't in every project, and
  isn't in a component from its `dependency` list
- a declared path doesn't exist

Allow optional references, such as import.meta.glob and includes with
ignore_missing.

CI

- Add STARTER_EXTRAS to the install-starter action, empty by default.
- In verify-install.mjs, check that each selected extra is installed and
  owned, and that no file from an unselected extra is present.
- Give the standalone essentials job `tools`, because verify-editors.mjs
  opens both builders. Give another install job `icon-browser` alone.
- In a job with every component installed, run `emulsify extra add tools`
  and `emulsify extra remove tools`. The lock must match its earlier
  contents.
- In upgrade.mjs, check that the step 97 project still has all three tools.

DOCS

- Say how to add a tool wherever the docs assume Base installed it. Check
  README, the Theming guide, docs/styling.md, both agent guides and the
  migration guide. Update the `base` description in the manifest.
- Add --extras to the README's install table.
- In docs/storybook-conventions.md, add "Add a tool or guide". A new one
  needs its files, a manifest entry and a passing contract test. For a
  library built from the kit, explain how to bring a tool along: copy its
  files, its entry and the components it needs, then change the
  emulsify-ui-kit: prefix to the library's name.
- Add this step to the roadmap and this prompt to refinement-prompts.md.
  Add extras to what R3 verifies in the published CLI.
```

### 173 Installable Storybook guides

```text
Implement only 173 on 2.0/173-installable-guides. Follow the working
agreement in docs/2.0/refinement-prompts.md. Confirm that 172 is merged
and that Core's codex/release-5.0.0 includes C9. Follow the Core prompt in
that file to pin the Core revision.

GOAL

Let a project install any of ten guides. None installs today, because the
manifest doesn't include src/storybook.

MANIFEST

Add the `examples` structure and the root that project.emulsify.json uses.

  { "name": "examples", "directory": "./src/storybook/", "storybook": true }

Add a `guides` group. Point its `setup` line at "Enable Storybook and
build" in the README. Add these items with the components they need.

  actions-guide               action-menu, cta, detail-list, heading,
                              status, tooltip
  disclosures-guide           cta, disclosure, forms, forms/form-input,
                              heading, tooltip
  empty-states-guide          cta, heading, table
  forms-guide                 cta, forms, forms/error-summary,
                              forms/form-input, status
  listing-pages-guide         action-menu, cta, heading, status, table,
                              tooltip
  loading-and-progress-guide  cta, loading, status
  navigation-guide            heading, navigation/base,
                              navigation/jump-menu, text
  notifications-guide         announcement, cta, status
  theming-guide               forms/form-input, offcanvas, teaser
  placement-guide             none

The first eight are the Patterns pages. Each declares its own .mdx,
.stories.js and .twig files, plus the four files they share:
PatternCanvas.component.js, renderPattern.component.js,
sb-pattern-canvas.scss and sb-pattern-example.css. theming-guide declares
Theming.mdx, layers-preview.twig and sb-layers.scss. placement-guide
declares Placement.mdx and sb-placement.scss.

The component lists hold what each guide renders or imports. One missing
import fails a project's whole Storybook build, so make sure the contract
test from 172 covers the guides.

Leave the other pages out of the manifest. Getting Started, Contributing,
Migrating to 2.0 and Accessibility describe this repository. Welcome and
Examples belong to its public Storybook.

LINKS TO MISSING PAGES

A project can install a guide without every component that the guide
compares. The Navigation guide links to 14 component pages. In an
essentials install, 8 of them don't exist.

In Patterns and Theming, check each Storybook link against ./index.json.
If its page isn't there, remove the href, add "(not installed)" and style
it as plain text. Storybook Docs underlines a link even without an href.
If the index can't be read, leave the links alone. Nothing should change
in the kit's own Storybook.

CHECKS

A passing build doesn't prove that a guide works. In trials, every build
passed, yet most live examples were blank without the README's behavior
shim. In a standalone project they also ignored clicks until its
attachment decorator was added.

- In CI, set up one standalone starter as the README describes and install
  every extra. Open each tool and guide and fail on console errors. In the
  Actions example, press Save draft and check that it becomes busy.
- Install each guide on its own with essentials, and build Storybook.
- In a Drupal starter with a guide, check that components/ and dist/ have
  no files from it outside dist/storybook/.
- verify-install.mjs reads every structure root. Let it skip
  src/storybook when no guide is installed.
- Run emulsify-audit with a guide and without one.
- Compare the Storybook inventory before and after. It should match.

DOCS

Update the README, the migration guide and docs/storybook-conventions.md.
List the guides and their install names. Add this step to the roadmap and
this prompt to refinement-prompts.md.
```

## Postponed prompts

Keep these for the release phase. Resume only after 105 and an explicit decision to resume. The kit releases after Core 5.0.0 and CLI 2.6.0. [The starters](#after-20-the-starters) follow the kit. Publication and merging require separate authorization.

### R1 Docs

```text
After release work resumes, implement only R1 on 2.0/r1-docs. Follow the
working agreement in docs/2.0/refinement-prompts.md. Reconcile README,
AGENTS, installation and migration guides, design decisions, Storybook,
component docs, CLI examples and Drupal and WordPress starter
instructions with the verified result of 105. Cover Structure, colorway
scope, custom palettes, Air defaults, settings, keyboard checks and
fallbacks. Test each documented workflow from a clean install. Record
release review items and the changes R4 and R5 must make in the
starters. Keep dependency switches in R2 and R3. R4 and R5 follow kit
2.0.0 and do not block R1.

Give the migration guide an ordered upgrade path and a breaking-change
index. Record the screen-reader sessions and the candidate's visual
review in Accessibility status. Document the Figma file's state against
the kit's DTCG sources and any remaining Tokens Studio sync work.
```

### R2 Published Core

```text
After R1, implement only R2 on 2.0/r2-core-release. Follow the working
agreement in docs/2.0/refinement-prompts.md. Verify that the published
@emulsify/core 5.0 release includes every required change from
codex/release-5.0.0 (emulsify-ds/emulsify-core#352). If unavailable,
report the exact outstanding dependency and retain the tested pin. Once
available, switch the kit and starter checks from Git to npm. Remove the
temporary allow-git setting and starter install flag. Point the audit
and audit:twig-stories links in package.json back to the released Core
docs. Reconcile Node, Storybook, CI and the lockfile. Verify clean
installs, builds, lint, live skin switching, strict renders and the full
integration checks from 105. Remove the temporary Core pin instructions
from README.md and AGENTS.md. Do not publish Core. The starters follow
kit 2.0.0.
```

### R3 Published CLI

```text
After R2, implement only R3 on 2.0/r3-cli-release. Follow the working
agreement in docs/2.0/refinement-prompts.md. Verify published Emulsify
CLI 2.6.0 supports 97b's colorway commands and upgrade behavior. Check
172's extras with no selection, one tool and the tools group. Verify
extra list, add and remove, shared file ownership, exact lock restoration
on a full install and retention of all three tools on upgrade. If it
does not, report the gap and keep the existing pin and minimum
unchanged. Once verified, replace CI's packed branch build with the
published package, set minimumCliVersion to the verified minimum, and
align starter instructions. Repeat the install matrix, edited-file
migrations and reinstall checks against published Core and CLI. Remove
the CLI pin and scratch build commands from AGENTS.md. Do not publish
the CLI. Both starters follow kit 2.0.0.
```

### R6 Release

```text
After R1–R3 are verified, prepare only R6 on 2.0/r6-release. Follow the
working agreement in docs/2.0/refinement-prompts.md. Review the current
state of https://github.com/emulsify-ds/emulsify-ui-kit/pull/190.
Reconcile the step history, outstanding reviews, visual evidence,
migration notes, dependency and starter versions, token handoff and
proposed release merge message. Identify which earlier snapshots have
replacements, and preserve unresolved manual checks. R4, R5 and WP2
follow the kit release. Finalize the release description and squash
message. Refresh the reviewed API baseline and move docs/2.0 to
docs/history/2.0. Update links and release tests for the new paths. Run
the release suite and final 97l matrix on the exact candidate. Return
the proposed PR update, release notes and a go/no-go recommendation with
evidence. Leave merge, tags and publication to the release owner.
```

## After 2.0: the starters

Start R4 and R5 once Core 5.0.0, CLI 2.6.0 and the kit 2.0.0 are published. Neither starter blocks those releases.

### R4 Drupal starter

```text
Prepare R4 in emulsify-ds/emulsify-drupal as a draft PR on a topic
branch from the branch its contributor guide names for new work. Follow
its guidance and, where it applies, the working agreement in the kit's
docs/2.0/refinement-prompts.md. First read the Cascade layers and
Platform defaults notes in the kit's docs/styling.md.

Move the parent theme's global CSS into @layer emulsify.platform, so
layered component libraries and unlayered theme CSS both beat it. On a
site with core and contrib CSS and no component library, check that its
24px targets still apply, or report what overrides them. Document core
and contrib conflicts, such as Normalize, with the kit's
libraries-override or layered import recipe. Document how a generated
theme loads a component library's global CSS and the kit's theme and
skin settings files, with commented-out Whisk examples that keep the
starter library-neutral.

Use the published Core, CLI and kit. Correct the starter defaults for
the global library, logo, Twig namespaces and tools. Smoke-test a
deployed page without src/. Check its assets, keyboard operation and
no-script Accordion answers with the starter's actual CSS.

In separate commits, allow published @emulsify/core 5.0 and the Node and
Storybook versions it requires. Generate a theme, install the kit with
the published CLI, and run the starter's lint, docs and generated-theme
checks. Report what the starter release must include and whether it is a
major release. Leave merges, releases and publication to the starter's
maintainers.
```

### R5 WordPress starter

```text
Prepare R5 in emulsify-ds/emulsify-wordpress as a draft PR on a topic
branch from the branch its contributor guide names for new work. Follow
its guidance and, where it applies, the working agreement in the kit's
docs/2.0/refinement-prompts.md. First read the Cascade layers and
Platform defaults notes in the kit's docs/styling.md.

Let a child theme stop the parent's theme.json element and layout styles
from overriding a layered component library. Use the smallest supported
way in the WordPress versions the theme targets, such as printing those
rules in @layer emulsify.platform or removing them through the child's
theme.json. Make it an opt-in, keep today's output for sites that don't
opt in, and add a smoke test of the global styles with and without it.
Document the opt-in, and how a child theme loads a component library's
global CSS and the kit's theme and skin settings files.

Use the published Core, CLI and kit. In separate commits, allow
@emulsify/core 5.0 and the Node and Storybook versions it requires.
Generate a child theme, install the kit with the published CLI, and run
the starter's lint, PR, docs and generated-theme checks. Report what the
starter release must include and whether it is a major release. Prepare
the WordPress starter's release PR in WP2. Leave merges, releases and
publication to the starter's maintainers.
```
