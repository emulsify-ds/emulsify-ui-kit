# Emulsify 2.0 theming refactor

## Purpose

The kit is a pre-styled, accessible component library that teams can use with little or no code in Drupal, WordPress, and other Twig platforms. It is also a starter that projects can rebrand, adjust, reskin, or fork. Both uses must keep their guarantees throughout the refactor.

## Adoption levels

| Level | Guarantee |
| --- | --- |
| Rebrand | One theme file of tokens reaches every component and theme variation. |
| Adjust | Set a documented hook on any ancestor and it wins without `!important`. |
| Reskin | One command removes the Emulsify design and leaves working components. |
| Fork | Structure and skin live in separate files. |

## Cascade layers

Every stylesheet repeats the same order statement so loading order cannot change layer precedence. The list runs from lowest to highest priority for normal declarations.

```css
@layer emulsify.platform, emulsify.tokens, emulsify.themes, emulsify.base.structure,
  emulsify.base.skin, emulsify.components.structure, emulsify.components.skin, emulsify.utilities;
```

The kit leaves `emulsify.platform` empty. Platforms and third parties can put their defaults there so they lose to every kit layer. Layout primitives use the component layers.

Unlayered project CSS takes precedence over all kit layers for normal declarations. A layered `!important` takes precedence over an unlayered `!important`. Set `$layers: false` in `src/base/_config.scss` for compatibility without layers.

## Structure and skin rubric

Ask whether a wholly different brand would keep the rule. Rules a different brand would keep belong in structure. Rules it would change belong in skin.

- **Structure** covers layout and the box model, states, behavior hooks, accessibility floors, and spacing that serves a function, such as target size, scroll padding, or keeping targets apart.
- **Skin** covers typography, decorative spacing, shape, motion, visual variants, and how it paints with theme roles.

Structure reads custom properties with neutral fallbacks where layout math depends on a design value. It never sets a design value. Accessibility floors are literal values. Skins mirror the structure selectors and never use `!important`.

## Stylesheet files

- Name the partials `_<name>-structure.scss` and `_<name>-skin.scss`. Use hyphens to avoid the Sass namespace collisions caused by dotted names.
- Keep `<name>.scss` as the stable entry point. It contains only `@use` statements, with structure partials first and skin partials second. Treat the entry as fixed after the split.
- Keep the design in a module in each kit skin and load it through the matching slot.
- Use Base's structure, skin, and layer mixins.

## Removing the Emulsify design

`npm run skin:use none` compiles all slots as empty stylesheets while keeping installed skins available. Storybook's **Structure only** control previews the same result. [Skin commands](../styling.md#skins)

## Tokens

| Tier | Contract |
| --- | --- |
| Palette | `--pal-brand-*`, `--pal-accent-*`, and `--pal-neutral-*` keep the existing steps, alongside `--pal-white`, `--pal-black`, and status colors. |
| Roles | Keep short-named role tokens and set them per theme. |
| Hooks | Use `--<block>-<property>[-<state>]`. Skin hooks carry design values, and the skin reads them with a role fallback. Structure hooks carry layout values, such as widths, sizes, offsets, z-index and display, and structure reads them with a fallback that works without the skin. A component never declares its own hooks, so a hook set on any ancestor wins. The Styling API marks each hook's layer. |

Keep the existing short token names. Add `--space-section`, `--bw-focus`, and `--focus-offset`. A component can set `--focus-style` to opt out of the global outline when it supplies its own focus indicator.

The repository owns the tokens in Design Tokens Community Group (DTCG) files. After 2.0, update Figma and Tokens Studio from those files.

## Themes and skins

### Model

| Part | Responsibility |
| --- | --- |
| Structure | Layout, states, behavior, and accessibility floors. Structure remains unchanged and is always installed. |
| Theme | Color. The brand palette supplies ramps. Named themes map those ramps to light and dark roles. Cast Iron, Sea Salt, Blue Plate, and Pilot Light ship with the kit. Projects can add, rename, remove, or replace themes. |
| Skin | The design, including fonts and type treatment, corners, shadows and effects, gradients drawn from theme colors, hover treatments, and how each component is drawn. Skin packages live in `src/skins/<skin>` from step 96b. |
| Foundation | Space, section rhythm, breakpoints, content widths, and the focus ring, shared by every skin and theme. |

Skins get colors from theme roles. Themes have no dependency on skins, so every theme works with every skin.

### Terms and files

- A **theme** is a named set of light and dark role mappings. Components keep their theme props and use them to choose an installed theme.
- A **brand** swaps the palette, as Basil and Plum do.
- A **skin** is a package of styles. **Skin settings** customize its type, shape, space, motion, effects, and component hooks.
- A **slot** is a component's `_<name>-skin.scss` partial. A **module** is a skin's stylesheet for that slot. Slots stay in the component folders so the entry files remain stable.

```text
src/themes/
  palette.tokens.json
  <theme>.tokens.json
  themes.json                 optional order and default
src/skins/
  skins.json                  optional default skin
  <skin>/
    skin.json                 name, label, description, extends, assets, hooks
    base/                     mirrors src/base/
    components/               mirrors src/components/
    layout/                   mirrors src/layout/
    lib/                      optional skin-specific Sass
    tokens/                   DTCG skin token overrides
```

### Resolving a skin

Emulsify Core 5.0 resolves slots starting in step 96b. Each slot contains one Sass line, `@forward 'emulsify-skin:<path>/<name>-skin';`, where `<path>` is the slot's folder relative to `src`. Core looks for `src/skins/<skin>/<path>/_<name>-skin.scss` in the active skin and follows its `extends` chain when a module is missing. The slot is empty when the chain has no matching module or the active skin is `none`.

