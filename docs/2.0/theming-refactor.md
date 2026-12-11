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
@layer emulsify.platform, emulsify.tokens, emulsify.base.structure, emulsify.base.skin,
  emulsify.components.structure, emulsify.components.skin, emulsify.utilities;
```

The kit leaves `emulsify.platform` empty. Platforms and third parties can put their defaults there so they lose to every kit layer. Layout primitives use the component layers.

Unlayered project CSS takes precedence over all kit layers for normal declarations. A layered `!important` takes precedence over an unlayered `!important`. Set `$layers: false` in `src/base/_config.scss` for compatibility without layers.

## Structure and skin rubric

Ask whether a wholly different brand would keep the rule. Rules a different brand would keep belong in structure. Rules it would change belong in skin.

- **Structure** covers layout and the box model, states, behavior hooks, accessibility floors, and spacing that serves a function, such as target size, scroll padding, or keeping targets apart.
- **Skin** covers color, typography, decorative spacing, shape, motion, and visual variants.

Structure reads custom properties with neutral fallbacks where layout math depends on a design value. It never sets a design value. Accessibility floors are literal values. Skins mirror the structure selectors and never use `!important`.

## Stylesheet files

- Name the partials `_<name>-structure.scss` and `_<name>-skin.scss`. Use hyphens to avoid the Sass namespace collisions caused by dotted names.
- Keep `<name>.scss` as the stable entry point. It contains only `@use` statements, with structure partials first and skin partials second. Treat the entry as fixed after the split.
- Start every Emulsify skin partial with `// emulsify-skin:` on its first line.
- Use Base's structure, skin, and layer mixins.

## Removing the Emulsify design

`npm run skin:remove [names…]` replaces the named Emulsify skin partials with empty partials so the entry files still compile. Only partials with the Emulsify header are eligible for replacement. Omit the names to remove every Emulsify skin, including Base's, along with the Emulsify fonts and textures. Storybook's **Structure only** control previews the same result.

## Tokens

| Tier | Contract |
| --- | --- |
| Palette | `--pal-brand-*`, `--pal-accent-*`, and `--pal-neutral-*` keep the existing steps, alongside `--pal-white`, `--pal-black`, and status colors. |
| Roles | Keep short-named role tokens and set them per theme. |
| Hooks | Use `--<block>-<property>[-<state>]`. Skin hooks carry design values, and the skin reads them with a role fallback. Structure hooks carry layout values, such as widths, sizes, offsets, z-index and display, and structure reads them with a fallback that works without the skin. A component never declares its own hooks, so a hook set on any ancestor wins. The Styling API marks each hook's layer. |

Keep the existing short token names. Add `--space-section`, `--bw-focus`, and `--focus-offset`. A component can set `--focus-style` to opt out of the global outline when it supplies its own focus indicator.

The repository owns the tokens in Design Tokens Community Group (DTCG) files. After 2.0, update Figma and Tokens Studio from those files.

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
- [ ] 93 · Split cleanup · `2.0/93-split-cleanup`
- [ ] 94 · Sample brands · `2.0/94-sample-brands`
- [ ] 95 · Theme builder · `2.0/95-theme-builder`
- [ ] 96 · Theme builder extras · `2.0/96-theme-builder-extras`
- [ ] 97 · CLI structure-only installs · `2.0/97-cli-structure-only`
- [ ] 98 · Core lint preset · `2.0/98-core-lint-preset`
- [ ] 99 · Docs · `2.0/99-docs`
- [ ] 100 · Release · `2.0/100-release`

### Companion work

- Add structure-only installs to Emulsify CLI.
- Add the Stylelint preset to Emulsify Core.
- Document the new theming options in the Drupal and WordPress starters.
