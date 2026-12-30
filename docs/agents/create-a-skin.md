# Create a skin

A skin supplies typography, surfaces and interaction cues. A [colorway](create-a-colorway.md) supplies colors. Work from the theme or kit root. Check installed components against the [map](component-map.md).

## 1. Agree on the brief

Ask for reference designs, brand fonts, weights, web licenses and fallbacks. Use system fonts until rights are clear. Agree on priority components, example content, light and dark designs, motion limits and existing skins to preserve.

## 2. Verify the project

Start in a clean checkout. In the **kit**, run these commands.

```sh
nvm use
npm ci
```

In an **installed theme**, start with the [Structure only install](../../README.md#start-with-structure-only), a working Core build and the [Storybook preview setup](../../README.md#preview-colorways-in-storybook) including the main landmark, behaviors and [Embed preview files](../2.0/160/README.md#make-the-embed-story-testable). Check for Node 26.13 or later on the 26 line, a lockfile and the scripts in `package.json`.

```sh
nvm use 26
npm pkg get scripts
```

Add missing entries and replace a legacy starter `tokens:build` that calls `tokens:transform` and `style-dictionary:build`. Preserve equivalent project wrappers.

```sh
npm install -D 'style-dictionary@^5.8.0'
npm pkg set 'scripts.skin:list=node ./scripts/emulsify-skin.mjs list'
npm pkg set 'scripts.skin:new=node ./scripts/emulsify-skin.mjs new'
npm pkg set 'scripts.skin:use=node ./scripts/emulsify-skin.mjs use'
npm pkg set 'scripts.skin:check=node ./scripts/emulsify-skin.mjs check'
npm pkg set 'scripts.skin:override=node ./scripts/emulsify-skin.mjs override'
npm pkg set 'scripts.skin:clear=node ./scripts/emulsify-skin.mjs clear'
npm pkg set 'scripts.skin:remove=node ./scripts/emulsify-skin.mjs remove'
npm pkg set 'scripts.tokens:build=node ./src/tokens/build-tokens.mjs'
npm pkg set 'scripts.tokens:check=node ./src/tokens/check-tokens.mjs'
```

In either project, check the starting point.

```sh
npm run tokens:build
npm run skin:list
npm run skin:check
npm run build
```

Rebuild tokens after adding or removing skins or colorways. Look for `Active skin: none` on a bare install, a count of checked packages and slots, and Vite’s `✓ built in` line. Check `src/components/components.summary.json` against local files. Use the map for slots, hooks, selectors and stories.

## 3. Choose a starting point

To design in Storybook, run `emulsify extra add skin-builder` in the theme and restart Storybook. With a [Skin Builder](../styling.md#skin-builder) file and its parent installed, run `npm run skin:new -- --from harbor.skin.json`, then `npm run skin:use -- harbor`. Edit spacing, widths and hooks in `skin.json` under `settings`.

Replace `orchard` and `Orchard` throughout with a unique lowercase slug and a human label. For a distinct design or a bare install, create a fresh skin. This creates `src/skins/orchard/skin.json` and an empty tokens directory, then rebuilds the token modules.

```sh
npm run skin:new -- orchard --label Orchard
npm run skin:use -- orchard
npm run skin:list
```

Expect `Active skin: orchard`. Unset a conflicting `EMULSIFY_SKIN` first. Restart watchers and Storybook after switching. To create empty modules, inspect the dry run, then run the second line **only for new files**. Remove uninstalled components from both lines. Clear replaces existing work. `--base` selects shared Base and `base` selects Navigation Base.

```sh
npm run skin:clear -- --base cta heading teaser header forms form-input --skin orchard --dry-run
npm run skin:clear -- --base cta heading teaser header forms form-input --skin orchard
```

To inherit an installed design, choose Classic for solid surfaces or substitute `air` for glass and depth. Keep the parent installed and use `orchard-child` as the directory name below.

```sh
npm run skin:new -- orchard-child --label Orchard --extends classic
npm run skin:override -- cta --skin orchard-child
npm run skin:use -- orchard-child
```

Override copies the inherited module for editing. A local module replaces the whole parent module for its slot. Missing modules fall through to the parent, empty modules suppress it. Check copied imports. [Resolution, ownership and removal](../styling.md#skins)

## 4. Set tokens before painting

Start with the [neutral contract](../../src/tokens/skin.tokens.json). Keep its nested keys and types. Add only changed leaves to `src/skins/orchard/tokens/shape.tokens.json`. This complete file comes from the [Orchard fixture](../../tests/fixtures/orchard).

```json
{
  "radius": {
    "md": {
      "$value": "1rem",
      "$type": "dimension"
    }
  }
}
```

| Token | Type | What changes when consumed |
| --- | --- | --- |
| `font-family.primary` | fontFamily | Default for both body and headings |
| `font-family.secondary` | fontFamily | Body role styles such as body-xl, separate from page text |
| `font-family.body` | fontFamily | Page text via `--ff-body` |
| `font-family.heading` | fontFamily | Heading face via `--ff-heading` |
| `font-size.h2` | dimension | Level two size via `--fs-h2` |
| `radius.md` | dimension | Corners using `--r-md` |
| `border.sm` | dimension | Thin borders using `--bw-sm` |
| `motion.duration-feedback` | duration | Hover timing via `--mo-duration-feedback` |
| `elevation.raised` | shadow | Resting shadow via `--el-raised` |

For sans text and serif headings keep primary at `system-ui, sans-serif` and set heading to `Georgia, serif`. Apply `font-family: var(--ff-heading)` in Heading. Use CSS values such as `1.75rem`, `160ms` and `none`. Keep project color choices in colorways. Run the token build after each change. Inspect the generated values and keep edits in the token source. A token has a visible effect only when a rule consumes it. [Skin tokens](../styling.md#skin-tokens) · [Type roles](../styling.md#type-roles)

```sh
npm run tokens:build
```

## 5. Paint a working page

1. Shared Base sets the page font, ink, background, native color scheme and default links. Keep body links recognizable and maintain the focus ring. Use `@include skin(base)` here.
2. CTA sets the button variants. Try link ink on background or background ink on link and check the actual pairs. Preserve busy, disabled and icon-only affordances.
3. Heading establishes the hierarchy. Apply heading tokens to the size selectors, respecting semantic levels.
4. Teaser combines typography, links and surfaces. Test image, card and inverse cases. Allow a gap such as 0.5rem between metadata labels and values. Keep content and overlay links usable.
5. Header brings navigation into the page. Check open menus, keyboard focus and sticky states.
6. Check Forms and Form Input separately. Give the whole form solid paint and body ink. Try `padding: space(8)` on `.forms` to keep headings over that surface on gradients. Use body ink for error text where the error color fails contrast. Pair an error-colored edge with explicit wording. Guard text styles by type. Keep inline padding for icons. Let floating and contained wrappers own field paint, with transparent inner inputs. Type into the fields and check label clearance.
   - For four readable rows on `select[multiple]:not([size])`, use border-box on the select **and its options**. With a 1px edge and 0.5rem padding, try `min-block-size: calc(1rem + 2px + 4 * 2rem + 3 * 0.25rem)`. Give options 2rem minimum height, zero margin, `padding: 0 0.5rem` and 0.25rem between siblings. Keep explicit sizes. Verify selected and unselected text contrast with and without focus, even if axe reports overlap. Never ignore the finding.
7. Walk the remaining installed slots in the map. Track each as styled, inherited or intentionally structural. Include layouts and nested components.

For example, start `src/base/skins/orchard/_base-skin.scss` with the fixture’s page defaults.

```scss
@use '../../../base' as *;

@include skin(base) {
  body {
    font-family: font-family('body');
    color: var(--clr-body);
    color-scheme: var(--clr-scheme);
    background-color: var(--clr-background);
  }
}
```

## 6. Follow one slot from source to output

Keep the slot `src/components/heading/_heading-skin.scss` intact.

```scss
// The active skin styles Heading.
@forward 'emulsify-skin:components/heading/heading-skin';
```

Put the skin module beside it at `src/components/heading/skins/orchard/_heading-skin.scss`. Use the local hook first, then a role.

```scss
@use '../../../../base' as *;

@include skin {
  :where(.heading) {
    color: var(--heading-color, var(--clr-heading));
  }
}
```

The layered Sass build includes this block before minification.

```css
@media all {
  @layer emulsify.components.skin {
    :where(.heading) {
      color: var(--heading-color, var(--clr-heading));
    }
  }
}
```

Import Base relative to each module. Add one more parent directory for a nested component. Keep selectors low in specificity. Put paint, type, decoration and optional motion in the skin. Keep layout, visibility, scrolling, focus protection, minimum targets and no-script access in structure. Preserve hook names and use the documented state attributes. Avoid dependencies on another skin’s private helpers. [Splitting a component](../styling.md#splitting-a-component) · [Base API](../styling.md#base-api)

## 7. Exercise states

Use the map’s story IDs and a composed page. For example, append `&globals=skin:orchard;colorway:night-sky;colorwayVariation:dark` to the story URL with your installed names. Test light too. At 320 and 1280 CSS pixels, try keyboard, pointer and touch, with and without scripts.

- Check hover only on hover-capable devices. Tab and Shift+Tab through visible focus rings. Check press and release without resizing.
- Check selected, current, expanded, busy, disabled, read-only and error states where applicable. Keep a non-color cue for selection and errors. Verify names, state announcements and focus return.
- With reduced motion remove spatial movement and keep feedback fades. With forced colors use system edges and ink. Increase contrast and verify edges hold up without shadows.
- Check normal text at 4.5:1 and large text, control boundaries and focus at 3:1. Check 400% zoom and long labels. [Interaction states](../styling.md#interaction-states) · [Paired motion](../styling.md#paired-motion)

## 8. Diagnose surprises

| Symptom | Fix |
| --- | --- |
| The toolbar still says Structure only | Confirm the active source, restart Storybook and reset saved Skin globals. |
| A component still looks like its parent | Check the exact slot basename, folder depth and selected slug. |
| A parent style disappeared | Replace an accidental empty override with the intended module or restore inheritance. |
| Token validation rejects a key | Match the contract path, type and CSS units, then rebuild. |
| The page is still monochrome | Add a colorway, select it and consume its role variables. |

## 9. Prove completion

Set `PUPPETEER_EXECUTABLE_PATH` to the Chrome executable. Run from the project root with the new skin selected.

```sh
npm run skin:list
npm run skin:check
npm run tokens:build
npm run tokens:check
npm run build
npm run a11y
```

- [ ] The expected slug is active and `Checked … skin package(s) against … slot(s).` appears.
- [ ] Tokens build cleanly. Check the colorway guide for the expected contrast result.
- [ ] The build exits zero and the active styles appear in the browser. Check at least one computed token, hook and state per priority component.
- [ ] Check the starter’s `Accessibility summary` for a positive count, all clean, zero findings and zero execution failures. Check the project page too.
- [ ] The kit’s variant audit expects bundled Tags tints and texture masks. For a custom skin use the starter audit. Run the kit suite with its bundled skins, reporting any failures.
- [ ] Record the tested scopes, any inherited defaults and any remaining manual checks. Review the diff for unrelated changes before handing off.
