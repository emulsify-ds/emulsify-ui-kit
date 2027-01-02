# Storybook conventions

- Use the sidebar groups Welcome, Guides, Base, Layout, Components, and Examples in that order. Place component stories under `Components/<Component>` and token stories under `Base/<Topic>`.
- Use title case for each Storybook title segment, including MDX page titles.
- The standalone Storybook canvas supplies a main landmark. Set `parameters.hasPageMain: true` for a full-page story that renders its own main landmark.
- Build Base token previews from `src/base/tokens/tokens.json` and use the copy controls in `src/util/_copy-usage.twig` for token examples.
- Write Twig stories without JSX. Omit the story for components marked `noUi: true`. Use the `autodocs` tag and source `parameters.docs` from the sibling `.docs.js` file. Match any status tag to the component’s YAML. Put standalone MDX pages under `src/storybook/` and prefix their stylesheets with `sb-` for Storybook-only output.
- On component and layout Docs pages, show the title, subtitle and any status notice, then the live example. In the [kit preview](../config/emulsify-core/storybook/preview.js), keep `Primary` before `Description` so readers can try the component on the first screen. Follow the description with Controls and any additional stories.
- Export one Twig story per component or layout. Match its displayed name and ID suffix to the title’s final segment. CTA and Icon label their original stories **Twig** and keep the IDs `components-cta--cta` and `components-icon--icon`. Use the controls to show display options. Base, Teaser → Examples and the Form Inputs catalog can have multiple stories. Forms also has a Kitchen sink on backgrounds story that shows both variations together. Layout → Container has one extra story, Gradients, to compare None and Options 1–3 side by side with shared texture controls.
- A component with a [React version](react.md) also has `<name>.stories.jsx` beside its Twig story. Only that story file may use JSX in component stories. Keep the Twig story’s ID. For CTA, share the [curated controls](../src/util/storybookCta.js) between **CTA → Twig** and **CTA → React**. Limit both panels to the same display names so Storybook’s inferred React props stay out of the controls. Share its title, `autodocs` tag and `parameters.docs` so the same Docs page shows Twig first, then React. Set `parameters.emulsifyPrimaryOnly` to `true` on the Twig story so installed themes show it only once.
- Export one story named `React` from the JSX file. Its ID ends in `--react`, for example `components-cta--react`. Tag the default export `experimental` and say the React version is experimental in the story description, even for a stable Twig component. Use [StorybookContainer](../src/util/react/storybook.js) with the story context so the Twig Container follows the toolbar’s skin and colorway.
- Teaser keeps its configurable story and groups content and layout examples under Teaser → Examples. Workshops and Resources share the grid partial used on News Post and expose width and column controls. Each example follows the toolbar unless the example deliberately combines several backgrounds.
- Use `Components/Typography/Heading`, `Components/Typography/List` and `Components/Typography/Text` for the three typography stories. Typography groups them in the sidebar only. Keep their source in `src/components/heading`, `src/components/list` and `src/components/text`, with the schema group `Components`. Use the [new story and Docs IDs](migration-2.0.md#storybook) for links.
- Under Components → Forms, use Kitchen Sink Form to preview the whole form, Form Inputs for individual controls and states, and Search for the standalone search landmark and disclosure. Form Inputs groups related native variants with an Input Type control on Textfield, Checkbox, and Radio.
- Preview enhanced text tags in Textfield using Tags, and searchable native options and contact details in Select. Keep the native named input or select as the source of form values.
- Use `argsFromSchema()` to seed the fixture. Use only curated strings, numbers, booleans, or `null` as story args. Use camelCase for story-only args and map them to the fixture in the render callback so they stay out of the Twig context.
- Label visible controls and select options in title case. Add a description when the label needs context. Order groups as Appearance, Content, Behavior and include only the groups the story uses. Use `if` to hide controls that depend on another arg.
- Pass `componentName` to `createContainerWidthControls()`. Add `<Component> Width` when the component fills its container. Use the schema’s width default where it has one. Navigation labels use the schema name. Qualify generic labels such as `Style` with the component’s name, as in `Banner Style`.
- Choose **Container Colorway** and **Container Colorway Variation** in the toolbar. They follow Canvas and Docs across stories and skin changes. Keep all color choices out of story args and argTypes. Keep width, background, texture, alignment and spacing controls where they apply.
- Import `storybookContainerContext` from `src/util/storybookContainer.js`. Core calls it with the args and `storyContext.globals` available before Twig renders. Use `renderTwig(withStorybookContainer(render), { context: storybookContainerContext })` for a component without a section. For a section, pass the same context to `renderTwig(render, …)` and map `colorway` and `colorwayVariation` directly to its `__colorway` and `__colorway__variation` props. Keep one real Container at each intended boundary. [Accordion](../src/components/accordion/accordion.stories.js) · [Banner](../src/components/banner/banner.stories.js) · [Pull Quote](../src/components/pull-quote/pull-quote.stories.js)
- The installed roster sets labels, order and the initial selection. A retired name falls back to the installed default, then the first name, then System. Keep authored local selections, paired light and dark examples and forced-dark gradients. Link from MDX with `<a target="_top" href="./?path=/story/components-tags--tags&args=showColorAccents:!true&globals=colorway:blue-plate;colorwayVariation:dark">` to preserve the query.
- Run `npm run test:storybook-colorways` against the static build for first paint, direct links, stale selections, refresh and toolbar switches. [Colorway checks](styling.md#check-rendered-contrast)
- Keep **Colorway Builder**, **Skin Builder** and **Icon Browser** in that order in [storySorts](../config/emulsify-core/storybook/main.js). Use the toolbar for the skin, colorway and variation. Both builders share [editor controls](../src/base/_editor-controls.twig) and support installs without Form Input.
- **Guides → Skin Builder** edits one draft based on Air or Classic. Keep its live components after the controls in reading order, with **Skip Preview** and local jumps. Apply to add a tab-only Skin choice alongside installed skins. Use installed slugs such as `globals=skin:air` for links you share. Run `npm run test:skin-builder` from a static build. [Skin Builder](styling.md#skin-builder)
- **Guides → Colorway Builder** adds a single tab-scoped preview through the kit toolbar addon. Keep installed choices intact. Check the default and custom draft previews. Run `npm run test:colorway-builder` to compare the download and its preview. [Colorway Builder](styling.md#colorway-builder)
- When folding stories into controls, keep the existing snapshot cases and add a11y variant scans for the former views. The standard dark audit covers views that only changed the colorway variation.
- The preview loads `once()` for Drupal behaviors and the copy helper for Base token stories. A native button with `class="js-copy-trigger"` and `data-usage` containing the code snippet enables copying and status feedback.
- Keep the story entry beside its component. Put compositions that need other components in `src/storybook/examples/components/` and load them with an optional `import.meta.glob`. Installed stories must work with just their runtime dependencies. See [Tabs](../src/components/tabs/tabs.stories.js).
- Reserve Examples for full pages. Home lives in `src/storybook/examples/home.twig` and the other templates in `src/storybook/examples/pages/`. Compose them from public component IDs and layout paths. The page files stay in Storybook and outside the install manifest. Show individual section states through component or layout Controls. Share [section args](../src/util/storybook-section-states.js) with [browser checks](../scripts/storybook-cases.mjs) when a state needs dedicated coverage.
- Serve preview media from the Storybook origin. Use document-relative paths such as `./assets/video/flower.mp4` and `./embed/video.html` so they resolve on project sites. Integration examples in Docs can show external URLs as code.
- Link to files in `assets/` by document-relative URL. Never import them directly into a story. The dev server answers `/assets` requests before Vite, so an import that works in a build can receive an image where the browser expects JavaScript. A lazy `import.meta.glob` can list installed files. Only resolve its bundled URLs in a build loader when a starter omits the static files. Run `npm run test:storybook-dev` to check imports and both builders.
- Restart Storybook after adding a component because it discovers CSS at startup.

## Add a tool or guide

The kit previews all three [Storybook tools](existing-projects.md#choose-storybook-tools). In an installed project, run `emulsify extra add tools` for all three or `emulsify extra add skin-builder` for one. Restart Storybook.

For an installed project, [choose a guide by install name](existing-projects.md#choose-storybook-guides) or run `emulsify extra add guides` for all eight Patterns pages, Theming and Placement. [Enable Storybook and build](existing-projects.md#3-enable-storybook-and-build). Core discovers MDX in the `examples` root with Docs enabled. [Check the live examples](#verify-installed-previews) in the browser after building.

1. Add the story or MDX page, templates, styles, helpers and tests. Use an `sb-` stylesheet for optional styles so Base builds without the tool.
2. In [system.emulsify.json](../system.emulsify.json), add an item to the variant’s `extras.items`. Set `name`, `label`, `description` and `group`. Use `tools`, `guides` or declare a new group in `extras.groups`. List the item’s `files` and `directories`, including files nested under shared folders. List required components in `dependency`. Declare shared files in every extra that uses them. For example, both builders list `src/base/utility/sb-builder-controls.scss` so their button rows keep their spacing when installed separately.
3. Run `npm run test:contract`. Every declared path must exist. Shared code must work without extras. Each extra may require only its own files, shared code and the components it declares. Use `import.meta.glob` or Twig’s `ignore_missing` for optional previews.

List each guide’s MDX and styles explicitly. A pattern also needs its story, Twig template, both shared pattern modules and both shared stylesheets. Declare `src/storybook/guides/GuideLinks.component.js` for pages that use `GuideLinks`, including those that use it through `PatternCanvas`. It checks local links against `./index.json` and leaves “(not installed)” in place of missing destinations. An unreadable index leaves links intact.

For a library based on the kit, copy the tool’s or guide’s files, manifest entry and group, plus the components it needs and their dependencies. Replace the `emulsify-ui-kit:` prefix in component IDs with the library’s name, for example `my-library:cta`. Keep the `examples` root marked `"storybook": true` for guides. Check a fresh install with and without the extra.

## Patterns

Guides → Patterns covers Actions, Disclosures, Empty States, Forms, Listing Pages, Loading and Progress, Navigation and Notifications. See the [reuse index](design-decisions.md#reuse-index) when choosing components.

In `src/storybook/guides/patterns/`, start each MDX page with the need in one sentence and **Choose at a Glance**. Use an HTML table with **You Want To**, **Use** and **Not For**. Link each choice to its Docs. Keep sections to about 80 words each. Include a working example, then **Check Before You Ship** with three to six checks. Put **Drupal and WordPress** last.

Pair the page with a `.stories.js` file and a matching `.twig` template. Compose public components with `renderPattern`. Use `Guides/Patterns/Examples/<Title>` and `tags: ['!dev']` so the example stays in accessibility and visual checks while the sidebar shows only the guide. Use `PatternCanvas` with the indexed `storyId` and a descriptive `title`. It follows the toolbar, links to the standalone story and sizes the frame to the content between 120 and 720px. Taller stories scroll inside it.

After a Storybook build, run `node scripts/test-patterns.mjs` to check the tables, links and previews. Pass a directory to save the table screenshots. The Storybook and deep links job uploads them as `pattern-tables`. The docs test checks names and interactive coverage against the component index. Give each exception a reason in `tests/docs.test.mjs`.

## Example colorways

Full-page examples lock **Container Colorway** and **Container Colorway Variation**. Only a selected draft preview can override those globals. Removing it or choosing an installed colorway restores the page’s colors and locks. **Skin** applies to the whole page. [Unlayered previews](styling.md#cascade-layers) offer only the built skin. A direct link with colorway globals leaves the page intact. Returning to a component or layout restores the viewer's selection. Banner, Container, Tags and the Teaser grids follow both controls. Gradients always render in dark.

For a new full page, use `globals: pageGlobals` and spread `pageParameters` from [the shared page helper](../src/storybook/examples/pages/pages.preview.component.js) in its meta. Keep the outer Container on the installed default in light. Let matching sections inherit by omitting both inputs. Set a different section's colorway and variation on its existing Container or forwarded component props. Request background paint independently. Include a dark section and a second colorway. See [Home](../src/storybook/examples/home.twig).

[Examples → Home](../src/storybook/examples/home.twig) follows [emulsify.info](https://www.emulsify.info/). Hero opens the page with its own Sea Salt gradient and waves over a full-screen photograph. The two [feature grids](../src/storybook/examples/_home-features.twig) use equal-height Media Box cards on a Blue Plate gradient and Sea Salt dark with dots. Between them, six fictional brands share one row of inline SVG marks on Cast Iron light with the blueprint texture. Their names stay available to screen readers when the row narrows.

Text with Media pairs a local Gallery photo with a YouTube link on Sea Salt light. A lazy iframe can request its player as soon as the section approaches the viewport, even under a play overlay. Keep the link so scrolling the example makes no third-party requests. A Pilot Light dark Callout and a Sea Salt dark Footer close the page.

[Examples → News Post](../src/storybook/examples/pages/news-post.twig) keeps the article on the page colorway. Three captioned diagrams show how components reach Storybook and the two platforms. Its lead Media Box uses Sea Salt light, the Pull Quote uses Blue Plate light, and the closing Link Group uses Sea Salt dark. The Jump Menu links and the article’s H2 targets come from the same [section list](../src/storybook/examples/pages/news-post.yml), so they stay in reading order even before JavaScript runs.

Add the story ID to [the full-page list](../scripts/full-page-examples.mjs). The test suite checks this list against the metas. Browser checks measure each page once per skin, palette and viewport. Search Results also shows the empty state with `args=noResults:!true`. Avoid extra snapshots that vary only locked globals.

## GitHub Pages

The [Pages workflow](../.github/workflows/deploy-to-gh-pages.yml) runs `npm run storybook-build` on pushes to `main` and uploads `.out/` as an artifact. Only the default branch publishes to [GitHub Pages](https://emulsify-ds.github.io/emulsify-ui-kit/).

The site lives under `/emulsify-ui-kit/`. Use document-relative URLs such as `assets/images/logo-text-monochrome.svg` in stories and examples. A leading slash sends the browser to the domain root, outside the kit’s folder. `npm run test:layout` serves the build under the same path and fails on broken requests.

To check a branch, open **Actions → Deploy Emulsify site to Pages → Run workflow**, select the branch and run the workflow. On a feature branch, the build uploads its artifact and the deploy job is skipped. Use the [visual report](testing.md#review-visual-changes) to review a pull request.

## Verify installed previews

The CLI installs `config/emulsify-core/storybook/kit/` for every project, including Structure only. The [two project files](existing-projects.md#3-enable-storybook-and-build) load it when present and let Storybook start before the kit is installed. Keep project customizations alongside `kit/` so an update can refresh the shared files.

- [`kit/main.js`](../config/emulsify-core/storybook/kit/main.js) registers Docs and the toolbar addon. It keeps Core’s static directories for photos and other assets and serves the [local Embed frames](../config/emulsify-core/storybook/kit/embed/) under `/embed`.
- [`kit/preview.js`](../config/emulsify-core/storybook/kit/preview.js) sets up the skin, colorway and variation controls, including draft previews. It reads the installed colorway names, order and default from generated tokens. Canvas supplies a `main` landmark unless a story sets `parameters.hasPageMain`. Docs manages its own landmarks.
- The preview makes `Drupal.behaviors` and `once` available before direct story imports. It reads `project.platform` from `project.emulsify.json`. Core attaches behaviors for Drupal. For WordPress and standalone Twig, the preview loads the kit’s shim and attaches behaviors after render and when Controls replace the markup. The [site’s scripts](../README.md#load-component-behaviors-outside-drupal) load separately.

In Canvas and Docs, switch skin and colorway, check Hero’s photo and play Embed. Open Accordion directly and use Enter to expand an item and Space to collapse it. Repeat after changing a control and returning from another story. For accessibility scans, put Pa11y’s `axe.min.js` alongside both HTML files in the temporary build’s `embed/` directory. Load it with `<script src="./axe.min.js"></script>` inside each frame so axe can inspect its contents.

## Compare Storybook builds

For everyday changes, use the [visual comparison](testing.md#review-visual-changes). Put extra visual states in `visualPreviews()` in [storybook-cases.mjs](../scripts/storybook-cases.mjs), including the public control arguments and any readiness selector. Use [prepareState](../tests/visual/states.mjs) when a picture requires an interaction. Keep visual-only states separate from the contrast matrix.

Before upgrading Storybook or Core, save the inventory alongside the [computed style parity captures](styling.md#check-computed-style-parity). Keep the files outside the checkout. The inventory checks story and Docs IDs, sidebar order, toolbar choices, addon tabs, controls and Docs content in Chrome.

```sh
baseline=$(mktemp -d)
npm run storybook-build
npm run test:storybook-inventory -- --capture "$baseline/inventory.json"

# Upgrade, then rebuild and compare.
npm run storybook-build
npm run test:storybook-inventory -- --compare "$baseline/inventory.json"
```

Both inventory commands read `.out/` by default. Add `--storybook <dir>` to either command to inspect a separate static build. For example, if the older checkout lacks the inventory script, run the capture command from the newer checkout and point it at the older build. Review any differences and test affected links and controls in Canvas and Docs.

## Interface theme

Core supplies the manager theme, Mona Sans, and the light Docs theme. In [theme.js](../config/emulsify-core/storybook/theme.js), export the result of `createEmulsifyTheme()` from `@emulsify/core/storybook` directly. Pass only `brandTitle`, `brandImage`, `brandUrl`, and `brandTarget`. Restart the Storybook dev server after changing the branding.

Leave `parameters.docs.theme` unset so Docs follows Core. Skin and Container Colorway choices still apply to the stories embedded in Docs.

The [manager head](../config/emulsify-core/storybook/manager-head.html) preserves capitalization in Controls to match the group labels in Docs.

The [theme test](../tests/util/storybook-theme.test.js) checks the branding and manager contrast. Run `npm run a11y` to check rendered contrast in the sidebar, toolbar, Controls panel, search results, and Docs. Text needs 4.5:1 contrast and control boundaries and selection indicators need 3:1. Check keyboard focus in the sidebar, toolbar, and Controls panel.

Use document-relative asset paths such as `./assets/` in the theme, head files, and Welcome page so the build can run from a subpath. Use stable Storybook classes, IDs, roles, and ARIA attributes for CSS overrides. Scope preview overrides to Docs.

## Icons

Use Google's Material Symbols for new SVGs by default. Record the source and license for each added icon in [the icon provenance file](../assets/icons/README.md). **Icon → Twig** and the optional **Icon → React** preview the [installed SVGs](../src/util/storybookIcons.js) in the selected theme’s link color. Keep both tables free of prop controls. A filename copies a Twig include or JSX for its story. Use the same filenames for the CTA Icon options. To search for new artwork in an installed project, run `emulsify extra add icon-browser`, restart Storybook and open Guides → Icon Browser. Its Storybook-only font, names, and license live in `src/util/material-symbols/`.
