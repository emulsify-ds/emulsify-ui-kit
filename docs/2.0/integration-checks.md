# 143 Release candidates

[Step 143](https://github.com/emulsify-ds/emulsify-ui-kit/pull/390) started from `9c0642f65e07713a58a5acbc0afca6da8b05c5bd` after step 142. The [step 105 recheck](#integration-after-step-143) used the merge on `release-2.x`. Run `nvm use`, `npm ci` and `npm ls @emulsify/core storybook @storybook/addon-docs --depth=0`. Compare the lockfile with `shasum -a 256 package-lock.json`. Step 143 used Node 26.15.1 and npm 11.21.3.

| Input | Tested revision |
| --- | --- |
| Core | [`447c6f34899fcf1c78d295b4ca0e52e47d2b8dff`](https://github.com/emulsify-ds/emulsify-core/commit/447c6f34899fcf1c78d295b4ca0e52e47d2b8dff) over HTTPS from `codex/release-5.0.0`, including C6–C8. Storybook and Docs both use 11.1.0. |
| Kit lockfile | [package-lock.json](../../package-lock.json) SHA-256 `3558aa26b3e14ac572fdfb4fc0f6978c308cfa904a219b00b5e34b40b29bf4eb` |
| CLI | [`595facd5b138279a69f8179e8fdb337375efec6b`](https://github.com/emulsify-ds/emulsify-cli/commit/595facd5b138279a69f8179e8fdb337375efec6b) from `feat/skins-and-themes`, including L2–L4. Use the [CI build](../../AGENTS.md#setup-and-commands) because the package still reports 2.5.1. |
| Upgrade from step 97 | Keep `5fb8dca138763d58bf2dc362d11edc6af5f5245c` as the starting CLI in [pack-cli](../../.github/actions/pack-cli/action.yml). |

Core’s `npm run audit -- --fix` applied no changes. Before and after the update, `npx --no-install emulsify-audit --storybook-11 --json` reported zero errors and eight warnings. It inspects one story file at a time. All eight Pattern stories call [renderPattern](../../src/storybook/guides/patterns/renderPattern.component.js), which calls `renderTwig` for them.

Use the updated inventory checker for both builds. The original checker waited for a selected sidebar row on the eight `!dev` stories. The checker now verifies their frame IDs and checks that they stay out of the sidebar. It still records their toolbar and addon data.

The Air starter at kit revision `0d874780` passed 1,309 strict renders and all four recipes on Drupal 11.4.15 and PHP 8.4.28. The Hero and Teaser reflective light cases matched Twig.js directly. In Chrome, both loaded the same module on demand. The light followed the pointer on the opted-in Hero action and the linked Teaser, then cleared on exit.

See the [new audit results](#dependency-review-on-this-candidate). On 29 December 2026, `npm audit` reported the same 21 moderate findings in the kit before and after the pin. The temporary Drupal starter reported 48 npm findings (44 moderate and 4 high). On the separate Drupal 11.4.15 test site, `composer audit --no-dev` reported 15 advisories across `egulias/email-validator`, `guzzlehttp/guzzle`, `masterminds/html5` and `twig/twig`.

# R1 guide rehearsal

On 30 December 2026 we followed [Start from today's starters](../../README.md#start-from-todays-starters) and [Upgrade in order](../migration-2.0.md#upgrade-in-order) with kit [4e4ab2dc](https://github.com/emulsify-ds/emulsify-ui-kit/commit/4e4ab2dc10e8eb73b66af593ccc52fa700456275). The [starter revisions](#published-starters-and-upgrades) still matched the public defaults. We substituted the candidate checkout, CLI `595facd5` and Core `447c6f34` for the release packages. Node 26.15.1, npm 11.21.3, Storybook and Docs 11.1.0 were common to all three. Each fresh Air build produced 88 stories and 55 Docs pages.

| Path | Result |
| --- | --- |
| Drupal 11.4.15 | The new theme and the upgraded theme each passed 28 page checks at 320 and 1280px, including aggregation on and off, no-script answers, keyboard activation, direct links and reduced motion. The two runs returned 603 and 608 successful responses. Deployed files matched the builds without `src/`. |
| From 1.11.0 | Recreating the old project required the [missing icon workaround](#1110-drupal-rehearsal) in a temporary cache. We backed up a local Accordion change, moved the old sources aside and ported its attribute. A clean source copy rebuilt the upgraded theme. The page retained the edit. |
| WordPress | The 2.0.0 parent’s Twig and asset loaders ran in a partial WordPress runtime. Nested inputs resolved and the scripts loaded as modules. The sample page passed with and without scripting at both widths. |
| Standalone | A test loader supplied Twig helpers and project IDs. The behavior shim and module scripts worked together at both widths with and without scripting. The project still owns the loader. |
| Starter Storybook | Standalone’s original static directory filter broke image and video requests. Keeping Core’s directories fixed them. In WordPress and standalone, the shim alone left Accordion inert. The [preview decorator](../../README.md#attach-preview-behaviors-outside-drupal) restored Enter and Space on first load, after a Controls change, on return from Teaser and in Docs. |
| Structure only and the two author guides | The System install had 753 managed paths and no skin packages. Orchard and Night Sky passed 85 story checks. Adding the Colorway Builder download gave 86 passing stories, 172 contrast checks and 48 matching scope samples. The Air and Classic Skin Builder downloads matched all 21 and 20 changed values respectively. |

Core's Storybook readiness audit returned no errors. The Air builds warned about seven Inter paths in an inactive mixin. The two non-Drupal projects also warned about the builders' behavior references. Test the actual controls and emitted assets. In a prerelease install, recheck the HTTPS pin after the last dependency change. npm 11 rewrote it to SSH during this rehearsal.

These runs cover the candidates. R2 and R3 cover published packages. The [dependency review](#dependency-review-on-this-candidate) and the [release reviews](release-pr.md#before-merging) remain separate.

# Integration after step 143

[Step 105](https://github.com/emulsify-ds/emulsify-ui-kit/pull/391) rechecked steps 99–169 on [39bcaa5f](https://github.com/emulsify-ds/emulsify-ui-kit/commit/39bcaa5f77c10b41e7b1636e24a92d3ee2da63ee), the merge of #390. The [step 130 results](#integration-after-step-130) below describe a different build. This pass found **one Header regression**, a gap in the standalone script instructions and stale upgrade advice. The dependency reviews and the three human reviews remain open.

## Reproduce this candidate

Use a clean checkout of `39bcaa5f77c10b41e7b1636e24a92d3ee2da63ee`. Follow the [step 143 inputs](#143-release-candidates) above. The lock digest and both pins matched. We used Node 26.15.1, npm 11.21.3 and Chrome 159.0.8154.113 on macOS. The [code fix](https://github.com/emulsify-ds/emulsify-ui-kit/commit/e5d1a84a04b8862e2cc137ecfee78f96bd39f2b1) changes only the Header behavior and its tests. Use that revision for the corrected build. Initial checks, the deployment and the starter trials used the merge. The corrected build repeated the interaction, visual, motion, inventory and style checks. Keep baseline, repaired build and starter output in separate directories.

- Run `nvm use`, `npm ci`, `npm ls --all`, then [the checks](../testing.md). Set `PUPPETEER_EXECUTABLE_PATH` to Chrome and unset it for Firefox. Use the pinned Playwright Chromium for pictures.
- Build and pack CLI `595facd` (L2–L4) and `5fb8dca` separately using [pack-cli](../../.github/actions/pack-cli/action.yml). Use a third prefix for npm `@emulsify/cli@2.5.1`. All three print 2.5.1. Select the executable by prefix.
- Core `447c6f3` (C6–C8), Storybook and Docs 11.1.0 matched the lock. The kit, Core and the candidate CLI each declare `GPL-2.0-or-later` with GNU GPL version 2 text. The kit’s license matched `origin/main` byte for byte. Core’s Storybook 11 audit reported no errors and the eight shared Pattern renderer warnings described above.

## Findings and fixes

| Reproduction | Result |
| --- | --- |
| In Header, enable Search and the mega layout. Open Search with no menu open. | The input received focus, then Search closed and focus fell back to the page. Header closed the hidden disclosures that keep the mega columns exposed. Main immediately reopened them, which dismissed Search. Header now excludes those columns from panel coordination. The new Jest case failed before the fix and all 14 Header tests passed after it. The browser check opens Search, checks focus, then uses Escape. |
| Reinstall over a 1.11.0 tree without a CLI file lock. Compare with a backup and a clean install. | The direct reinstall left 95 stale paths. The [migration guide](../migration-2.0.md#upgrade-an-existing-1x-drupal-project) covers the backup, readiness audit and clean replacement. The candidate CLI accepts the Storybook globs. The starter still needs the correct logo path. |
| Load Container and Form Input on the same standalone page as ordinary deferred scripts. | Their generated bindings collided. Attachment stopped at `once ID must be a string`. Load the shim first, then use [module scripts](../../README.md#on-a-standalone-page). WordPress already registers these as modules. |
| After the recheck, run `npm run storybook` and open Guides → Skin Builder. Step 105 checked the builders only in static builds. | Storybook served WebP files to Vite’s eager module imports. Only `skin-builder.stories.js` failed among 98 indexed files. [Step 170](refinement-prompts.md#170-skin-builder-in-development) uses relative URLs in development and loads bundled URLs in static builds. `npm run test:storybook-dev` imported all 98 files and opened both builders. Chrome and Firefox decoded the Hero and three card photos. |

## Candidate matrix

| Check | Result |
| --- | --- |
| `npm run validate`, including skin, contract, API, release, Sass, token and Jest checks | Passed. Three lint warnings, no errors. The corrected build passed 4,407 Jest tests in 108 suites with 1,434 snapshots. CSS budgets passed in each skin. |
| `tokens:build` and `components:index` | Two consecutive runs produced no tracked differences. Checked the manifest, both indexes and the skin author map. |
| `build`, `storybook-build`, `scripts/verify-sdc.mjs`, `tests/cli/verify-structure.mjs`, `scripts/storybook-order.mjs` | 53 components, 52 component stylesheets plus Base and layout. Checked generated paths and the sidebar order. |
| `test:parity` and `test:storybook-inventory` | Identical on either side of the Header change. Air, Classic and Structure only each matched 302 variations with zero allowed or unexpected differences. All 179 inventory entries and 244 sidebar items matched. |
| `test:visual` and `visual:gallery` | All 1,204 comparisons passed locally on the original and corrected builds. The corrected gallery rendered all 1,204 again. |
| `test:states` | Chrome passed normally and with reduced motion. In all three skins, Main, Header and mega layouts passed placement, dismissal and focus checks. Tab Navigation’s rows kept the current page visible at 320px in both directions. Action Menu and Tooltip passed pointer, keyboard and touch emulation in Chrome and Firefox, including the scrolled Table and 320px dock. |
| `test:motion` | Chrome and Firefox passed ordinary and reduced motion across the skins, including link underlines, Loading, busy CTA and panel reversals. Each browser saw the Hero entrance on all six cold starts at each width. Chrome’s first run timed out on Disclosure under load. The complete rerun passed with the original timeout. |
| `test:deep-links` | Nested panels, fragments, reload, Back and Forward passed. Accordion answers cleared the ring across skins, widths and contrast modes. |
| `test:glass` and `test:pointer-light -- --trace <file>` | The glass check passed 116 previews per combination, including increased contrast. Across 12 cards, the pointer-light trace recorded 732 tasks, the longest 9.317ms, and zero layouts. All 24 lit previews passed. |
| `test:forced-colors` and `test:text-spacing` | All three skins passed. Forced colors exercised 81 previews per scheme. Text spacing covered 79 at 1280px and 79 at 390px. |
| `test:storybook-colorways`, `test:colorway-builder` and `test:skin-builder` | All passed. We also built the downloads in the starter trials below. |
| `node scripts/test-patterns.mjs <directory>` | All eight choice tables, links and hidden composition stories passed. |
| Unlayered builds and previews | The [cascade job](../../.github/actions/unlayered/action.yml) passed separately for Air, Classic and none. Each had 20 shared and 52 component sheets plus five Storybook sheets, no layer rules. The selected build survived direct URLs, Canvas, Docs and both builders. Base loaded last still gave Air heading sizes 48, 26 and 64px for H1, H4 and Display. |
| WordPress PHP against Twig.js | With WordPress 6.9, Emulsify WordPress 2.0.0 and Twig PHP 3.28.0, the documented filter resolved built assets. All 1,309 exported cases passed `test:compare-render`. |
| Drupal, installs, upgrades, dependency checks | See the platform results and open findings below. |

### Accessibility and layout

Use `npm run a11y` for Air. For each additional profile run `node scripts/a11y-variants.mjs` against the static Storybook and pass the same flags to `npm run test:layout --` with a separate `--report` file. The CLS columns show the largest observed scores. The test uses a 0.1 ceiling.

| Flags | Accessibility scans | Layout checks | CLS at 1280px | CLS at 320px |
| --- | ---: | ---: | ---: | ---: |
| Default Air | 825 | 441 | 0.04178 | 0.03119 |
| `--skin classic` | 815 | 441 | 0.03316 | 0.02238 |
| `--skin none` | 729 | 441 | 0.03848 | 0.02526 |
| `--colorway system` | 633 | 441 | 0.03584 | 0.03119 |
| `--palette custom --colorway blue-plate --variation dark` | 825 | 441 | 0.03584 | 0.03119 |
| `--palette alternate --colorway pilot-light --variation light` | 825 | 441 | 0.03584 | 0.03119 |

Structure only also passed 83 default story scans through Core. The layout checks include cold font bytes and script coverage, console and request failures, and reflow. Table’s scrolling, sticky heads and edge cues passed at 320, 768 and 1280px. State checks covered spans, the sorted header and selection. The first Air runs under simultaneous builds had ten layout timeouts at 15 seconds and ten audit timeouts at 60 seconds. After staggering the suites, the full Air reruns passed at the original limits. All six final runs passed on the first measurement of every variant. The highest cold font totals on Examples were 259,612 bytes for Air, 170,728 for Classic and zero for Structure only.

### Painted contrast

Run `npm run test:rendered-contrast -- --examples --skin <skin> --palette <palette> --report <file>`. Across all seven local runs there were 8,349 previews, 67,225 text runs and no findings or exemptions. The midpoint column counts 50% samples on entry and exit. The check also measures settled paint. Structure only has no animated transitions. For the default palette, the 15 merged-candidate CI reports covered 4,029 previews and 31,609 text runs with zero failures or exemptions.

| Skin | Palette | Previews | Text runs | Previews with edges | Midpoint samples | Failed / exempt |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Air | default | 1,353 | 11,053 | 40 | 16,684 | 0 / 0 |
| Air | custom | 1,084 | 8,960 | 32 | 13,553 | 0 / 0 |
| Air | alternate | 1,084 | 8,960 | 32 | 13,554 | 0 / 0 |
| Classic | default | 1,343 | 10,913 | 20 | 15,916 | 0 / 0 |
| Classic | custom | 1,076 | 8,848 | 16 | 12,840 | 0 / 0 |
| Classic | alternate | 1,076 | 8,848 | 16 | 12,825 | 0 / 0 |
| Structure only | default | 1,333 | 9,643 | 0 | 0 | 0 / 0 |

`tokens:check -- --theme` passed 344 checks per test palette. Run `npm run test:palette-reach -- --palette custom` and repeat with `alternate`. Each replaced 50 palette colors and passed 1,072 story variations with zero failures and zero allowed matches.

**Changes to the 130 matrix.** Step 164 retired the outer transition samples and removed extra palettes from routine painted checks. We reran both extra palettes locally and kept the 50% and settled states. Step 168 removed the Serif and Rounded presets and the browser `--settings` flag. Their exact rows and the old preset font-delay trial no longer apply. We exercised both Skin Builder parents, the installed downloads and the supported settings-file format instead. Step 165 replaced snapshot discovery with the full visual comparison. Resource List left the kit in 148.

### Review in the browser

- In Home, News Post and Event Page, compare Air and Classic at 320×640 and 1280×800. Both requested variations keep the examples’ authored section colors. The 24 views had no page overflow, duplicate IDs or broken images. The narrow News Post comparison table scrolled inside its region. We checked the end of the article separately by scrolling to the footer.
- In Emergency Announcement, enable the secondary action. Tab through both actions and pause transitions halfway. The ink and fill switched together in both skins and variations at both widths. The outline was 2px. All eight cold split Hero previews with the entrance enabled started and finished the heading animation once.
- In Safari 27.2, focus the described Save button, dismiss the tooltip, open and dismiss the rich About opening hours disclosure and toggle Accordion. In both skins the text link ran `motion-link-sweep` on keyboard focus. The Loading arc and traveling bar repeated. These are desktop interaction and animation observations. Touch coverage comes from browser emulation.
- The pinned Core manager passed 41 style assertions, axe, search, keyboard focus, target size and hover versus selection on desktop and mobile. The narrow navigation menu accepted a tap 52ms into panel close.
- Across all skins, six CTA and Search busy trials preserved the focus, name, dimensions and query through duplicate requests, blocked activation and re-enabled the control. Orca 43.1 with Firefox ESR 153.9 on Debian 12 said “Loading” once per button per round. After page readiness the harness focused and activated each button, set busy twice and cleared after six seconds. Enter and Space during the second round added no activation or speech.
- Stats Group kept its values in the accessibility tree in all 12 width, motion and skin combinations. The numbers held their positions and no-script values. Filtering 511 Token Reference entries by `stats-group-duration` found one. Disclosure exclusivity and Tabs with Teasers, Table and Accordion worked across skins.
- In six Banner video cases, playback started only with ordinary motion. Space and pointer activation toggled it. In 12 Air gradient cases the pause label measured 18.73:1 on System and 14.29:1 on Cast Iron. Blue Plate dark Footer’s About link on Waves had a 2px focus ring at both widths. Sampled contrast was at least 4.54:1 in Air, 4.84:1 in Classic and 7.84:1 in Structure only.
- At 320px in both forced color schemes, Tab reached both Emergency actions with 2px rings in every skin. Inserting the five strict-render variants of Section and Jump Menu into their previews at both widths preserved H2–H6 semantics. Air and Classic kept the 21px H5 appearance.
- Alternate five cold Home loads per build with only the Hero entrance changed. Use Lighthouse 13.9.1 desktop, provided throttling and a 1350×940 viewport. The first medians were 732.967ms off and 728.922ms on. One run with the entrance enabled named the enclosing section as the largest contentful paint instead of its image. With fewer checks competing, all ten identified the same eager high-priority image. The repeat medians were 672.480ms off and 695.961ms on, a 23.481ms difference within 50ms. The ranges overlapped.

### Glass and depth

Recount [the step 145 cases](https://github.com/emulsify-ds/emulsify-ui-kit/pull/360) in Chrome at 1280×860. Count visible elements and generated layers whose computed `backdrop-filter` is active. Both variations gave the same totals.

| Air sample | Backdrops per view |
| --- | ---: |
| Home | 13 |
| Kitchen Sink on Backgrounds | 2 |
| Banner overlay with two actions, Color Block with image, Color Block with Waves | 1 each |
| Tabs on a photo, with the bar and the panel’s CTA owning separate filters | 2 |
| Gallery dialog, Offcanvas pane, Offcanvas modal, date and time picker with a selection | 1 each |
| Sticky Header over Home’s Hero, scrolled, then with Search, then with a submenu | 3, 4 and 4 after the fix |

All 90 Elevation samples matched the expected presence of shadows. On each surface, only Air’s four raised roles cast shadows. Flat, Classic and Structure only had none.

### Names, scopes and hooks

Repeat [the 97l search](#terminology-scopes-and-hooks) including ignored build output. The three scaffolds produced 31 files in a disposable checkout. None of the 179 story and Docs IDs used a retired name. Legacy paths in the manifest move previous installs. Imports and fixtures recognize old themes, the saved draft key, lens properties and Banner radius. Migration examples, historical records and upstream Storybook bundles still contain those terms.

All 231 snapshot colorway owners were Containers. All eight named light and dark combinations appeared. Only Container writes the attribute in Twig. In the Air build, all 202 indexed property names had CSS readers. Of 155 JavaScript hook entries, 119 were distinct. The seven hooks without direct bundle matches were three Accordion style or test targets, three Drupal form hooks and Gallery’s story target. All 208 public hooks had readers and all 213 ownership pairs matched their layers. All 53 components and three layouts appear in [Air coverage](air-coverage.md).

## Published starters and upgrades

For R1, start at the public defaults observed on 29 December 2026. The candidate CLI initialized [Drupal a98b9e5](https://github.com/emulsify-ds/emulsify-drupal-starter/commit/a98b9e535fa57c829733de5cd4d83918bd409c84), [WordPress dd5ab64](https://github.com/emulsify-ds/emulsify-wordpress-starter/commit/dd5ab64d8b38b474bceaa130b1badce61ee3d21b) and [standalone 3ed870f](https://github.com/emulsify-ds/emulsify-starter/commit/3ed870f3b1a667f635fbf9ac92812da85bc60eab). Use a local mirror named `emulsify-ui-kit` at the candidate revision.

1. Select Node 26.13 or later. Change the starter’s `.nvmrc`, engine and CI from Node 24, including both Drupal workflows. Replace Core 4 (Drupal `^4.0.0`, WordPress `^4.4.0`, standalone `^4.0.1`) with the candidate and install Style Dictionary 5.8 or later. Check the HTTPS lock. npm 11.21.3 wrote an SSH URL in a trial. In a scratch copy we restored the HTTPS `resolved` value and ran `npm ci --allow-git=root`. The lock stayed byte-identical even though `npm ls` displayed SSH.
2. Replace obsolete token scripts with [the project scripts](../../README.md#rebuild-tokens-in-an-installed-theme). Include skin scripts for skin authoring. Run `tokens:build`, `tokens:check`, `build` and `storybook-build`.
3. For interactive previews, add `@drupal/once`, both preview annotations and the toolbar addon for draft previews. Match Storybook and its Docs addon to Core’s patch release and register the addon. The generated starters omitted Docs.
4. Apply the Drupal settings below, or keep the WordPress Twig roots, registration, filters and behavior shim. Supply the standalone loader and load component entries as modules.

| Fresh install | Locked paths | Skin modules | Token checks | Stories / Docs |
| --- | ---: | ---: | ---: | ---: |
| Drupal Air | 855 | 71 | 344 | 88 / 55 |
| Drupal Classic | 854 | 71 | 344 | 88 / 55 |
| Drupal Air, Cast Iron | 852 | 71 | 86 | 85 / 55 |
| Drupal Air, Sea Salt and Pilot Light | 853 | 71 | 172 | 86 / 55 |
| Drupal Structure only, System | 753 | 0 | 0 | 84 / 55 |
| WordPress Air | 855 | 71 | 344 | 88 / 55 |
| Standalone Air | 845 | 71 | 344 | 88 / 55 |
| Standalone essentials | 522 | 36 | 344 | 54 / 21 |

Each full install rewrote 156 Twig includes. All five Drupal builds found 53 SDCs and 52 component sheets. Air had 44 refraction references, Classic had none. Adding Classic to Air gave 142 modules. Removing Classic preserved shared assets. Reinstalls restored CTA and Sea Salt, kept four edits and Project Sky and passed 430 token checks. Adding Tide Pool to the two-colorway install raised 172 checks to 258. Removing it restored both names.

**Structure only (159).** Install with `--all --skin none --colorways none`. The 54 stylesheets totaled 244,804 bytes against 249,750 (50,193 gzipped individually). Base used 6,893 of 6,993 bytes and layout used 27,928 of 28,880. The 25 scripts totaled 175,479 bytes (62,438 gzipped). The paint, asset and skin-script checks passed. No skin or colorway layers appeared.

### Migration rehearsals

- **Drupal 1.11.0.** The untouched historical tag still lacks its listed Twitter icon. Use [the disposable cache workaround](#1110-drupal-rehearsal). The backup had one edited file among 238. After the direct-install control above, detach, set the old tree aside and install cleanly. Verify 855 hashes before moving `data-project-faq` to `accordion__inner_attributes`. Core 4.6.1 reported six warnings. On Core 5, seven unused Inter paths in the source mixin remained. All eight emitted Air font URLs resolved. Both builds, 344 token checks, 53 SDCs and 88 stories plus 55 Docs passed. A repeat kept all 2,280 files byte-identical outside Git and dependencies. At 320px in development and static Storybook, Accordion passed pointer, Enter, Space, fragment navigation, reload, bulk actions and Docs activation.
- **From step 97.** Start with CLI `5fb8dca` and move to `595facd` in Drupal and WordPress. Both moved 67 modules, kept three edits and unmanaged Project Sky, restored two missing files and passed the repeated install. WordPress went from 764 to 855 lock entries with 511 replacements and 134 deletions. Check the three `storybook` lists under components, Base and assets. The CLI accepted them without warnings.
- **WordPress child.** After the upgrade, 430 token checks and both builds passed (89 stories, 55 Docs, 43 Air refraction references). The readiness audit flagged seven inactive Inter paths and two builder shim references. A partial WordPress runtime with the published parent loaded all five selected entries as modules. A light Sea Salt Container and a dark Project Sky Accordion, image and field passed at both widths with and without scripting. All 132 responses returned 200. No outside requests, duplicate IDs or overflow.
- **Standalone.** The step 97 upgrade went from 754 to 845 entries and moved 67 modules. The ten overlapping icons stayed outside the lock. Those files and two extra starter icons kept their digests. A repeat made no changes. Adding Tide Pool brought the total to 516 passing checks. Its 25 roles matched Pilot Light in each variation. The upgraded preview built 90 stories and 55 Docs. The two-width runtime test gave 132 successful responses with modules. Switching the entries back to deferred scripts reproduced the collision.

### The two author guides and downloads

Run the commands in [Create a skin](../agents/create-a-skin.md) and [Create a colorway](../agents/create-a-colorway.md) in a fresh Structure only Drupal theme, including dry runs. With the documented preview setup and the step 160 test harness, the starting skin check found zero packages and 70 slots.

1. Create Orchard from scratch. Clear Base and the six named component groups and supply the 16 module files. Create Night Sky from five seeds. The light secondary step moved from 700 to 800. The first axe run could not determine four heading backgrounds on the scratch form’s edge. An 8px inset in Orchard fixed those findings.
2. Copy and remove Near Night. Install the actual Autumn Library download. Rebuild and compare its ordinary and inverse roles with a separate System-only build. Night Sky stayed unchanged. All 172 token checks, 86/86 stories and 48 browser samples passed across six stories, two schemes, two colorways and both widths.
3. In a scratch checkout with both parents, import Harbor from Air, then create a Classic child and override CTA. The two builds passed skin checks against 70 slots and 344 token checks each. After removing children, explicitly rebuild tokens to clear old names in generated `tokens.json`.
4. In the upgraded theme, export Orchard Grove at 320px. All 104 roles in the built file matched the preview. All 430 checks passed. The [installed editors check](../../tests/cli/verify-editors.mjs) on standalone essentials at 320px downloaded Harbor from both Air and Classic, ran `skin:new -- --from` and selected and built each result. The radius stayed 18px and the content width stayed 800px after Base and layout loaded. Preview choices survived a reload. The Colorway Builder download matched both schemes across all three skins.

## Deploy the built theme

Use [the fixture](../../tests/render/setup-drupal.sh) with separate SQLite projects and [the three Drupal configuration snippets](../migration-2.0.md#deploy-the-drupal-build). The starter’s global library has just a version and its logo points to a missing file. Register the built global assets, choose `assets/images/logo-text.svg`, map the four Twig roots and layer Normalize and the parent defaults. Enable strict prop checks. Both sites used Emulsify 7.3.1 and Emulsify Tools 2.2.2 without Components.

| Drupal | PHP | Drush | Skin | Matching deployed files | Strict cases | Recipes |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 11.4.15 | 8.4.28 | 13.8.1 | Air | 370/370 | 1,309/1,309 | 4/4 |
| 12.0.1 | 8.5.5 | 14.x-dev `880c900` | Air | 370/370 | 1,309/1,309 | 4/4 |
| 11.4.15 | 8.4.28 | 13.8.1 | Structure only | 338/338 | 1,309/1,309 | 4/4 |

- Compare SHA-256 digests at the built paths. Air had 224 files in `components/`, 81 in `dist/` and 65 in `assets/`. Structure only had 222, 65 and 51. No source tree, preview output, symlink or post-build rearrangement was needed.
- Each site discovered 53 components, rejected the missing required prop and resolved all four namespaces. Both Air renders were identical. Of 1,309 comparisons with Twig.js, 733 matched directly, five differed in expected escaping, 558 in inter-tag space and 13 in boundary space. Table, Loading, Tab Navigation and Action Menu passed with Drupal’s own arrays. Chrome verified core progress updates on all three and the opt-in Hero and Teaser pointer light import and detach on Air.
- Publish two Air pages. On **Visit the library**, follow the link to `#accordion-visits--fees`, load both fragments directly, collapse and reopen with Space and Enter, preserve the query and try the bulk controls. On **Explore workshops**, Tab through both split Hero actions, pause and resume the Container with Space, focus Teaser and try both reflective surfaces. Check reduced motion and repeat without scripting. Use one Logo with intrinsic dimensions. A duplicate unsized test logo caused a 0.108 layout shift.

| Air at 320×640 and 1280×800 | Cases | HTTP 200 | Asset requests | Direct build hashes matched |
| --- | ---: | ---: | ---: | ---: |
| 11.4.15, aggregation off | 14 | 422 | 408 | 240 |
| 11.4.15, aggregation on | 14 | 180 | 166 | 94 |
| 11.4.15, cold Hero | 12 | 384 | 372 | 228 |
| 12.0.1, aggregation off | 14 | 416 | 402 | 234 |
| 12.0.1, aggregation on | 14 | 210 | 196 | 90 |
| 12.0.1, cold Hero | 12 | 384 | 372 | 228 |
| **Total** | **80** | **1,996** | **1,916** | **1,114** |

All requests succeeded. With aggregation enabled the pages requested Drupal’s bundles. Without scripting they requested no JS and showed both answers. No console errors, duplicate IDs or horizontal overflow. Three clear raster rows separated the 2px focus ring from the first answer glyph in 24/24 checks (133). The Hero heading entered in 24/24 fresh contexts, six per width per site (134). Content stayed visible. Total layout shift stayed under 0.020 in each final run.

### Dependency review on this candidate

Run `composer audit --no-dev` on each fresh lock **before** the browser checks. Both returned 15 advisories (five high, six medium and four low). Only in these disposable sites, run `composer update --no-dev --with-dependencies egulias/email-validator guzzlehttp/guzzle twig/twig`. This took EmailValidator from 4.0.5 to 4.0.7, Twig from 3.31.1 to 3.32.1 and Guzzle from 7.19.0 to 7.19.2 on Drupal 11 or 8.8.0 to 8.9.1 on Drupal 12.

Both repeat audits still failed. The two `drupal/core-recommended` versions constrained `masterminds/html5` to `~2.12.0`. Composer could not move off 2.12.0. Eight findings remained (one high, five medium and two low). The separate Structure only fixture reproduced that result on the audited 11.4 lock. No dependency overrides ship in the kit.

| `npm audit` in each project | All dependencies | `--omit=dev` |
| --- | --- | --- |
| Kit | 21 moderate | 21 moderate |
| Drupal starter | 44 moderate, 4 high | 22 moderate |
| WordPress starter | 24 moderate | 22 moderate |
| Standalone full, fresh and upgraded | 39 moderate, 14 high, 3 critical | 23 moderate, 4 high, 1 critical |
| Standalone essentials | 41 moderate, 14 high, 3 critical | 23 moderate, 3 high, 1 critical |

These count affected package paths reported by npm. Both kit runs traced back to three `minimatch` advisories. The Drupal development paths included `init-package-json`, `npm`, `promzard` and `tar`. The standalone starter’s existing lock already contained the affected versions of `cross-spawn`, `handlebars` and `tar`. Its remaining critical path ran through Core, ESLint and `cross-spawn` even with development dependencies omitted. Audit the projects separately before reuse.

## GitHub Actions and review after step 143

| Commit | Workflow | From run creation to result |
| --- | --- | ---: |
| `39bcaa5f` | [Full tests after the merge](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52685517527) | 58m 27s |
| `e5d1a84a` | [PR tests](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52692591510) | 13m 09s |
| `e5d1a84a` | [Visual changes](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52692591599) | 8m 20s |

The first push with the Header fix passed all 18 PR jobs. The [report](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52692591599/artifacts/18216674527) matched 1,204/1,204 pictures without skips or retries. The change affects the interaction after activating Search. See [#391 checks](https://github.com/emulsify-ds/emulsify-ui-kit/pull/391/checks) for the final run including this record. For G3, download the [candidate gallery](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52685517527/artifacts/18216981304) and open `index.html` alongside its pictures. If the artifact expires, run `npm run visual:gallery` at the recorded revision.

### Open findings after step 143

| Earlier proposal | Status and evidence |
| --- | --- |
| Unlayered previews | **Addressed (138).** Rebuild to change skins. Each isolated build showed only its selected skin in the toolbar, both builders and Docs. |
| Deployed starter | **Changed.** Both versions passed with the guide’s configuration. The public starter still needs those edits. Strict comparisons alone would miss a missing global library or a no-script answer hidden by Normalize. |
| Painted contrast | **Addressed (132, 164).** Settled and midpoint checks cover both directions. Overlays, fields, Status, System, backgrounds and builders join the pages. Emergency actions now switch paired colors together. Retired profiles are identified above. |
| Accordion clearance and first Hero entrance | **Addressed (133–134).** The deployed focus and cold-load measurements above replace the two failures from 130. |
| Core and CLI handoffs | **Changed (143).** The manager received a tap 52ms into panel close. Deployed imports and reinstalls with Storybook globs passed at the pinned revisions. Published-package checks still belong to R2 and R3. |
| Dependencies | **Still open.** Step 140 updated the actions and toolchain. The audit results above still need a release decision on the kit, starters and Drupal locks. |

### Proposed follow-ups

1. **Refresh and audit dependency locks.** Recheck the three `minimatch` advisories with published Core in R2. In separate starter changes, refresh the starter locks and rerun both audits, especially the standalone production tree. Repeat both Composer audits on compatible patched Drupal versions before reusing the fixtures. Record remaining affected paths and the release decision.
2. **Exercise the documented starter on deployed pages.** In R1, turn the manual setup above into the indexed install path. In the starter work after 2.0, configure the defaults and automate the two deployed pages, including no-script fragments, global styles, dynamic chunks and both aggregation modes. Cover standalone module loading with a multi-component page. The deferred-script control reproduced the failure three times.
3. **Route asset module requests through Vite in Core.** Pass module requests such as `/assets/images/example/gallery/aurora.webp?import&url` to Vite so every project can import assets in development. Keep serving ordinary image requests directly.

### Recommendation

**Ready for the three human reviews and R1 when authorized.** The 1.x and step 97 upgrades, deployed builds, fixed Search behavior and unchanged pictures support starting those reviews. The [Status data](../../src/storybook/guides/accessibility-status.json) covers 42 interactive components (28 stable, 14 experimental). It records two VoiceOver verifications for searchable form controls, zero NVDA, 33 keyboard, 21 forced colors, 17 zoom and zero touch. Browser emulation and Orca do not fill those cells.

The three human reviews previously called H5–H7 are tracked as G3–G5 in [Before merging](release-pr.md#before-merging). Leave gallery approval, the [two screen-reader sessions](screen-reader-sessions.md) and the Figma and Tokens Studio comparison with the reviewer. Resume R1 only by explicit decision. Keep publication on hold for the dependency review, the npm handoffs and final release checks.

# Integration after step 130

On 21 December 2026, [#348](https://github.com/emulsify-ds/emulsify-ui-kit/pull/348) rechecked `release-2.x` at [11ff357c](https://github.com/emulsify-ds/emulsify-ui-kit/commit/11ff357c39aacca0c68f2352d49c51ea2df548b7) after #347. The candidate includes the opt-in features in steps 128–130. The [previous 105](#105-integration-recheck) and [97l](#97l-integration-checks) below describe earlier candidates.

**R1–R6 remain postponed.** The [review list](#review-after-step-130) identifies issues the automated checks miss, including an intermittent Hero entrance and a contrast loss during focus. Core still needs its temporary pin. Visual approval remains with the reviewer.

## Reproduce the step 130 candidate

Start from a clean checkout of `11ff357c39aacca0c68f2352d49c51ea2df548b7`. Use `nvm use`, `npm ci` and export `PUPPETEER_EXECUTABLE_PATH` with the Chrome executable. Local runs used macOS arm64, Node 26.15.0, npm 11.21.3, Chrome 159.0.8154.110, Chrome for Testing 156.0.8078.47, PHP 8.4.28 and Composer 2.11.4. Capture at the base commit, then use `6b6614eb` for the corrected build. Original upgrade, browser and performance measurements used the base. The matrix identifies reruns on the corrected build. Use separate checkouts when commands rebuild the same output.

| Input | Revision |
| --- | --- |
| Core | HTTPS lock `b6b1e1d0869cd4aee7b086b2bce2752c9536fcfc` from [Core #370](https://github.com/emulsify-ds/emulsify-core/pull/370). Storybook and Docs 11.0.5 |
| Current CLI | `EMULSIFY_CLI_COMMIT` in [pack-cli](../../.github/actions/pack-cli/action.yml), `ec9540fa210fafda5bd4bf745a37dcf5537883d9` |
| Step 97 | Kit `04ed77140ca61a81c2f2fceebd581624ce1aed21` and CLI `5fb8dca138763d58bf2dc362d11edc6af5f5245c` |
| Legacy | Kit 1.11.0 at `76185e3bd867fa8451c78bbcc54bfe3268a95883` and npm `@emulsify/cli@2.5.1` |
| Starters at init | Drupal `a98b9e535fa57c829733de5cd4d83918bd409c84`, WordPress `dd5ab64d8b38b474bceaa130b1badce61ee3d21b`, standalone `3ed870f3b1a667f635fbf9ac92812da85bc60eab` |

[Build and pack each Git CLI](../../AGENTS.md#setup-and-commands) outside the checkout. Use `npm install --prefix "$legacy" @emulsify/cli@2.5.1` for the third. Prepend the chosen prefix’s `node_modules/.bin` to PATH and isolate each starter’s HOME and cache. Identify builds by commit because all three report 2.5.1.

## Local matrix after step 130

Run `npm run storybook-build` first. Use a fresh baseline directory or preserve any previous 105 files. For each comparison below run the same command with `--capture` before changes and `--compare` after rebuilding. The inventory script writes JSON even with the requested `.gz` suffix.

| Command | Scope and result |
| --- | --- |
| `npm run validate` | Passed. Three lint warnings, no errors. 454 contract checks including literal font sizes and fluid bounds, 12 release and 67 Sass checks, 344 token checks, 4,094 Jest tests and 1,395 snapshots |
| `npm run tokens:build` then `npm run components:index` | Two consecutive passes with a clean tree after each. Regeneration recorded Container as a small-radius token consumer. Manifest, component indexes and AGENTS.md remained current |
| `npm run build` and `node scripts/verify-sdc.mjs` | 50 single-directory components. Output check passed. No `src/` path segment, MDX or `dist/components`. Preview assets confined to `dist/storybook/` |
| `node tests/cli/verify-structure.mjs` | Structure verified in 49 component stylesheets, Base and layout |
| `npm run storybook-build` | Passed at baseline and after the fixes |
| `npm run test:storybook-colorways` | Passed Canvas and Docs first paint, global switches and refraction |

| `npm run test:colorway-builder` | Passed in Air, including scope, imports and downloads |
| `npm run test:skin-settings` | Passed across skins, colorways, Canvas, Docs, reloads and both editors |
| `npm run test:deep-links` | Four copied URLs, both nesting orders, revealed descendants, reload, Back and Forward passed |
| `npm run test:states` | 100 cases each with normal and reduced motion. Air and Classic in light and dark. All four edge clicks activated the primary CTA and stretched Teaser in each combination |
| `npm run test:motion` | 78 checks in Air, Classic and Structure only with both motion settings. Paired exits, Accordion reversal, press, rolling metrics, Hero and ambient motion passed |
| Motion categories and settle in `test:motion` | Air feedback, spatial, structural and entrance at 160, 240, 360 and 560 ms. The Tabs sweep peaked once above 1 and at most 1.03. Classic kept 333 ms |
| `npm run test:parity -- --compare ~/parity/105-air.json.gz` | Air, 290 variations. Eight expected changes detailed below. Raw exit 1 |
| `npm run test:parity -- --skin classic --compare ~/parity/105-classic.json.gz` | Classic, 290 variations, zero differences or exceptions |
| `npm run test:parity -- --skin none --compare ~/parity/105-structure.json.gz` | Structure only, 290 variations, zero differences or exceptions |
| `npm run test:storybook-inventory -- --compare ~/parity/105-inventory.json.gz` | 160 entries and 229 sidebar records matched |
| Visual snapshot discovery with the token unset | 217 different names. [Complete snapshot list](#visual-snapshot-discovery) |

For the reduced state run point `PUPPETEER_EXECUTABLE_PATH` at an executable shell wrapper that runs `exec "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --force-prefers-reduced-motion "$@"`. Confirm `matchMedia('(prefers-reduced-motion: reduce)').matches` under both emulated color schemes. The motion suite switches the preference itself.

### Corrections on the candidate

| First result | Change and verification |
| --- | --- |
| Drupal installation required a Node engine update and a generated helper even when the feature was off | `aacc5734` updates [the migration steps](../migration-2.0.md). See [installation and migration](#replaying-installation-and-migration) below |
| A Tabs panel change could leave the state probe waiting on an obsolete transition promise for 180 seconds | `7b9df3fb` samples current finite transitions on each frame. The original hover, focus, press and activation assertions pass |
| [First custom palette run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50847634244/job/156935954002) reported 1.00 for three social links on Home. 682 of 683 variants passed | `49e98501` brings the footer links into the viewport before sampling. Eight local repetitions measured 9.45–9.59. Three deliberately low-contrast cases still failed. A capture retaining the text reproduced 1.00, but the original screenshot was unavailable |
| In reduced motion, the Air audio control inherited a 0.01 ms transition in both variations | `4598da6f` turns off the transition property. Instant feedback passed in both variations |
| System failed one of 491 variants. The gradient pause label reached only 3.60 on desktop | `85c2f7e3` gives the Air label an opaque background and updates the Token Reference snapshot. System reached 18.73. In 120 focused previews the minimum was 7.00. Test all options at 1280px and Option 1 at 320px across default, custom and alternate palettes, five colorways and both requested variations. Tab and Space paused and resumed the animation |
| The snapshot service dropped the emergency copy and invalid email message in discovery | `6b6614eb` removes trailing periods only in those two snapshot arguments. The repeat kept the same 217 names with no omitted arguments. Both built previews showed the messages and the field reported `aria-invalid="true"` |

The raw comparisons used no allowlist. The Air probe emulates reduced motion. A separate assertion on every reported row found only `transition-property` on `components-audio-player--audio-player`’s `.waveform-btn`, from `color, background-color, box-shadow, transform` to `none`. Four were at rest, light and dark at both 1280×800 and 320×640. Four were at 1280×800 light with hover and focus-visible on the player and on the button. The default Container has ambient motion off. The opt-in pause label and the two snapshot-only inputs were checked separately.

### Local accessibility and layout

Run both `npm run a11y` and `npm run test:layout` for each row. For a flag set append ` -- ` and the flags to each command. Add `--report <file>` to the layout arguments. Each accessibility run includes the sidebar, Container scope, native controls, adjacent colors and five interface checks. All 410 separate story scans, 5,378 variant scans and 2,648 layout checks passed after the fixes. Serif and Rounded run the default stories inside the preset browser tab. Their variant totals include those scans. The last two columns are peak cumulative layout shift (CLS) at each width, rounded to five places.

| Flags for both commands | Story scans | Variants including retries | Passed on retry | Layout checks | CLS 1280 | CLS 320 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Default Air | 67 | 683 | 0 | 331 | 0.01032 | 0.03283 |
| `--skin classic` | 71 | 669 | 0 | 331 | 0.00783 | 0.03563 |
| `--skin none` | 71 | 669 | 0 | 331 | 0.00413 | 0.01177 |
| `--colorway system` | 67 | 491 | 0 | 331 | 0.01032 | 0.03283 |
| `--palette custom --colorway blue-plate --variation dark` | 67 | 683 | 0 | 331 | 0.01032 | 0.03283 |
| `--palette alternate --colorway pilot-light --variation light` | 67 | 683 | 0 | 331 | 0.01032 | 0.03283 |
| `--settings serif` | Included | 750 | 0 | 331 | 0.00225 | 0.03200 |
| `--settings rounded` | Included | 750 | 0 | 331 | 0.00107 | 0.03180 |

### Painted contrast and palette reach

Run the [rendered contrast matrix](../../.github/workflows/full-tests.yml) after building Storybook. Use `npm run test:rendered-contrast -- --skin <skin> --palette <palette> --settings <settings> --examples --report <file>`. The CI selector includes all seven pages and targeted component states, extending 97l’s Examples filter.

| Skin | Palette | Settings | Previews | Text runs | Previews with edge checks | Findings / allowed |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Air | default | none | 883 | 6,542 | 40 | 0 / 0 |
| Air | custom | none | 708 | 5,353 | 32 | 0 / 0 |
| Air | alternate | none | 708 | 5,353 | 32 | 0 / 0 |
| Classic | default | none | 873 | 6,552 | 20 | 0 / 0 |
| Classic | custom | none | 700 | 5,361 | 16 | 0 / 0 |
| Classic | alternate | none | 700 | 5,361 | 16 | 0 / 0 |
| Air | default | serif | 883 | 6,542 | 40 | 0 / 0 |
| Air | default | rounded | 883 | 6,542 | 40 | 0 / 0 |

CI reported 6,338 previews, 47,606 text runs and 328 edge samples. Filter the eight JSON reports by story and gradient args to check 900 Banner, 1,188 Hero and 432 Container previews across Options 1–3. The layered cases include light and dark photos and texture over media.

| Minimum measured against adjacent paint | Default light | Default dark | Increased contrast light | Increased contrast dark |
| --- | ---: | ---: | ---: | ---: |
| Required | 2 | 2 | 3 | 3 |
| Secondary CTA | 2.201 | 2.531 | 3.841 | 5.073 |
| Social links | 2.094 | 3.453 | 3.986 | 5.064 |

For each palette run `npm run tokens:check -- --theme tests/fixtures/palettes/<palette>.css`, then the reach command below. Check the two palette jobs for the associated accessibility and layout results.

| Command | Token checks | Colors replaced | Variations passed | Failed / allowed |
| --- | ---: | ---: | ---: | ---: |
| `npm run test:palette-reach -- --palette custom` | 344 | 50 | 896 | 0 / 0 |
| `npm run test:palette-reach -- --palette alternate` | 344 | 50 | 896 | 0 / 0 |

### Builds without cascade layers

In a disposable checkout use the `cascade-compatibility` job’s change to `src/base/_config.scss` to set `$layers: false !default`. After each build run `node tests/cli/verify-structure.mjs --unlayered` and the job’s PostCSS scan. These are separate builds. See [the live switching issue](#status-of-the-97l-proposals).

| Local command | Result |
| --- | --- |
| `EMULSIFY_SKIN=air npm run build` | Structure passed, no layers in 18 shared and 49 component stylesheets |
| `EMULSIFY_SKIN=classic npm run build` | Structure passed, same counts |
| `EMULSIFY_SKIN=none npm run build` | Structure passed, same counts |
| `npm run storybook-build` in Air | No layers in 18 shared, 49 component and three Storybook stylesheets |
| `node tests/cli/verify-heading.mjs` | H1, H4 and Display passed with Base loaded last |

### Visual snapshot discovery

The dry run found **217 distinct names** with no duplicates. All 216 names from [#336](https://github.com/emulsify-ds/emulsify-ui-kit/pull/336) remain. Only `Base/Elevation: Elevation` is new. The inventory accounts for all 91 stories (73 default names and 18 overrides), 125 additional snapshots and one scoped Theming Docs capture. CI found the same 217 names. The upload token was unavailable, so there was no uploaded build or queue of unreviewed snapshots. Visual review remains open.

The Emergency snapshot hides both actions. Use the separate interaction checks for focus, busy states and motion.

The 34 `Examples/` names include 23 standard page captures (seven pages each in default, Custom palette and Classic, plus Home in Serif and Rounded). The other 11 preserve comparison history.

- `Examples/Banner` maps to four Option 1 states in `components-banner--banner`. `Examples/Container` maps to three in `layout-container--container`.
- `Examples/Teaser grid` maps to Workshops and Resources under Components → Teaser → Examples, with a second Resources capture in dark.
- `Examples/Sections: Empty Results` is `examples-search-results--search-results` with `noResults: true`. The empty state uses the same Search Results page.

The singular `Components/Forms/Form Input` names belong to Form Inputs. `Components/Search` belongs to Forms → Search. Under `Components/Teaser`, Publication and Result refer to the News Post and Search Result examples.

<details>
<summary>All 217 exact names grouped by prefix</summary>

Join the prefix and each suffix with `: ` (a colon and one space). Totals are 12 Base, 154 Components, 34 Examples, 12 Guides and 5 Layout.

| Prefix | Count | Suffixes |
| --- | ---: | --- |
| `Base/Breakpoints` | 1 | `Breakpoints` |
| `Base/Colors` | 4 | `Cast Iron` · `Sea Salt` · `Blue Plate` · `Pilot Light` |
| `Base/Elevation` | 1 | `Elevation` |
| `Base/Motion` | 1 | `Motion` |
| `Base/Opacity` | 1 | `Opacity` |
| `Base/Radius` | 1 | `Radius` |
| `Base/Spacing` | 1 | `Spacing` |
| `Base/Token Reference` | 1 | `Token Reference` |
| `Base/Typography` | 1 | `Typography` |
| `Components/Accordion` | 1 | `Accordion` |
| `Components/Announcement` | 4 | `Announcement` · `Announcement (Pilot Light)` · `Important` · `Emergency` |
| `Components/Aside` | 3 | `Default` · `Split Actions` · `Embedded` |
| `Components/Audio Player` | 3 | `Audio Player` · `With Transcript` · `No JavaScript` |
| `Components/Back to Top` | 1 | `Back to Top` |
| `Components/Banner` | 2 | `Banner` · `Banner (Sea Salt Dark)` |
| `Components/Callout` | 2 | `Callout` · `Single Action` |
| `Components/Code` | 3 | `Code` · `Without Copy` · `Height Limit` |
| `Components/CTA` | 6 | `Primary` · `Secondary` · `Link` · `Clean` · `Button` · `New Tab` |
| `Components/Detail List` | 2 | `Default` · `Dark` |
| `Components/Disclosure` | 3 | `Disclosure` · `Open` · `Show More` |
| `Components/Embed` | 2 | `Embed` · `Map` |
| `Components/Footer` | 3 | `Footer` · `Columns` · `Columns with Identifier` |
| `Components/Forms/Error Summary` | 1 | `Error Summary` |
| `Components/Forms/Form Input` | 12 | `Form Input` · `Tags` · `Error` · `Checkboxes` · `Switch` · `Radio Tiles` · `Select` · `Searchable Select` · `Searchable Multiple Select` · `Contact Options` · `Range` · `File` |
| `Components/Forms/Form Inputs` | 4 | `Checkbox` · `Radio` · `Textarea` · `Color` |
| `Components/Forms/Kitchen Sink Form` | 3 | `Kitchen Sink Form` · `Error Summary` · `Kitchen sink on backgrounds` |
| `Components/Gallery` | 1 | `Gallery` |
| `Components/Header` | 2 | `Header` · `Compact` |
| `Components/Hero` | 6 | `Hero` · `Background Video` · `Illustration` · `Split` · `Auto` · `Copy Only` |
| `Components/Icon` | 1 | `Icon` |
| `Components/Image` | 1 | `Image` |
| `Components/Link Group` | 2 | `Link Group` · `Boxes` |
| `Components/Logo` | 2 | `Logo` · `Linked` |
| `Components/Media Box` | 2 | `Media Box` · `Video` |
| `Components/Navigation/Breadcrumbs` | 2 | `Breadcrumbs` · `Narrow` |
| `Components/Navigation/Jump Menu` | 3 | `Jump Menu` · `Bar` · `Narrow Bar` |
| `Components/Navigation/Language` | 3 | `Language` · `Toggle` · `Dropdown` |
| `Components/Navigation/Main` | 2 | `Main` · `Compact` |
| `Components/Navigation/Pager` | 5 | `Basic` · `With Next` · `With Previous` · `With Both` · `With First And Last` |
| `Components/Navigation/Section` | 2 | `Section` · `Narrow` |
| `Components/Navigation/Social` | 1 | `Social` |
| `Components/Offcanvas` | 2 | `Offcanvas` · `Modal` |
| `Components/Page Title` | 3 | `Page Title` · `With Breadcrumbs` · `With Media` |
| `Components/Process List` | 2 | `Process List` · `Timeline` |
| `Components/Pull Quote` | 1 | `Pull Quote` |
| `Components/Resource List` | 3 | `Resource List` · `Links Only` · `Dark` |
| `Components/Search` | 2 | `Search` · `Disclosure` |
| `Components/Slider` | 4 | `Slider` · `Teasers` · `Active State Pager` · `Current Total Pager` |
| `Components/Stats Group` | 3 | `Stats Group` · `Dark` · `Trends` |
| `Components/Status` | 2 | `Status Examples` · `Dismissible` |
| `Components/Table` | 2 | `Table` · `Wide` |
| `Components/Tabs` | 6 | `Tabs` · `Narrow` · `With components` · `Gradient` · `Gradient with texture` · `Photo` |
| `Components/Tags` | 4 | `Tags` · `Color Accents` · `Statuses` · `Removable` |
| `Components/Teaser` | 16 | `Event` · `Publication` · `Profile` · `Result` · `Resource` · `Teaser` · `Card` · `Inline` · `Without Media` · `Framed Stacked` · `Postcard Stacked` · `Spotlight Stacked` · `Minimal Inline` · `Framed Inline` · `Card Inline` · `Postcard Inline` |
| `Components/Teaser/Examples` | 1 | `On backgrounds` |
| `Components/Text with Media` | 1 | `Text with Media` |
| `Components/Typography/Heading` | 3 | `Heading` · `Display` · `Linked` |
| `Components/Typography/List` | 4 | `Unordered` · `Ordered` · `Inline` · `Icons` |
| `Components/Typography/Text` | 4 | `Text` · `Tables and Figures` · `Inline Elements` · `Single Element` |
| `Components/Video` | 1 | `Video` |
| `Examples/Banner` | 4 | `Color Block Gradient` · `Color Block Gradient With Texture` · `Overlay Gradient` · `Overlay Gradient With Texture` |
| `Examples/Container` | 3 | `Gradient` · `Gradient With Texture` · `Gradient Contained` |
| `Examples/Documentation Page` | 3 | `Documentation Page` · `Documentation Page (Custom palette)` · `Documentation Page (Classic)` |
| `Examples/Event Page` | 3 | `Event Page` · `Event Page (Custom palette)` · `Event Page (Classic)` |
| `Examples/Home` | 5 | `Home` · `Home (Custom palette)` · `Home (Classic)` · `Home (Serif)` · `Home (Rounded)` |
| `Examples/Listing Page` | 3 | `Listing Page` · `Listing Page (Custom palette)` · `Listing Page (Classic)` |
| `Examples/Locations Page` | 3 | `Locations Page` · `Locations Page (Custom palette)` · `Locations Page (Classic)` |
| `Examples/News Post` | 3 | `News Post` · `News Post (Custom palette)` · `News Post (Classic)` |
| `Examples/Search Results` | 3 | `Search Results` · `Search Results (Custom palette)` · `Search Results (Classic)` |
| `Examples/Sections` | 1 | `Empty Results` |
| `Examples/Teaser grid` | 3 | `Workshops` · `Resources` · `Resources (Dark)` |
| `Guides/Colorway Builder` | 7 | `Colorway Builder` · `Colorway Builder (Cast Iron Dark)` · `Colorway Builder (Sea Salt Dark)` · `Colorway Builder (Blue Plate Dark)` · `Colorway Builder (Pilot Light Dark)` · `Colorway Builder (Custom Draft)` · `Colorway Builder (Design Tool Exports)` |
| `Guides/Icon Browser` | 1 | `Icon Browser` |
| `Guides/Skin Settings` | 3 | `Skin Settings` · `Skin Settings (Serif)` · `Skin Settings (Rounded)` |
| `Guides/Theming` | 1 | `Docs` |
| `Layout/Container` | 2 | `Container` · `Gradients` |
| `Layout/Grid` | 2 | `Grid` · `Focus` |
| `Layout/Placeholder` | 1 | `Placeholder` |

</details>

## GitHub Actions after the corrections

The [first run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50847634244) passed 31 of 32 jobs. The Home contrast capture failed. The [corrected run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622) at `6b6614eb` passed all 32 jobs including a retry. [Standalone initially stopped](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954132125) because npm returned `ETARGET` for `@typescript-eslint/scope-manager@8.77.0`. After `npm view @typescript-eslint/scope-manager@8.77.0 version` returned the exact version, the job passed without a code or lock change.

Use the [workflow](../../.github/workflows/tests.yml) for the commands and matrix arguments. Each installation row gives hashes, rewritten Twig includes and installed modules in that order. Both palette jobs also checked the full Storybook build.

| Passed job | Coverage |
| --- | --- |
| [Create tokens](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731696/job/156953735887) | Regenerated tokens without a follow-up commit |
| [cli-build (current)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734574) | Built and packed `ec9540f` |
| [cli-build (step97)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734351) | Built and packed `5fb8dca` |
| [cli-verification (drupal, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954131912) | 791 / 130 / 68. No Classic modules. 50 SDCs, 42 refraction references. Installed Classic alongside Air (136), removed Classic (68) and checked Project Sky |
| [cli-verification (drupal, air, cast-iron)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954132026) | 788 / 130 / 68. 50 SDCs and 42 refraction references |
| [cli-verification (drupal, air, sea-salt,pilot-light)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954131980) | 789 / 130 / 68. Colorway commands, 50 SDCs and 42 refraction references |
| [cli-verification (drupal, classic, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954131945) | 801 / 130 / 68. 50 SDCs, no Air refraction |
| [cli-verification (drupal, none, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954131932) | 697 / 130 / 0. 50 SDCs, System, no Air refraction |
| [cli-verification (none, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156976152457) | Standalone 781 / 130 / 68. 42 refraction references |
| [cli-verification (standalone essentials, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954132019) | 495 / 58 / 36. Added Classic (72), tested both editors and clipboard in all skins. 15 refraction references |
| [cli-verification (wordpress, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954131989) | 791 / 130 / 68. 42 refraction references |
| [upgrade (Drupal, step 97)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156954131599) | 791 lock entries, 68 module moves, local edits, retired files, restored files, colorway migration, token rebuild and repeat install |
| [drupal-render](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156958129693) | Air, strict schemas, 1,280/1,280 with deployed namespaces |
| [drupal-render (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156958129606) | System, strict schemas, 1,280/1,280 with deployed namespaces |
| [wordpress-render](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734523) | Asset filter and 1,280/1,280 PHP harness cases with Twig 3.28.0 |
| [palette (alternate)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734635) | 344 token checks, 683 variants, 331 layouts, 50 replacements, 896 reach checks |
| [palette (custom)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734944) | 344 token checks, 683 variants, 331 layouts, 50 replacements, 896 reach checks |
| [a11y](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953733966) | Air, 67 stories, five interface checks and 683 variants |
| [a11y (Classic)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734595) | 71 stories, five interface checks and 669 variants |
| [a11y (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734477) | 71 stories, five interface checks and 669 variants |
| [layout](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734543) | Air, 331 layout checks, editor and colorway checks, deep links, motion and states plus pointer light |
| [layout (Classic)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734622) | 331 layout checks |
| [layout (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734646) | 331 layout checks |
| [cascade-compatibility](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953735016) | Three unlayered builds, Storybook and reversed load order |
| [visual-regression](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734476) | Validation, Storybook, single-directory and output checks, visual snapshot discovery |
| [rendered contrast (air, alternate, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734807) | 708 previews, 5,353 text runs, no findings |
| [rendered contrast (air, custom, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734619) | 708 previews, 5,353 text runs, no findings |
| [rendered contrast (air, default, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734893) | 883 previews, 6,542 text runs, no findings |
| [rendered contrast (air, default, rounded)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734990) | 883 previews, 6,542 text runs, no findings |
| [rendered contrast (air, default, serif)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734716) | 883 previews, 6,542 text runs, no findings |
| [rendered contrast (classic, alternate, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734947) | 700 previews, 5,361 text runs, no findings |
| [rendered contrast (classic, custom, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734660) | 700 previews, 5,361 text runs, no findings |
| [rendered contrast (classic, default, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50852731622/job/156953734746) | 873 previews, 6,552 text runs, no findings |

## Browser evidence after step 130

| Check | How to repeat | Local result |
| --- | --- | --- |
| Elevation | Open Base → Elevation in Cast Iron with both toolbar variations. Read computed `box-shadow` on each sample on white, Waves and dark in each skin | All 90 samples matched the table below. Classic’s Teaser at rest and on hover matched the pre-elevation build at `517da70d` |
| Busy state | Tab to CTA configured as a button and to Search submit with a query. Dispatch `emulsify:set-busy` twice with true. Try click, Enter and Space. Clear twice and activate again | Six Chrome cases across the three skins kept dimensions, accessible name, focus and query. One polite announcement, no second request, clear restored activation |
| Spoken output | Serve the two rendered button cases with the built CTA behavior and the behaviors shim. Focus each, activate once, set busy twice and clear after six seconds. Check Orca’s speech log | Orca 43.1 and Firefox ESR in a disposable Linux desktop with virtual audio output. Exactly one “Loading” utterance per button in each of two runs, including one with repeat key presses. No claim for other screen readers |
| Reflective light | `npm run test:pointer-light -- --trace /tmp/105-pointer.json`. Sweep three points on each of 12 cards at 1440×1200 | 581 renderer tasks, longest 7.805 ms, zero layouts. All 24 lit previews passed. Minimum Teaser contrast 4.80 body and 3.88 large, Hero 4.82. Other skins, forced colors and reduced preferences stayed static |
| Rolling numerals | Use `rollingStats` from [the browser cases](../../scripts/storybook-cases.mjs). Record every metric rectangle and layout shift through the roll at 320×640 and 1280×800, normal and reduced, all skins | 12 cases, zero shifts or dimension changes. Accessibility trees kept $3.5M, 12,480+ and −4.2% throughout. The nine animated strips were hidden from assistive technology. Replaying initial markup without scripts exposed the same values |
| Hero loading | Run the Hero cases in `test:layout`. For LCP, build an isolated second Home with only `hero__entrance` enabled. Alternate five cold Chrome profiles per build on the same local iframe URL with Lighthouse 13.9.1 desktop, 1350×940 and provided throttling | All ten LCP elements were the same eager high-priority image. Medians 427.646 ms off and 436.728 ms on, **+9.082 ms** against the 50 ms budget. See the separate first-load issue below |
| Core manager | In a scratch Core checkout at the lock SHA, run `npm ci`, use the kit’s `.out` and run `node scripts/test-storybook-manager.js`. Replace the fixture URL with `?path=/story/components-banner--banner` and search for Banner in place of Card | 35 CSS rules, hover, selection, keyboard focus, targets and axe passed at 1280×800 and 390×844. Five mobile repeats passed. The test waits until the dialog hides |

The shadows below give vertical offset, blur and spread in px followed by black opacity in light and dark. Horizontal offsets are zero. Classic and Structure only computed `none` on all five samples.

| Air role | First shadow | Second shadow |
| --- | --- | --- |
| Flat | None | None |
| Raised | 1, 2, 0 at 8% / 30% | 10, 24, −12 at 34% / 60% |
| Lifted | 2, 4, 0 at 8% / 30% | 16, 32, −14 at 36% / 64% |
| Floating | 4, 10, 0 at 10% / 34% | 22, 44, −18 at 38% / 68% |
| Modal | 8, 20, 0 at 12% / 38% | 36, 72, −24 at 44% / 74% |

LCP samples in ms, in pair order, were 481.147, 427.646, 423.760, 427.776, 420.410 off and 436.728, 424.437, 483.791, 425.679, 443.589 on. The ranges overlap. Both builds served identical image and CSS bytes.

## Replaying installation and migration

Use the CLI prefixes above with [the upgrade job](../../.github/actions/upgrade/action.yml) and [its assertions](../../tests/cli/upgrade.mjs). Repeat locally in each starter. Run the legacy path separately with the [1.x guide](../migration-2.0.md#upgrade-an-existing-1x-drupal-project). Keep both lockfiles between candidate installs.

| Local rehearsal | Managed paths | Token checks | Stories / Docs | Result |
| --- | --- | --- | --- | --- |
| Drupal 1.11.0 | 791 verified before porting | 344 | 84 / 52 | One intentional Accordion edit recovered. Second install changed none of 2,176 files |
| Step 97 Drupal | 764 → 791 | 430 | 85 / 52 | Upgraded, rebuilt and repeated byte for byte |
| Step 97 WordPress | 764 → 791 | 430 | 85 / 52 | Same result. Readiness audit flagged two guarded Drupal calls in editor stories |
| Step 97 standalone | 754 → 781 | 430 | 85 / 52 | Same result and two guarded calls. Ten overlapping starter SVGs protected and two starter-only icons retained |
| Custom colorway in standalone | `npm run colorway:new -- tide-pool --from pilot-light` | 516 | 86 / 52 | Six names including Project Sky. Tide Pool matched Pilot Light in both variations |
| Rebuild each upgrade | `npm run build` and `npm run storybook-build` | Passed | All four | Each had 50 templates and schemas, 49 component stylesheets, 24 scripts and 11 preview styles. Both entries resolved the shared pointer chunk. Refraction checked 42 references in legacy and 41 in each edited starter |

Each step-97 upgrade moved 68 modules, kept three edits and unmanaged Project Sky, restored two files and deleted 112 paths including retired Summary Box files. Each repeat replaced, restored and deleted zero files. Project files and both locks matched. The CLI warned about the `storybook` structure keys and retained both lists.

For 1.11.0 reproduce the [legacy cache workaround](#1110-drupal-rehearsal) in a disposable clone. The tag still lacks its listed Twitter SVG. Supply only that untracked file from `8ddfa9e0` in the private cache. Of 237 sources only the edited Accordion differed. A direct install kept 95 stale paths and recorded 696 of 791. Restore the backup, detach, move the old kit files aside and reinstall as documented. All 791 hashes, 130 rewritten includes and 68 Air modules including 13 nested matched. Port `data-project-faq` through `accordion__inner_attributes`. The namespace audit went from six warnings to zero. A separate Air build reproduced the changed token JSON. Reinstall kept that difference and the edit, skipping 789 files.

The guide now covers the Node range in `package.json` alongside CI and `.nvmrc`. npm 11 resolved the same commit over SSH in each starter. Changing only the legacy lock’s resolved transport to HTTPS and running `npm ci --allow-git=root` preserved the corrected lock. In Drupal, development and static previews passed keyboard, bulk controls, links, reload and history. The README main decorator removed missing-main and region findings without changing existing page mains or Docs. An isolated H2 still triggered the page-level H1 recommendation. The step-97 editors retained Rounded and `#223344` after reload and in CTA Docs at 320px.

## Deployed pages and strict renders

1. Recreate [the Drupal fixture](../../tests/render/setup-drupal.sh) in a temporary directory. Stop after Composer resolves production dependencies and run `composer audit --no-dev` before serving. Drupal 11.4.15 used SQLite, Drush 13.8.1, Emulsify 7.3.1, Components 3.2.0 and Emulsify Tools 2.2.2.
2. The first audit returned five advisories. Guzzle 7.19.0 had GHSA-jxpx-53gf-mvvw (high). Twig 3.31.1 had CVE-2026-156285 and CVE-2026-156286 (low), CVE-2026-156287 (high) and CVE-2026-156288 (medium). In this disposable site only, `composer update guzzlehttp/guzzle twig/twig --no-dev --with-dependencies` changed those two packages to 7.19.1 and 3.32.1. The repeat audit was clean before the first request.
3. Install Air with all colorways and Structure only with System in separate themes. Check the lock, rebuild tokens and build the theme. Air gave 791 matching hashes and 68 Air modules with zero Classic modules. Structure only gave 697 hashes and zero modules. Each had 130 rewritten Twig includes.
4. Apply [the three YAML blocks and platform layers](../migration-2.0.md#deploy-the-drupal-build), deploy the Air build and clear caches. All 401 runtime files matched the build byte for byte. There were 215 under `components/`, 101 under `dist/` (5 Base, 8 layout, 88 assets) and 85 under `assets/`, plus nine theme integration files. No post-build assembly, source tree, symlinks, mirror state or Storybook assets. Keep the preload helper with the dynamic chunk even when pointer light defaults off.
5. At 1280×800 and 320×640, check a two-answer Accordion inside Blue Plate dark with Waves. Open `/node/1?visit=library`, follow the second item link with Enter, try both fragments directly, Tab, Space, Shift+Tab, pointer and bulk controls. Verify the query, viewport, state and no-script answers. Repeat with Split Hero, Teaser and an ambient Container on a second page.

| Check | Observed locally |
| --- | --- |
| Drupal landing page | 50 states and 12 screenshots matched across builds. Each run gave 229 responses across 26 paths, all HTTP 200. All 131 child theme responses matched the build. Scripted and no-script loads made 26 and 19 requests respectively. Both answers remained visible without scripting and inactive controls were hidden. No console or request errors, duplicate IDs or overflow |
| Drupal media page | Eight runs including opt-in, reduced and no-script. The base gave 244 successful responses and 164 matched theme responses. The corrected build gave 252 and 172. Measuring contrast added eight repeat requests for the refraction asset with caching disabled. The same 32 paths loaded. Blue Plate dark reached 7.00 at both widths. CLS zero with scripts. Hero was eager and high priority. Both module entries fetched the preload helper. Only opt-in fetched the shared pointer chunk. Space paused and resumed drift. Reduced motion and no-script hid the toggle |
| Strict Drupal Air and System | 1,280/1,280 each, 50 required schemas, missing `heading__content` rejected, zero Twig deprecations. 171 expectations changed only the colorway name. Both pointer-light deployment checks passed |
| WordPress render | WordPress 6.9 function files, parent 2.0.0, Twig 3.32.1, [the documented filter](../javascript.md) and [PHP harness](../../tests/render/wordpress.php). 1,280/1,280. This uses a partial WordPress runtime |
| PHP differences | [Compare the normalized cases](#inspect-php-differences). In each run 753 direct matches, five expected PHP escapes, 518 differences in inter-tag whitespace and four Icon cases with one leading space. Protected text matched. Zero unexplained differences |
| Installed WordPress and standalone pages | Render Container and Accordion from each upgraded starter with the documented filter or [standalone loader](../../README.md#standalone-twig). Sea Salt light or Tide Pool light beside Project Sky dark. At both widths, keyboard, fragments, reload, pointer and bulk controls passed. Thirteen initial responses with scripting and nine without, all 200. Both answers visible without scripting. No external requests, duplicate IDs or overflow |


A clean repeat at `6b6614eb` used the corrected Composer lock. Audit the lock before installation with `composer audit --no-dev --locked` and audit installed packages again after installation and before serving. All three runs were clean. Only `audio-player.css` and `layout.css` changed among the 401 runtime files. Both pages together gave 481 successful requests and 303 verified theme bodies in the repeat.

## Review after step 130

Repeat [97l’s searches and scaffolds](#terminology-scopes-and-hooks) in a disposable copy, regenerate the indexes and build. Include ignored assets, snapshots, workflows, the story index and saved URLs. The [retained names](#retained-names) still describe platform APIs, accepted file formats, migration examples, negative tests, history and Storybook dependencies. Three scaffolds produced 31 files. The 22 source and 15 generated files matching the terminology check were unchanged between the two revisions. No retired toolbar control resurfaced.

- All 227 snapshot colorway owners had `js-container` and all eight named pairs appeared. Only Container emitted the scope.
- Walk declarations in the two builds’ 49 component stylesheets plus Base and layout. All 216 owner/property pairs resolved in the expected layers per skin. All 205 indexed hooks plus Base focus and five Air hooks had readers. Of 629 custom properties read, 211 were public, 184 tokens, 158 private locals and 64 internally set. The other 12 include the runtime pointer coordinates and vendor `--wfp-element-height`. Stats Group writes its local delay in JavaScript. The new Container use of `--r-sm` raised the Token Reference component link total from 2,939 to 2,940.
- Match the index’s 136 JavaScript class pairs to source and compiled selectors. Of 112 names, 105 had direct bundle matches. The others were three Accordion style/test targets, three Drupal form hooks and the Gallery interaction and snapshot target.

Compare [the 97k roster](air-coverage.md) against the compact index. Base and guides remain. Removing Summary Box leaves 13 navigation, 11 interaction, nine section, ten content and seven media components plus three layouts. The automated checks cover the roster. The following visual samples still need reviewer approval.

| Manual sample | Reproduction and result |
| --- | --- |
| Home, News Post, Hero, Banner Overlay video, Container gradients, Disclosure and Tabs with components | Compare Air in Cast Iron at 320px dark and 1280px light. No clipped copy, duplicate IDs or horizontal overflow. Video played |
| Header and Emergency Announcement | Tab to Search, press Enter then Escape. Focus returned at both widths. Tab to the secondary Emergency CTA, then repeat at 320px with forced colors. A cyan ring enclosed yellow text on black. See the transition issue below |
| Heading, Jump Menu and Section | Exercise heading levels and H4 and Display overrides, including Base last. The separately built styles passed. Switching skins in the unlayered preview remains unreliable |
| Stats Group and Token Reference | Accents visible and reduced motion had no animations. Filtering by `stats-group-duration` found one of 513 entries |
| Footer and editors | Blue Plate dark, Waves, columns, identifier and Rounded. About remained underlined in a 44px link. Open Skin Settings and Colorway Builder at 320px and repeat in the upgraded Drupal preview |
| Teaser on Backgrounds | Apply Serif at 320px with a 180 ms delay on Source Serif 4. Both skins painted two lines, CLS 0. Blocking the font produced readable three-line Georgia. Warm and cold switches from Structure only to Air painted Serif directly. The programmatic skin switch itself moved the grid (0.15103), with no subsequent font shift |

### Status of the 97l proposals

| Proposal | Status and proposed work |
| --- | --- |
| Isolate unlayered previews | **Still open.** In an unlayered Air build open [the previous reproduction](#105-follow-ups) with System, H1 and `headingSize:h4`. Structure only retained 26px/650 instead of 32px/700 and Classic retained the 26px size. Isolate the skin builds or restrict switching. Check Canvas, Docs and both editors |
| Test a deployed Drupal starter | **Changed.** The documented deployment passed two real pages. Automate both and correct the starter’s version-only global library, missing `assets/images/logo.svg`, namespaces and older tool defaults. Reintroducing unlayered Normalize reduced both no-script answers to zero height at both widths |
| Extend painted contrast beyond Examples | **Changed.** CI covers section states, edges, gradients and media. Add transition samples, open overlays, Status, remaining form states, both editors and System coverage alongside the interaction checks |

### Proposed refinements from this pass

1. **Keep Emergency actions legible through focus.** Air’s secondary CTA exchanges foreground and fill colors. Pause the native transitions at 32 of 160 ms. Painted contrast fell to 1.004 at 320px dark and 1.000 at 1280px light. Settled focus reached 5.26 and 6.33. Reduced motion passed. Pre-99 `2b6a5ae5` reproduced the crossing at 116 of 333 ms. Switch the paired colors together without interpolating them. Check both actions and both directions.
2. **Keep Accordion answers clear of the ring.** In the deployed page, compare a direct fragment with keyboard focus at the same scroll position. The ring covered one raster row of the first plain answer line at both widths. Test 4px of padding above the content, which cleared it locally, with rich text and nested panels too.
3. **Check the first real Hero paint.** Listen for the heading’s translate transition before navigation to a fresh Drupal page with Split, Auto, Sea Salt, an eager image and entrance enabled. In six cold contexts per width, Chrome 156 emitted it 4/6 times at 320px and 2/6 at 1280px. Chrome 159 emitted it 2/6 at each width. Reinsertion after fonts played 24/24. Content was always visible. Establish the cause and extend the check beyond reinsertion without delaying LCP.
4. **Finish the Core and CLI handoffs.** [Core #370](https://github.com/emulsify-ds/emulsify-core/pull/370) remained open. Keep the tested pin until the branch includes its change, then repeat installation and the deployed dynamic import checks. Teach the CLI to validate the preserved `storybook` keys. In Core’s manager the exiting panel still intercepted three early taps at 207–210 ms. The menu became hittable after 313–315 ms. Check whether it can accept input earlier.
5. **Review dependencies before release work.** Local npm reported 62 kit findings (8 low, 42 moderate, 12 high), 45 in Drupal Air initially (43 on the fresh install), 24 in WordPress and 52 in standalone including three critical. Triage the installed paths separately. Reaudit the temporary Drupal dependencies before reuse. The runner also warned that the v4 cache and artifact actions target Node 20 and ran them on Node 24. Include the actions in this review. No project dependency changes were made.

## Dependency review after step 140

On 23 December 2026 [#358](https://github.com/emulsify-ds/emulsify-ui-kit/pull/358)
rechecked the kit at `b6f1ef6d` with Node 26.15.1, npm 11.21.3 and Core
`b6b1e1d`. Run `npm ci` and `npm ls --all` first. Audit both trees against
the same registry. Results can change as advisories arrive. The starter
and temporary Drupal audits above remain separate.

| Command | Lock | Low | Moderate | High | Critical | Total |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `npm audit` | Before | 7 | 43 | 16 | 0 | 66 |
| `npm audit` | After | 11 | 22 | 0 | 0 | 33 |
| `npm audit --omit=dev` | Both | 0 | 21 | 0 | 0 | 21 |

Both commands still exit 1. `npm audit --audit-level=high` exits 0 on the
new lock. Runtime dependencies and the repository audit policy are unchanged.

### Development tools

- The visual snapshot CLI stayed at 1.33.2. Its client and SDK utilities use
  `pac-proxy-agent@7.2.0`. The old `get-uri@6.0.5` required basic-ftp 5.
  Pinning get-uri 8.0.2 under that proxy allows basic-ftp 6.2.6. The current
  audit also caught [Axios](https://github.com/advisories/GHSA-6746-99mh-37fc)
  in the Storybook snapshot integration. The override changed its
  Axios pin from 1.20.0 to 1.23.0. Step 165 removed both overrides with
  the snapshot packages. After `npm run storybook-build`, the dry run
  found the same 217 snapshots before and after. No local upload token was set.
- The npm publisher brought a second npm with tar and promzard. The kit
  publishes on GitHub. Its explicit `@semantic-release/exec` prepare step
  runs the installed npm's version lifecycle. semantic-release 26 still
  installs its unused default npm publisher. That plugin's npm 12 still
  bundles tar 7.5.22. A scoped alias resolves the CLI's
  `@semantic-release/npm@14` dependency to exec. Keep the explicit plugin
  list and check the alias on CLI upgrades. Remove it when the default
  plugin is optional or its dependency tree passes this review.
  `npm run test:release` checked both a version bump and a retry.
  In a scratch clone with a local remote, `npx semantic-release --dry-run --no-ci`
  calculated 2.0.0 from 1.11.0 and generated notes without changing refs.
- The [test workflow](../../.github/workflows/tests.yml) runs cache 6,
  upload-artifact 7 and download-artifact 8 on Node 24. Keep named ZIPs,
  separate directories for the two CLI packages and digest checks on download.

### Remaining dependency paths

npm counts affected packages, including their dependants. These paths cover
all 33 remaining findings. Each row starts at the kit or at a package in an
earlier row. Braces mark alternative dependencies.

| Path to the affected package | Severity |
| --- | --- |
| `@emulsify/core → twig → minimatch` | Moderate |
| `@emulsify/core → {@forumone/twig-drupal-filters, @vituum/vite-plugin-twig} → twig → minimatch` | Moderate |
| `@emulsify/core → jest → @jest/core → @jest/transform → babel-plugin-istanbul → test-exclude → minimatch` | Moderate |
| `jest → jest-cli → @jest/core` | Moderate |
| `@jest/core → {@jest/reporters, jest-runner, jest-runtime, jest-snapshot} → @jest/transform` | Moderate |
| `@jest/core → jest-config → babel-jest → @jest/transform` | Moderate |
| `jest-config → jest-circus → jest-runtime → @jest/globals → @jest/expect → jest-snapshot` | Moderate |
| `@jest/core → jest-resolve-dependencies → jest-snapshot` | Moderate |
| `snapshot/cli → snapshot/cli-command → snapshot/core` | Low |
| `snapshot/cli → snapshot/cli-{app, build, config, doctor, exec, snapshot, upload} → snapshot/cli-command` | Low |
| `snapshot/storybook → snapshot/cli-command → snapshot/core` | Low |
| `snapshot/core → fast-xml-parser` | Moderate for the parser |

- **Core, 21 moderate.** Twig 2.0.0 and 3.0.0 and Jest's coverage tools reach
  `minimatch@10.2.6` ([glob expansion](https://github.com/advisories/GHSA-g3hv-75wg-m249)
  and [escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4)). Core
  installs these even with `--omit=dev`. The kit uses project templates and
  coverage globs at build and test time. These tools stay out of the deployed
  assets. npm offers no compatible fix on this Core pin. Recheck with C6.
- **Visual snapshots, 11 low and one moderate.** `fast-xml-parser@4.5.7` has two CPU
  consumption advisories for [stop nodes](https://github.com/advisories/GHSA-474x-hrwr-fgx4)
  and [attribute validation](https://github.com/advisories/GHSA-7cfw-w2rf-f3jc).
  The snapshot CLI processed only the project's own Storybook build
  in CI. A patched 5.x parser was outside its 4.x range. Step 165 removed
  these dependencies, shown as `snapshot/` in the table.

# 105 integration recheck

On 20 December 2026, [PR #336](https://github.com/emulsify-ds/emulsify-ui-kit/pull/336) rechecked steps 99–119 on [release-2.x at a587ed65](https://github.com/emulsify-ds/emulsify-ui-kit/commit/a587ed65d72be8584753cf28bdaf6e0ae256108e). The Drupal page works from built files. The 1.x migration needs a clean install and a deliberate port of local edits. The step-97 upgrade preserves edits in place. See the [remaining decisions](#105-follow-ups) before resuming release work. R1–R6 remain postponed.

## Reproduce step 105

Use a clean checkout of `a587ed65d72be8584753cf28bdaf6e0ae256108e` for the baselines. The deployed replay at `4ff20109` includes the guide corrections and the Air fix. Use this PR’s head for the final accessibility checks. Run `nvm use`, `npm ci` and set `PUPPETEER_EXECUTABLE_PATH` to Chrome. The local runs used macOS arm64, Node 26.15.0, npm 11.21.3, Chrome 159.0.8154.110 and Chrome for Testing 156.0.8078.47 for installed pages. PHP was 8.4.28 and Composer 2.11.4.

| Dependency | Revision |
| --- | --- |
| Emulsify Core | HTTPS lock on `codex/release-5.0.0` at `e91c966bedae12f41fe34f804c2a787d3b9c8960`, Storybook and Docs 11.0.5 |
| Current CLI | `ec9540fa210fafda5bd4bf745a37dcf5537883d9` on `feat/skins-and-themes` |
| Step 97 | Kit `04ed77140ca61a81c2f2fceebd581624ce1aed21` with CLI `5fb8dca138763d58bf2dc362d11edc6af5f5245c` |
| Legacy | Kit 1.11.0 at `76185e3bd867fa8451c78bbcc54bfe3268a95883` with npm `@emulsify/cli@2.5.1` |
| Starter heads at init | Drupal `a98b9e535fa57c829733de5cd4d83918bd409c84`, WordPress `dd5ab64d8b38b474bceaa130b1badce61ee3d21b`, standalone `3ed870f3b1a667f635fbf9ac92812da85bc60eab` |

For each CLI revision, repeat the [local pack procedure](../../AGENTS.md#setup-and-commands) with that SHA in a separate scratch directory. Install the npm version into a third prefix with `npm install --prefix "$legacy" @emulsify/cli@2.5.1`. Use the chosen prefix’s `node_modules/.bin` first on PATH. All three report 2.5.1. Give each starter its own HOME and cache. No global install is needed.

## Local checks on the candidate

Capture before making corrections, then repeat the build and replace `--capture` with `--compare` against the same files. Keep builds that overwrite `.out` in independent checkouts or run them sequentially.

```sh
mkdir -p ~/parity
npm run storybook-build
npm run test:parity -- --capture ~/parity/105-air.json.gz
npm run test:parity -- --skin classic --capture ~/parity/105-classic.json.gz
npm run test:parity -- --skin none --capture ~/parity/105-structure.json.gz
npm run test:storybook-inventory -- --capture ~/parity/105-inventory.json.gz
```

| Command | What ran locally | Result |
| --- | --- | --- |
| `npm run validate` | Lint, skin, contract, release, Sass, token and unit checks | Passed. 445 contract, 12 release, 60 Sass, 344 token contrast and 4,031 Jest checks across 97 suites. Three lint warnings, zero errors |
| `npm run tokens:build` and `npm run components:index` | Run both twice and inspect `git status --porcelain` after each pair | No changes to tokens, indexes or manifest |
| `npm run build` and `node scripts/verify-sdc.mjs` | Check sibling templates, partials, styles, scripts and assets | 50 single-directory components. Summary Box retired in 110 |
| Output layout in the same check | Inspect `components/` and `dist/` for source paths, MDX, copies and misplaced Storybook files | Only assets, base, layout and storybook under dist. No dist/components, src segments or MDX |
| `node tests/cli/verify-structure.mjs` | Normal build | 49 component stylesheets plus Base and layout |
| `npm run storybook-build` | Static build before and after | Passed both times |
| `npm run test:storybook-colorways` | Canvas, Docs, first frame, stale URLs, reload, skin switches and locks on all seven full pages | Passed |
| `npm run test:colorway-builder` and `npm run test:skin-settings` | Draft, preview, import, download, reload and editor isolation | Both passed |
| `npm run test:motion` | Offcanvas, disclosures, navigation, forms, Slider and feedback in three skins, full and reduced motion | Passed |
| `npm run test:deep-links` | Copied tab and item links, both nesting orders, descendants, reload, Back and Forward | Passed |
| Hero checks in `npm run test:layout` | Hero variants, Home and Locations at 320, 390, 640 (200% equivalent), 800 and 1280 CSS px | Eager, high-priority responsive images with srcset and 100vw sizes. Video poster, mute, loop, minimum heights and copy bounds passed |
| `npm run test:parity` | Air, Classic and Structure only | 290 cases each. All matched before the fix. Afterward Classic and Structure still matched. Air reported 24 gradient changes [explained below](#air-gradient-correction) |
| `npm run test:storybook-inventory` | 90 stories, 69 Docs pages and 228 sidebar items, including toolbar, panels and Controls | Exact match |
| Core manager check | [Run C5 against the kit](#manager-and-installed-previews) | Mobile timing issue. All assertions pass after waiting for the panel to close |
| Snapshot dry run with the token unset | Record each `Snapshot found` line. [Full list in #336](https://github.com/emulsify-ds/emulsify-ui-kit/pull/336) | 216 distinct names. 11 Base, 154 Components, 34 Examples, 12 Guides and 5 Layout |
| `npm run tokens:check -- --theme tests/fixtures/palettes/<palette>.css` then `npm run test:palette-reach -- --palette <palette>` | Repeat for custom and alternate across the installed colorways and both variations | Each palette passed 344 token checks and 896 previews with 50 replacements |
| [Cascade compatibility](../../.github/actions/unlayered/action.yml) | Set `$layers: false` in a disposable copy of `src/base/_config.scss`. For each of air, classic and none run `EMULSIFY_SKIN=<skin> npm run build`, scan CSS and run `node tests/cli/verify-structure.mjs --unlayered` | 17 dist and 49 component stylesheets per skin. No layer directives. Air’s unlayered Storybook build also passed the scan on three preview stylesheets |
| `node tests/cli/verify-heading.mjs` | Layered and unlayered Air with Base last | H1, H4 and Display measured 48, 26 and 64px with zero margins. Jump Menu and Section retained 12px gaps |

### Accessibility and layout

Run `npm run a11y` and `npm run test:layout` for each row. Append `--` and the listed options for non-default rows. Add `--report <file>` to the layout arguments for per-case measurements. The limit is 0.1 for each viewport.

| Options for both commands | Accessibility passes | Layout passes | Peak CLS at 320 / 1280px |
| --- | --- | --- | --- |
| Default Air | 67 + 677 | 317 | 0.0328 / 0.0103 |
| `--skin classic` | 71 + 663 | 317 | 0.0356 / 0.0078 |
| `--skin none` | 71 + 663 | 317 | 0.0118 / 0.0041 |
| `--colorway system` | 67 + 485 | 317 | 0.0328 / 0.0103 |
| `--palette custom --colorway blue-plate --variation dark` | 67 + 677 | 317 | 0.0328 / 0.0103 |
| `--palette alternate --colorway pilot-light --variation light` | 67 + 677 | 317 | 0.0328 / 0.0103 |
| `--settings serif` | 744 | 317 | 0.0289 / 0.0112 |
| `--settings rounded` | 744 | 317 | 0.0318 / 0.0099 |

The accessibility column separates initial scans and variants when the script reports them separately. Settings runs count both together. Across the eight configurations, all 5,740 accessibility scans and 2,536 layout cases passed after the corrections. Peak CLS was 0.0356.

With Serif, axe reported `bgOverlap` on the photo credit in the Locations Page split Hero. It could not determine the background. All 12 focused checks measured 10.90:1 against the 4.5:1 minimum. [The variant audit](../../scripts/a11y-variants.mjs) at `88fd1d5a` now requires a complete pixel measurement of `.container--hero .image__credit` on that page in styled skins. Changing just the credit’s ink to `#79c2e3` in a temporary preview failed at 1.28:1. Repeating the Locations case in all eight configurations and the full Serif audit passed. No finding is waived.

One local custom-palette run recorded a canceled Slider caption request for `flower.en.vtt` at 320px. The full 317-case rerun passed. In ten additional cold sessions the caption returned HTTP 200 and the browser showed the expected bee cue. CI passed the same configuration. The request checks remain unchanged.

### Air gradient correction

Before the fix, `npm run a11y -- --colorway system` failed on the Option 1 paragraph in **Layout → Container → Gradients**. Both toolbar variations measured 4.27:1 against the 4.5:1 requirement. The section selects dark in both cases. The bright System highlight overlapped the signal glow. The CI pixel meter alone did not flag this sample. Keep the dedicated System audit in the rerun matrix.

[The Air fix](https://github.com/emulsify-ds/emulsify-ui-kit/commit/4ff20109592a916949c07b219a3f41718c0914df) mixes the highlight and deep highlight evenly at the end of Option 1, down from 80% highlight. It also darkens that stop on named palettes. No role, threshold, exemption or other gradient changed. To reproduce, open the comparison story with `colorway:system`, wait for fonts, then use [measureRenderedContrast](../../scripts/a11y-rendered-contrast.mjs) on `[data-component-gradient="option-1"]` with the target centered. At 320, 960, 1280 and 1440px the paragraph measured 6.56, 6.87, 6.39 and 6.54 respectively, identical in both variations.

The final Air compare exited 1 with 24 differences and no allowances. The comparison report contains four `background-image` changes each in **Layout → Container → Gradients**, **Kitchen Sink on Backgrounds** and **Teaser → On Backgrounds**, plus 12 on **Home** (Hero, its media pseudo-element and Collaboration). For all 24, the prefix through the 58% stop matched byte for byte. The last color matched the new 50% mix in each RGB channel. Compared each surface side by side at 320 and 1280px, including System and Cast Iron in the comparison story.

### Painted contrast

Repeat [CI’s rendered-contrast job](../../.github/workflows/tests.yml) once per row with `npm run test:rendered-contrast -- --skin <skin> --palette <palette> --settings <settings> --examples --report <file>`. Keep the [component cases](../../scripts/storybook-cases.mjs) that moved out of Examples in 108.

| Skin | Palette | Settings | Previews | Text runs | Failures | Exemptions |
| --- | --- | --- | --- | --- | --- | --- |
| air | default | none | 843 | 6513 | 0 | 0 |
| air | custom | none | 676 | 5328 | 0 | 0 |
| air | alternate | none | 676 | 5328 | 0 | 0 |
| air | default | serif | 843 | 6513 | 0 | 0 |
| air | default | rounded | 843 | 6513 | 0 | 0 |
| classic | default | none | 843 | 6523 | 0 | 0 |
| classic | custom | none | 676 | 5336 | 0 | 0 |
| classic | alternate | none | 676 | 5336 | 0 | 0 |

Across the eight runs, 6,076 previews and 47,390 text runs passed with zero exemptions.

The [matrix](../../scripts/palette-matrix.mjs) exercises Options 1–3 on Container, Banner, Hero, Page Title, Callout, Stats Group, Pull Quote and Text with Media. Check Banner Overlay with Waves over Amazon River, Aurora and a missing image. Hero adds both photos with no texture, Waves, Blueprint, Dot Grid and Contour, with and without gradients. System is included with the default palette. The custom and alternate palettes exercise the four named colorways.

## GitHub Actions on the recheck

The [first Tests run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50630552487) passed all 32 jobs on `bbbbe765`. It skipped visual snapshots and missed the System-only contrast regression found locally. The table records [the run on the corrected candidate](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50633046955) at `4ff20109`. [Create tokens](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50633046870) passed. The Classic job retried two execution errors in fresh pages. Both passed. Rerun the named jobs in [Tests](../../.github/workflows/tests.yml). Each row below passed.

| Job | Coverage and evidence |
| --- | --- |
| `visual-regression` | Validation, build, kit SDC and output checks. The dry run found 216 snapshots with the token unavailable |
| `a11y` × 3 | Air, Classic and Structure only, including open states, scope, manager and Docs |
| `layout` × 3 | 317 checks per skin, including Hero. The default job also exercised colorways, editors, motion and links |
| `palette` × 2 | Both token overlays, accessibility, layout and 896 palette-reach cases each |
| `rendered contrast` × 8 | Same skin, palette and settings matrix as the local runs |
| `cascade-compatibility` | Unlayered application builds, Storybook and heading checks |
| `cli-build` × 2 | Both pinned archives packed from source |
| `cli-verification` · Drupal Air, all | 778 hashes, 68 Air modules and no Classic folders. Switching to Classic gave 136 modules. Returning to Air and removing Classic left 68. Reinstall preserved project edits, a custom mapping and the lock, and restored CTA Twig and Sea Salt |
| Drupal Classic, all | 789 hashes, 68 modules, no Air filter references |
| Drupal Air, Cast Iron | 775 hashes, 68 modules |
| Drupal Air, Sea Salt and Pilot Light | 776 hashes, 68 modules. Subset excludes the kit default |
| Drupal Structure only, System | 686 hashes, zero skin modules or filter references |
| WordPress Air, all | 778 hashes, 68 modules |
| Standalone Air, all | 768 hashes, 68 modules |
| Standalone essentials | 486 hashes, 58 Twig references, 36 Air modules. Both editor previews and clipboard checks passed across skins |
| `upgrade` · Drupal from step 97 | 778 lock entries, 68 modules moved, three edits kept, two files restored and 112 deletions. No replacements, restorations or deletions on repeat |
| `drupal-render` × 2 and `wordpress-render` | 1,275 cases each. Both strict Drupal variants and WordPress assets passed |

## Install and upgrade rehearsals

The local upgrades from 1.11.0 and step 97 targeted `a587ed65`. CI repeated the step-97 Drupal upgrade at `4ff20109`. The local deployment also ran again at that revision.

Use a local clone named `emulsify-ui-kit`. Point `GITHUB_WORKSPACE` at it, `emulsify-ci-step97` at the step-97 SHA and `emulsify-ci-system` at the candidate, as in [the upgrade job](../../.github/actions/upgrade/action.yml). Verify hashes **before** rebuilding generated tokens.

| Local check | Reproduction | Result |
| --- | --- | --- |
| Fresh Drupal | Use current CLI with `--all` and repeat with `--skin none --colorways none`. Set `STARTER_PLATFORM=drupal`, `STARTER_SKIN` and `STARTER_COLORWAYS` to match each run (air and all, then none and none). Run [verify-install](../../tests/cli/verify-install.mjs) and [verify-skin-modules](../../tests/cli/verify-skin-modules.mjs) with the latter taking `"$STARTER_SKIN"` | Air had 778 hashes and 68 Air modules, including 13 nested modules, without Classic. Structure only had 686 hashes and no skin modules. Both resolved 130 Twig references |
| Drupal from step 97 | Start with the step-97 CLI and replay [upgrade.mjs](../../tests/cli/upgrade.mjs) using the current CLI | 764 → 778 managed files |
| WordPress from step 97 | Repeat with `STARTER_PLATFORM=wordpress` | 764 → 778 |
| Standalone from step 97 | Repeat with `STARTER_PLATFORM=none` | 754 → 768. Ten differing starter SVGs stayed unmanaged |
| Rebuild each upgrade | Install locked Core as in `cli-verification`, then run token generation and checks, build, static Storybook and [verify-refraction](../../tests/cli/verify-refraction.mjs) | Each passed 430 contrast checks across five colorways. Each build had 41 filter references in 51 stylesheets with the edited CTA skin |
| Custom mapping | In standalone run `npm run colorway:new -- tide-pool --from pilot-light` and repeat token checks | Six names, 516 checks passed |

All three upgrades had 50 matching schema and template paths, 49 component stylesheets, 22 component scripts and ten preview styles in `dist/storybook`. No preview-only files leaked into the application output.

All three upgrades moved 68 modules next to their slots. The edited CTA template and module and the palette survived. The CLI restored the missing Base fonts module and Status schema, removed Summary Box and moved the untracked Project Sky mapping without claiming it. Detach and reinstall again after token generation. All three file sets and both locks stayed byte-identical. `npx --no-install emulsify-audit --storybook-11 --json` reported no errors. Drupal had no findings. WordPress and standalone each warned about two guarded calls to Drupal in the editor stories.

### Drupal from 1.11.0

1. Repeat [the historical setup](#1110-drupal-rehearsal) with the legacy CLI and the candidate above. The tag still lacks `assets/icons/twitter.svg`. After reproducing `ENOENT`, supply only that untracked file from `8ddfa9e0932db61e5a527560793a7c09e82792ba` in the private checkout cache and retry. Leave the tag unchanged.
2. Add `data-project-faq="legacy-review"` to Accordion. On a separate copy, direct detach and reinstall with `--skip-npm` retained 95 stale paths including Container and locked only 683 of 778 files. The old install has no hashes to distinguish local edits.
3. On the original, follow the [migration guide](../migration-2.0.md#upgrade-an-existing-1x-drupal-project). Move old kit files aside, reinstall with the current CLI and port the attribute through `accordion__inner_attributes`. Check the Storybook, token and namespace setup before rebuilding. All 778 installed hashes matched before the edit. The Storybook readiness audit went from six namespace warnings to zero.
4. Run token generation, checks, the Drupal and Storybook builds, then verify the installed Accordion in Canvas and Docs. All 344 token checks, 50 SDCs, 49 component stylesheets and 42 filter references in 51 stylesheets passed. Pointer, Enter, Space, reload and copied links worked in the starter.
5. Repeat the install after building. The edited template and the generated Air-only token JSON were kept. The latter matched an independent regeneration. The CLI skipped 776 files. All 2,141 project files including both locks matched byte for byte, excluding Git and node_modules.

npm 11 saved the correct Core commit over SSH in the starter lock even after an HTTPS install. Check the fetch URL after the final npm operation. Restoring the kit’s HTTPS resolution for the same repository and SHA in the scratch project and running `npm ci --allow-git=root` preserved the project lock.

## Deployed Drupal and platform renders

Start from [the Drupal fixture procedure](../../tests/render/setup-drupal.sh) in a disposable directory. Run `composer audit --no-dev` immediately after package installation, before serving it. The original 97l site was unavailable. The fresh site reported one high advisory on Guzzle 7.19.0 (`PKSA-m2sm-vwsc-j9wy`). In the fixture only, `composer update guzzlehttp/guzzle --no-dev --with-dependencies` moved Guzzle alone to 7.19.1. The repeat audit was clean. The local deployment and both local strict sites used 7.19.1. The two Drupal jobs in the linked CI run used 7.19.0 and did not audit Composer dependencies.

Use Drupal 11.4.15 minimal with SQLite, Emulsify 7.3.1, Emulsify Tools 2.2.2, Components 3.2.0 and Drush 13.8.1. Follow [Deploy the Drupal build](../migration-2.0.md#deploy-the-drupal-build) with aggregation off. The two library overrides matter for the no-script view. All 397 files in the three deployed trees matched the build byte for byte, with 213 under components, 99 under dist and 85 under assets. The theme had nine other integration files. No source directory, Storybook bundle, symlinks or SDC copy loop were needed.

Create a published landing node with a two-answer Accordion in Blue Plate dark with Waves. Include bulk actions and a link to `#accordion-library-hours--returns`. Clear caches. Test at 320×640 and 1280×800 in fresh contexts.

| Browser case | Result at both widths |
| --- | --- |
| Load `/node/1?visit=library`, activate the link with Enter, then Tab and Space | The second answer opened in view. Focus showed a 2px ring. Closing cleared the fragment and preserved path and query. Shift+Tab, Enter, pointer and bulk controls worked |
| Load the copied item URL directly | Correct item open on entry |
| Disable scripting and reload | Both headings and answers visible, controls hidden |
| Inspect the first six network logs | All 156 responses were HTTP 200, including logo, scripts, fonts, Waves and refraction. No console errors, duplicate IDs or overflow |
| Install `4ff20109` in a fresh Air starter on the same SQLite site and repeat, adding direct entry to `#accordion-library-hours--opening-time` at both widths | All 210 responses were HTTP 200. The page served the corrected layout CSS in every case. The original 40 states and ten screenshots matched exactly |

Run the workflow’s `drupal-render` and `wordpress-render` commands locally too. Drupal used the built namespaces without src. Set `EMULSIFY_SYSTEM_COLORWAYS` to the Structure-only starter’s `dist/base/_colorways.twig` for its export. Both Drupal runs discovered 50 SDCs, rejected a missing required Heading input and reported no Twig deprecations. The 171 changed expectations differed only by named versus System scopes.

Each of the two Drupal runs and WordPress passed 1,275 cases. Inspect [the render comparisons](../../tests/markup/render-results.js) as well as the exit status. Each had 748 direct matches, 518 inter-tag whitespace differences, four Icon cases with a single leading space before the SVG and five expected PHP escaping cases (Disclosure, Embed, Media Box, Process List and Slider). No unexplained markup differences remained.

For the installed WordPress page, use [the documented filter](../javascript.md) with [the PHP harness](../../tests/render/wordpress.php), parent 2.0.0 at `614890b5` and WordPress 6.9 functions at `ec24ee60`. This exercises the scanner and hooks without bootstrapping a full site. Repeat on standalone with Twig 3.28.0 and all 50 installed IDs. Load built styles, the behavior shim and deferred Container, CTA and Accordion scripts. Sea Salt light (Tide Pool in standalone) and Project Sky dark stayed independent. Both pages passed at both widths with 13 initial requests with scripting and nine without. Focus, Enter, Space, pointer, bulk controls, direct links and both no-script answers worked.

## Manager and installed previews

Run [Core’s manager check](https://github.com/emulsify-ds/emulsify-core/blob/e91c966bedae12f41fe34f804c2a787d3b9c8960/scripts/test-storybook-manager.js) in a temporary Core checkout serving the kit’s `.out`. Substitute `components-banner--banner` and the search term `Banner` for Core’s sample card. At 390×844 the immediate menu click after closing Controls timed out waiting for the selected row. The drawer stayed closed. Container reproduced it. Event tracing showed the outgoing panel intercepting the click 217ms into its 300ms exit. Before clicking, wait until the button contains `document.elementFromPoint()` at its center. This diagnostic passed all 35 CSS rules, hover, selection, focus, target sizes and axe at 1280×800 and 390×844 with the original assertions. The shipped check remains unchanged.

Enable the [installed preview](../../README.md#preview-colorways-in-storybook) and matching Docs addon in the upgraded Drupal starters. The guide now includes the kit’s guarded main decorator. Compare the two static builds of the 1.11.0 upgrade with and without that decorator, each with 83 stories and 52 Docs pages. On isolated Accordion it cleared axe’s missing-main and region findings. Header, Footer, Jump Menu and Back to Top still have one main in Canvas. Docs gained no wrapper. The 320px and 1280px screenshots matched before and after. The isolated H2 story still gets axe’s page-level H1 recommendation.

In the step-97 Drupal upgrade with the original preview, static and dev Storybook each showed 84 stories and 52 Docs pages. Try the Project Sky dark Accordion, change to Sea Salt dark, switch to Structure only and back to Air, then change CTA Docs to light. Keyboard, pointer, focus and scope checks passed. Apply Rounded and edit a palette value in the two editors at 320px. Both persisted on reload and CTA Docs, without duplicate IDs or overflow.

## Coverage and visual review

Repeat the [97l searches and scaffolds](#terminology-scopes-and-hooks) in a disposable checkout, including generated assets and the static build. Review URLs separately from snapshot names. The three scaffolds produced 31 files. The 159 entries had no stale toolbar choice. Retained terms serve migration, import, historical tests, external formats, platform themes or filter IDs as in [the earlier exceptions](#retained-names). Eleven historical Examples names preserve snapshot comparisons for states now exercised elsewhere. The sidebar lists only the seven full pages.

All 223 snapshot owners of `data-component-colorway` had `js-container`. All eight named pairs occurred. Only [Container](../../src/layout/container/container.twig) writes the attribute. Walk declarations with PostCSS in each skin’s 49 component stylesheets, Base and layout. Include nested `var()` fallbacks and check owners against [the index](../../src/components/components.json) and the layer names.

| Trace | Result |
| --- | --- |
| Hook ownership | 216 owner and property pairs checked per build. All expected layers matched. The two builds read 205 distinct component and layout hooks, Base focus and four Air glass hooks |
| CSS readers | 602 distinct names. 166 tokens, 210 public hooks, 152 private locals, 64 internal assignments, nine runtime values and one vendor read (`--wfp-element-height`) |
| JavaScript classes | 108 distinct hooks, 132 owner pairs. 100 direct compiled matches. Four Accordion CSS and test targets, three Drupal Form API hooks and the Gallery interaction and snapshot target account for the rest |

Compare the [97k roster](air-coverage.md) with the compact index. The only retired component is Summary Box. That leaves Base, 13 navigation, 11 interaction, nine section, ten content and seven media entries, plus three layouts. The automated runs cover the current index. These were the separate visual and interaction samples.

| Story or composition | Repeat and observe |
| --- | --- |
| Hero, Home, News Post, Banner Overlay, Container gradients, Disclosure and Tabs with components | Compare Air at 320px dark and 1280px light. No clipped text, overflow or duplicate IDs. Banner video played |
| Emergency Announcement and Header Search | Tab to the secondary action, including forced colors at 320px. Search opened with Enter and Escape returned focus |
| Stats Group and Token Reference | Inspect accents and reduced motion. No active animation. Filtering for `stats-group-duration` found one match among 494 |
| Footer | Waves, columns, identifier, Rounded and Blue Plate dark. About kept its underline and 44px height. Contrast measured 4.54 and 4.60. Restoring the old 55% tint measured 4.37 and 4.48 |
| Teaser on Backgrounds | Apply Serif at 320px and delay the font by 180ms. Air and Classic painted two lines with zero CLS. Blocking the download reported the request and left readable Georgia. Warm, cold and delayed returns from Structure only to Air went straight to Serif |
| Form Input → Select | Enable searchable contact options in System light. Collections archivist measured 15.73 across 104 desktop samples and 11.39–11.51 at 320px. Synthetic gray reproduced 12.58. Bad ink and background controls still failed at 2.49 and 3.12 |

Snapshot discovery found the same 216 names locally and in CI on the corrected build. CI used discovery only because the upload token was unavailable. There is no uploaded build or list of unreviewed changes. Visual approval and a live screen-reader check of announcements remain with the reviewer.

## 105 follow-ups

| 97l proposal | Status and next scope |
| --- | --- |
| Isolate unlayered Storybook | **Still open.** Build Air with `$layers: false` and open `/iframe.html?id=components-typography-heading--heading&viewMode=story&globals=skin:none;colorway:system;colorwayVariation:light&args=heading__level:1;headingSize:h4`. Structure only still shows 26px, weight 650 and `#101618`. Layered shows 32px, 700 and CanvasText. Classic also keeps the 26px size. Test separate skin bundles or restrict switching to available builds in Canvas, Docs and editors |
| Test a deployed Drupal starter | **Changed.** The documented deployment is verified. Automate the page check and fix the starter defaults. The generated global library still has only a version, the configured `assets/images/logo.svg` is missing and the built namespaces need configuring. The kit ships `assets/images/logo-text.svg`. Keep starter release work postponed |
| Expand painted contrast | **Changed.** CI now covers section Controls, gradients and layered media. Include the System accessibility run in CI. Extend the pixel meter to the remaining form states, open overlays, Status and editor controls. Keep interaction audits alongside it |

### Additional proposals

- **Core manager.** Wait for the menu button to receive pointer events in the fixture and check whether the closing panel should release it earlier. Keep the mobile state assertions.
- **CLI schema.** Recognize and validate the `storybook` keys on structure roots. The pinned CLI warned about both lists but preserved their values on install and upgrade.
- **Dependency review.** Review the kit and starter trees separately. Local npm installation reported 62 findings in the kit (8 low, 42 moderate, 12 high). The upgraded starters reported 45 in Drupal, 24 in WordPress and 52 in standalone, including three critical in standalone. Verify the installed paths and compatible updates before release. Reaudit disposable PHP fixtures before serving them.

# 97l integration checks

[PR #313](https://github.com/emulsify-ds/emulsify-ui-kit/pull/313) checks the [97a–97k candidate](https://github.com/emulsify-ds/emulsify-ui-kit/commit/c0243e9e9d5f338fea382ebb176108e79dceb06d) from `release-2.x` on 15 December 2026. The base is `c0243e9e9d5f338fea382ebb176108e79dceb06d`, newer than the planning reference `2f2c8a4`. It includes [97h](https://github.com/emulsify-ds/emulsify-ui-kit/pull/312). The [integration prompt](refinement-prompts.md#97l-integration) is expanded here with Classic CI, a pinned Drupal upgrade in CI and a manual 1.x rehearsal.

**Hold release work.** The 97l results below predate [the step 99 upgrade](#99-core-5-and-storybook-11). [Step 105](refinement-prompts.md#105-integration-recheck) reruns these checks on the new candidate. Review [the unlayered preview and the Drupal starter](#proposed-follow-ups) before resuming release work. R1–R6 remain postponed. Visual approval is outstanding.

## Reproduce the candidate

Use the same machine and browser for both sides of a parity comparison. For R1, R2 and R6 record the new base SHA, pins, capture paths and workflow run. Start from a clean checkout and keep the reference files outside it. Use the [Tests workflow](../../.github/workflows/tests.yml) for exact starter names, checkout aliases, flags and PHP setup. Local browser runs used separate archives of the recorded Git revisions so a running Vite watcher could not replace build output.

| Dependency | Tested revision |
| --- | --- |
| Local tools | Node 24.24.0, npm 11.21.3, Chrome for Testing 156.0.8078.47, PHP 8.4.28 and Composer |
| Storybook | 10.6.10, Docs addon 10.6.5 |
| Core | 4.6.0 on `feat/skins` at `8bb84123feabc2c049d529100e1d4223c4c4aa4b` from the HTTPS lock |
| Candidate CLI | `b33bc5563cc3cccc7b5dc44170862821aa5708fc` on `feat/skins-and-themes` |
| Step 97 | Kit `04ed77140ca61a81c2f2fceebd581624ce1aed21` with CLI `5fb8dca138763d58bf2dc362d11edc6af5f5245c` |
| Legacy pair | Kit `1.11.0` with npm `@emulsify/cli@2.5.1` |
| PHP fixtures | Drupal 11.4.14, Emulsify WordPress 2.0.0 (`614890b5`), WordPress 6.9 functions (`ec24ee60`) |

Build each Git CLI in its own scratch directory following [the pin instructions](../../AGENTS.md#setup-and-commands). Clone over HTTPS, check out the full SHA, run `npm ci`, `npm run build` and `npm pack`, then install the tarball with `npm install --prefix`. Install the npm release in a third prefix. Use each prefix’s `node_modules/.bin/emulsify` explicitly or prepend just that directory to PATH. All three report 2.5.1. Distinguish the Git builds by SHA. The global CLI and `minimumCliVersion` stay unchanged.

## Local matrix

Run `nvm use` and `npm ci` before building. Create `~/parity` for the archives. The commands below run from the kit root unless a starter is specified. Run the capture rows on the unmodified candidate before applying fixes. Rebuild before comparing. No parity allowlist was used.

| Command | Scope | Local result |
| --- | --- | --- |
| `npm run storybook-build` | Drupal assets and static Storybook, before and after fixes | Passed |
| Snapshot dry run | Discover visual snapshots with the token unset | 276 snapshots found. No upload |
| `npm run test:parity -- --capture ~/parity/97l-air.json.gz` | Air | 376 cases |
| `npm run test:parity -- --skin classic --capture ~/parity/97l-classic.json.gz` | Classic | 376 cases |
| `npm run test:parity -- --skin none --capture ~/parity/97l-structure.json.gz` | Structure only | 376 cases |
| `npm run tokens:build` | Run before indexing, twice | Clean both times |
| `npm run components:index` | Regenerate full and compact indexes twice, check `git status --porcelain` after each pair | Clean both times |
| `npm run validate` | Lint, skins, contracts, release, Sass, tokens and Jest | Passed. 424 contract, 12 release, 58 Sass, 344 contrast and 3,868 Jest checks. Four existing lint warnings |
| `npm run test:storybook-colorways` | Canvas, Docs, first paint, URLs and switches | Passed |
| `npm run test:colorway-builder` | Edits, scopes, preview, transfer and downloads | Passed |
| `npm run test:skin-settings` | Drafts, applied settings, reloads and both editors | Passed |
| `npm run a11y` | Story and state audits | 80 + 504 passed |
| `npm run a11y -- --skin classic` | Story and state audits | 84 + 490 passed |
| `npm run a11y -- --skin none` | Story and state audits | 84 + 490 passed |
| `npm run a11y -- --colorway system` | Story and state audits | 80 + 408 passed |
| `npm run a11y -- --palette custom --colorway blue-plate --variation dark` | Story and state audits | 80 + 504 passed |
| `npm run a11y -- --palette alternate --colorway pilot-light --variation light` | Story and state audits | 80 + 504 passed |
| `npm run a11y -- --settings serif` | Story and state audits | 584 passed |
| `npm run a11y -- --settings rounded` | Story and state audits | 584 passed |
| `npm run test:layout` | Peak CLS at 320 / 1280px | 192 passed. 0.0316 / 0.0103 |
| `npm run test:layout -- --skin classic` | Peak CLS at 320 / 1280px | 192 passed. 0.0224 / 0.0078 |
| `npm run test:layout -- --skin none` | Peak CLS at 320 / 1280px | 192 passed. 0.0118 / 0.0041 |
| `npm run test:layout -- --colorway system` | Peak CLS at 320 / 1280px | 192 passed. 0.0316 / 0.0103 |
| `npm run test:layout -- --palette custom --colorway blue-plate --variation dark` | Peak CLS at 320 / 1280px | 192 passed. 0.0316 / 0.0103 |
| `npm run test:layout -- --palette alternate --colorway pilot-light --variation light` | Peak CLS at 320 / 1280px | 192 passed. 0.0328 / 0.0103 |
| `npm run test:layout -- --settings serif` | Peak CLS at 320 / 1280px | 192 passed. 0.0289 / 0.0012 |
| `npm run test:layout -- --settings rounded` | Peak CLS at 320 / 1280px | 192 passed. 0.0318 / 0.0011 |
| `npm run test:rendered-contrast -- --skin air --palette default --settings none --stories '^examples-'` | Painted Examples | 270 passed |
| `npm run test:rendered-contrast -- --skin air --palette custom --settings none --stories '^examples-'` | Painted Examples | 216 passed |
| `npm run test:rendered-contrast -- --skin air --palette alternate --settings none --stories '^examples-'` | Painted Examples | 216 passed |
| `npm run test:rendered-contrast -- --skin classic --palette default --settings none --stories '^examples-'` | Painted Examples | 270 passed |
| `npm run test:rendered-contrast -- --skin classic --palette custom --settings none --stories '^examples-'` | Painted Examples | 216 passed |
| `npm run test:rendered-contrast -- --skin classic --palette alternate --settings none --stories '^examples-'` | Painted Examples | 216 passed |
| `npm run test:rendered-contrast -- --skin air --palette default --settings serif --stories '^examples-'` | Painted Examples | 270 passed |
| `npm run test:rendered-contrast -- --skin air --palette default --settings rounded --stories '^examples-'` | Painted Examples | 270 passed |
| `npm run test:palette-reach -- --palette custom` | 50 palette replacements | 752 passed |
| `npm run test:palette-reach -- --palette alternate` | 50 palette replacements | 752 passed |
| `npm run test:parity -- --compare ~/parity/97l-air.json.gz` | Computed style parity | 376 cases, 34 differences |
| `npm run test:parity -- --skin classic --compare ~/parity/97l-classic.json.gz` | Computed style parity | 376 cases, 0 differences |
| `npm run test:parity -- --skin none --compare ~/parity/97l-structure.json.gz` | Computed style parity | 376 cases, 0 differences |
| `EMULSIFY_SKIN=air npm run build` and `node tests/cli/verify-structure.mjs --unlayered` | Set `$layers: false` in `src/base/_config.scss` in a separate checkout | 50 component stylesheets, Base and layout passed. No layers in 68 files |
| `EMULSIFY_SKIN=classic npm run build` and `node tests/cli/verify-structure.mjs --unlayered` | Set `$layers: false` in `src/base/_config.scss` in a separate checkout | 50 component stylesheets, Base and layout passed. No layers in 68 files |
| `EMULSIFY_SKIN=none npm run build` and `node tests/cli/verify-structure.mjs --unlayered` | Set `$layers: false` in `src/base/_config.scss` in a separate checkout | 50 component stylesheets, Base and layout passed. No layers in 68 files |
| `npm run storybook-build` | Unlayered Air. Repeat the CSS scan from `cascade-compatibility` | 68 dist files and two Storybook stylesheets passed |
| `node tests/cli/verify-heading.mjs` | Air with Base last, layered and unlayered | H1, H4 and Display sizes and margins passed |

Accessibility totals show initial scans plus variant scans. Settings runs combine them. Each also checks colorway scope, native controls and the manager and Docs. Each layout row measures 96 stories at 320×640 and 1280×800. Fail for CLS above 0.1, overflow at 320px or browser and request errors. Append `--report <file>` after `--` to save layout or painted contrast data. Painted contrast covers Examples in both variations of the installed colorways, plus System for the default palette. The eight runs covered 1,944 previews with zero reported findings or exemptions. The eight accessibility runs covered 4,556 story and variant checks. All 1,536 layout measurements passed after the Serif fix.

### Parity differences

The raw Air comparison exited 1 with 34 differences. Every one is the background color of the Air Footer Waves `::after` overlay. Its RGB channels stayed fixed. The resolved alpha changed from 0.11 to 0.06 for both light Footer captures and from 0.0668627 to 0.0364706 for the other 32 values. The [shared example footer](../../src/storybook/examples/pages/_page-footer.twig) sets its Container to dark even when the page is light. This is the [Rounded contrast fix](#97k-coverage-and-visual-review).

- Footer, Basic, Documentation Page, Event Page, Home, Listing Page, Locations Page and Search Results each changed in both variations at both widths. That accounts for 32 values.
- Documentation Page also sampled hover and focus-visible at 1280px in light. Both captured the same overlay change.
- Classic and Structure only each matched all 376 cases. There were no other Air differences.

Inspect `--report` JSON for element, property, state, color channels and alpha. Keep the raw comparison. These changes need visual review. Guides and Token Reference are outside the parity script and are covered below.

## Workflow results

The [Tests run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680) and [Create tokens](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428693) checked [`004b3e36`](https://github.com/emulsify-ds/emulsify-ui-kit/commit/004b3e36c75cd0e768647e0652733a40e9911e8f) on this PR. Check the latest run on the PR after any further documentation pushes. Each `cli-verification` row includes installation, lock and index checks, package checks, token regeneration and a build. The platform rows use the artifact from that install or the WordPress parent’s runtime.

All 32 Tests jobs and Create tokens passed. [The first visual-regression attempt](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743328) passed validation and the build, then failed to find the Storybook preview before discovery. Local discovery and a retry of the same job on the same SHA both found 276 snapshots. The cause of that first failure is unconfirmed.

| Job | Coverage | CI result |
| --- | --- | --- |
| [a11y](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743858) | Air, both variations, interactions and interface contrast | Passed |
| [a11y (Classic)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743536) | Classic, both variations, interactions and interface contrast | Passed |
| [a11y (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743439) | No skin, both variations, interactions and interface contrast | Passed |
| [Create tokens](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428693/job/152935743070) | Create tokens workflow. Regenerate source and check for drift | Passed |
| [cascade-compatibility](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743250) | Three unlayered builds, CSS scan and Air Heading with Base last | Passed |
| [cli-build (current)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743778) | Pack the candidate CLI from `b33bc55` | Passed |
| [cli-build (step97)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743290) | Pack the step-97 CLI from `5fb8dca` | Passed |
| [cli-verification (drupal, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936165135) | 775 hashes, refraction, switch to Classic, removal and reinstall | Passed |
| [cli-verification (drupal, air, cast-iron)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936165180) | 772 hashes and one named colorway | Passed |
| [cli-verification (drupal, air, sea-salt,pilot-light)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936165060) | 773 hashes and two named colorways | Passed |
| [cli-verification (drupal, classic, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936164946) | 786 hashes and Classic assets | Passed |
| [cli-verification (drupal, none, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936164992) | 682 hashes and Structure with System colors | Passed |
| [cli-verification (none, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936165221) | Standalone, 765 hashes and Air assets | Passed |
| [cli-verification (standalone essentials, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936165029) | 517 hashes, build and exercise both editors | Passed |
| [cli-verification (wordpress, air, all)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936164940) | 775 hashes and Air assets | Passed |
| [drupal-render](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152940023793) | Strict Air, 1,217 cases | Passed |
| [drupal-render (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152940023785) | Strict no skin and no colorways, 1,217 cases | Passed |
| [layout](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743296) | Air, 192 checks, toolbar and both editor scripts | Passed |
| [layout (Classic)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743280) | Classic, 192 checks | Passed |
| [layout (Structure only)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743404) | No skin, 192 checks | Passed |
| [palette (alternate)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935742799) | Pilot Light light. Tokens, accessibility, layout and reach | Passed |
| [palette (custom)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743395) | Blue Plate dark. Tokens, accessibility, layout and reach | Passed |
| [rendered contrast (air, alternate, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743805) | 216 Examples previews | Passed |
| [rendered contrast (air, custom, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743511) | 216 Examples previews | Passed |
| [rendered contrast (air, default, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743996) | 270 Examples previews | Passed |
| [rendered contrast (air, default, rounded)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743645) | 270 Examples previews | Passed |
| [rendered contrast (air, default, serif)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743981) | 270 Examples previews | Passed |
| [rendered contrast (classic, alternate, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743950) | 216 Examples previews | Passed |
| [rendered contrast (classic, custom, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743700) | 216 Examples previews | Passed |
| [rendered contrast (classic, default, none)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743765) | 270 Examples previews | Passed |
| [upgrade (Drupal, step 97)](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152936164835) | 775 managed files, two edits, one new mapping, one restoration, tokens and a repeat install | Passed |
| [visual-regression](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152952547984) | Validate, build Storybook and discover visual snapshots | Passed dry run |
| [wordpress-render](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152935743875) | Parent 2.0.0 with WordPress 6.9 functions, 1,217 cases | Passed |

## Install and upgrade evidence

Run each rehearsal in a disposable starter. For the two Git revisions create the local branches in the [upgrade job](../../.github/workflows/tests.yml), with `GITHUB_WORKSPACE` pointing at a full clone whose directory name is `emulsify-ui-kit`. Use the historical CLI for init and the first install, then put the current CLI on PATH. Compare the lock before token generation. Locally generated files may differ from their installed hashes afterward.

| Check | How to repeat | Local result |
| --- | --- | --- |
| Drupal from step 97 | Follow `upgrade` and [its assertions](../../tests/cli/upgrade.mjs) | 764 → 770 managed files on the base. 775 after installing the five missing icons in CI |
| WordPress from step 97 | Same, with `STARTER_PLATFORM=wordpress` and the WordPress starter | 764 → 770 on the base |
| Standalone from step 97 | Same, with `STARTER_PLATFORM=none` and the standalone starter | 754 → 760 on the base. Ten differing starter SVGs stayed unmanaged |
| Rebuild each upgraded starter | Install pinned Core, run `npm run build`, `npm run storybook-build` and `verify-refraction.mjs` as in `cli-verification` | Passed on all three. 42 Air filter references in 52 stylesheets per build |
| Custom name | In upgraded standalone, `npm run colorway:new -- tide-pool --from pilot-light`, then verify tokens and contrast | Six names, 516 checks passed |
| 1.11.0 to candidate | [Manual rehearsal](#1110-drupal-rehearsal) | Passed after repairing the historical fixture. A direct reinstall retained stale sources |
| Strict Drupal default | Replay `drupal-render` with the Drupal Air starter | 1,217 cases passed |
| Strict Drupal Structure only | Repeat with no skin, no colorways and `EMULSIFY_SYSTEM_COLORWAYS` pointing to the generated `_colorways.twig` | 1,217 cases passed. 144 Twig.js expectations differ from Air |
| WordPress | Replay `wordpress-render` against the parent theme and the WordPress 6.9 function files | 1,217 cases passed |

Each step-97 trial edited the tracked palette and CTA, added Project Sky in `src/themes` and removed the tracked Status schema. After detach and reinstall the palette and new mapping moved byte for byte to `src/colorways`. The CTA edit survived, the schema returned, Project Sky stayed unmanaged and the lock retained the installed hashes for edited files. All five colorways built and all 430 contrast checks passed. Reinstalling after token generation left the file sets and bytes unchanged, including both locks. The local counts predate the icon fix. CI replays the Drupal upgrade against the PR.

### 1.11.0 Drupal rehearsal

Use a disposable directory. Set `KIT` to the local kit clone, `CANDIDATE` to the candidate SHA and `LEGACY` and `CURRENT` to the two scratch CLI executables. Use a private CLI cache. Run from outside the repository.

```sh
export HOME="$PWD/home"
mkdir -p "$HOME"
git clone --no-hardlinks "$KIT" emulsify-ui-kit
git -C emulsify-ui-kit switch -c verify-97l "$CANDIDATE"
export GITHUB_WORKSPACE="$PWD/emulsify-ui-kit"
export STARTER_PLATFORM=drupal STARTER_SKIN=air STARTER_COLORWAYS=all
"$LEGACY" init 'Legacy Review' . --platform drupal --yes
cd legacy_review
"$LEGACY" system install --repository "$GITHUB_WORKSPACE" --checkout 1.11.0 --all --yes
```

The 1.11.0 manifest references `assets/icons/twitter.svg`, absent from the tag. The untouched install failed with `ENOENT`. To complete the historical fixture, supply only that missing icon from `8ddfa9e0` in the isolated cache and retry. The historical checkout stays on `76185e3b`. No tracked bytes changed.

```sh
cache=$(find "$HOME/.emulsify/cache/systems" -type d -name emulsify-ui-kit -print -quit)
test "$(git -C "$cache" rev-parse HEAD)" = "$(git -C "$GITHUB_WORKSPACE" rev-parse '1.11.0^{commit}')"
git -C "$GITHUB_WORKSPACE" show 8ddfa9e0:assets/icons/twitter.svg > "$cache/assets/icons/twitter.svg"
git -C "$cache" diff --exit-code
"$LEGACY" system detach --yes
"$LEGACY" system install --repository "$GITHUB_WORKSPACE" --checkout 1.11.0 --all --yes
test ! -e emulsify.lock.json
```

In the legacy file, add `'data-project-faq': 'legacy-review',` to `accordion__attibutes` in `src/components/accordion/accordion.twig`. In a copy, direct detach and reinstall with `--skip-npm` protected 95 files, including untouched Container and edited Accordion. On the original candidate the trial lock covered only 675 of 770 paths. Return to the original starter and [upgrade from 1.x](../migration-2.0.md#upgrade-an-existing-1x-drupal-project).

```sh
"$CURRENT" system detach --yes
mkdir -p ../before/src ../before/config ../before/assets
mv src/components src/foundation src/layout src/tokens src/util ../before/src/
mv config/configma.json config/sd.config.json ../before/config/
mv assets/icons ../before/assets/
"$CURRENT" system install --repository "$GITHUB_WORKSPACE" --checkout verify-97l --all --yes
node "$GITHUB_WORKSPACE/tests/cli/verify-install.mjs"
core=$(node -p "require('../emulsify-ui-kit/package-lock.json').packages['node_modules/@emulsify/core'].resolved")
npm install "@emulsify/core@$core"
npm install -D 'style-dictionary@^5.8.0'
```

Follow the [token setup](../../README.md#rebuild-tokens-in-an-installed-theme) and [preview setup](../../README.md#preview-colorways-in-storybook). Port the added line into the new template’s `accordion__inner_attributes` map. Run `npm run tokens:build`, `npm run tokens:check`, `npm run build` and `npm run storybook-build`. On the base, 344 contrast checks and the Structure checks passed. Verify the single edited Accordion in its story. Pointer activation opened it, Enter closed it and focus stayed on the trigger. Before rebuilding only the ported template differed. After rebuilding, the generated Air-only token file also differed from the kit’s two-skin file and matched an independent Air-only regeneration. A second installation kept both edits and skipped 768 files without changing the lock or those files.

### Inspect PHP differences

The PHP jobs check schemas, scope ownership, escaping and case coverage. Inspect their comparison tables even on success. Compare the normalized markup again after collapsing whitespace between tags. On the base, Twig.js carried the outer List block into its nested list, and four Drupal Code renders lacked copy icons. The fixes clear the nested context and install all 39 SVGs, including the two Code and three Stats Group assets. Both strict Drupal sites found 51 components, rejected the missing Heading prop control and reported no Twig deprecations. For each of the three fixed render sets, 725 cases matched directly, six escaped plain markup as expected, and 486 differed only in whitespace.

## Terminology, scopes and hooks

Run the scaffold commands in a disposable copy. Include generated output in the search even when Git ignores it. Inspect each match in context and check the story IDs and saved URLs separately. The fixes replaced kit terminology in the guides, Sass comments, Token Reference loop, settings and preview helpers, and test names. They also removed the retired `settings` preview option from the installation instructions.

```sh
npm run new:component -- integration-sample --section --behavior
npm run new:component -- forms/registration-sample
npm run new:component -- navigation/anchor-sample
rg --no-ignore --hidden -il 'theme:(new|remove)|src/themes|themes\.json|defaultTheme|themeRoleValues|data-component-theme|__theme|themeVariation|emulsify\.themes|theme[-_ ]?builder|containerTheme|sectionThemes|\b(basil|plum)\b|--glass-lens|--banner-media-radius' src docs scripts tests .github/workflows dist .out README.md AGENTS.md system.emulsify.json
rg -in 'brand|settings|lens|refraction|globals=|args=' src/util config src/storybook tests scripts
rg -n 'data-component-colorway|dataset\.componentColorway|__colorway:' src -g '*.twig' -g '*.js'
```

| Check | Scope | Local result |
| --- | --- | --- |
| Old names and controls | Source, docs, workflows, snapshots, both indexes, scaffolds, dist, static Storybook, story IDs and URLs | Reviewed 31 scaffold files and 189 IDs (108 stories, 81 Docs). No retired control or obsolete live URL |
| Container ownership | Check all snapshot elements with `data-component-colorway`, then inspect the Twig and JS that supply names | All 205 owners are `js-container` elements. All eight named pairs occur. Only [Container](../../src/layout/container/container.twig) emits the attribute |
| Hook ownership | Regenerate both indexes and tokens. Compare `styling.customProperties`, layers and skin readers with compiled `var()` calls for each entry and skin | 52 entries per build. 221 owner pairs, 210 distinct component and layout hooks, Base focus and four Air glass hooks. All 215 read |
| Hook readers | Compare compiled uses against the token reference, skin declarations, local declarations and runtime writers | 588 names. 162 tokens, 215 public hooks, 136 private locals, 65 internal assignments, nine runtime values and one vendor variable |
| JS classes | Trace indexed `js-` classes through behaviors, Twig, tests and visual snapshots | 107 classes. Gallery supplies a snapshot and test target. Drupal supplies or consumes the Form API classes |

The indexer previously inspected one Sass mixin and skipped arguments of others. It missed `--stats-group-duration` and nine Air attributions across Back to Top, Gallery, Header, Language, Main, Social and Video. [Index tests](../../tests/components-index.test.mjs) now cover mixin arguments. Inspect the defined fallbacks on Token Reference after running `npm run test:contract`. Use the Sass importer and layer walk in [the split-style checks](../../tests/split-styles.test.mjs) to compare each component entry with its indexed readers. Layout shares `src/layout/layout.scss`. Check remaining values against the skin manifests and Base tokens before classifying private values. The vendor read is `--wfp-element-height`.

### Retained names

- Roadmap history, the migration guide and Migrating to 2 show old inputs so existing projects can find replacements. Legacy source readers, manifest destinations, upgrade fixtures, stale URL tests and rejection cases must recognize retired names. Settings imports strip the retired Banner media radius and glass lens hooks. The remaining Offcanvas radius is for the centered modal.
- Theme files retain the `/* Emulsify theme: … */` header, parser keys and `tokens:check --theme`. Drupal and WordPress themes and Storybook’s interface themes are separate concepts. Keep the existing System Sass import path `_system-theme.scss` for installed callers and the Skin Settings field ID and data hook for compatibility.
- Brand is a palette role. Skin Settings is a guide. Air’s `emulsify-lens` IDs select automatic SVG filters. Storybook dependencies contain the CSS keyword `plum` and the themes addon’s `defaultTheme`. None is a retired toolbar choice.
- Welcome and Locations select installed names through Container or Hero. The specimens render Container Twig. Style selectors, DOM queries, test fixtures and exported CSS describe or inspect a scope without creating one.

## 97k coverage and visual review

Reconcile the [Air coverage table](air-coverage.md) with [the index](../../src/components/components.summary.json). These are the 51 components, three layouts and Base. The 68 Air slots include two in Base. Navigation Base is covered through its consumers and Media Box composes other components. Repeat the table’s additional states when reviewing a changed component. Automated coverage and the visual samples below are separate.

| Group | Entries accounted for |
| --- | --- |
| Base and guides | Base and generated skin tokens, Token Reference, Icon Browser, Colorway Builder and Skin Settings |
| Navigation and page controls (13) | base, main, section, language, social, breadcrumbs, pager, jump-menu, link-group, back-to-top, header, footer, logo |
| Interaction and feedback (11) | cta, forms, form-input, search, error-summary, status, announcement, accordion, disclosure, tabs, offcanvas |
| Sections and collections (10) | banner, hero, callout, aside, summary-box, stats-group, resource-list, teaser, text-with-media, page-title |
| Content and data (10) | heading, text, list, detail-list, process-list, pull-quote, table, code, tags, icon |
| Media (7) | image, video, audio-player, embed, gallery, slider, media-box |
| Layout (3) | container, grid, placeholder |

| Manual check | Reproduce | Local result |
| --- | --- | --- |
| Hero and Banner | Compare Air in Cast Iron at 320px dark and 1280px light, with Banner Overlay video playing | Text and actions fit. Video frames vary. No new clipping |
| Emergency Announcement | Enable secondary CTA, Tab to it and repeat at 320px with forced colors | Focus visible before and after |
| Header Search | Tab to Search, press Enter and Escape at both widths | Panel opens and focus returns to Search |
| Heading, Jump Menu and Section | Set H1 to Match Level, H4 and Display at 1280px. Repeat with Base last and layers off | Before the fix, unlayered H1 was always 32px with 21.44px margins. Air now gives 48, 26 and 64px with zero margins in both orders. Both navigation gaps remain 12px |
| Stats Group and Token Reference | Compare the top accents, check reduced motion, filter by `stats-group-duration` | Straight accents, no animation under reduced motion. One result among 498 tokens, previously none among 497 |
| Editors | Inspect both at 320px. In upgraded Drupal, change to Rounded and edit the palette, then reload | No duplicate IDs or overflow. Both edits survived reload |
| Installed Storybook | Upgrade Drupal, enable the documented preview and Docs addon, open Accordion on Project Sky dark, switch to Sea Salt and Structure only and back to Air. Switch CTA Docs to light | Canvas, Docs, keyboard and pointer checks passed. Without the setup, direct previews lacked `once` and Docs was blank |
| Footer | Open the Air Footer with Waves, columns and identifier, Rounded and Blue Plate dark. Compare the About link at 320px and 1280px | Reducing the radial tint from 55% to 30% raised contrast from 4.37 to 4.54 at 320px and 4.48 to 4.60 at 1280px. The underline, position and 44px target height stayed the same. The deliberately low-contrast control still failed at 2.09 |
| Teaser → On Backgrounds | Apply Serif. At 320px delay the Source Serif 4 request by 180ms. Repeat in Air and Classic | The first heading used to shrink from three lines to two and move the grid 40.69px, producing CLS 0.10159. Waiting for the selected face gave CLS 0 in both skins. The browser still showed a readable fallback with the request blocked and reported the failed request |
| Return to Air from Structure only | Keep Serif applied to Air in the same Teaser story. Return to Air with the font cached, then start in Structure only with an empty font cache. Repeat with a delayed font | Both switches went directly to the two-line heading. Retaining the font registration avoids painting the default Air font first. Canceling a pending Classic preview also leaves the newer selection intact in the loader test |
| Drupal page | Deploy as in the [migration guide](../migration-2.0.md#deploy-the-drupal-build), clear caches and render a two-item Accordion with bulk actions and Blue Plate dark as a Drupal component | HTTP 200. Enter, Space, pointer, bulk actions and focus passed. No overflow at 1280px or 320px. With scripting disabled both answers remained visible |
| WordPress page | Render Container and Accordion from the upgraded child with [the PHP harness](../../tests/render/wordpress.php), parent 2.0.0 and the 6.9 function files. Load built styles, [behavior shim](../../README.md#load-component-behaviors-outside-drupal) and deferred Container, CTA and Accordion scripts | Sea Salt light beside Project Sky dark. Keyboard, pointer, bulk actions and no-script content passed at both widths. No full WordPress bootstrap |
| Standalone page | Repeat with the [standalone Twig setup](../../README.md#standalone-twig), installed IDs, Tide Pool light and Project Sky dark | Same results as WordPress, with no duplicate IDs, browser errors or overflow |

For the contact option in Form Input → Select, enable searchable contact options, open the suggestions and inspect “Collections archivist” on System light. An initial 4.17:1 result did not recur in 104 samples. Changing the glass backdrop between the black and white diagnostic frames reproduced a false failure by including a pixel from the adjacent label. The fix stabilizes only those two text masks. With the same muted backdrop the controlled sample measured 12.58:1. Setting the label to `#888` or its background to `#666` still failed at 2.49:1 and 3.12:1 respectively. The 4.5:1 threshold is unchanged.

**Review still needed.** The dry run found 276 snapshots because the upload token was unavailable. There is no uploaded build or unreviewed change list. Review the Air Footer tint, Serif heading, unlayered Heading sizes, nested List markers, installed Code and Stats Group icons, and Token Reference values. Check live announcements with a screen reader. Automated accessibility checks and keyboard inspection do not verify spoken output.

## Proposed follow-ups

These proposals are outside 97l. They do not start release work.

1. **Isolate unlayered Storybook previews.** In a full Air build with `$layers: false`, open `/iframe.html?id=components-heading--heading&viewMode=story&globals=skin:none;colorway:system;colorwayVariation:light&args=heading__level:1;headingSize:h4`. The head reports Structure only and System but the body role is `#101618` instead of `CanvasText`. H1 is 26px at weight 650 instead of 32px at 700. Classic retains Air rules too. The preview removes layer blocks that no longer exist in unlayered CSS. Design a way to switch complete builds or limit the choices to what the build can actually show. Test Canvas, Docs, direct URLs and both editors against independent builds. Until then build each choice separately. Layered previews and separate unlayered builds pass.
2. **Test a deployed Drupal starter.** A full page initially returned HTTP 500 because the attached global library contained only a version. The logo URL returned 404 and unlayered Normalize hid the no-script answers. Strict isolated renders missed those failures. The [documented deployment](../migration-2.0.md#deploy-the-drupal-build) passed. Coordinate usable defaults and an automated page smoke test with the starter maintainers. Assert actual asset requests, keyboard behavior and no-script content. The [Core 5.0 branch `codex/release-5.0.0`](https://github.com/emulsify-ds/emulsify-core/pull/352) at `2ae42bfad03342a155762ac03c3f0e4b96b9ea8e` produced the same paths in a resolver comparison as the pinned Core. At that revision the [four structure roots selected split output](https://github.com/emulsify-ds/emulsify-core/blob/2ae42bfad03342a155762ac03c3f0e4b96b9ea8e/config/vite/project-structure.js#L305-L309). This was a resolver check, with no dependency change or full Core 5 migration.
3. **Extend painted contrast beyond Examples.** The eight CI configurations leave component-only, layout and guide surfaces outside this meter. Start with forms, interactive overlays, Status and both editors. Split browser batches by story group and record which states remain covered by the accessibility variants.

The temporary Drupal fixture also reported three Composer advisories in `composer/installers` and `guzzlehttp/guzzle`. Recheck the fixture with `composer audit --no-dev` before reusing it. These packages are resolved in the disposable Drupal site, outside the kit’s npm lock.

## 99 Core 5 and Storybook 11

On 15 December 2026, [kit revision `2b6a5ae`](https://github.com/emulsify-ds/emulsify-ui-kit/commit/2b6a5ae51793ca522cc91ab7c1f05db54c2bb248) supplied the [Storybook 10 baseline](../storybook-conventions.md#compare-storybook-builds). Step 99 used Node 26.15.0 and npm 11.21.3 to build Storybook 11.0.5 with the matching Docs addon. Step 99 pinned the Core 5 draft on `codex/release-5.0.0` at [`2ae42bfad03342a155762ac03c3f0e4b96b9ea8e`](https://github.com/emulsify-ds/emulsify-core/commit/2ae42bfad03342a155762ac03c3f0e4b96b9ea8e) over HTTPS. That revision reported 4.6.0. The CLI pin remained `b33bc55`.

All 376 computed-style cases matched per skin for Air, Classic and Structure only. The dry run found the same 276 snapshot names. The rendered inventories matched on all 108 stories and 81 Docs pages for Controls, tabs, enabled tools, kit choices and Docs blocks. Two changes in Storybook itself trigger an exact comparison failure. The built-in Vision filter offers different simulations, and Teaser has a component icon because it contains direct stories alongside Examples. All 263 sidebar rows kept their names, IDs, parents and order. The raw index also drops the internal `play-fn` tag from Jump Menu Docs. Keep these differences visible when comparing across the major version boundary.

The Drupal and WordPress starters still select Node 24 and Core 4. Neither declares a conflicting Storybook version. Their `glob` overrides worked with the draft. npm 12.2.3 rejected the kit and WordPress starter Git installs with `EALLOWGIT`. The kit sets `allow-git=root` in its own `.npmrc`, and CI passes [the same setting](../../README.md#use-the-emulsify-cli) to the starter install. Remove both in R2 and switch the two audit links in `package.json` from the [draft guide](https://github.com/emulsify-ds/emulsify-core/blob/codex/release-5.0.0/docs/migration-5x.md) to the release guide. R4 and R5 still need to update the starter defaults, CI and generated projects for Node ≥26.13.0 and the published Core 5 release.

## 103 Single-directory components

On 16 December 2026, [Core `a327974`](https://github.com/emulsify-ds/emulsify-core/commit/a327974793c05a572918c9e42d94d63119091e04) with [C1](https://github.com/emulsify-ds/emulsify-core/pull/353) resolved the split output in [follow-up 2](#proposed-follow-ups). With all four structure roots present, the kit and Drupal starter built 51 SDCs in `components/`. Only the two component indexes remained in `dist/components/`. Run `node scripts/verify-sdc.mjs` after the kit build or run the same script by absolute path from a built Drupal starter.

A [deployed Drupal page](../migration-2.0.md#deploy-the-drupal-build) on Drupal 11.4.14 and PHP 8.4.28 used the built templates without `src/components/`. Drupal discovered all 51 components. With aggregation off, the page and its assets returned HTTP 200 on all 26 requests with JavaScript and 18 without. Tab, Enter and Space operated Accordion with visible focus. Both answers were readable without scripting.

For R4, keep the generated Drupal starter’s SDC setting and structure roots. Ship `components/` and `dist/` together. The tested starter had no assembly script to remove. Retire any downstream copy or symlink step. Map `@components` to the built directory, register the layout, Base and asset namespaces, and supply an installed logo. Populate the global library with Base and layout CSS, Container JS and their dependencies. Layer Normalize and parent defaults and add a real-page test for the requests, keyboard behavior and no-script content above.
