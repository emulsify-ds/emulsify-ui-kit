/**
 * @file Keep earlier portable CSS exports safe to read outside the builder.
 */

import tokens from '../../src/base/tokens/tokens.json' with { type: 'json' };
import {
  parseSkinSettingsFile,
  writeSkinSettingsFile,
} from '../../src/util/skin-settings-file.js';

test('old Air files keep valid edits without replaying retired hooks', () => {
  const context = { tokens };
  const overrides = {
    '--r-md': '1rem',
    '--glass-lens': 'url(#emulsify-lens)',
    '--glass-lens-large': 'url(#emulsify-lens-large)',
    '--banner-media-radius': 'var(--r-lg)',
  };
  const metadata = {
    skin: 'air',
    version: '2.0.0',
    settings: { density: 1, overrides },
  };
  const legacy = `/* emulsify-skin-settings: ${JSON.stringify(metadata)} */
    :root {
      --r-md: 1rem;
      --glass-lens: url(#emulsify-lens);
      --glass-lens-large: url(#emulsify-lens-large);
      --banner-media-radius: var(--r-lg);
    }`;
  expect(() => parseSkinSettingsFile(legacy, context)).toThrow(
    /automatically/u,
  );
  // A project may have removed the CSS declarations but kept the header.
  for (const source of [
    legacy,
    legacy.replace(/\s+--(?:glass-lens|banner-media-radius)[^;]+;/gu, ''),
  ]) {
    const file = parseSkinSettingsFile(source, context, { migrate: true });
    expect(file.notice).toMatch(/automatically/u);
    expect(file.notice).toMatch(/--banner-media-radius/u);
    expect(file.root).toEqual({ '--r-md': '1rem' });
    expect(file.settings).toEqual({ density: 1, overrides: file.root });
    expect(writeSkinSettingsFile(file, context)).not.toMatch(
      /lens|url\(|--banner-media-radius/u,
    );
  }
});
