# Emulsify UI Kit 2.0 roadmap

Coordinate the 19 refinement steps for the single Emulsify UI Kit 2.0.0 release.

## Decisions

- Node 24 LTS: .nvmrc 24, engines.node >=24.13.0.
- src/foundation becomes src/base, and the Twig namespace becomes @base.
- No clr() Sass function in 2.0. Components use color custom properties directly: var(--clr-{role}) and var(--clr-{role}-{variant}). Alpha uses color-mix().
- Themes are custom properties emitted by the token build. Markup sets data-component-theme="<theme> <light|dark>". The dark variation redefines the same role properties, so components never write their own dark overrides. 2.0 ships the default theme in light and dark.
- Spacing: space($px), keyed by pixel value. Scale: 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96, 120. Off-scale values are a build error.
- Breakpoints: sm 360, md 768, lg 1024, xl 1280, xxl 1440, plus md-down, lg-down, xl-down. breakpoint() emits container queries by default; $media: true emits a media query instead.
- 1.x token custom properties are removed with no aliases. Figma component token sets stop generating global custom properties; components expose local custom-property hooks instead.
- button and link merge into one cta component. Plain links are styled globally in base.
- call-to-action is renamed callout. card folds into the new teaser (teaser__style: card).
- New components: hero and teaser. No slider. Components may import an npm package only when their system.emulsify.json entry declares it in npmDependencies, which Emulsify CLI 2.5.0 or later installs. No 2.0 component needs one.
- Component names are singular when the component is one thing (icon, list, table). Groups keep plural names (tags, forms, stats-group, link-group).
- Layout primitives (container, grid, placeholder) stay in src/layout and are included by path, not as SDCs.
- Storybook-only helpers live in src/util and are never bundled into Drupal assets.
- Fix all 8 prop/slot name collisions, import the five forms partials, and fix the "[object Object]" token output.
- Single 2.0.0 release: this branch merges into release-2.x, and release-2.x is later squash-merged into main.

- Twig wiring uses `<block>__attributes: attributes.toArray()` for path includes and SDC IDs. PHP component render arrays pass `$attributes->toArray()` under the same prefixed prop in `#props`. Components avoid the generic `attributes` variable.
- Roots normalize `<block>__attributes` (including raw Drupal Attribute objects as a fallback), fold caller classes into `bem()`, and merge the resulting class list and other attributes back into the prop.
- Sections forward normalized `<block>__attributes`, with section-level attributes, to the outer container. Their own classes go in the inner element's map.
- Elements put `class: bem()` and other attributes in a named map directly above each tag. `add_attributes()` takes just that map or the root prop. Omit inline calls to `bem()` and literal class attributes. Use `null` for absent values and prefixed attribute props for partials.
- Every component and layout primitive exposes an optional `<block>__base_class`. Element BEM classes use it. Behaviors select only static `js-<block>` or `js-<block>__<element>` classes tied to the default block, with data attributes reserved for values, state, and variants.
- Apply the Twig convention in components, layout, Storybook, utilities, and base templates.

## Steps

- [x] 1 Tooling and hygiene
- [x] 2 Rules and checks
- [x] 3 Storybook infrastructure
- [x] 4 Base layer
- [x] 5 Tokens
- [x] 6 Layout primitives
- [x] 7 CTA
- [x] 8 Wave A: heading, text, blockquote, code, icon, image, list, video
- [x] 9 Wave B1: teaser, card, media-box, text-with-image, callout
- [x] 10 Wave B2: banner, announcement, stats-group, tags, status
- [x] 11 Wave B3: table, embed, audio-player, logo, link-group
- [x] 12 Wave C1: accordion, tabs, offcanvas
- [x] 13 Wave C2: navigation, search, forms
- [x] 14 Wave D: hero, header, page-title
- [x] 15 Cleanup
- [x] 16 Component npm packages (Emulsify CLI 2.5)
- [x] 17 Twig attribute convention
- [x] 18 Content components: detail list, resource list, aside
- [ ] 19 Docs, accessibility gate, ready for review

## Notes for later steps

### Step 2 contract baseline

`npm run test:contract` reported 547 violations across 30 component directories. The allowlist starts empty. Add a directory to it after bringing that component up to the contract.

