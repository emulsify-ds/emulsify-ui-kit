# Emulsify UI Kit contributor guide

## What this is

Emulsify UI Kit is a public library of Twig components with Storybook and Drupal Single Directory Component metadata. Emulsify Core 4.5 builds it. The Emulsify CLI installs it into Drupal, WordPress, and standalone projects. Standalone Twig support is experimental in 2.0. [System manifest](system.emulsify.json) · [Standalone Twig requirements](README.md#standalone-twig)

## Setup and commands

Run commands from the repository root. `nvm use` selects Node 24 LTS from `.nvmrc`. The minimum version is 24.13.0. Run `npm ci` to install the locked dependencies.

Install the kit with Emulsify CLI 2.5.1 or later. [Installation commands](README.md#use-the-emulsify-cli)

| Command | Use |
| --- | --- |
| `npm run develop` | Start the asset watcher and Storybook together. |
| `npm run build` | Build Drupal components and assets with Vite. |
| `npm run storybook` | Start the Storybook development server on port 6006. |
| `npm run storybook-build` | Build Drupal assets and export static Storybook to `.out/`. |
| `npm run lint` | Run ESLint and Stylelint. |
| `npm test` | Run the Jest suite with coverage. |
| `npm run test:contract` | Check the component contract and report violations. |
| `npm run test:sass` | Run Sass True assertions and check Sass compilation errors. |
| `npm run validate` | Run lint, component contract checks, release tests, Sass tests, and Jest. |
| `npm run inspect:components` | Inspect components with Emulsify Core. |
| `npm run components:index` | Regenerate the installed component index. |
| `npm run a11y` | Build Storybook, verify the sidebar order, and audit stories, light and dark variants, and contrast in the manager and Docs. |
| `npm run test:layout` | Check the built Storybook in Chromium for layout shift, browser errors and warnings, failed local requests, cross-origin requests, and overflow at 320 CSS pixels. |
| `npm run tokens:build` | Transform Figma tokens and rebuild the generated token files. |
| `npm run new:component -- <name>` | Scaffold a component, its render test, and its manifest entry. Use `navigation/<name>` or `forms/<name>` for a nested component. Add `--section` for a Container wrapper or `--behavior` for a documented behavior stub. |

The Tests workflow runs validation, the WCAG 2.2 accessibility audit, the Storybook layout check, and CLI install checks for Drupal, WordPress, and standalone projects on pull requests. It builds starters with asset build scripts and renders the same component cases with Drupal's strict schema validation and with the Emulsify WordPress Twig runtime. It builds Storybook for Percy when the workflow detects relevant changes. GitHub Pages runs `npm run storybook-build`. Create tokens runs `npm run tokens:build`, and Release runs `npm run test:release`.

## Directory map

| Path | Purpose |
| --- | --- |
| `src/components/` | Component source, metadata, templates, styles, scripts, docs, stories, and the generated `components.json` index. |
| `src/base/` | Shared styles, Sass utilities, generated tokens, and Base stories. The Twig namespace is `@base`. |
| `src/layout/` | The container, grid, and placeholder layout primitives. Include these by path. |
| `src/tokens/` | Tokens Studio source and token build script. |
| `src/util/` | Storybook helpers, the behaviors shim for projects without Drupal, and runtime modules that one component's script imports, such as Form Input's date picker. Core doesn't build this directory by itself; a component's script bundles what it imports from here. |
| `src/storybook/` | Welcome, guides, and examples. The `examples` implementation provides the `@examples` Twig namespace. |
| `assets/` | Fonts, icons, images, audio, and video. |
| `config/` | Emulsify Core, Figma, Jest, and token build configuration. |
| `scripts/` | Component scaffold and repository scripts. |
| `tests/` | Repository-wide contracts, component and layout render tests, markup snapshots, Sass tests, and release checks. |
| `docs/` | [Design decisions](docs/design-decisions.md), [component npm package guide](docs/component-npm-packages.md), and [migration guide](docs/migration-2.0.md). |

Edit source files and regenerate output with the appropriate build. Leave `components/` and the generated `dist/` and `.out/` directories untouched by hand. Edit `src/tokens/figma.tokens.json` and run `npm run tokens:build` to update `_maps.scss`, `_custom-properties.scss`, and `tokens.json` in `src/base/tokens/`.

In an installed theme, read `src/components/components.summary.json` to choose a component or layout. Look up only its entry in `src/components/components.json` for its props, slots, styling API, and docs. For example, run `jq '.components[] | select(.name == "teaser")' src/components/components.json`. Check that the component is installed locally. Form its ID as `<theme machine name>:<name>`.

## Component contract

| Area | Rule |
| --- | --- |
| Files | A directory under `src/components/` with a `*.component.yml` is a component. Name `<name>.component.yml`, `<name>.twig`, `<name>.docs.js`, and `<name>.stories.js` after that directory. The layout primitives follow the same contract with `<name>.yml` in `src/layout/<name>/`. `<name>.scss`, `<name>.js`, `<name>.test.js`, and `_partials` are optional. |
| Schema | Set `$schema` to `https://git.drupalcode.org/project/drupal/-/raw/HEAD/core/assets/schemas/v1/metadata.schema.json`. Set a title-case `name`, a platform-neutral `description`, and the `group` for the directory. Use `Components/Navigation` for Navigation, `Components/Forms` for Forms and its children, `Components` for other components, and `Layout` for layout primitives. Set maturity using the [component status policy](#component-status). Give every prop `type`, `title`, and `description`. Provide `examples`, `default`, or `enum` for each prop except `*__base_class`, `*__blockname`, `*__modifiers`, `*__additional_classes`, and `*__attributes`. Omit `data:` keys. Use distinct prop and slot names and declare a prop for each entry in `required`. |
| Twig | Start with a `{# … #}` comment containing a one-line summary and a `Props:` section. Add `Slots:` when the schema declares slots. Give each prop and slot its own ` # - <name>: <description>` line using the schema description. Use stable IDs, plain data, Twig 3 core syntax, `bem()`, and `add_attributes()`. Keep CMS references in integration docs. |
| Stories | Include the `autodocs` tag and set `parameters.docs` from the sibling `.docs.js` module. Add the YAML status as a tag when it differs from `stable`. Omit the story for components marked `noUi: true`. Write stories without JSX. Set `parameters.hasPageMain: true` if a story supplies its own main landmark. |
| Docs | Use this heading order. `## Overview`, `## Anatomy & composition`, `## Variants`, `## Accessibility`, `## Content guidelines`, `## Integration`, `## Theming`, `## Changes from 1.x`. Include bulleted `### When to use` and `### When not to use` guidance under Overview, in that order. Include `### Testing checklist` under Accessibility and `### Drupal` and `### WordPress` under Integration. End Theming with the generated `### Styling API` from `componentStyling()`. Put component documentation in `.docs.js` and repository guides in `docs/`. Keep Twig imports out of `.docs.js`. |
| Behavior JS | Register a single `Drupal.behaviors.emulsify<Name>` per behavior file. Use `emulsify-` once keys and select elements by static `js-` classes. Declare each npm import in `npmDependencies` on every manifest entry whose install directory contains the file. |
| SCSS | Use color roles and omit hex colors and 1.x token custom properties. Declare package imports using the same rules as behavior JavaScript. |
| Global | Each `*.component.yml` has a unique basename. `system.emulsify.json` lists exactly the component directories and their actual include dependencies. Keep `src/components/components.json` in sync with the source. |

`npm run test:contract` enforces every component and layout contract, including global metadata and manifest checks. The fixture at `tests/fixtures/1x-token-names.json` preserves the removed property names for the SCSS check.

Link each alternative in the [reuse index](docs/design-decisions.md#reuse-index). In each linked component's Overview, name an alternative and explain when its markup or interaction fits better.

## Component status

The existing components stay `stable`. New components ship as `experimental`, which is the scaffold default. Promote a component to `stable` in a minor release after it has been used in a project, and record the promotion in the component’s docs.

| Status | Promise |
| --- | --- |
| `experimental` | A new component. Its props, markup, and styles can change in a minor release. Call out those changes in the release notes. |
| `stable` | Follows semantic versioning. Breaking changes require a major release and migration notes. |
| `deprecated` | Still works. Name its replacement in the docs and remove the component in the next major release. |
| `obsolete` | Removed. Reserved for components that have left the kit. |

Storybook reads maturity from the generated component index and shows a Docs notice and a sidebar filter tag for non-stable components. For a deprecation, set `thirdPartySettings.emulsify.replacement` in the component YAML to the replacement’s name and explain the transition in the docs.

## Refining a component

1. Bring its component YAML, Twig, SCSS, JavaScript, docs, and stories up to the contract.
2. Check accessibility against the baseline below and fix failures.
3. Add a Jest test for any logic. Keep tests that need repository-only tools under `tests/components/` or `tests/layout/`.
4. Use CTA for prominent actions and plain links in running text.
5. If it is a section, forward the container props using the shared contract below.
6. If it needs an npm package, follow [the component npm package guide](docs/component-npm-packages.md).
7. Update `system.emulsify.json` and [the migration guide](docs/migration-2.0.md) for the change.
8. Run `npm run components:index` and `npm run test:contract`. Include any index changes in the component's commit.

Start new components with `npm run new:component -- <name>`. Nested names such as `navigation/section` and `forms/<name>` set the component group, manifest path, and matching test directory. The SDC ID uses the last path segment. A navigation scaffold includes Base Navigation by ID and declares `navigation/base` in the manifest. Replace each `TODO(scaffold)` line with component-specific text before committing. The contract rejects this marker in any component file.

## Components with npm packages

- Declare packages on component entries and match the effective range in the root `package.json` dependencies. Name each package in the component's Integration section. The contract limits a runtime package to one importing component directory.
- When install directories nest, declare the package on each applicable component entry. The CLI follows component dependencies. Pin a package with one maintainer to its tested version, as Audio Player does for `@arraypress/waveform-player`. Upgrade the pin in its own PR and review the package diff there.
- Load package bundles as modules when the build hoists names to the top level. Form Input's `libraryOverrides` sets `type: module` on `form-input.js` for Drupal. Enqueue a built module in WordPress after loading the behavior shim.
- Installed stories, docs, and tests can import local files, Emulsify Core, and packages their component declares. Tests can also import Node built-ins. Keep Base and Layout runtime imports local. Shared helpers can import Emulsify Core.
- Follow the installation, review, and build instructions in the [component npm package guide](docs/component-npm-packages.md).

## Storybook conventions

- Use the sidebar groups Welcome, Guides, Base, Layout, Components, and Examples in that order. Place component stories under `Components/<Component>` and token stories under `Base/<Topic>`.
- Use title case for each Storybook title segment, including MDX page titles.
- The standalone Storybook canvas supplies a main landmark. Set `parameters.hasPageMain: true` for a full-page story that renders its own main landmark.
- Build Base token previews from `src/base/tokens/tokens.json` and use the copy controls in `src/util/_copy-usage.twig` for token examples.
- Use the `autodocs` tag and source `parameters.docs` from the sibling `.docs.js` file. Match any status tag to the component’s YAML. Put standalone MDX pages under `src/storybook/` and prefix their stylesheets with `sb-` for Storybook-only output.
- Export one story per component or layout. Match its displayed name and ID suffix to the title’s final segment. Use the controls to show display options. Base, Examples, and the Form Inputs catalog can have multiple stories.
- Teaser keeps its configurable story and groups fixed content and layout examples under Teaser → Examples. Each example exposes only the theme and theme variation controls.
- Under Components → Forms, use Kitchen Sink Form to preview the whole form, Form Inputs for individual controls and states, and Search for the standalone search landmark and disclosure. Form Inputs groups related native variants with an Input Type control on Textfield, Checkbox, and Radio.
- Preview enhanced text tags in Textfield using Tags, and searchable native options and contact details in Select. Keep the native named input or select as the source of form values.
- Use `argsFromSchema()` to seed the fixture. Use only curated strings, numbers, booleans, or `null` as story args. Use camelCase for story-only args and map them to the fixture in the render callback so they stay out of the Twig context.
- Label visible controls and select options in title case. Add a description when the label needs context. Order groups as Appearance, Content, Behavior and include only the groups the story uses. Use `if` to hide controls that depend on another arg.
- Pass `componentName` to the Container control helpers. Every story has `<Component> Theme` and `<Component> Theme Variation`. Add `<Component> Width` when the component fills its container. Use the schema’s width default where it has one. Navigation labels use the schema name. Qualify generic labels such as `Style` with the component’s name, as in `Banner Style`.
- For components that do not render a section, pass a `withStorybookContainer()` callback to `renderTwig()`. Sections map width and theme args to their own props and enable the themed background. [Accordion](src/components/accordion/accordion.stories.js) · [Banner](src/components/banner/banner.stories.js) · [Pull Quote](src/components/pull-quote/pull-quote.stories.js)
- When folding stories into controls, keep existing Percy snapshot names and add a11y variant scans for the former views. The standard dark audit covers views that only changed the theme variation.
- The preview loads `once()` for Drupal behaviors and the copy helper for Base token stories. A native button with `class="js-copy-trigger"` and `data-usage` containing the code snippet enables copying and status feedback.
- Examples → Sections renders the Twig recipes from `src/storybook/examples/sections/` and displays the same files with Vite's raw imports in Docs. Examples page templates live in `src/storybook/examples/pages/`. Build both from public component IDs and layout paths. The example files stay in Storybook and outside the install manifest.
- Serve preview media from the Storybook origin. Use document-relative paths such as `./assets/video/flower.mp4` and `./embed/video.html` so they resolve on project sites. Integration examples in Docs can show external URLs as code.
- Guides → Patterns documents how to combine components for notifications, disclosures, empty states, and listing pages. Keep the pattern pages in `src/storybook/guides/patterns/` and use existing story IDs for their light and dark previews.

### Interface theme

Edit the manager and Docs palettes in [theme-colors.js](config/emulsify-core/storybook/theme-colors.js). The [theme test](tests/util/storybook-theme.test.js) checks 4.5:1 for text and 3:1 for control borders, focus indicators, selection states, and icons. Run `npm run a11y` to check rendered contrast in the sidebar, toolbar, Controls panel, search results, and Docs.

Use document-relative asset paths such as `./assets/` in the theme, head files, and Welcome page so the build can run from a subpath. Use stable Storybook classes, IDs, roles, and ARIA attributes for CSS overrides. Scope preview overrides to Docs.

### Icons

Use Google's Material Symbols for new SVGs by default. Record the source and license for each added icon in [the icon provenance file](assets/icons/README.md). Components → Icon previews the installed SVGs through the Icon SDC in the selected theme's link color. Guides → Icon Browser helps you find artwork to add. Its Storybook-only font, names, and license live in `src/util/material-symbols/`.

## Twig conventions

- Use Twig 3 core filters, functions, and tags, plus `bem()` and `add_attributes()`. Keep CMS filters, functions, object methods, render-array keys, and CMS terminology out of component Twig, including comments.
- Pass plain maps, lists, and scalar values from the integration. Convert CMS attributes to a plain map for `<block>__attributes`. Pass links as URL strings and text. An empty item URL renders unlinked text.
- Import `@base/_url.twig` to check each `href` or `src` the template sets. Pass the schemes that field accepts to `is_safe()`. The macro returns a marker. Keep the original URL when it passes, use `null` when it fails, and let `add_attributes()` escape it. Integrations supply safe values in caller-owned attribute maps and URL candidate lists.
- Give translatable UI strings `<block>__<thing>_label` props or `<block>__<thing>_text` for visible copy. Repeat the English default in the schema and in Twig's `default` filter. Forward labels into partials from their parent. Translate labels before passing them to the component.
- Prefix props with the block name in `snake_case`.
- A main template reads its declared props and slots, local variables, macro arguments, and Twig's special variables `loop`, `_self`, and `_context`. Map CMS variables to the declared inputs in the integrating template.
- Express variants with data attributes and keep the markup structure consistent across variants.
- Derive IDs from a stable prop. Avoid `random()`.
- Include a component's main template as `'emulsify-ui-kit:<name>'`. Take the name from the component's schema basename, for example `'emulsify-ui-kit:main'` for `navigation/main`. Emulsify CLI 2.5.1 or later rewrites quoted IDs to the installed project's machine name.
- Keep `@layout/…` paths for layout primitives, `@components/…` paths for partials, and their existing paths for Storybook-only templates. Keep `with_context: false` on include calls and `only` on include tags.
- Name slots `<block>__<thing>_content` and keep their names distinct from props. A component's main template defines blocks for its declared slots. Each slot block prints its own slot variable and can supply fallback markup. Capture child content with `set` and pass it to `include()` as a named slot variable. Integrators and Storybook templates can also override a slot block with `embed`.

### Wiring

In a Drupal template, convert the caller's Attribute to a plain map and translate any UI labels you pass.

Use rendered fields for markup props and slots. Map stored values to plain props when their types match the schema and the field is available to the viewer. When mapping stored values, render the fields once so their cache metadata and attachments bubble. Exclude any fields you pass directly for rendering.

```twig
{% set rendered = content|without('field_body')|render %}
{{ include('emulsify-ui-kit:offcanvas', {
  offcanvas__attributes: attributes.toArray(),
  offcanvas__heading: content.field_heading.0 is defined ? node.field_heading.value : null,
  offcanvas__content: content.field_body,
  offcanvas__close_label: 'Close'|t,
}, with_context: false) }}
```

The example shows a source ID. In a theme that the CLI has installed, use its component ID, such as `'my_theme:offcanvas'`. For a PHP component render array (`#type` set to `component`), pass a plain array in the prefixed prop under `#props`, using `$attributes->toArray()`. Empty maps pass SDC prop validation. When the component replaces an entity wrapper, keep the `title_suffix` contextual-links placeholder inside that component's `contextual-region`. Verify the actual attachment, contextual links, and Layout Builder markup in Drupal.

In WordPress, prepare plain data in PHP and pass it to Timber. For example, set `$context['close_label'] = __( 'Close', 'my-theme' );`. Use the installed project's machine name when wiring the source ID example in your theme.

```twig
{% include 'emulsify-ui-kit:offcanvas' with {
  offcanvas__attributes: { id: 'filters-drawer-wrapper' },
  offcanvas__heading: drawer_heading,
  offcanvas__close_label: close_label,
} only %}
```

### Root

Default the component's `<block>__attributes` prop to `[]`. Feed existing caller classes into `bem()` before merging. Default `<block>__base_class` to the component's stock block class. When `<block>__blockname` is set, keep the effective base class alongside the nested BEM name. Add a static `js-<block>` extra class when the root has a behavior.

<!-- root-pattern -->
```twig
{% set offcanvas__base_class = offcanvas__base_class|default('offcanvas') %}
{% set offcanvas__attributes = offcanvas__attributes|default([]) %}
{% set offcanvas__classes = offcanvas__attributes.class|default([]) %}
{% if offcanvas__classes is not iterable %}
  {% set offcanvas__classes = [offcanvas__classes] %}
{% endif %}
{% set offcanvas__classes = offcanvas__additional_classes|default([])|merge(offcanvas__classes)|merge(offcanvas__blockname ? [offcanvas__base_class] : [])|merge(['js-offcanvas']) %}
{% set offcanvas__attributes = offcanvas__attributes|merge({
  class: bem(offcanvas__base_class, offcanvas__modifiers, offcanvas__blockname, offcanvas__classes),
}) %}
<div {{ add_attributes(offcanvas__attributes) }}>
```

### Sections

Default `<block>__attributes` to `[]` and merge any section-level attributes before forwarding the map as `container__attributes`. The Container emits the caller's ID, classes, data, and contextual-link attributes on the section's outermost element. Keep the component's BEM classes and its behavior hook on an inner element.

Announcement places `js-announcement` on the outer section because its dismiss behavior hides the whole band. Its BEM block stays on the inner element.

<!-- section-pattern -->
```twig
{% set banner__base_class = banner__base_class|default('banner') %}
{% set banner__attributes = banner__attributes|default([]) %}
{% set banner_heading_id = banner__heading and banner__id is not empty ? 'banner-heading-' ~ banner__id : null %}
{% if banner_heading_id %}
  {% set banner__attributes = banner__attributes|merge({ 'aria-labelledby': banner_heading_id }) %}
{% endif %}
{% set banner_panel %}
  {% set banner__inner_attributes = {
    class: bem(banner__base_class, banner__modifiers, banner__blockname, banner__additional_classes|default([])|merge(banner__blockname ? [banner__base_class] : [])),
  } %}
  <div {{ add_attributes(banner__inner_attributes) }}>
    {# Render the section heading with banner_heading_id and add the content. #}
  </div>
{% endset %}
{{ include('@layout/container/container.twig', {
  container__element: 'section',
  container__attributes: banner__attributes,
  container__id: banner__id,
  container__content: banner_panel,
}, with_context: false) }}
```

### Elements

Define one map per element directly above its tag, including inside loops. Set `class` using `bem()` and use `<block>__base_class` as the block argument.

```twig
{% set offcanvas__dialog_attributes = {
  id: offcanvas__id,
  class: bem('dialog', [], offcanvas__base_class, ['js-offcanvas__dialog']),
  'aria-labelledby': offcanvas__heading_id,
  'data-offcanvas-type': offcanvas__type,
} %}
<dialog {{ add_attributes(offcanvas__dialog_attributes) }}>
```

- Pass a single named `<block>__attributes` or `<block>__<element>_attributes` map to `add_attributes()`. Component templates never reference the generic `attributes` variable, print `{{ bem() }}`, or write literal `class="…"`.
- Use `null` for absent attributes. Give partials their own prefixed attribute prop when a caller needs to pass attributes. For example, use `input__attributes` for `_input.twig`.
- Add `js-<block>` and `js-<block>__<element>` hooks through `bem()` extra classes. Name them after the default block and select only these classes in behaviors. Use data attributes for values, states, and variants.
- Follow [Offcanvas](src/components/offcanvas/offcanvas.twig) for a root and [Banner](src/components/banner/banner.twig) for a section. Scaffold a component with `npm run new:component -- <name>` or add `--section` for the container pattern. Capture the new component’s markup snapshots with `npm test -- --updateSnapshot --runTestsByPath tests/markup/markup.test.js`.

## Shared prop contracts

Every optional prop in a component or layout schema accepts `null`. Include `null` in an optional prop's `enum` as well as its type. The component contract checks this across both kinds of schema.

Name each boolean prop for what `true` does. Use one of these forms.

- Use the HTML or ARIA attribute or attribute token it mirrors, such as `open`, `required`, `expanded`, `autofocus`, or `no_download`.
- Use `show_<part>` for a part it adds or a surface it paints, such as `show_heading`, `show_caption`, or `show_background`.
- Use an adjective for a role or state, such as `decorative`, `dismissible`, `searchable`, or `sticky`. A noun used as an adjective can name a role, as `background` does in the `hero__video` object.
- Use a verb phrase for a behavior it enables, such as `animate`, `close_on_escape`, `open_in_new_tab`, or `collapse_submenus`.

Use an enum for a choice between named options such as position. Reserve names that read as colors, sizes, or URLs for their corresponding types. A boolean prop may also accept `null`. Keep other value types in separate props. The contract checks the names and types in both schema kinds, including nested props.

| Props or slot | Use |
| --- | --- |
| `<block>__ctas` | Render up to two `{ content, url, icon?, icon_position? }` items with `cta`. Map `content` to `cta__text` and forward the other item keys to their `cta__*` props. |
| `<block>__image`, `<block>__video`, `<block>__logo` | Pass one nullable object per media component, with keys such as `src`, `alt`, or `sources` from Image, Video, or Logo. |
| `<block>__media_content` | Provide this slot for composed media. |
| `__width`, `__theme`, `__theme__variation`, `__show_background`, `__spacing`, `__id`, `__container__modifiers` | Prefix each with the block name and forward through the shared container contract. |
| `__base_class` | Replace the component's root and element BEM classes with names the theme styles. Static `js-` hooks keep the stock block name. |
| `__blockname` | Nest the root under a parent BEM block. The root carries `<parent>__<base>` and any nested modifier classes alongside `<base>`. |
| `__additional_classes` | Add classes to the component's BEM root while keeping its existing names. |
| `__modifiers`, `__attributes` | Supply BEM modifiers or a plain map of caller attributes. |
| `__heading`, `__heading_level` | Prefix each with the block name. Support heading levels 2–6. |

Declare forwarded media as closed objects with `additionalProperties: false`. Copy the supported leaf prop definitions onto unprefixed keys, and map each key explicitly when including the leaf. Keep parent-specific defaults in the template. Hero also accepts the parent-only `background` key in its video object.

Include `@layout/container/container.twig` for sections and forward the shared props to the corresponding `container__*` keys. `__container__modifiers` maps to `container__modifiers`. Use `narrow`, `content`, `wide`, or `full` for width. Set vertical spacing through `container__spacing` and keep modifiers for component-specific classes. Capture the composed markup and pass it as `container__content`. For repeated items with equal or focused columns, include `@layout/grid/grid.twig` and pass the direct grid items as `grid__content`.

Include `'emulsify-ui-kit:cta'` for calls to action. Use an anchor for navigation, a button for actions, and a span for a presentational label inside a linked composite. Use a plain anchor for text links. The Base stylesheet provides their color, underline, and focus styles.

Build every component navigation landmark by including `'emulsify-ui-kit:base'` by ID. Pass the extender’s BEM block, its items or the items slot, and the prefix and suffix slots when needed. Keep visual styles in the extender. Base Navigation is internal (`noUi: true`) and has no Storybook story.

Base Navigation offers `base__compact_width` for a responsive root disclosure, `base__submenu_start: 'active-trail'` to open the current branch and preserve submenu choices, and `base__max_levels` to limit a tree’s depth. Section Navigation uses those options for its compact layout and three-level tree.

Use `base__scroll_overflow: true` for a horizontal row that must stay on one line. Breadcrumbs starts at the current page with `base__scroll_start: 'end'` and the Jump Menu bar follows the current section. Base's styles remain structural except for these opt-in scroll controls. Set `--base-scroll-control-background` to match the row's surface where it differs from the page background.

Use [Jump Menu](src/components/navigation/jump-menu/jump-menu.docs.js) for links to headings or sections on the current page. The default list suits formatted text. Pass `jump_menu__items` for a list that sits above its targets at any width, so its links are available on first paint and without JavaScript. A list that always sits beside its targets can generate links from the page. Choose `jump_menu__layout: 'bar'` for a single row of short links on a page built from several components. Place one bar in a parent that contains all its destinations. Set `jump_menu__targets: 'sections'` to scan elements with `data-jump-menu-label`, or pass `jump_menu__items` when the bar may find too few targets. Set `--jump-menu-sticky-top` on the document root for a bar or a shared ancestor for a list, allowing room for any sticky header.

Use [Language Navigation](src/components/navigation/language/language.docs.js) to link to translations of the current page. Supply names in their own languages with BCP 47 language tags and keep the current language unlinked. The visual badges use the primary language subtag. Set a distinct landmark label and ID when it appears in both Header and Footer.

Place [Back to Top](src/components/back-to-top/back-to-top.docs.js) after long content. Provide an explicit focusable fragment target such as `id="top" tabindex="-1"` before the page’s first keyboard control. Leave space at the content end for the link. Smooth scrolling applies to ordinary activation when the reader allows motion.

Place [Footer](src/components/footer/footer.docs.js) after the main landmark and outside sectioning elements so its native footer is exposed as contentinfo.

### Markup props

Print markup props and slots normally, with the runtime's autoescape. Component and layout templates never use `|raw` on a prop or slot. Pass a rendered field or processed text from Drupal. In WordPress, sanitize prose in PHP with `wp_kses_post()` and capture the sanitized value in an integrating Twig `{% set %}…{% endset %}` block. Emit the already sanitized value with `|raw` inside that capture so it is safe with either autoescape setting. In standalone Twig, use a site-approved HTML sanitizer before the same capture. Never mark a plain field value safe.

Emulsify WordPress 2.0.0 enables HTML autoescape through Timber. The Twig.js preview leaves autoescape off. [Markup props design decision](docs/design-decisions.md#markup-props)

Annotate markup props, including nested members, with `contentMediaType: text/html` and `x-formatting-context: block`. Match the schema description, Twig input comment and component Docs to one of these sentences.

- Rich text, formatted like Text. Pass a render array or sanitized markup marked safe; plain strings are escaped.
- Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped.

Describe what each slot accepts and state that it is not formatted. Text formats its prop and its slot. The sole exception is `text__formatted_content`, which replaces `text__content` inside the formatted Text wrapper.

Apply `formatted-text` only to a wrapper containing a formatted rich-text prop or Text's formatted slot. Name a dedicated wrapper `<block>__text` or after its prop, as in `.disclosure__excerpt`, and use `:where()` so embedded components keep their own styles.

Use the Base table styling mixin for Table and for tables in formatted text. Keep editor figures and authored scroll wrappers inside the text width. For keyboard access across browsers, give an overflowing authored wrapper `tabindex="0"` and name the region from its caption. Keep these rules off embedded Table and Embed components.

For prose within an unformatted content area, use its dedicated rich-text prop or include Text with `text__spacing: 'none'` and `text__width: 'full'`.

Use [Process List](src/components/process-list/process-list.docs.js) to give numbered steps or dated milestones their own headings. Use [Summary Box](src/components/summary-box/summary-box.docs.js) to highlight key points in a named region within the main content. The rich-text props use Base prose formatting. Rendered items and body slots keep their own styles.

Teaser places its primary destination on the heading. Use `teaser__file` and `teaser__links` for independent actions. Navigation is the only preset that stretches its heading link to the entire card, and its heading is its sole interactive element.

Teaser styles work in both layouts. Postcard cuts plain photos on its inverse surface and Spotlight overlaps plain photos with its raised panel. Publication covers, captioned or credited images, and composed media retain their full edges. For events, pass a machine-readable `datetime` and a full localized `label` in `teaser__date`.

Use [Slider](src/components/slider/slider.docs.js) for a short collection of rendered items in one native scrolling row. The integration supplies each slide's media, Teaser, or other content. Slider uses CSS Scroll Snap and stays scrollable without JavaScript. Use [Gallery](src/components/gallery/gallery.docs.js) for image thumbnails with larger views and Grid to show an entire collection at once.

Compose search results and filtered collections with a filter form that has an explicit Apply button, Tags in its removable style for applied filters, results such as a Grid of Teasers, and Pager. Build each removal URL in the integration and announce the new count after AJAX replaces the results.

## JavaScript documentation

Begin each JavaScript file with a JSDoc `@file` block. In behavior files, name the static `js-` hooks, the data attributes read, and how the behavior handles keyboard input, focus, and ARIA state. Describe its `Drupal.behaviors` registration, `once()` keys, and cleanup.

Register one `Drupal.behaviors.emulsify<Name>` per behavior file. Derive `<Name>` in PascalCase from the root `js-` block. For example, `js-main-nav` registers `emulsifyMainNav`. Use `emulsify-<block>` or `emulsify-<block>-<purpose>` keys in `once()` and its helper methods. Keep the root `js-` block and behavior name stable when a caller overrides `__base_class`.

Jump Menu resolves the caller’s content region and targets through `jump_menu__source` and `jump_menu__section_selector`. It locates its own landmark, list, and links through static `js-` hooks.

The existing `emulsifyMenu` behavior measures opt-in scrollers through `js-menu__scroller` and reports their available edges in `data-menu-scroll-state`. Dispatch a bubbling `emulsify:menu-reveal` event on a link in the row to bring it clear of the scroll buttons. Base moves the row and preserves the page's scroll position.

Name a component’s stylesheet and behavior after its SDC ID, or list the built file paths in `libraryOverrides` so Drupal attaches them. In SDC metadata for a component with behavior scripts, list `core/drupal` and `core/once` in `libraryOverrides.dependencies` so Drupal loads both before the script.

Use [Disclosure](src/components/disclosure/disclosure.docs.js) for a single expandable section within body content or a form. Its native `details` and `summary` handle the interaction.

For a button-driven disclosure, include CTA by ID with `cta__element: 'button'` and the region ID in `cta__controls`. By default, render the region visible and let CTA show the button and apply `cta__expanded` and `cta__collapse` on attachment. To render the toggle from the first paint, pass `cta__attributes: { hidden: false }` and render the region in the state announced by the toggle. Accordion does this and uses CSS to keep the panels readable without JavaScript. Set `cta__close_on_escape` to dismiss on Escape and return focus.

The `emulsifyCta` behavior attaches to `.js-cta` with `emulsify-cta-toggle`. It emits bubbling `emulsify:toggle` on the button after initialization and each state change, with `detail: { expanded, region }`. Other behaviors request state changes by dispatching `emulsify:set-expanded` on the button with `detail: { expanded }` using a boolean, and use the notification to handle either attachment order. CTA owns the button’s `aria-expanded` and the region’s `hidden` state.

Forms adds `js-forms__range` and `js-forms__file` through its input partial. `emulsifyForms` adds range feedback and highlights file drags. `emulsifyFormInput` enhances opted-in text inputs and selects through `js-form-input__combobox`. Use the Form Input library for the combobox enhancement and keep site-provided autocomplete behavior on its own fields.

Form Input can enhance native Date, Time, and Date and Time controls with a themed picker. Keep the native named input available for direct entry, constraint validation, and submission. The picker trigger appears only after the behavior attaches.

Use [Error Summary](src/components/forms/error-summary/error-summary.docs.js) after a failed form submission. Supply plain messages with control or group IDs, and keep the related inline errors with their fields. The component takes focus and its links move focus to the invalid control. The integration owns server validation and prefixes the document title with `Error: ` when it returns errors.

Code uses its local behavior for clipboard feedback and the optional height toggle. Pass `code__label` to name the preformatted region, and use `code__attributes` for attributes on the outer wrapper. Load the behavior on HTTPS or localhost to enable clipboard writes.

For WordPress and standalone Twig, load `src/util/behaviors.js` before the component scripts. [Loading component behaviors](README.md#load-component-behaviors-outside-drupal)

Document every function in behavior and helper files, including inner callbacks and lifecycle methods. Describe its purpose, add a typed and described `@param` for each input, and add `@returns` for functions that produce a value. Use inline comments for reasons such as sharing a delegated listener or keeping a disclosure's focus target available. Stories, docs, and tests use a short file overview.

```js
/**
 * @file Resolves the panel named by a disclosure button.
 */

/**
 * Finds the panel associated with a disclosure control.
 *
 * @param {HTMLButtonElement} button - Control that names its panel.
 * @returns {HTMLElement|null} Panel in the same document, if present.
 */
function panelFor(button) {
  // Follow the ARIA relationship so multiple disclosures can share a wrapper.
  const id = button.getAttribute('aria-controls');
  return id ? button.ownerDocument.getElementById(id) : null;
}
```

Run `npm run lint` to check documentation. Use `npm run new:component -- <name> --behavior` to scaffold the file overview, lifecycle JSDoc, and static behavior hook.

## Styling

The classes, modifiers, data attributes, and custom properties in a component's **Styling API** are its public selectors and theme hooks. Find them at the end of Theming in Storybook Docs or under `styling` in `src/components/components.json`. For stable components and layout primitives, removing or renaming any of these requires a major release and migration notes. Keep `js-` behavior hooks intact and style through the documented CSS API. Run `npm run components:index` after changing these sources.

- For 2.0 component styles, load the shared Sass API with `@use '../../base' as *;`.
- Set colors with `var(--clr-*)` and use `color-mix()` for alpha. Avoid hex and 1.x token names.
- Set `color-scheme: var(--clr-scheme)` when painting a themed surface. Transparent wrappers inherit their ancestor's color scheme.
- Use `space()` for spacing with pixel keys from its scale. Avoid off-scale pixel values.
- Use `breakpoint()` inside the selector it styles. Prefer putting declarations directly inside the mixin call. Repeat the call inside each selector when several selectors need the same breakpoint.
- Put Sass variables, custom properties, and blockless includes before CSS declarations. Group declarations by positioning, layout and box model, typography, visual properties, and animation. Put nested selectors and includes with blocks after declarations. Run `npm run lint-styles -- --fix` to apply the order.
- Keep fallbacks, shorthand overrides, and mixins that emit nested CSS in cascade order. If sorting would change the output, use a scoped Stylelint exception that explains the dependency.

```scss
.example {
  position: relative;
  display: grid;
  padding: space(16);
  color: var(--clr-body);
  background-color: var(--clr-background);

  @include breakpoint('md') {
    padding: space(24);
  }
}
```

### Base API

Import the API with `@use '../../base' as *;`, adjusting the relative path for nested components. Load `src/base/base.scss` as the global stylesheet to provide the token properties. Set `data-component-theme="cast-iron light"` or `data-component-theme="cast-iron dark"` on the wrapper. Sea Salt (`sea-salt`), Blue Plate (`blue-plate`), and Pilot Light (`pilot-light`) work with the same two variations. Without a wrapper, the root uses Cast Iron light.

The global stylesheet establishes a root query container for standalone components. Add `container-type: inline-size` to a closer wrapper when a component should respond to that wrapper's width. The root also enables scroll-state queries where supported and keeps the inline-size fallback.

| API | Use |
| --- | --- |
| `space($px)` | Use the unitless keys 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96, and 120. The function returns `var(--space-N, <rem>)` and raises a Sass error for an off-scale key. |
| `breakpoint($breakpoint, $media: false)` | Use `sm` 360, `md` 768, `lg` 1024, `xl` 1280, or `xxl` 1440. The `md-down`, `lg-down`, and `xl-down` queries cap width 0.05rem below their named cutoff. Use `$media: true` for viewport queries. Unknown names raise a Sass error. |
| `font-size($key)`, `font-family($key)`, `font-weight($key)`, `line-height($key)`, `letter-spacing($key)` | Use the keys from the generated maps. Each function returns the relevant custom property with a resolved fallback. |
| `fluid-type($min-px, $max-px)` | Return a clamped size between two pixel values, interpolating from the `sm` to the `xl` viewport width. |
| `typography($style)` | Emit the resolved declarations for a typography style from `$typography`. Set the color separately with a color role. |
| `formatted-text` | Apply shared prose styles in `.text`, `.text-long`, `.ck-content`, and the scoped rich-text wrappers `.disclosure__text`, `.disclosure__excerpt`, `.offcanvas__text`, `.process-list__text`, and `.summary-box__text`. See the [content area contract](#shared-prop-contracts). |
| `link-underline` | Apply the Base underline and its hover and focus treatment to a custom link style. |
| `grid-tracks($tracks: 12)` | Set up a one-column grid that expands at the `md` container breakpoint, with a `--grid-spacing` gutter that falls back to `space(40)`. |
| `grid-column($span, $start: auto, $from: 'md')` | Place an item on the tracks at the selected container breakpoint. Use `$from: none` for unconditional placement. |
| `str-replace($string, $search, $replace: '')` | Replace all occurrences of a substring. |
| `safe-map-get($map, $key, $label: 'value', $fn-name: 'safe-map-get')` | Look up a Sass map entry and raise a Sass error for a missing key or invalid map. |
| `focus`, `focus-styles`, `visually-hidden` | Apply the shared solid focus outline, reuse its outline declarations, or hide content visually while keeping it available to assistive technology. |
| `layer-surface($background: var(--clr-layer))` | Paint a raised surface with the current layer or a component hook. Its contents use the second layer and field roles until a new theme starts. |
| `form-control`, `form-control-frame` | Style text fields, textareas, and selects. Use the frame mixin for an integrated label and its field to share the same fill, boundary, and outline transition. Use `--forms-control-border` to tune the boundary. |
| `status-accent($type, $property)`, `$status-accents` | Assign a status accent to a component custom property. Use neutral, info, success, warning, and error. Neutral uses a transparent accent. |
| `@base/_status.twig` → `icon(type)` | Resolve a status icon in Twig. Info uses `circle-info`, success `circle-check`, warning `triangle-exclamation`, and error `circle-exclamation`. Neutral emits an empty string. |
| `motion-safe` | Apply movement or resizing only when the user expresses no reduced-motion preference. |
| `transition($properties, $duration, $delay, $allow-discrete: false)` | Transition the listed properties with the standard curve. Only the properties that change geometry are gated by `motion-safe`. |
| `transition-start($opacity: null, $translate: null, $scale: null)` | Set the first frame with `@starting-style`. Translation and scaling are gated by `motion-safe`. |
| `fade($duration, $delay)` | Transition opacity with the standard curve. |
| `animate-show($opacity: false, $duration, $delay)` | Reveal content with an optional opacity fade. |
| `animate-hidden($opacity: false, $duration, $delay)` | Hide content with an optional opacity fade. |
| `slide-in-start($direction: 'bottom', $distance: 16, $opacity: false)` | Set a waiting slide position. Use `bottom`, `top`, `left`, or `right` and a `space()` key for distance. |
| `slide-in($direction: 'bottom', $distance: 16, $opacity: false, $duration, $delay)` | Slide into place with the entrance curve and optional fade. |
| `expand-in-start($scale: 0.9, $opacity: false)` | Set a waiting scale and optional opacity. |
| `expand-in($scale: 0.9, $opacity: false, $duration, $delay)` | Grow to full size with the entrance curve and optional fade. |
| `interactive-scale($scale: 1.1, $duration, $delay)` | Scale on hover and keyboard focus when motion is allowed. |

Motion timing defaults to `var(--mo-duration)` and a zero delay. `--mo-easing` supplies the standard curve and `--mo-easing-enter` supplies the entrance curve. Waiting entrance states apply only when motion is allowed.

Each theme defines `--clr-layer-1`, `--clr-layer-2`, `--clr-field-1`, and `--clr-field-2`. Use `layer-surface` to paint raised surfaces and `--clr-field` to paint form fields. The contextual roles start at step 1 on the page root and at each explicit theme, and stop at step 2 inside raised surfaces. Use the body and heading roles for text and keep a visible border where a surface or control needs one.

Use the status vocabulary for platform messages, Tags, and form feedback. Pair status icons with readable text, keep labels translatable through component props, and draw the icon and text with the body or heading role. Use the status accent for decoration. [Status vocabulary](src/storybook/guides/Accessibility.mdx#show-status-without-relying-on-color)

Use Announcement for published editorial notices. Normal, Important, and Emergency have fixed icons. Important and Emergency display translatable labels. Use `--clr-on-error` for text and icons on the Emergency surface. Emergency stays visible until the publisher removes it. [Announcement guidance](src/storybook/guides/Accessibility.mdx#publish-editorial-announcements)

The generated token maps supply spacing, breakpoints, and typography. The global focus treatment uses `--clr-focus`. Container and Grid establish query containers on their outer and inner wrappers. Set `--content-width-narrow`, `--content-width`, `--content-width-wide`, or `--content-width-full` on a wrapper to scope Container's width. Scope `--grid-spacing` for a custom gap. [Base/Placement guide](src/storybook/guides/Placement.mdx)

```scss
@use '../../base' as *;

.feature {
  container-type: inline-size;
  padding: space(24);
  color: var(--clr-body);
}

.feature__tracks {
  @include grid-tracks;
}

.feature__description {
  @include grid-column(5);
}

.feature__media {
  @include grid-column(7, $start: 6);
}

.feature__heading {
  @include typography(h2);
  color: var(--clr-heading);
}

.feature__link {
  @include focus;
  @include link-underline;
}
```

## Traps

- Drupal validates every nested include by SDC ID. Forward each required child prop with a valid type, including where the child could supply a Twig default. A theme that sets `enforce_prop_schemas: true` rejects any component template that defines a block its schema doesn't declare as a slot, including blocks inside an embed.
- The Twig `default` filter replaces `false`. For booleans that default to `true`, use `x is defined and x is not same as(null) ? x : true`.
- Storybook's Twig.js drops a block declared inside another template's block. Render the child into a variable first.
- Use `*.stories.js`, `*.docs.js`, `*.component.js`, `*.min.js`, or `*.test.js` for component files that stay out of the Vite JavaScript build. Treat other component `.js` files as Drupal assets. A leading underscore excludes SCSS partials only.
- The first `bem()` or `add_attributes()` call consumes any generic `attributes` in its context. When that call builds a `class: bem()` entry, only the classes survive. Generic classes can also leak into isolated Twig.js includes, as the original Header did. Pass CMS attributes through `<block>__attributes`.
- With SDC validation on, Drupal JSON-encodes props. A raw `Attribute` becomes a string and fails `type: object`. A class type rejects plain maps. Pass `attributes.toArray()` in Twig and `$attributes->toArray()` in PHP.
- Pass rendered fields or sanitized markup marked safe to markup props and slots. Plain strings are escaped in the kit's Drupal and Emulsify WordPress integrations. [Markup props](#markup-props)
- Convert Drupal Attribute and Url objects at the integration boundary, including inside nested data. Use `|default([])` before merging attributes because Drupal passes `NULL` for empty props. The merge replaces the whole class key, so fold caller classes into `bem()` first.
- The renderers omit `null` attributes. Drupal also omits `''` and `[]`, which Storybook prints.
- Twig.js writes `{% set %}` values into the render context. Give each test render a fresh context. Nested List previews can reuse the outer List context despite an isolated include. Pass `list__attributes: null` explicitly when rendering a nested List without caller attributes.
- Storybook and Jest replace characters outside `[A-Za-z0-9_-]` in class names with hyphens, trim edge hyphens, and prefix a leading digit with an underscore. Drupal keeps class names as supplied. Start component class names with a lowercase letter and use lowercase letters, digits, hyphens, and underscores. Verify caller classes such as Tailwind utilities in Drupal.
- Drupal validates props, applies component YAML defaults, and passes `NULL` for empty fields. Storybook skips validation and default application. Type optional props as nullable and normalize them before passing them to strictly typed children.
- Restart Storybook after adding a component because it discovers CSS at startup.
- `breakpoint()` emits `@container` queries. Give the component an ancestor with `container-type` because queries never match the element that establishes the container. Pass `$media: true` for viewport rules.
- Keep overflow, fixed sizes, and `position: fixed` off `html`, `:root`, and `body`. Contain modal scroll gestures on the dialog and backdrop as Offcanvas does.
- Audio Player's `npmDependencies` entry requires a CLI that understands package declarations even if you install other components only. Use Emulsify CLI 2.5.1 or later to install this system and rewrite its component IDs.

## Accessibility baseline

Meet WCAG 2.2 AA and follow the WAI-ARIA Authoring Practices for interactive patterns. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)

- Provide a visible focus indicator with at least 3:1 contrast.
- Gate movement and resizing with `prefers-reduced-motion`. Keep the final state available with reduced motion enabled. Color changes and fades can still run.
- Size interactive targets to at least 24 × 24 CSS pixels.
- Keep content readable without JavaScript. Preserve the inline and expanded views for `@media (scripting: none)`.
- With scripting enabled, use HTML and CSS to paint the state the behavior will set. Attach listeners and update state without moving the layout. Where CSS targets an unattached state, select it by the behavior’s data attribute, such as `data-offcanvas-ready` or `data-menu-mode`. Accordion and Tabs render their initial interactive state in HTML and use `@media (scripting: none)` to show all panels under their headings. Controls that paint early stay inert until their scripts load.
- Build Storybook and run `npm run test:layout` to check the first paint of all component, layout, and example stories at 1280 and 320 CSS pixels. Keep CLS at or below 0.1. Record the component and planned removal step for a known CLS exception.
- Use the Testing checklist under Accessibility in each component's Docs tab. Check keyboard operation, screen-reader names and states, reflow at 400% zoom, and contrast in light and dark.
- Run `npm run a11y` to check the Storybook stories. The variants audit checks the dark variation of Components, Layout, and Examples stories, selected control configurations and interactive states in light and dark, and both variations of every named theme for textured Container and Banner and Announcement's Important and Emergency types. It retries a variant scan once in a fresh browser page after an execution error or timeout. A completed scan with findings fails immediately. Keep `themeVariation` available as a story arg. Exercise interactive states and Drupal integrations with manual tests as well.

Use `npm run test:layout -- --report <file>` to save per-story measurements and the elements that moved. The layout job attaches the same report to its workflow run.

## Browser support

Target Baseline Widely available. Use newer features as progressive enhancements that preserve today's behavior where support is missing, without polyfills. [Baseline](https://web.dev/baseline) · [Platform features and fallbacks](docs/design-decisions.md#enhance-with-platform-features)

## Git

Use Conventional Commits. Husky runs `lint-staged` and `commitlint`. Keep hooks enabled and never use `--no-verify`.
