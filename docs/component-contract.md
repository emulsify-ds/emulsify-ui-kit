# Component contract

| Area | Rule |
| --- | --- |
| Files | A directory under `src/components/` with a `*.component.yml` is a component. [Canvas wrappers](#canvas-wrappers) have a separate contract. Name `<name>.component.yml`, `<name>.twig`, `<name>.docs.js`, and `<name>.stories.js` after that directory. The layout primitives follow the same contract with `<name>.yml` in `src/layout/<name>/`. `<name>.scss`, `<name>.js`, `<name>.test.js`, and `_partials` are optional. |
| Schema | Set `$schema` to `https://git.drupalcode.org/project/drupal/-/raw/HEAD/core/assets/schemas/v1/metadata.schema.json`. Set a title-case `name`, a platform-neutral `description`, and the `group` for the directory. Use `Components/Navigation` for Navigation, `Components/Forms` for Forms and its children, `Components` for other components, and `Layout` for layout primitives. Set maturity using the [component status policy](#component-status). Give every prop `type`, `title`, and `description`. Provide `examples`, `default`, or `enum` for each prop except `*__base_class`, `*__blockname`, `*__modifiers`, `*__additional_classes`, and `*__attributes`. Omit `data:` keys. Use distinct prop and slot names and declare a prop for each entry in `required`. |
| Twig | Start with a `{# … #}` comment containing a one-line summary and a `Props:` section. Add `Slots:` when the schema declares slots. Give each prop and slot its own ` # - <name>: <description>` line using the schema description. Follow the [Twig conventions](twig-conventions.md). |
| Stories | Follow [the Storybook conventions](storybook-conventions.md). |
| Docs | Use this heading order. `## Overview`, `## Anatomy & composition`, `## Variants`, `## Accessibility`, `## Content guidelines`, `## Integration`, `## Theming`, `## Changes from 1.x`. Include bulleted `### When to use` and `### When not to use` guidance under Overview, in that order. Include `### Testing checklist` under Accessibility and `### Drupal` and `### WordPress` under Integration. End Theming with the generated `### Styling API` from `componentStyling()`. Put component documentation in `.docs.js` and repository guides in `docs/`. Keep Twig imports out of `.docs.js`. |
| Behavior JS | Follow [the JavaScript conventions](javascript.md). |
| SCSS | Keep layout and behavior in the structure partial. Keep `_<name>-skin.scss` beside it as the slot. Supply `skins/<skin>/_<name>-skin.scss` relative to each slot for every kit skin. Apply the same rule to nested partials, layouts and Base. Follow [the styling conventions](styling.md#splitting-a-component). |
| Global | Each `*.component.yml` has a unique basename. `system.emulsify.json` lists exactly the component directories and their runtime dependencies in Twig, Sass and JavaScript, including those of any nested components copied with a parent. Keep the full and compact component indexes in sync with the source. |

`npm run test:contract` enforces every component and layout contract, including global metadata and manifest checks. The fixture at `tests/fixtures/1x-token-names.json` preserves the removed property names for the SCSS check.

Declare a `type` on every nested property, array item and map value, even when `enum` or `oneOf` limits its values. Do not use local `$ref` targets beginning with `#`. Drupal Canvas reads each prop separately during discovery, even on sites without the [Canvas extra](canvas.md).

Link each alternative in the [reuse index](design-decisions.md#reuse-index). In each linked component's Overview, name an alternative and explain when its markup or interaction fits better.

## Canvas wrappers

The [Drupal Canvas extra](canvas.md) owns `src/components/canvas/` and declares its component dependencies under `page-building`. Keep these editor wrappers out of the component list, generated indexes and public API baseline. Each `canvas-<name>/` contains its experimental SDC schema, Twig template, Docs and story. Include the underlying component for its markup, styling and behavior.

Use the group `Page building` and a short editor-facing name. Give each wrapper three to eight plain fields, title each prop and slot, label options with `meta:enum` and supply valid examples for required props. Use Canvas’s image reference and formatting context for rich text. Use the placement UUID for identifiers. Canvas provides it to the template.

## What belongs in Structure only

Keep the layout and positioning needed to read and operate the component. Preserve visibility, scrolling, minimum targets, focus rings, meaningful icons, state indicators and accessibility fallbacks. Check the native or expanded view without scripts. For example, the audio player needs a seek handle, a visible played range and a focus indicator. The link to the transcript must stay reachable.

Use System roles for legibility and feedback. Keep readable browser defaults and the Normalize resets. Put the type scale, decoration, shadows, radii, textures and motion in the skins. This includes transitions from packages, decorative script entries and properties used only to paint an effect. A control must still communicate its state with all of those removed.

Check the [build limits](styling.md#splitting-a-component). Test new interactive paths with `npm run test:states -- --skin none` and `npm run a11y -- --skin none`. Compare keyboard and pointer operation, names and states, and the no-script view in both schemes.

## Component status

The existing components stay `stable`. New components ship as `experimental`, which is the scaffold default. Promote a component to `stable` in a minor release after it has been used in a project, and record the promotion in the component’s docs.

| Status | Promise |
| --- | --- |
| `experimental` | A new component. Its props, markup, and styles can change in a minor release. Call out those changes in the release notes. |
| `stable` | Follows semantic versioning. Breaking changes require a major release and migration notes. |
| `deprecated` | Still works. Name its replacement in the docs and remove the component in the next major release. |
| `obsolete` | Removed. Reserved for components that have left the kit. |

Storybook reads maturity from the generated component index and shows a Docs notice and a sidebar filter tag for non-stable components. After a YAML status change, update the story tag and regenerate the indexes. For a deprecation, set `thirdPartySettings.emulsify.replacement` in the component YAML to the replacement’s name and explain the transition in the docs.

## Public API baseline

[The generated manifest](../tests/api/public-api.json) records the public API. Refresh it for the release commit and update it alongside the source on later branches. Git retains the released version.

| Scope | What the comparison checks |
| --- | --- |
| Components and layouts | Names, prop types, nullability, required fields, enum values, nested fields and array items, slots, BEM blocks, elements and modifiers, CSS and JavaScript hooks, data attributes and their indexed values, behavior names and the kit events each behavior sends and handles. |
| Base and Twig | Token custom property names, focus and skin hooks, the exported mixin and function names in the [Base API](styling.md#base-api), the component ID format and the `@base` and `@layout` namespaces. |

The gate protects stable and deprecated entries until removal. Experimental entries have their own section. CI reports their changes and requires an up-to-date manifest, but they can change in a minor release. Moving a stable entry to experimental removes it from the protected API.

Removing or renaming a protected item, dropping an allowed value, narrowing a type, disallowing null or requiring a formerly optional or new field breaks the contract. For example, accepting only integers where a prop took numbers breaks callers. Adding an optional prop or accepting another enum value is compatible. CI lists additions in the job summary.

Review defaults, conditional schema rules, event payloads, Sass arguments, styling and behavior separately. The generator reads literal `emulsify:` event names in runtime `dispatchEvent` and `addEventListener` calls. It excludes editor events and private helpers.

### Update the baseline

1. Edit the source, regenerate affected tokens and run `npm run components:index`. Run `npm run api:baseline` and review `git diff -- tests/api/public-api.json`. Commit the generated changes with the source.
2. Run `npm run test:api` to check freshness. This runs in `npm run validate` too. A declaration never excuses a stale baseline.
3. For a breaking change, write [migration notes](migration-2.0.md) and declare it in a PR commit. Use a header such as `feat(heading)!: rename the level prop` or a separate footer paragraph such as `BREAKING CHANGE: Pass heading__rank in place of heading__level.` Keep the declaration in the final merge message.
4. To repeat the [public API step in validate](../.github/workflows/tests.yml) locally, check out the PR head and run `npm run test:api -- origin/main HEAD` with both histories available. Substitute the PR’s base branch if it differs from `main`. It compares the committed manifests and reads only commits in the PR. The first run against a branch without a manifest establishes the baseline.

## Refining a component

1. Bring its component YAML, Twig, SCSS, JavaScript, docs, and stories up to the contract. Reuse the [shared prop contracts](prop-contracts.md), including CTA and the Container props for sections.
2. Check [the accessibility baseline](../AGENTS.md#accessibility-baseline) and test the Drupal integration when the component depends on Drupal behavior.
3. Add a Jest test for any logic. Keep tests that need repository-only tools under `tests/components/` or `tests/layout/`. Refresh markup snapshots with `npm test -- --updateSnapshot --runTestsByPath tests/markup/markup.test.js` and review the changes.
4. Follow [the component npm package guide](component-npm-packages.md) for any new runtime package.
5. Update `system.emulsify.json` with the component and its actual include dependencies. Record changes that affect existing consumers in [the migration guide](migration-2.0.md).
6. Run `npm run components:index` and [update the baseline](#update-the-baseline) for any API changes. Include generated updates in the component's commit. Run `npm run validate`, `npm run a11y` and the [checks for your change](testing.md#before-pushing) in one skin. Check the emitted assets. Follow [the Git workflow](../AGENTS.md#git).

Start new components with `npm run new:component -- <name>`. Add `--section` for a Container wrapper or `--behavior` for a documented behavior stub. The scaffold creates the component files, a render test, the manifest entry, a skin slot, and an empty module beside it for each kit skin. Nested names such as `navigation/section` and `forms/<name>` set the component group, manifest path, and matching test directory. The SDC ID uses the last path segment. A navigation scaffold includes Base Navigation by ID and declares `navigation/base` in the manifest. Replace each `TODO(scaffold)` line with component-specific text before committing. The contract rejects this marker in any component file. [Skin authoring commands](styling.md#skins)
