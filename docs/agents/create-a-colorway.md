# Create a colorway

A colorway supplies named roles for light and dark. The [skin](create-a-skin.md) decides where to use them. Structure only has System roles and intentionally little paint. Judge the colors on a component that consumes them. The [component map](component-map.md) locates the hooks and stories.

## 1. Get five seeds

Ask for a short name, five opaque hex colors, brand colors that must match exactly, key pages and examples of both variations. Confirm which colorway should be the project default. Test the actual ink and surface combinations before promising a particular shade.

Use an unused slug beginning with a lowercase letter. Continue with lowercase letters and digits, separating words with single hyphens. Avoid `light`, `dark`, `standard`, `inverse`, `default`, `palette`, `none`, `all`, `system` and `constructor`. Replace `night-sky` throughout this guide with the agreed name.

## 2. Verify the tools

Work from a clean kit or theme root. In the **kit** run the following.

```sh
nvm use
npm ci
```

In an **installed theme**, start from the [Structure only install](../existing-projects.md#start-with-structure-only). Check Node 26.13 or later on the 26 line and inspect `package.json`.

```sh
nvm use 26
npm pkg get scripts
```

Add missing entries and replace a legacy starter `tokens:build` that calls `tokens:transform` and `style-dictionary:build`. Preserve equivalent project wrappers. Use the [installed token setup](../existing-projects.md#rebuild-tokens-in-an-installed-theme) and [two Storybook files](../existing-projects.md#3-enable-storybook-and-build).

```sh
npm install -D 'style-dictionary@^5.8.0'
npm pkg set 'scripts.colorway:new=node ./scripts/emulsify-colorway.mjs new'
npm pkg set 'scripts.colorway:remove=node ./scripts/emulsify-colorway.mjs remove'
npm pkg set 'scripts.tokens:build=node ./src/tokens/build-tokens.mjs'
npm pkg set 'scripts.tokens:check=node ./src/tokens/check-tokens.mjs'
```

In either project run a baseline.

```sh
npm run tokens:build
npm run tokens:check
```

Rebuild before trusting the generated list of names. On a bare theme `No named colorways are installed. Use the browser audit for System.` is expected **only before adding a name**.

## 3. Create a standalone file

Use one of these paths. The editor and command use the same recipe. Keep the five values in primary, secondary, accent, neutral, support order. Quote the comma-separated argument so the shell passes the hex signs.

### From the command line

```sh
npm run colorway:new -- night-sky --seeds '#007fb6,#426391,#ffa705,#3e525b,#ae259e' --dry-run
npm run colorway:new -- night-sky --seeds '#007fb6,#426391,#ffa705,#3e525b,#ae259e'
```

Review the `Would create` lines before writing. Expect `Created src/colorways/night-sky.tokens.json.` and a successful rebuild. On a bare install the command creates the directory and a starter `src/colorways/palette.tokens.json` for shared values. Keep both files. For a variant of an existing mapping, choose `--from` with its installed name in place of `--seeds`. Never run removal without names unless the goal is to remove every colorway and the palette.

### With a person in Storybook

In an installed theme, run `emulsify extra add colorway-builder` and restart Storybook. The kit already includes the tool.

1. Open **Guides → Colorway Builder**. Enter the slug and confirm its display label.
2. Enter the five seeds. Review the adjustment notes, side-by-side previews and **Contrast Details**. Use **Fine-tune** to adjust individual roles if necessary.
3. With the [toolbar addon](../existing-projects.md#preview-colorways-in-storybook), choose **Apply to Storybook**. Try both variations in a component and a full page. **Remove Preview** restores installed choices. A saved draft or preview is local to the browser.
4. Choose **Download**. Save the tokens file under `src/colorways/` with the exact slug and `.tokens.json` suffix. Rebuild as below and restart Storybook. To revise the draft, use **Open a Colorway**. [Builder and exports](../styling.md#colorway-builder)

## 4. Read and adjust the recipe

Open `src/colorways/night-sky.tokens.json`. It contains local `ramps` plus `light` and `dark` role maps. Each role points to a step, for example `{ramps.primary.700}`. Lower steps are lighter. The following pairs are the usual light/dark steps **before** contrast adjustments.

| Seed | Roles and steps | Where to look |
| --- | --- | --- |
| Primary | primary 500/300, link 700/200, link-hover 900/50, border 600/400, focus 800/300 | Actions, links, fields and keyboard focus |
| Secondary | secondary 700/200 | Supporting brand surfaces |
| Accent | signal 500/500, signal-text 700/200 | Attention cues |
| Neutral | body 950/50, heading 900/0, background 50/900, layer-1 100/850, layer-2 150/800, field-1 100/850, field-2 0/800 | Text, canvas, panels and inputs |
| Support | highlight 600/400, highlight-text 700/200, deep 950/950, deep-highlight 850/850 | Highlights and deep surfaces |

The recipe moves a failing role to a nearby passing step and reports the variation, role, old and new steps. Save the adjustments with your results. Status colors use shared values. For a local change, edit the role reference in the named file and recheck both variations. A change to the shared palette can affect other colorways. Only referenced local steps enter the build.

To customize the order or default, create or edit [the roster file](../../src/colorways/colorways.json) at that same path in your theme with `colorways` (an array of slugs) and `defaultColorway` (one of the slugs). See the [installed colorway settings](../styling.md#installed-colorways-and-the-system-fallback). Keep System at the root. Set the named colorway and variation through a Container or the section props that forward to it. Only Container emits `data-component-colorway`. Use `var(--clr-link)` and other roles in skin modules so components respond to the nearest section. [Scopes](../styling.md#container-colorways) · [Token tiers](../styling.md#token-tiers)

## 5. Prove it works

Set `PUPPETEER_EXECUTABLE_PATH` to the Chrome executable.

```sh
npm run tokens:build
npm run tokens:check
npm run build
npm run a11y
```

- [ ] The token build succeeds and `All … token contrast checks passed.` reports a positive count. On failure, use the printed role, surface and ratio to adjust the file. Repeat after project overlays.
- [ ] The asset build exits zero. Generated Base CSS includes the new name and its roles. Review the generated section metadata diff. Keep existing mappings unchanged.
- [ ] Restart Storybook, remove any active draft preview and choose the installed name in **Container Colorway**. Switch **Container Colorway Variation** between light and dark. Inspect the Container’s attribute and computed role values. Compare a link, a CTA, a field and a panel in both variations. Check nested sections and a composed page too.
- [ ] Confirm stories actually render and the summary has no findings or execution errors. Check normal text at 4.5:1 and large text, control edges and focus at 3:1 on the rendered surfaces, including hover and disabled-state legibility. Check keyboard use, zoom and forced colors. Token checks cannot measure text over images.
- [ ] Record the slug, seed order, adjustments, screens tested and any follow-up for the person approving the colors.

## If the result looks wrong

| Symptom | Fix |
| --- | --- |
| Name rejected | Use a fresh valid slug. Edit an installed mapping in its own file. |
| System is still the only choice | Check the filename, rebuild tokens and restart the preview. Verify the toolbar setup. |
| The wrong color appears | Check active draft overrides, globals, the nearest Container and any project overlay. |
| Roles changed but nothing looks different | Inspect the computed role inside a section and add skin rules that consume it. |
| One variation fails | Check that variation’s role reference against its own background. Test surfaces and focus again. |
