/**
 * @file Checks that bundled styles match the editable presets exactly.
 */

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import summary from '../components/components.summary.json' with { type: 'json' };
import { writeSkinSettingsFile } from './skin-settings-file.js';
import {
  settingsDeclarations,
  skinSettingsPresets,
} from './skin-settings-presets.js';

test.each(['Serif', 'Rounded'])(
  'the %s preset reproduces its shipped CSS',
  async (name) => {
    const settings = skinSettingsPresets[name];
    const root = settingsDeclarations(settings, tokens);
    const output = writeSkinSettingsFile(
      { skin: 'classic', version: summary.version, settings, root },
      { tokens },
    );
    const fixture = resolve(
      'src/storybook/settings',
      `${name.toLowerCase()}.css`,
    );
    expect(output).toBe(await readFile(fixture, 'utf8'));
  },
);