| Component directory | Violations |
| --- | ---: |
| `accordion` | 19 |
| `announcement` | 19 |
| `audio-player` | 7 |
| `banner` | 23 |
| `blockquote` | 10 |
| `button` | 12 |
| `call-to-action` | 16 |
| `card` | 23 |
| `embed` | 30 |
| `header` | 10 |
| `link` | 16 |
| `link-group` | 23 |
| `lists` | 11 |
| `media-box` | 19 |
| `navigation/breadcrumbs` | 10 |
| `navigation/main` | 14 |
| `navigation/pager` | 17 |
| `navigation/social` | 9 |
| `offcanvas` | 27 |
| `page-title` | 74 |
| `search` | 12 |
| `stats-group` | 33 |
| `status` | 16 |
| `tables` | 14 |
| `tabs` | 13 |
| `tags` | 9 |
| `text` | 9 |
| `text-with-image` | 20 |
| `typography/heading` | 11 |
| `typography/text` | 21 |

The report also found 30 global violations. The `blockquote.component.yml` basename appears twice. The manifest lists seven entries without component metadata, omits 16 component directories, and has six dependency references to absent entries (`container` and `list`). Step 15 makes the global checks unconditional and makes hex colors a Stylelint error.

### Step 3 Storybook infrastructure

- Enable `autodocs` on refreshed stories and load prose from the sibling `.docs.js`. Examples/Basic demonstrates the Docs entry.
- Use `argsFromSchema()` for schema defaults and `withStorybookContainer()` for new appearance controls. Map args inside the render callback. Existing previews use `withStorybookPadding()` until their layouts are refined.
- The Storybook preview exposes `once()` for Drupal behaviors. Base token copy controls use native buttons with `data-usage` and the delegated clipboard helper.
- Welcome and examples live under `src/storybook/`. Their styles use the Storybook output bucket. Story IDs that changed are listed in the [migration guide](../migration-2.0.md#storybook).

### Step 4 Base layer

- Import the public Sass API from `src/base/`. Use `base.scss` for the global stylesheet and `@base` for Twig paths.
- Existing breakpoint calls use container queries. The Base stylesheet supplies the root fallback for standalone components. Use a closer size container when the component should respond to the width of its layout.
- Step 5 generates the breakpoint map and supplies `--clr-focus`. Step 6 migrates the raw layout widths and removes `_legacy-breakpoints.scss`.
- `npm run test:sass` exercises the public API. The build comparison for this step covers two renamed CSS paths, 15 new root spacing properties, the root query container, and the breakpoint changes.

### Step 5 Tokens

- Edit `src/tokens/figma.tokens.json` and run `npm run tokens:build`. The generated Sass maps, theme properties, and preview JSON live in `src/base/tokens/`. The Base previews use that JSON and native token copy buttons.
- Use `var(--clr-<role>)` with `data-component-theme="default light"` or `data-component-theme="default dark"`. Focus contrast against the theme background is 11.14:1 in light and 7.55:1 in dark. Check component-level foreground and background pairs as each component migrates.
- Use `typography($style)` for composite type declarations, the scalar type functions for individual properties, and `fluid-type($min-px, $max-px)` when a size should scale between the `sm` and `xl` viewport widths.
- Keep `legacy-1x.scss` frozen while components migrate. Step 15 removes that stylesheet. Preserve its property names as a contract test fixture before removing it so the check continues to reject 1.x tokens.
- Component and Storybook token sets remain in Tokens Studio. The build emits shared tokens exclusively. Use the [migration table](../migration-2.0.md#tokens) and local hooks when replacing old component properties.

### Step 6 Layout primitives

- Embed the container by path for sections. Forward the shared section props, use the four width values and `container__spacing`, and fill the `container__content` block. Omit the theme props to inherit the surrounding theme.
- The outer and inner container and grid wrappers establish size containers. Grid uses 1 track below `md`, up to 2 at `md`, up to 4 at `lg`, and the configured ceiling at `xl`. Keep items as direct grid children. Use Base/Placement when positioning parts of a component on a shared 12-track grid.
- Set `--content-width-narrow`, `--content-width`, `--content-width-wide`, or `--content-width-full` on an ancestor for local width limits. Scope `--grid-spacing` for a custom grid gap.
- Container, Grid, and Placeholder follow the enforced contract with `<name>.yml` schemas. Follow their Layout Docs tabs for examples. The CLI installs them through the layout directory.
- The [layout migration tables](../migration-2.0.md#layout) cover old widths, spacing modifiers, classes, and template props.

### Step 7 CTA and plain links

- Include `@components/cta/cta.twig` for calls to action. Set `cta__element: 'button'` for actions and opt into `submit` or `reset` using `cta__button_type`. Use `cta__text` for labels and `cta__content` for custom label markup. Use a plain anchor for text links. The [CTA migration table](../migration-2.0.md#button-and-link--cta) maps the legacy props.
- CTA uses inherited light and dark roles. Choose one appearance modifier from `primary`, `secondary`, `link`, or `clean`. The legacy icon partial remains in use until the icon wave. Button and Link remain available under Deprecated during the migration waves. Step 15 removes them.
- The Base anchor rule has zero specificity. Local selectors still win. Recheck `.text a` in Wave A, the card heading and CTA link styles in Wave B1, `.main-nav__link`, `.main-nav__placeholder`, `.breadcrumbs__link`, and `.social-nav__link` in Wave C2, and `.page-title__overline-link` in Wave D as their legacy `link` mixins are removed.
- Tags, Pager, Tabs, and Link Group have their own decoration rules. Verify inline links and navigation affordances when revising those selectors. Use the Base `link-underline` mixin when a local style needs the shared underline behavior.

### Step 8 Wave A primitives

- Use singular paths for Heading, Text, Blockquote, Code, Icon, Image, List, and Video. Heading uses an independent display modifier and optional plain link. Pass formatted Drupal content to Text, or use `text/_text.twig` to compose a single element.
- Inline icons use `@assets/icons/` and stable IDs from `icon__id`. The gallery is under Base/Icons. Declare the `assets` namespace in consuming themes that lack it.
- Use `image__src`, `image__alt`, and optional responsive or figure props when forwarding images from a section. Video supports titled embeds, caption tracks, and native controls with a motion-aware playback enhancement.
- The [migration guide](../migration-2.0.md#heading-text-blockquote-and-code) lists the removed paths, renamed props, and updated Storybook entries. Later component waves should reuse these primitives and update their manifest dependencies.
- Legacy browser findings to revisit include the Tags green label contrast in Wave B2, the Search mobile toggle name in Wave C2, and Page Title's Storybook layout control options in Wave D.

### Step 9 Wave B1 content sections

- Use Teaser with `teaser__style: 'card'` for existing Card compositions. Teaser sits directly in a grid cell and switches to inline layout based on its own width. Keep the heading as its single destination and use CTA labels as visual cues. Examples/Teaser grid shows both themes.
- Use `media_box__media_content` for composed media and the responsive image or video props for built-in media. Page Title passes the new image caption and credit fields. Keep checking its media presentation when refining Page Title in Wave D.
- Text with Image keeps copy first in reading order and uses the shared placement mixins for media alignment. For Text with Image and Callout, use the shared section props and pass up to two CTA items.
- Callout replaces Call to Action, including its Tokens Studio set name. The [migration guide](../migration-2.0.md#card--teaser) maps the props, slots, theme options, and Storybook entries.

### Step 10 Wave B2 notices and lists

- Banner uses shared container props and CTA items. Use a unique `banner__id` from the caller for the section anchor and heading label. Keep copy before media in source order.
- Announcement and Status expose native CTA dismiss buttons when their Drupal behaviors attach. Status separates dismiss controls from the live region and keeps severity labels visible.
- Stats Group keeps each label and value together in a description list. Tags uses list items with native links and theme foregrounds. The green tint contrast was checked in both themes.
- The [Wave B2 migration entries](../migration-2.0.md#banner) cover the updated props, slots, and styling selectors.

### Step 11 Wave B3 tables, media, and links

- Use the singular Table SDC and `@components/table/table.twig`. Supply a caption or a distinct scroll label. Drupal once activates the labelled keyboard scroll region when the table overflows.
- Use `embed__src` with `embed__title` for generated iframes. Trusted markup belongs in `embed__iframe` or `embed__content` and needs a title on every frame. Audio Player uses native playback controls and accepts a transcript link.
- Logo requires an explicit source and text alternative. Header uses the updated call. Link Group uses CTA anchors in a list, with a named navigation landmark when requested.
- The [Wave B3 migration entries](../migration-2.0.md#table) cover the new paths, prop names, and slot overrides.

### Step 12 Wave C1 interactive patterns

- Accordion and Tabs expose their content in server markup. Keep the Drupal behavior scoped to each instance and use caller-supplied IDs for relationships and fragments.
- Offcanvas uses native modal behavior for the modal type and a nonmodal dialog for panes. Use the separate body, footer, and trigger slots when composing a dialog. Keep trigger focus restoration and Escape handling when integrating with navigation.
- The Wave C1 accessibility audit ran the repository rules against all six stories. Browser checks also covered the opened panels and dialogs.
- The [Wave C1 migration entries](../migration-2.0.md#accordion) list the prop, slot, and behavior changes.

### Step 13 Wave C2 navigation, search, and forms

- Pass `main__items` and a stable, page-unique `main__id` from Header. Give Main Navigation a shrinkable wrapper so it can measure overflow and switch to the compact disclosure. Keep the Base menu and Main behaviors available when composing navigation.
- Use `search__form_content` for a rendered Drupal search form. Set a unique `search__id` when enabling Search's inline disclosure, and keep its input label available at all widths.
- Load `forms.scss` for the five field style groups. Keep Drupal field descriptions, error attributes, and native select markup when wiring Form API fields.
- The [Wave C2 migration entries](../migration-2.0.md#navigation-base) list the five CLI navigation entries and the changed props and slots. All seven component contracts are enforced. The repository accessibility audit covered all 16 Wave C2 stories.

### Step 14 Wave D page-level components

- Use Hero for a page or section introduction and set the heading level to match the page outline. Background playback uses Video's visible play and pause control and honors reduced motion. Keep meaningful video in the foreground with a title and captions.
- Header derives its dialog, navigation, and search IDs from `header__id`. Set `header__skip_target` to a focusable main landmark. On small containers Header moves the existing navigation into Offcanvas and keeps an inline fallback for browsers without JavaScript.
- Page Title owns one h1 and accepts rendered breadcrumbs, description, and media in separate slots. Supply secondary destinations through the CTA array or the page body.
- Examples/Home composes Hero, Teaser grids, and Callout. Examples/Basic pairs Header, Page Title, Breadcrumbs, Forms, and Callout. The accessibility audit covered the eight component stories and both composed pages. See the [Wave D migration entries](../migration-2.0.md#hero) for the changed props and slots.

### Step 15 Cleanup

- Button, Link, and the transitional token stylesheet are removed. Welcome uses CTA. The [migration guide](../migration-2.0.md#removed) covers the replacement tokens, components, and preview helpers.
- The contract checks all 36 SDCs, three layout primitives, and the manifest on every run. Its frozen fixture preserves all 394 removed properties for regression checks. Stylelint rejects hex colors in component SCSS.
- The CLI manifest registers the Base and Layout build roots and copies the shared helpers and local assets. Use `npm run inspect:components` to check the packaged namespaces and `npm run validate` before the final accessibility gate.

### Step 16 Component npm packages

- The installed component and layout source has no runtime npm imports. The Base reset uses a local copy of Normalize.css, and the Jest suites that need repository-only tools run from `tests/`. The manifest has no package declarations.
- The contract limits each package to one runtime component directory. The Core 4.5.2 probe produced shared ES module imports for two components, which Drupal's default SDC script attachment cannot load. Bare Sass `@use 'swiper/css'` bundled into the component stylesheet. See the [component npm package guide](../component-npm-packages.md) for the full build results.
- npm still publishes CLI 2.4.1 as the current version. In step 19, recheck availability. When CLI 2.5.0 or later is published, pin the same exact version in CI and the README, then add a post-install check for all declared packages in the starter's `package.json`.

### Step 17 Twig attribute convention

- Scaffold new components with `npm run new:component -- <name>`. Add `--section` to forward caller attributes and the shared layout props to Container. Use the [Twig conventions](../../AGENTS.md#twig-conventions) and refresh the markup snapshots.
- Pass `attributes.toArray()` at the Drupal integration boundary. Empty arrays passed SDC prop validation. Keep the existing nullable object schemas and the template fallback that converts raw Attribute objects.
- Preserve data attributes that carry values, state, or variants. Use static `js-` classes in behaviors, including when a caller overrides the BEM base class.
- The markup suite verifies the caller’s attributes appear together on the outermost element. Use Drupal to check caller classes containing punctuation because Storybook cleans those class names.
- Step 18 should use the scaffold for Detail List, Resource List, and Aside. Step 19 owns the documentation and accessibility gate and the Emulsify CLI pin follow-up.

### Step 18 Content components

- Use Detail List for labelled facts with one or more values per term. Resource List groups document links, optional dates, and file details. Both forward the shared section props and caller attributes to Container.
- Aside inherits its surrounding theme and reuses Detail List's description-list markup without a nested container. Name complementary panels with `aside__label` and keep actions outside `aside__list_content`.
- Include the three new [components](../migration-2.0.md#new-components) in the release documentation. All three Docs tabs and eight stories passed browser checks at narrow and wide widths. Step 19 covers the full release accessibility gate.
