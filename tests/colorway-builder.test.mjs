/**
 * @file Compare the CSS and token downloads in a scratch install.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { roleProperties } from '../src/util/colorway-preview.js';
import { createColorway, defaultSeeds } from '../src/util/colorway-recipe.js';
import {
  exportBuilderCss,
  importDraft,
} from '../src/util/storybook-colorway-file.js';
import { parseThemeFile } from '../src/util/theme-file.js';
import { buildColorway } from './util/colorway-fixture.mjs';

for (const system of [false, true]) {
  test(
    'install CSS and JSON with ' + (system ? 'only System' : 'bundled colors'),
    () => {
      const draft = createColorway({
        name: 'river-bank',
        seeds: { ...defaultSeeds, neutral: '#ffeeff' },
        overrides: { dark: { link: '100' } },
      });
      const { name, file, roles } = draft;
      const theme = exportBuilderCss(draft);
      for (const source of [theme, JSON.stringify(file)]) {
        assert.deepEqual(createColorway(importDraft(source)).file, file);
      }
      const installed = buildColorway(name, file, { system, theme });
      const { root, themes } = parseThemeFile(theme, installed);
      assert.deepEqual(root, {});
      assert.deepEqual(Object.keys(themes), [name]);
      for (const mode of ['light', 'dark']) {
        const properties = roleProperties(installed.colorways[name], mode);
        assert.deepEqual(themes[name][mode], properties);
        assert.deepEqual(properties, roleProperties(roles, mode));
      }
      if (system) {
        assert.deepEqual(Object.keys(installed.colorways), [name]);
      } else {
        const original = { ...installed.colorways };
        delete original[name];
        assert.deepEqual(original, tokens.colorways);
        assert.equal(installed.defaultColorway, tokens.defaultColorway);
      }
    },
  );
}
