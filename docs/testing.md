# Testing the UI Kit

Start with `nvm use` and `npm ci`. Run `npm run validate` for every change. Use the rows that apply to choose additional checks. For Puppeteer checks set `PUPPETEER_EXECUTABLE_PATH` to Chrome. On headless Linux use `EMULSIFY_TEST_HEADED=1 xvfb-run -a` before commands that exercise a pointer.

## Before pushing

| Change | Run locally |
| --- | --- |
| Markdown outside `src/` | `npm run validate` |
| Component, story, guide or component docs in `src/` | `npm run validate`, `npm run a11y` and the affected checks below in one skin. Check the rendered result, including keyboard use, visible focus, names, reflow at 320px and the no-script view. CI covers the other skins. |
| Markup, CSS or layout | Check the [visual report](#review-visual-changes). Run `test:layout`, `test:forced-colors` and `test:text-spacing`. For paint changes, include `test:rendered-contrast` for the affected stories. |
| Interactions, glass or motion | Run `test:states`, `test:glass`, `test:pointer-light`, `test:motion` or `test:deep-links` as applicable. Check reduced preferences and touch. |
| Tokens, colorways, skins or Storybook | Build tokens, check contrast and run the relevant editor and toolbar checks. For Core or Storybook upgrades, capture and compare both inventory and style parity. |
| Install, dependency or CI | Run `npm run validate`, build Storybook, run the checks you changed and exercise the affected install or workflow. |
| Release record or publishing | Run `npm run validate`. Use `npm run test:release` for a quicker check while editing. |

Run `npm run tokens:build` and `npm run components:index` before pushing. Commit any generated changes. Run the commands again to verify a clean tree. CI reports differences and leaves your branch alone. Add the **full-tests** label once when a PR changing skins, colors, motion or installs is ready.

## Run one check

`npm run a11y` builds Storybook and verifies sidebar order itself. The visual commands also build Storybook. `npm run test:storybook-dev` starts and stops its own dev server on a free port. Other browser commands use the static `.out/` directory. Build once after source changes, then run just the command you need. For example, these commands check one skin, one group of stories and a single story respectively.

```sh
npm run storybook-build
npm run test:layout -- --skin classic --report /tmp/layout.json
npm run test:glass -- --shard 2/2
npm run test:rendered-contrast -- --skin air --stories '^components-gallery--gallery$' --examples
```

Use `--skin none` for Structure only. For a single palette mapping, add `--colorway sea-salt --variation dark` to the contrast command. Full pages use their authored sections. See [rendered contrast](styling.md#check-rendered-contrast) for the groups, thresholds and report format.

A shard is one part of an ordered set of checks. For example, `--shard 1/2` takes the first, third and subsequent odd-numbered cases. Omitting it runs all cases. Use `node scripts/a11y-variants.mjs --skin air --shard 1/2` to repeat an audit against an existing build. The first shard also checks the manager, Docs and colorway scope.

To reproduce Firefox locally, run `npx puppeteer browsers install firefox`, then `env -u PUPPETEER_EXECUTABLE_PATH npm run test:motion -- --browser firefox` or the same command with `test:states`. The Firefox selections exercise shared overlays, entrances, link underlines and Action Menu.

### What the accessibility audit covers

`npm run a11y` checks full pages, dark component and layout stories and interactive states. Its variants cover the textured Container and Banner, Kitchen Sink form, Teaser backgrounds and Important and Emergency announcements across colorways in light and dark. It measures text over gradients, nested color scopes and native controls. Filter with `--colorway <slug>` or `--colorway system`, `--variation light` or `--variation dark`. For local palette investigations use `--palette custom` or `--palette alternate`.

A variant that times out or cannot execute gets one fresh page. The summary counts recoveries. A completed scan with findings fails immediately. Use the component’s Testing checklist for keyboard and listening checks on a real page.

## Review visual changes

[Visual changes](../.github/workflows/visual.yml) compares each pull request with its base. Open the **Merge visual report** summary to see every new, removed or changed picture by story, skin, variation and width. Download the linked report, extract it, then run `npx playwright show-report <extracted-directory>`. Search by story or skin and choose a difference to see the base, proposed picture, diff and slider. New and removed pictures have a single attachment.

If the differences are intentional, the reviewer adds **visual-approved**. This updates **Visual changes** using the completed report for that head and base. It does no capture. Remove the label to withdraw approval. A new push needs a new review. Before the workflow reaches the default branch, GitHub may leave the old label visible on forks. Remove it before approving the new report. A failed capture, missing report or expired artifact needs a successful comparison first.

### Compare locally

```sh
git fetch origin
npm run test:visual -- --grep teaser
npm run test:visual -- --base origin/main
npx playwright show-report .visual/report
npm run visual:gallery
```

The visual commands build Storybook and use Playwright’s pinned Chromium. The first run downloads it if needed. On a fresh Linux host install its system libraries with `npx playwright install --with-deps chromium`. Use a trusted base ref since its install and build scripts run in a temporary Git worktree. Pass the PR’s base branch with `--base` when it differs from the [local default](../tests/visual/run.mjs). Use `--grep` with a case-insensitive regular expression for the story ID, state or profile. A local comparison exits nonzero for differences. The gallery shows the working tree alone. Open `.visual/gallery/index.html` and choose a component, then select a picture for full size.

The branch supplies the cases for both builds. Each runner compares PNGs from the same platform. Full tests prepares the base cache and uploads **storybook-gallery** after a merge. CI keys each of three shards by commit, Playwright version, platform, capture settings and cases. On a miss the shard builds the base and captures it first. Local bases live under the ignored `.visual/bases/`. No screenshots belong in Git.

At 1280px the check covers Air and Classic in light and dark and Structure only in light. It adds Air light at 390px. Full pages lock their colors, so each has one desktop picture per skin, plus an explicit custom palette preview. [Additional cases](../scripts/storybook-cases.mjs) select specific controls, palettes and open panels. The mobile Token Reference uses four adjoining PNGs. Captures wait for fonts and decoded images, finish finite animations, freeze loops at 500ms, pause media, hide the caret and suppress native video controls. Photos stay visible. The comparison allows up to 20 differing pixels at a threshold of 0.1.

Keep checking accessible names, roles, focus, motion, contrast ratios and layout shifts separately. For Core and Storybook upgrades also capture [computed style parity](styling.md#check-computed-style-parity) and the [Storybook inventory](storybook-conventions.md#compare-storybook-builds) before upgrading, then compare afterwards. Other changes use the visual report for before and after evidence.

## Where checks run

[Tests](../.github/workflows/tests.yml) runs on pull requests. A newer push cancels the previous run. For Markdown changes outside `src/`, Tests runs only **validate** and **Checks passed**. The separate [visual workflow](#review-visual-changes) also runs on these PRs. The PR from the kit’s 2.0 release branch into `main` uses the source branch’s Full tests.

[Full tests](../.github/workflows/full-tests.yml) runs on pushes to the 2.0 release branch and `main` with four concurrent jobs per run. A later push to the same branch replaces the old run. Adding **full-tests** requests up to twelve jobs at once for the current PR commit. A push cancels an older request. If you need another full run after a fix, remove and reapply the label once the new commit is ready. Once the workflow reaches the default branch, it can also be started manually. **Full tests passed** reports the combined result.

These estimates use job durations on hosted runners, including setup. Jobs in the same workflow can overlap. Open a [pull request run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/workflows/tests.yml) or [Full tests run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/workflows/full-tests.yml) for exact times.

| Script or job | What a pass proves | Where | Typical time |
| --- | --- | --- | --- |
| `validate` | Lint, skin metadata, contracts, API, release, Sass, token contrast and Jest all pass. CI also checks generated files, both test themes, Storybook order and the built SDCs. | PR | 2–3 min |
| `test:contract` | Check component and package contracts, optional tool imports, guide links, scaffolds, the generated map and byte budgets. | validate | 1 min |
| `test:api` | The manifest matches source. CI compares base to head and checks declarations in PR commits. | validate | seconds |
| `test:release` | Release notes, versioning and the proposed squash agree. | validate and Release | seconds |
| `test:sass` | Sass assertions and invalid input cases compile or fail as expected. | validate | seconds |
| `a11y` | Axe and painted checks cover default and interactive stories, variations, full pages, scope, manager and Docs. | PR, two shards each in Air and Classic, one Structure only | 5–10 min per job |
| `test:layout` | Checks CLS, console errors, media requests, overflow, font coverage and cold font bytes. Serving from `/emulsify-ui-kit/` catches asset URLs that would break on GitHub Pages. Air and Classic also check H1 sizing modifiers and flag H2s larger than the page title or short words split in headings at 375, 768 and 1280px. | PR in Air, Full in Classic and Structure only | 5–10 min |
| `test:forced-colors` | Icons, boundaries and focus survive both forced color schemes. | Separate PR job in Air, with layout in Full | 1–2 min |
| `test:text-spacing` | Increasing text spacing introduces no clipping. | Separate PR job in Air, with layout in Full | 1–2 min |
| `test:states` | Hover, press, keyboard selection, menu and table interactions work. Empty fields keep their hint distinct from typed text in Air. | PR, Chrome and Firefox | 3–10 min |
| `test:motion` | Paired entrances, exits, reduced motion and still fallbacks behave correctly. | PR, Chrome and Firefox | 3–8 min |
| `test:glass` | Air surfaces, controls, backdrop groups and fallbacks work without leaking into other skins. | PR, two shards | 4–7 min each |
| `test:pointer-light` | Pointer tracking and contrast under the highlight hold. | PR | 2–3 min |
| `test:storybook-colorways` | Canvas and Docs first paint, globals, URLs and skin switching agree. Check both Icon tables, CTA’s grouped controls, busy spacing and keyboard focus. | PR | under 1 min |
| `test:colorway-builder` | A draft previews across stories and its download rebuilds with matching roles. | PR | under 1 min |
| `test:skin-builder` | Start from Air and Classic, edit a draft, preview it across Storybook and download it. | PR | under 1 min |
| `test:storybook-dev` | Every indexed file imports through Vite. Both builders open without console or request errors and their images decode. | PR | under 1 min |
| `test:deep-links` | Copied URLs reveal nested Tabs and Accordion destinations and preserve history. | PR | under 1 min |
| `test:rendered-contrast` | Actual text and control edges pass at rest, through interaction midpoints and when settled. | Full, three skins with the installed palette | 5–20 min per group or shard |
| `test:palette-reach` | Both test palettes reach every installed mapping in light and dark. | Full | 9–13 min per palette |
| `test:react` | Compare every [React](react.md) version with its Twig.js cases. Hydrate CTA without Drupal and check busy state through rerender and unmount. | PR WordPress render |
| `test:render-cases` and `test:compare-render` | Export Twig.js cases and compare deployed PHP output, including strict Drupal schemas. | PR for Drupal 11.4 Air and WordPress, Full for Drupal 11.4 Structure only and Drupal 12 Air | 2–5 min with setup |
| `test:visual` | The base and PR match or the reviewer approved the differences. | PR, three shards | Target 6 min cached, 12 min cold |
| `visual:gallery` | All snapshots are available side by side. | Full and local | One capture per picture |
| `test:parity` | Computed styles and geometry match a saved build. | Local, [capture and compare](styling.md#check-computed-style-parity) | Depends on selection |
| `test:storybook-inventory` | The sidebar, Controls and Docs match a saved build. | Local, [capture and compare](storybook-conventions.md#compare-storybook-builds) | Depends on build |

Each Drupal render job uses Emulsify Tools 2.3.0. The comparison checks Drupal’s `data-component-id` attributes against the installed theme and known components, then compares the shared markup with Twig.js. After the page checks, CI enables [Drupal Canvas](canvas.md), rebuilds caches and checks that the deployed theme offers exactly the 12 expected components.

The render jobs also open a Drupal page and a WordPress post in Chrome with each parent theme’s CSS and the documented [platform setup](styling.md#platform-defaults). The [page comparison](../tests/render/compare-page.mjs) uses System colors in light mode and checks computed font family, size, color, background, text decoration and padding against Storybook. It covers Page Title, Heading, link and button CTAs, Accordion, Teaser, Search, Tags and Status. WordPress also checks that its own Button block keeps its fill. If a comparison fails, check the loaded stylesheets and their layer order first.

To compare locally, run `npm run test:render-cases -- /tmp/render-cases.json`, then `npm run test:react -- /tmp/render-cases.json`. The comparison uses the markup snapshots’ normalization. React 19 may serialize `hidden="until-found"` as `hidden=""` on the same element. The behavior restores the value in the browser. Shared Docs pages show Twig first. React stories reuse the Twig visuals.

The [React starter check](../tests/cli/verify-react.mjs) adds the React group to a built theme, compares all deployed bytes on Drupal and WordPress, then removes it and checks the original lockfile. It skips Core’s mirror timestamp file.

The [starter checks](../.github/actions/install-starter/action.yml) pack the pinned CLI. The PR builds the Drupal starter with Air and all colorways, switches skins, removes unused assets and reinstalls. Full tests adds Classic, Structure only with System and the Theming guide, individual and paired colorways, WordPress with Icon Browser alone and standalone Twig. Standalone essentials selects `--extras all`. The full standalone install starts without extras and checks that adding and removing `tools` restores the exact lockfile. Every install checks file ownership and excludes unselected extras.

CI compares `emulsify component list --json` with the lock and checks that all three [theme guides](agents/using-the-kit.md) install with the project’s component IDs. The docs tests resolve links at the guides’ installed paths.

CI adds the [two project files](existing-projects.md#3-enable-storybook-and-build) before installing the kit. The install checks verify that the CLI preserves them and installs the shared setup under `kit/`. The [Storybook check](../tests/cli/verify-storybook.mjs) opens the selected tools and guides in Chrome. On `--all` installs it also exercises Accordion with Enter and Space in Canvas and Docs.

Full tests opens each tool and guide in standalone essentials, checks the live examples and presses **Save draft** in Actions. It [builds each guide alone](../tests/cli/build-guides.sh) with essentials, audits standalone projects with and without guides, and checks that Drupal Classic keeps guide assets out of its runtime files.

The [editor check](../tests/cli/verify-editors.mjs) installs a real Skin Builder download from each parent and checks its compiled CSS. Full tests also verifies that an edited project from before the tools became optional keeps all three on upgrade, and checks unlayered builds in all skins. `node scripts/verify-sdc.mjs` checks output paths and rejects any stylesheet in `components/`, `dist/` or `.out/` that references a `--lightningcss-` variable without defining it. Run `node tests/cli/verify-structure.mjs` to check the built structure CSS.

Pages builds Storybook, Release checks versioning, and Create tokens runs only on manual dispatch.

## When a check fails

Open the failed job from the PR’s Checks tab. Read the first failing step and its story ID, skin and arguments. Download the layout or contrast JSON from the run summary when available. Check the job summary for any second measurement or recovered attempt. Run the affected command locally before changing a baseline.

After a runner or network failure, rerun only failed jobs and their dependents. Set `id` to the numeric ID from the run URL.

```sh
gh run view "$id" --log-failed
gh run rerun "$id" --failed
```

A reproducible failure needs a fix. Push it to start a new run. Each final job fails if a selected job failed or was cancelled.
