## Summary

Emulsify UI Kit 2.0 brings one Twig component library to Drupal, WordPress and experimental standalone Twig projects. Choose a skin for the design and a colorway for each section. Sites upgrading from 1.x need to update their templates, tokens and build paths.

## What's new

The [component index](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/src/components/components.json) lists 56 components (38 stable, 18 experimental) and 3 layouts — Container, Grid and Placeholder. Compared with 1.11.0, the last 1.x tag, there are 26 additions.

- New stable components include Aside, Detail List, Embed, Hero, Page Title, Stats Group, Tags and Teaser.
- New experimental components include Action Menu, Back to Top, Byline, Comments, Disclosure, Error Summary, Footer, Form Input, Gallery, Jump Menu, Language Navigation, Loading, Process List, Rating, Section Navigation, Slider, Tab Navigation and Tooltip.

| Area | What to try |
| --- | --- |
| React 19 | Try the experimental [Icon and CTA versions](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/react.md) with `emulsify extra add react` and `npm install react@19 react-dom@19`. Each Docs page shows Twig then React. Default installs omit JSX. `--extras all` includes React. |
| Drupal Canvas | [Place the kit’s components](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/canvas.md) with Emulsify Tools 2.3. Add a picture and link to Hero, drop two Disclosures into an Accordion and try the published page signed out. |
| Comments | In News Post, follow a date to its comment and choose Reply to reach the field. Try five levels of replies at 320px in Comments. |
| Rating | Compare 3.5 out of 5 in Air, Classic and Structure only. In Form Inputs, open Radio, choose Stars and change the score with the arrow keys. |
| Byline | Choose Three Authors in Preview. Tab through the names and publication date, then compare the default and small sizes. |
| Tooltip | Focus the icon-only Action Menu button for its name. Try the rich info button for an explanation and two actions. |
| Actions | Open the three-dot button in Records. The card names the program and explains each action. Delete has its own band. The program name links to Edit. To keep Edit visible elsewhere, put a separate CTA beside the button. Try the small size and danger tone. |
| Skins | Start with Air’s glass surfaces, elevation and motion categories. Choose Classic for the familiar design or [Structure only](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/2.0/159/README.md) for layout, System states and accessible controls without skin assets. Use the agent guides to [create a skin](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/agents/create-a-skin.md) and [create a colorway](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/agents/create-a-colorway.md). |
| Type | Air uses Mona Sans for body styles and keeps Source Serif 4 for Pull Quote. Classic uses variable Inter. Both skins serve local WOFF2 files. |
| Colorways | Try Cast Iron, Sea Salt, Blue Plate and Pilot Light in light and dark. Container layers textures and gradients over media. Unwrapped content follows System. |
| Installation | Select a skin and colorways with `--skin` and `--colorways`. Add [Storybook tools](https://github.com/emulsify-ds/emulsify-ui-kit#choose-storybook-tools) with `--extras tools`, [guides](https://github.com/emulsify-ds/emulsify-ui-kit#choose-storybook-guides) with `--extras guides` or choose individual extras. Keep the CLI lockfile so reinstalls preserve local edits. |
| Drupal and WordPress | Deploy generated Drupal single-directory components and shared assets without `src/`. Load the built styles and behaviors in a WordPress child theme. Keep preview media out of both deployments. |
| Navigation | Choose dropdowns or a viewport-wide mega menu in Main and Header. Open a group or press outside to dismiss it. Compact branches open independently. Use Tab Navigation for one or two rows of links between related pages. |
| Table | Compare records by row or column. Sticky headers and edge shadows guide scrolling. Records shows sorting links and selected rows. |
| Process List | Show numbered instructions or dated milestones. Fit short sequences across the page or alternate entries along a vertical timeline. |
| Tags | Compare soft, outline and plain labels beside a CTA or inside a Teaser. Use the × to remove a filter. [Update border hooks and removal links](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#tags). |
| Tabs | Align the heading, introduction and scrolling bar together. Air puts glass on the bar. Panels use the section’s colors. [Remove the display prop and update selectors](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#tabs). |
| Accessibility | Open Guides → Accessibility → Status for dated results by component, automated checks and known limitations. Try keyboard navigation, links into nested Tabs and Accordion panels, busy button announcements, reduced-motion fades and no-script views. CI checks motion in Chrome and exercises Offcanvas, Hero, Announcement, Date Picker and link underlines in Firefox. |
| Patterns | Choose components in eight guides. Try deleting and restoring a draft, correcting a form, resuming a report and sorting records. Each guide includes a decision table, checks and Drupal and WordPress notes. |
| Docs and tooling | [Enable Storybook 11](https://github.com/emulsify-ds/emulsify-ui-kit#3-enable-storybook-and-build) with two project files. Explore seven full pages and component examples in the public Storybook. Start from Air or Classic in Skin Builder, preview a named skin and download its .skin.json file. Create a colorway from five seeds, preview it across stories and download its token file. Rebuild DTCG tokens with Style Dictionary. |

## Requirements

The release requires Node.js 26.13.0 or later, `@emulsify/core` `^5.0.0`, Emulsify CLI 2.6.0 or later. The [Drupal](https://github.com/emulsify-ds/emulsify-drupal/releases) and [WordPress](https://github.com/emulsify-ds/emulsify-wordpress/releases) starters release after Core 5.0.0, CLI 2.6.0 and kit 2.0.0. Neither blocks publication. For Drupal, WordPress and standalone projects, [check the starter’s build tools](../existing-projects.md#2-install-the-kit-and-replace-the-build-tools).

Drupal sites need Drupal 11.3 or later in the 11.x series, or Drupal 12, with Emulsify 7.3 and Emulsify Tools 2.2 or later. Use 2.3 to offer the components in Drupal Canvas. Emulsify Tools resolves the kit’s Twig namespaces. The Components module is optional on Drupal 11.

WordPress sites use the Emulsify WordPress 2.1.0 parent and Timber 2.x. After upgrading the parent, [remove the kit’s two compatibility filters](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#component-ids). Keep the asset directories filter and behavior shim in the child theme.

## Breaking changes

[Upgrade in order](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#upgrade-in-order) or look up a specific change in the [index](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#breaking-change-index).

- [Update the toolchain and review GPL-2.0-or-later](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#requirements). [Back up edited files before upgrading a Drupal theme](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#upgrade-an-existing-1x-drupal-project).
- [Move Foundation to Base](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#paths-and-namespaces), [update cascade layers](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#cascade-layers) and [deploy the generated directories](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#deploy-the-drupal-build).
- [Choose a skin](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#choose-a-skin), [move color selection to Container](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#move-color-selection-to-container) and [map old tokens to roles](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#tokens).
- [Update container queries](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#breakpoints), [layout inputs](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#layout), [component IDs](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#component-ids) and [template props and slots](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#template-inputs).
- [Pass safe markup](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#escaping-markup-inputs), [group media inputs](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#grouped-media-props) and [update behavior selectors](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#javascript-hooks).
- [Replace Button and Link with CTA](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#button-and-link--cta), [Card with Teaser](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#card--teaser) and [Call to Action with Callout](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#call-to-action--callout). [Update Storybook links](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#storybook).
- List now checks `children.items` as an array or `null`. Validate nested entries in the application. Existing Twig calls still work.

## Before merging

- [x] **G2 · 131** — Keep this description and the squash message under release tests. Finalize both in R6.
- [x] **F1 · 132** — Both Emergency actions switch ink and fill together. [Painted contrast](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/styling.md#check-rendered-contrast) checks hover and keyboard focus in both directions.
- [x] **F2 · 133** — Accordion answers clear the toggle’s focus ring. The deep-link check covers keyboard and fragment navigation at normal and increased contrast.
- [x] **F3 · 134** — The opt-in Hero entrance plays once on cold loads. The motion check covers 320px and 1280px, including an early layout pass.
- [x] **F4 · 135** — Icons follow system colors. CI checks icon colors and control boundaries in light and dark forced colors and checks for newly clipped text at increased spacing in all three skins.
- [x] **136** — Serve local variable fonts, check script coverage and budget cold font requests on each Example. [Review font changes](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/migration-2.0.md#secondary-font).
- [x] **137** — Share hover and press guards across variants and check each component’s CSS size in every skin.
- [x] **F5 · 138** — Limit unlayered previews to the built skin and compare Canvas, Docs, direct links and both editors with standalone CSS.
- [x] **139** — Record the [public API](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/component-contract.md#public-api-baseline) and reject undeclared breaking changes in CI.
- [x] **140** — Clear high development-tool advisories, record the [remaining findings](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/2.0/integration-checks.md#dependency-review-after-step-140) and update CI actions.
- [x] **144–147** — Make Air's glass consistent: rims for each tint, one backdrop per panel, edges and depth by role, press feedback and panel entrances.
- [x] **148–160** — Refine components from the December review: motion, links, navigation, Table, Process List, Tags, Tabs, Loading, Colorway Builder, Structure only and the agent guides.
- [x] **161–163** — Add Tab Navigation and Action Menu, and run the strict render and the docs' Drupal recipes on Drupal 12.
- [x] **164–169** — Split CI checks, compare screenshots, review licensing, add Tooltip, build skins and document patterns.
- [x] **143 → 105** — Step 143 pinned [Core `447c6f3`](https://github.com/emulsify-ds/emulsify-core/commit/447c6f34899fcf1c78d295b4ca0e52e47d2b8dff) and [CLI `595facd`](https://github.com/emulsify-ds/emulsify-cli/commit/595facd5b138279a69f8179e8fdb337375efec6b). Step 105 [rechecked the merged candidate](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/2.0/integration-checks.md#integration-after-step-143), corrected Header Search and recorded the outstanding audits.
- [x] **170** — [#393](https://github.com/emulsify-ds/emulsify-ui-kit/pull/393) restored Skin Builder’s photos in development. The PR checks now import every indexed file and open both builders on the Storybook dev server.
- [x] **171** — [#394](https://github.com/emulsify-ds/emulsify-ui-kit/pull/394) fixed Header’s logo and moved layout checks under `/emulsify-ui-kit/`. The [feature branch run](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52808555150) uploaded Storybook and skipped deployment. Only the default branch publishes to GitHub Pages.
- [x] **172** — Fresh installs omit Icon Browser, Skin Builder and Colorway Builder. [CLI candidate `ddbb317`](https://github.com/emulsify-ds/emulsify-cli/commit/ddbb317b66d418dba5e25f40b8127c53babf17ef) supports individual tools, shared files, removal and upgrades from step 97.
- [x] **173** — [Core `4b79a96`](https://github.com/emulsify-ds/emulsify-core/commit/4b79a96e2e9ca5f2a72e22e56d146d8c4bf64fff) includes C9. Projects can install Theming, Placement and any of the eight Patterns pages independently. Missing destinations read “(not installed)”.
- [x] **174** — [H1–H4 scale with their container](../styling.md#type-roles). Classic’s H1 reaches 48px and respects the chosen size. Lead text uses a 1.5 line height. The layout check catches title size inversions and short words split across lines.
- [x] **175** — Air distinguishes field hints from entered text on hover and focus. Structure only separates CTA icons and Teaser details, and Disclosure adds space below its summary. Home and News Post replace placeholder artwork. Applied filters sit clear of the search banner. Welcome identifies the Figma file as 1.x.
- [x] **176** — Base and Layout require no components. Select components with their runtime dependencies or use `--all`. The kit keeps utility tests and multi-component examples out of installs and ships under 1 MB of [sample media](../asset-sources.md). [Refresh existing selections](../migration-2.0.md#reinstall-the-kit) to pick up the new paths.
- [x] **177** — The kit installs [shared Storybook configuration](../storybook-conventions.md#verify-installed-previews) under `config/emulsify-core/storybook/kit/`. Projects keep their own `main.js` and `preview.js` and can load the setup on all three platforms.
- [x] **178** — The render jobs apply the documented [platform defaults](../styling.md#platform-defaults) and compare computed styles on Drupal and WordPress pages with Storybook. WordPress also checks that its Button block keeps its fill.
- [x] **179** — Start with the [quick start](../../README.md#get-started), see live examples before component descriptions and use the [contribution guide](../../CONTRIBUTING.md) to propose changes.
- [x] **180** — Install [the theme guide](../agents/using-the-kit.md) with the skin and colorway guides. Use `emulsify component list --installed` to distinguish installed components from the full indexes. CI builds [CLI `694dac0`](https://github.com/emulsify-ds/emulsify-cli/commit/694dac0e38d363f98057b1cee30298babf74a892).
- [x] **181** — Add [Byline](../../src/components/byline/byline.docs.js) for articles, teasers and comments. [News Post](../../src/storybook/examples/pages/news-post.twig) places it in the Page Title description.
- [x] **182** — Show a score with [Rating](../../src/components/rating/rating.docs.js) and collect votes with the [Form Input](../../src/components/forms/form-input/form-input.docs.js) stars style. Both work without JavaScript.
- [x] **183** — Add [Comments](../../src/components/comments/comments.docs.js) for threaded discussions with a CMS form and pager. [News Post](../../src/storybook/examples/pages/news-post.twig) shows three comments and a reply.
- [x] **184-c** — Give nested values explicit types and list the [Drupal Canvas fields](../canvas.md) in each component’s own schema. CI checks that Canvas offers exactly 12 components after a cache rebuild.
- [x] **186** — Compare all 28 [React](../react.md) renders with Twig, check busy state through hydration and unmount, and verify that adding the extras leaves Drupal and WordPress build output unchanged.
- [ ] **G3 · 165 → R1** — Maintainer review (H5). Review the [candidate gallery](https://github.com/emulsify-ds/emulsify-ui-kit/actions/runs/52685517527/artifacts/18216981304) from Full tests and record approval. Use [Visual changes](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/testing.md#review-visual-changes) to review individual pull requests. Record the result in Accessibility status.
- [ ] **G4 · 142 → R1** — Maintainer review (H6). Run the [screen-reader sessions](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/2.0/screen-reader-sessions.md) with VoiceOver in Safari on macOS and NVDA in Firefox on Windows. Record the results in Accessibility status.
- [x] **G5 · R1** — [#392](https://github.com/emulsify-ds/emulsify-ui-kit/pull/392) added the indexed upgrade guide and recorded the H7 decision. The [Figma Community file](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/README.md#connecting-components-with-figma) stays labelled 1.x until synced. Use the 2.0 DTCG sources. Figma updates and Tokens Studio mapping checks remain outstanding ([#280](https://github.com/emulsify-ds/emulsify-ui-kit/pull/280)).
- [ ] **G1 · R2–R3** — Once Core 5.0.0 and CLI 2.6.0 publish, verify the kit with both npm releases, including extra selection, addition, removal and upgrade. Both starters follow kit 2.0.0.
- [ ] **R6** — Refresh the API baseline, reconcile the release record, archive the planning notes and verify the final candidate before merging.

## After 2.0: the starters

- [ ] **F6 · R4 and R5** — After kit 2.0.0, update both starters to Node 26, Core 5, the current token scripts and the [two Storybook files](../existing-projects.md#3-enable-storybook-and-build). For Drupal, fix the logo, shared libraries, Twig paths and layered defaults. Test a deployed page without source. For WordPress, layer global styles, load the behavior shim and limit component assets to those used on the page. Verify child overrides and prepare WP2. Test both with published packages.

## Verification

Read the [starter and upgrade rehearsal](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/2.0/integration-checks.md#r1-guide-rehearsal), [integration results and open findings](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/2.0/integration-checks.md#integration-after-step-143) and follow the [guide to PR and full tests](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/testing.md). Snapshot discovery alone does not count as visual approval.

## History

Earlier evidence is in this PR’s edit history and the roadmap’s [Completed work](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/docs/2.0/theming-refactor.md#completed-work).
