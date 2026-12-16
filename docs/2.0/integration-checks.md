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
