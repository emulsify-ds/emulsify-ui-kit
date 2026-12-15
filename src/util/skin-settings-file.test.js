/**
 * @file Separates a skin's saved draft from its explicit Storybook preview.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  applySkinSettings,
  clearSkinSettings,
  readAppliedSettings,
  readSkinSettingsDraft,
  skinSettingsChange,
  writeSkinSettingsDraft,
  writeSkinSettingsFile,
} from './skin-settings-file.js';

const context = { tokens };
const file = (skin, radius) =>
  writeSkinSettingsFile(
    { skin, version: '2.0.0', root: { '--r-md': radius } },
    context,
  );
const air = file('air', '1rem');
const classic = file('classic', '2rem');
const changed = file('air', '3rem');
const applied = (view, skin = 'air') =>
  readAppliedSettings(view, context, skin)?.css;
const draft = (view, skin = 'air') =>
  readSkinSettingsDraft(view, context, skin)?.css;

/** Simulate a fresh iframe and a reload with shared browser storage. */
function frame(pathname = '/preview/iframe.html') {
  return Object.assign(new EventTarget(), {
    Event,
    location: { pathname },
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
  });
}

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

test('edits, resets and failed writes never activate a draft or change the tab snapshot', () => {
  const view = frame();
  let updates = 0;
  view.addEventListener(skinSettingsChange, () => {
    updates += 1;
  });
  writeSkinSettingsDraft(view, air, context);
  expect(updates).toBe(0);
  expect(applied(view)).toBeUndefined();
  expect(applySkinSettings(view, air, context)).toBe(true);
  writeSkinSettingsDraft(view, changed, context);
  expect(updates).toBe(1);
  expect(() =>
    applySkinSettings(view, air.replace('1rem', 'invalid'), context),
  ).toThrow();
  expect(applied(frame())).toBe(air);
  expect(draft(frame())).toBe(changed);
  expect(applied(frame('/other/iframe.html'))).toBeUndefined();
  expect(draft(frame('/other/iframe.html'))).toBeUndefined();
  applySkinSettings(view, classic, context);
  expect(applied(frame(), 'classic')).toBe(classic);
  expect(applied(frame())).toBe(air);
  clearSkinSettings(view, 'air');
  expect(applied(frame())).toBeUndefined();
  expect(draft(frame())).toBe(changed);
  expect(applied(frame(), 'classic')).toBe(classic);
  expect(updates).toBe(3);
});

test('older drafts only restore for the skin they were saved for', () => {
  localStorage.setItem('emulsify-skin-settings-draft', classic);
  expect(draft(frame(), 'classic')).toBe(classic);
  expect(draft(frame())).toBeUndefined();
  expect(applied(frame(), 'classic')).toBeUndefined();
  writeSkinSettingsDraft(frame(), air, context);
  expect(draft(frame(), 'classic')).toBe(classic);
  expect(draft(frame())).toBe(air);
});

test('old Air drafts and snapshots keep valid edits without replaying retired hooks', () => {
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
  const view = frame();
  applySkinSettings(view, air, context);
  expect(() => applySkinSettings(view, legacy, context)).toThrow(
    /automatically/u,
  );
  expect(applied(view)).toBe(air);
  // A project may have removed the CSS declarations but kept the header.
  localStorage.setItem(
    'emulsify-skin-settings-draft',
    legacy.replace(/\s+--(?:glass-lens|banner-media-radius)[^;]+;/gu, ''),
  );
  sessionStorage.setItem(sessionStorage.key(0), legacy);
  for (const read of [readSkinSettingsDraft, readAppliedSettings]) {
    const file = read(view, context, 'air');
    expect(file.notice).toMatch(/automatically/u);
    expect(file.notice).toMatch(/--banner-media-radius/u);
    expect(file.root).toEqual({ '--r-md': '1rem' });
    expect(file.settings).toEqual({ density: 1, overrides: file.root });
    expect(file.css).toBe(writeSkinSettingsFile(file, context));
    expect(file.css).not.toMatch(/lens|url\(|--banner-media-radius/u);
  }
});

test('changed installations and damaged storage cannot cross skin boundaries', () => {
  const view = frame();
  applySkinSettings(view, air, context);
  for (const css of [classic, 'bad CSS', air.replace('--r-md', '--removed')]) {
    sessionStorage.setItem(sessionStorage.key(0), css);
    expect(applied(view)).toBeUndefined();
  }
  for (const skin of ['none', 'removed']) {
    expect(() => applySkinSettings(view, file(skin, '2rem'), context)).toThrow(
      /installed skin/u,
    );
    expect(applied(view, skin)).toBeUndefined();
  }
});

test('a manager retains previews across frames when browser storage is blocked', () => {
  const parent = {};
  const blocked = () => {
    throw new Error('Storage blocked');
  };
  const unavailable = () =>
    Object.defineProperties(Object.assign(frame(), { parent }), {
      localStorage: { get: blocked },
      sessionStorage: { get: blocked },
    });
  const view = unavailable();
  expect(applied(view)).toBeUndefined();
  expect(writeSkinSettingsDraft(view, changed, context)).toBe(false);
  expect(applySkinSettings(view, air, context)).toBe(false);
  expect(applied(unavailable())).toBe(air);
  expect(draft(unavailable())).toBe(changed);
  expect(applied(frame())).toBeUndefined();
  expect(clearSkinSettings(view, 'air')).toBe(false);
  expect(applied(unavailable())).toBeUndefined();
  expect(draft(unavailable())).toBe(changed);
});

test('a failed save or clear cannot resurrect an older snapshot', () => {
  const view = frame();
  applySkinSettings(view, air, context);
  view.sessionStorage = { getItem: () => air };
  expect(applySkinSettings(view, changed, context)).toBe(false);
  expect(applied(view)).toBe(changed);
  clearSkinSettings(view, 'air');
  expect(applied(view)).toBeUndefined();
});
