# Testing the UI Kit

Start with `nvm use` and `npm ci`. Run `npm run validate` for every change. Use the rows that apply to choose additional checks. For browser checks set `PUPPETEER_EXECUTABLE_PATH` to Chrome. On headless Linux use `EMULSIFY_TEST_HEADED=1 xvfb-run -a` before commands that exercise a pointer.

## Before pushing

| Change | Run locally |
| --- | --- |
| Markdown outside `src/` | `npm run validate` |
| Component, story, guide or component docs in `src/` | `npm run validate`, `npm run a11y` and the affected checks below in one skin. Check the rendered result, including keyboard use, visible focus, names, reflow at 320px and the no-script view. CI covers the other skins. |
| Markup, CSS or layout | Capture [parity](styling.md#check-computed-style-parity) before editing, then compare the same cases. Run `test:layout`, `test:forced-colors` and `test:text-spacing`. For paint changes, include `test:rendered-contrast` for the affected stories. |
| Interactions, glass or motion | Run `test:states`, `test:glass`, `test:pointer-light`, `test:motion` or `test:deep-links` as applicable. Check reduced preferences and touch. |
| Tokens, colorways, skins or Storybook | Build tokens, check contrast and run the relevant editor and toolbar checks. Compare inventory for changed controls, stories or Docs. |
| Install, dependency or CI | Run `npm run validate`, build Storybook, run the checks you changed and exercise the affected install or workflow. |
| Release record or publishing | Run `npm run validate`. Use `npm run test:release` for a quicker check while editing. |

Run `npm run tokens:build` and `npm run components:index` before pushing. Commit any generated changes. Run the commands again to verify a clean tree. CI reports differences and leaves your branch alone. Add the **full-tests** label once when a PR changing skins, colors, motion or installs is ready.

## Run one check

`npm run a11y` builds Storybook and verifies sidebar order itself. Other browser commands use the static `.out/` directory. Build once after source changes, then run just the command you need. For example, these commands check one skin, one group of stories and a single story respectively.

```sh
npm run storybook-build
npm run test:layout -- --skin classic --report /tmp/layout.json
npm run test:glass -- --shard 2/2
npm run test:rendered-contrast -- --skin air --stories '^components-gallery--gallery$' --examples
```

Use `--skin none` for Structure only. For a single palette mapping, add `--colorway sea-salt --variation dark` to the contrast command. Full pages use their authored sections. See [rendered contrast](styling.md#check-rendered-contrast) for the groups, thresholds and report format.

A shard is one part of an ordered set of checks. For example, `--shard 1/2` takes the first, third and subsequent odd-numbered cases. Omitting it runs all cases. Use `node scripts/a11y-variants.mjs --skin air --shard 1/2` to repeat an audit against an existing build. The first shard also checks the manager, Docs and colorway scope.

To reproduce Firefox locally, run `npx puppeteer browsers install firefox`, then `env -u PUPPETEER_EXECUTABLE_PATH npm run test:motion -- --browser firefox` or the same command with `test:states`. The Firefox selections exercise shared overlays, entrances, link underlines and Action Menu.

## Where checks run

[Tests](../.github/workflows/tests.yml) runs on pull requests. A newer push cancels the previous run. Only **validate** and the final **Checks passed** result run for Markdown changes outside `src/`. The PR from this repository’s `release-2.x` to `main` uses the source branch’s Full tests.

[Full tests](../.github/workflows/full-tests.yml) runs on pushes to `release-2.x` and `main` with four concurrent jobs per run. A later push to the same branch replaces the old run. Adding **full-tests** requests up to twelve jobs at once for the current PR commit. A push cancels an older request. If you need another full run after a fix, remove and reapply the label once the new commit is ready. Once the workflow reaches the default branch, it can also be started manually. **Full tests passed** reports the combined result.

[Step 164 timings](2.0/164/README.md) list every job, including setup and queue time. The following times are rounded estimates for individual checks on hosted runners. Jobs in the same workflow can overlap.

| Script or job | What a pass proves | Where | Typical time |
| --- | --- | --- | --- |
| `validate` | Lint, skin metadata, contracts, API, release, Sass, token contrast and Jest all pass. CI also checks generated files, both test themes, Storybook order and the built SDCs. | PR | 2–3 min |
| `test:contract` | Component and package contracts, guide links, scaffolds, generated map and byte budgets hold. | validate | 1 min |
| `test:api` | The manifest matches source. CI compares base to head and checks declarations in PR commits. | validate | seconds |
| `test:release` | Release notes, versioning and the proposed squash agree. | validate and Release | seconds |
| `test:sass` | Sass assertions and invalid input cases compile or fail as expected. | validate | seconds |
| `a11y` | Axe and painted checks cover default and interactive stories, variations, full pages, scope, manager and Docs. | PR, two shards each in Air and Classic, one Structure only | 5–10 min per job |
| `test:layout` | CLS, console, media requests, overflow, font coverage and cold font bytes meet the limits. | PR in Air, Full in Classic and Structure only | 5–10 min |
| `test:forced-colors` | Icons, boundaries and focus survive both forced color schemes. | Separate PR job in Air, with layout in Full | 1–2 min |
| `test:text-spacing` | Increasing text spacing introduces no clipping. | Separate PR job in Air, with layout in Full | 1–2 min |
| `test:states` | Hover, press, keyboard selection, menu and table interactions work. | PR, Chrome and Firefox | 3–10 min |
| `test:motion` | Paired entrances, exits, reduced motion and still fallbacks behave correctly. | PR, Chrome and Firefox | 3–8 min |
| `test:glass` | Air surfaces, controls, backdrop groups and fallbacks work without leaking into other skins. | PR, two shards | 4–7 min each |
| `test:pointer-light` | Pointer tracking and contrast under the highlight hold. | PR | 2–3 min |
| `test:storybook-colorways` | Canvas and Docs first paint, globals, URLs and skin switching agree. | PR | under 1 min |
| `test:colorway-builder` | A draft previews across stories and its download rebuilds with matching roles. | PR | under 1 min |
| `test:skin-settings` | Applied settings, drafts, skin isolation and component links work. | PR | under 1 min |
| `test:deep-links` | Copied URLs reveal nested Tabs and Accordion destinations and preserve history. | PR | under 1 min |
| `test:rendered-contrast` | Actual text and control edges pass at rest, through interaction midpoints and when settled. | Full, three skins with the installed palette and no settings | See [group times](2.0/164/README.md) |
| `test:palette-reach` | Both test palettes reach every installed mapping in light and dark. | Full | See [palette times](2.0/164/README.md) |
| `test:render-cases` and `test:compare-render` | Export Twig.js cases and compare deployed PHP output, including strict Drupal schemas. | PR for Drupal 11.4 Air and WordPress, Full for Drupal 11.4 Structure only and Drupal 12 Air | 2–5 min with setup |
| `test:parity` | Computed styles and geometry match a saved build. | Local, [capture and compare](styling.md#check-computed-style-parity) | Depends on selection |
| `test:storybook-inventory` | The sidebar, Controls and Docs match a saved build. | Local, [capture and compare](storybook-conventions.md#compare-storybook-builds) | Depends on build |

The [starter checks](../.github/actions/install-starter/action.yml) pack the pinned CLI. The PR builds the Drupal starter with Air and all colorways, switches skins, removes unused assets and reinstalls. Full tests adds Classic, Structure only with System, individual and paired colorways, WordPress, standalone Twig and both editors in an essentials install. It upgrades an edited step 97 project and checks unlayered builds in all skins. `node scripts/verify-sdc.mjs` checks output paths and `node tests/cli/verify-structure.mjs` checks the built CSS.

Percy checks relevant changes when configured. Without a token it verifies snapshot discovery. Pages builds Storybook, Release checks versioning, and Create tokens runs only on manual dispatch.

## When a check fails

Open the failed job from the PR’s Checks tab. Read the first failing step and its story ID, skin and arguments. Download the layout or contrast JSON from the run summary when available. Check the job summary for any second measurement or recovered attempt. Run the affected command locally before changing a baseline.

After a runner or network failure, rerun only failed jobs and their dependents. Set `id` to the numeric ID from the run URL.

```sh
gh run view "$id" --log-failed
gh run rerun "$id" --failed
```

A reproducible failure needs a fix. Push it to start a new run. Each final job fails if a selected job failed or was cancelled.