Core takes the first available setting in this order.

1. The `EMULSIFY_SKIN` environment variable.
2. `system.skin` in `project.emulsify.json`.
3. The default in `skins.json`.
4. The only installed skin.
5. `none`.

Keep `emulsify-skin:` URLs in slots. Skin modules load Base and each other with relative paths. Each component loads its own module. In a test with 60 entries, a shared skin index took 30 times as long to build. Storybook builds a stylesheet for each installed skin and switches between them live.

**Classic** moves today's design unchanged in step 96b. **Air** adds the approved glass design in steps 96d–96i. Step 96j makes Air the default and keeps Classic installable.

### Contracts and token ownership

- A theme sets every role in both variations and passes `npm run tokens:check`. Palette and role sources live in `src/themes`. With no installed theme, Base's System theme supplies every color role.
- A skin reads colors from roles and may remap one role to another. It honors documented component hooks, uses the shared token names, meets WCAG AA contrast with every bundled theme and brand, and passes the boundary lint.
- Foundation tokens live in `src/tokens`. The contract in `src/tokens/skin.tokens.json` defines skin token names, neutral values, and typography styles. Values resolve from the contract through the skin's inheritance chain to its own token files. Component hooks keep their existing ownership. [Skin token contract](../styling.md#skin-tokens)

A project's **theme file** is plain, unlayered CSS that overrides palette steps and role mappings. A **skin settings file** is plain, unlayered CSS that sets skin tokens, density, and documented hooks on the root. Both formats work with every skin and theme. Use Theme Builder for color and Skin Settings to adjust the look. [Theme Builder](../styling.md#theme-builder) · [Skin Settings](../styling.md#skin-settings)

### Scripts and installation

- Step 96a adds `theme:new` and `theme:remove`.
- Step 96b adds `skin:list`, `skin:new`, `skin:use`, `skin:override`, `skin:clear`, `skin:remove`, and `skin:check`.
- Step 97 brings Emulsify CLI 2.6.0. At install time, use `--skin <name|none>` and `--themes <all|none|names>`. After installation, use `emulsify skin list|use|add|remove` and `emulsify theme list|add|remove`. Reinstalls use a lock file of hashes to keep every file a project changed. Use `--skin none --themes none` for structure only.

## Accessibility invariants

- Use `target-size(24)` or `target-size(48)` for interactive targets. They enforce `max(24px, 1.5rem)` and `max(48px, 3rem)`, respectively.
- Keep the `!important` focus ring in `emulsify.base.structure`. Its appearance uses `--clr-focus`, `--bw-focus` with a 2px floor, and `--focus-offset`. A control whose wrapper shows focus sets `--focus-style: none`.
- Preserve forced-colors support, reduced-motion behavior, and the views used without JavaScript in both the default and structure-only presentations.

## Parity rule

For each step, build Storybook and capture a computed-style baseline before changing anything. Build again and compare locally at the end. Explain every difference in the step's PR, including any intentional exceptions. Keep captures outside the repository. [Styling conventions](../styling.md)

## Checklist

The branch names for future steps are planned. Tick the matching item when its step is complete.

- [x] 84 · Parity · `2.0/84-parity`
- [x] 85 · Layers · `2.0/85-layers`
- [x] 86 · Tokens · `2.0/86-tokens`
- [x] 87 · Pilot split · `2.0/87-pilot-split`
- [x] 88 · Split wave A · `2.0/88-split-wave-a`
- [x] 89 · Split wave B1 · `2.0/89-split-wave-b1`
- [x] 90 · Split wave B2 · `2.0/90-split-wave-b2`
- [x] 91 · Split wave C · `2.0/91-split-wave-c`
- [x] 92 · Split forms · `2.0/92-split-forms`
- [x] 93 · Split cleanup · `2.0/93-split-cleanup`
- [x] 94 · Sample brands · `2.0/94-sample-brands`
- [x] 95 · Theme builder · `2.0/95-theme-builder`
- [x] 96 · Theme builder extras · `2.0/96-theme-builder-extras`
- [x] 96a · Themes · `2.0/96a-themes`
- [x] 96b · Skin packages · `2.0/96b-skin-packages`
- [x] 96c · Skin tokens · `2.0/96c-skin-tokens`
- [ ] 96d · Air tokens · `2.0/96d-air-tokens`
- [ ] 96e · Air glass · `2.0/96e-air-glass`
- [ ] 96f · Air forms · `2.0/96f-air-forms`
- [ ] 96g · Air teasers · `2.0/96g-air-teasers`
- [ ] 96h · Air sections · `2.0/96h-air-sections`
- [ ] 96i · Air navigation · `2.0/96i-air-navigation`
- [ ] 96j · Air default · `2.0/96j-air-default`
- [ ] 97 · Skins and themes through the CLI · `2.0/97-cli-skins-themes`
- [x] 98 · Core lint preset, folded into 96b
- [ ] 99 · Docs · `2.0/99-docs`
- [ ] 99a · Pin the published Emulsify Core 5.0 release
- [ ] 100 · Release · `2.0/100-release`

### Companion work

- Emulsify Core 5.0 supplies the skin importer, Storybook stylesheets, and the lint preset.
- Emulsify CLI 2.6.0 installs and manages skins and themes and tracks files in a lock file.
- Document the new theming options in the Drupal and WordPress starters.
