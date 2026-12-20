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
| `env -u PERCY_TOKEN npm run visreg-ci -- --dry-run` | Record each `Snapshot found` line. [Full list in #336](https://github.com/emulsify-ds/emulsify-ui-kit/pull/336) | 216 distinct names. 11 Base, 154 Components, 34 Examples, 12 Guides and 5 Layout |
| `npm run tokens:check -- --theme tests/fixtures/palettes/<palette>.css` then `npm run test:palette-reach -- --palette <palette>` | Repeat for custom and alternate across the installed colorways and both variations | Each palette passed 344 token checks and 896 previews with 50 replacements |
| [Cascade compatibility](../../.github/workflows/tests.yml) | Set `$layers: false` in a disposable copy of `src/base/_config.scss`. For each of air, classic and none run `EMULSIFY_SKIN=<skin> npm run build`, scan CSS and run `node tests/cli/verify-structure.mjs --unlayered` | 17 dist and 49 component stylesheets per skin. No layer directives. Air’s unlayered Storybook build also passed the scan on three preview stylesheets |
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

The [first Tests run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50630552487) passed all 32 jobs on `bbbbe765`. It skipped Percy and missed the System-only contrast regression found locally. The table records [the run on the corrected candidate](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50633046955) at `4ff20109`. [Create tokens](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/50633046870) passed. The Classic job retried two execution errors in fresh pages. Both passed. Rerun the named jobs in [Tests](../../.github/workflows/tests.yml). Each row below passed.

| Job | Coverage and evidence |
| --- | --- |
| `visual-regression` | Validation, build, kit SDC and output checks. Percy discovered 216 snapshots with the token unavailable |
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

Use a local clone named `emulsify-ui-kit`. Point `GITHUB_WORKSPACE` at it, `emulsify-ci-step97` at the step-97 SHA and `emulsify-ci-system` at the candidate, as in [the upgrade job](../../.github/workflows/tests.yml). Verify hashes **before** rebuilding generated tokens.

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

Repeat the [97l searches and scaffolds](#terminology-scopes-and-hooks) in a disposable checkout, including generated assets and the static build. Review URLs separately from Percy names. The three scaffolds produced 31 files. The 159 entries had no stale toolbar choice. Retained terms serve migration, import, historical tests, external formats, platform themes or filter IDs as in [the earlier exceptions](#retained-names). Eleven historical Examples names preserve Percy comparisons for states now exercised elsewhere. The sidebar lists only the seven full pages.

All 223 snapshot owners of `data-component-colorway` had `js-container`. All eight named pairs occurred. Only [Container](../../src/layout/container/container.twig) writes the attribute. Walk declarations with PostCSS in each skin’s 49 component stylesheets, Base and layout. Include nested `var()` fallbacks and check owners against [the index](../../src/components/components.json) and the layer names.

| Trace | Result |
| --- | --- |
| Hook ownership | 216 owner and property pairs checked per build. All expected layers matched. The two builds read 205 distinct component and layout hooks, Base focus and four Air glass hooks |
| CSS readers | 602 distinct names. 166 tokens, 210 public hooks, 152 private locals, 64 internal assignments, nine runtime values and one vendor read (`--wfp-element-height`) |
| JavaScript classes | 108 distinct hooks, 132 owner pairs. 100 direct compiled matches. Four Accordion CSS and test targets, three Drupal Form API hooks and the Gallery interaction and Percy target account for the rest |

Compare the [97k roster](air-coverage.md) with the compact index. The only retired component is Summary Box. That leaves Base, 13 navigation, 11 interaction, nine section, ten content and seven media entries, plus three layouts. The automated runs cover the current index. These were the separate visual and interaction samples.

| Story or composition | Repeat and observe |
| --- | --- |
| Hero, Home, News Post, Banner Overlay, Container gradients, Disclosure and Tabs with components | Compare Air at 320px dark and 1280px light. No clipped text, overflow or duplicate IDs. Banner video played |
| Emergency Announcement and Header Search | Tab to the secondary action, including forced colors at 320px. Search opened with Enter and Escape returned focus |
| Stats Group and Token Reference | Inspect accents and reduced motion. No active animation. Filtering for `stats-group-duration` found one match among 494 |
| Footer | Waves, columns, identifier, Rounded and Blue Plate dark. About kept its underline and 44px height. Contrast measured 4.54 and 4.60. Restoring the old 55% tint measured 4.37 and 4.48 |
| Teaser on Backgrounds | Apply Serif at 320px and delay the font by 180ms. Air and Classic painted two lines with zero CLS. Blocking the download reported the request and left readable Georgia. Warm, cold and delayed returns from Structure only to Air went straight to Serif |
| Form Input → Select | Enable searchable contact options in System light. Collections archivist measured 15.73 across 104 desktop samples and 11.39–11.51 at 320px. Synthetic gray reproduced 12.58. Bad ink and background controls still failed at 2.49 and 3.12 |

Percy found the same 216 names locally and in CI on the corrected build. CI used discovery only because `PERCY_TOKEN` was unavailable. There is no uploaded build or list of unreviewed changes. Visual approval and a live screen-reader check of announcements remain with the reviewer.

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
| `npm run visreg-ci -- --dry-run` | Percy discovery with the token unset | 276 snapshots found. No upload |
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
| [visual-regression](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/49654428680/job/152952547984) | Validate, build Storybook and discover Percy snapshots | Passed dry run |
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
| JS classes | Trace indexed `js-` classes through behaviors, Twig, tests and Percy | 107 classes. Gallery supplies a snapshot and test target. Drupal supplies or consumes the Form API classes |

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

**Review still needed.** Percy discovered 276 snapshots in dry-run mode because `PERCY_TOKEN` was unavailable. There is no uploaded build or unreviewed change list. Review the Air Footer tint, Serif heading, unlayered Heading sizes, nested List markers, installed Code and Stats Group icons, and Token Reference values. Check live announcements with a screen reader. Automated accessibility checks and keyboard inspection do not verify spoken output.

## Proposed follow-ups

These proposals are outside 97l. They do not start release work.

1. **Isolate unlayered Storybook previews.** In a full Air build with `$layers: false`, open `/iframe.html?id=components-heading--heading&viewMode=story&globals=skin:none;colorway:system;colorwayVariation:light&args=heading__level:1;headingSize:h4`. The head reports Structure only and System but the body role is `#101618` instead of `CanvasText`. H1 is 26px at weight 650 instead of 32px at 700. Classic retains Air rules too. The preview removes layer blocks that no longer exist in unlayered CSS. Design a way to switch complete builds or limit the choices to what the build can actually show. Test Canvas, Docs, direct URLs and both editors against independent builds. Until then build each choice separately. Layered previews and separate unlayered builds pass.
2. **Test a deployed Drupal starter.** A full page initially returned HTTP 500 because the attached global library contained only a version. The logo URL returned 404 and unlayered Normalize hid the no-script answers. Strict isolated renders missed those failures. The [documented deployment](../migration-2.0.md#deploy-the-drupal-build) passed. Coordinate usable defaults and an automated page smoke test with the starter maintainers. Assert actual asset requests, keyboard behavior and no-script content. The [Core 5.0 branch `codex/release-5.0.0`](https://github.com/emulsify-ds/emulsify-core/pull/352) at `2ae42bfad03342a155762ac03c3f0e4b96b9ea8e` produced the same paths in a resolver comparison as the pinned Core. At that revision the [four structure roots selected split output](https://github.com/emulsify-ds/emulsify-core/blob/2ae42bfad03342a155762ac03c3f0e4b96b9ea8e/config/vite/project-structure.js#L305-L309). This was a resolver check, with no dependency change or full Core 5 migration.
3. **Extend painted contrast beyond Examples.** The eight CI configurations leave component-only, layout and guide surfaces outside this meter. Start with forms, interactive overlays, Status and both editors. Split browser batches by story group and record which states remain covered by the accessibility variants.

The temporary Drupal fixture also reported three Composer advisories in `composer/installers` and `guzzlehttp/guzzle`. Recheck the fixture with `composer audit --no-dev` before reusing it. These packages are resolved in the disposable Drupal site, outside the kit’s npm lock.

## 99 Core 5 and Storybook 11

On 15 December 2026, [kit revision `2b6a5ae`](https://github.com/emulsify-ds/emulsify-ui-kit/commit/2b6a5ae51793ca522cc91ab7c1f05db54c2bb248) supplied the [Storybook 10 baseline](../storybook-conventions.md#compare-storybook-builds). Step 99 used Node 26.15.0 and npm 11.21.3 to build Storybook 11.0.5 with the matching Docs addon. Step 99 pinned the Core 5 draft on `codex/release-5.0.0` at [`2ae42bfad03342a155762ac03c3f0e4b96b9ea8e`](https://github.com/emulsify-ds/emulsify-core/commit/2ae42bfad03342a155762ac03c3f0e4b96b9ea8e) over HTTPS. That revision reported 4.6.0. The CLI pin remained `b33bc55`.

All 376 computed-style cases matched per skin for Air, Classic and Structure only. Percy discovered the same 276 snapshot names. The rendered inventories matched on all 108 stories and 81 Docs pages for Controls, tabs, enabled tools, kit choices and Docs blocks. Two changes in Storybook itself trigger an exact comparison failure. The built-in Vision filter offers different simulations, and Teaser has a component icon because it contains direct stories alongside Examples. All 263 sidebar rows kept their names, IDs, parents and order. The raw index also drops the internal `play-fn` tag from Jump Menu Docs. Keep these differences visible when comparing across the major version boundary.

The Drupal and WordPress starters still select Node 24 and Core 4. Neither declares a conflicting Storybook version. Their `glob` overrides worked with the draft. npm 12.2.3 rejected the kit and WordPress starter Git installs with `EALLOWGIT`. The kit sets `allow-git=root` in its own `.npmrc`, and CI passes [the same setting](../../README.md#use-the-emulsify-cli) to the starter install. Remove both in R2 and switch the two audit links in `package.json` from the [draft guide](https://github.com/emulsify-ds/emulsify-core/blob/codex/release-5.0.0/docs/migration-5x.md) to the release guide. R4 and R5 still need to update the starter defaults, CI and generated projects for Node ≥26.13.0 and the published Core 5 release.

## 103 Single-directory components

On 16 December 2026, [Core `a327974`](https://github.com/emulsify-ds/emulsify-core/commit/a327974793c05a572918c9e42d94d63119091e04) with [C1](https://github.com/emulsify-ds/emulsify-core/pull/353) resolved the split output in [follow-up 2](#proposed-follow-ups). With all four structure roots present, the kit and Drupal starter built 51 SDCs in `components/`. Only the two component indexes remained in `dist/components/`. Run `node scripts/verify-sdc.mjs` after the kit build or run the same script by absolute path from a built Drupal starter.

A [deployed Drupal page](../migration-2.0.md#deploy-the-drupal-build) on Drupal 11.4.14 and PHP 8.4.28 used the built templates without `src/components/`. Drupal discovered all 51 components. With aggregation off, the page and its assets returned HTTP 200 on all 26 requests with JavaScript and 18 without. Tab, Enter and Space operated Accordion with visible focus. Both answers were readable without scripting.

For R4, keep the generated Drupal starter’s SDC setting and structure roots. Ship `components/` and `dist/` together. The tested starter had no assembly script to remove. Retire any downstream copy or symlink step. Map `@components` to the built directory, register the layout, Base and asset namespaces, and supply an installed logo. Populate the global library with Base and layout CSS, Container JS and their dependencies. Layer Normalize and parent defaults and add a real-page test for the requests, keyboard behavior and no-script content above.
