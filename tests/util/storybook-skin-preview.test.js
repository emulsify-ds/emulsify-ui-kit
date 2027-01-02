/**
 * @file Test tab isolation, storage failures and parent resolution.
 */
import {
  applySkinPreview,
  clearSkinPreview,
  readSkinPreview,
  rememberSkinSelection,
  initialSkin,
  parentSkin,
  skinPreviewCss,
  skinOptions,
  skinPreviewChange,
} from '../../src/util/storybook-skin-preview.js';

const file = {
  name: 'harbor',
  label: 'Harbor',
  extends: 'air',
  version: '2.0.0',
  tokens: { '--r-lg': '1rem' },
  settings: {},
};
const installed = new Set(['air', 'classic', 'none']);

test('Classic only emits neutral depths when a shadow has been edited', () => {
  const classic = { ...file, extends: 'classic' };
  expect(skinPreviewCss(classic)).not.toContain('--el-');
  const tokens = { '--el-lifted': '0 2px 4px 0 #0002' };
  expect(skinPreviewCss({ ...classic, tokens })).toContain(
    '--el-raised: none;',
  );
  expect(skinPreviewCss({ ...file, tokens })).not.toContain('--el-raised:');
  expect(Object.keys(tokens)).toEqual(['--el-lifted']);
});

afterEach(() => {
  history.replaceState({}, '', '/');
  clearSkinPreview();
  window.sessionStorage.clear();
});

test('the preview belongs to this Storybook directory in this tab', () => {
  const events = [];
  const record = (event) => events.push(event.detail);
  window.addEventListener(skinPreviewChange, record);
  try {
    history.replaceState({}, '', '/one/iframe.html');
    applySkinPreview(file);
    expect(parentSkin(file.name)).toBe('air');
    expect(initialSkin('classic', installed)).toBe(file.name);
    expect(() =>
      applySkinPreview({ ...file, tokens: { '--r-lg': 'invalid' } }),
    ).toThrow();
    history.replaceState({}, '', '/two/iframe.html');
    expect(readSkinPreview()).toBeNull();
    history.replaceState({}, '', '/one/');
    expect(readSkinPreview()).toEqual(file);
    rememberSkinSelection('none');
    expect(initialSkin('classic', installed)).toBe('none');
    clearSkinPreview();
    expect(events).toEqual([file.name, 'none']);
    expect(parentSkin(file.name)).toBe(file.name);
  } finally {
    window.removeEventListener(skinPreviewChange, record);
  }
});

test('a blocked save or clear cannot resurrect a stale snapshot', () => {
  applySkinPreview(file);
  const descriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
  Object.defineProperty(window, 'sessionStorage', {
    configurable: true,
    get() {
      throw new Error('Blocked');
    },
  });
  try {
    const next = { ...file, name: 'delta' };
    applySkinPreview(next);
    expect(readSkinPreview()).toEqual(next);
    clearSkinPreview();
    expect(readSkinPreview()).toBeNull();
  } finally {
    Object.defineProperty(window, 'sessionStorage', descriptor);
  }
  expect(readSkinPreview()).toBeNull();
});

test('narrow the choices for unlayered builds and partial installations', () => {
  const air = { name: 'air', label: 'Air' };
  const none = { value: 'none', title: 'Structure only' };
  expect(skinOptions('none', [], false)).toEqual([none]);
  expect(skinOptions('none', [air], true)).toEqual([none]);
  expect(skinOptions('air', [air], true)).toEqual([
    { value: 'air', title: 'Air' },
  ]);
});
