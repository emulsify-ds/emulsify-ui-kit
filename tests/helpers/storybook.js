/**
 * @file Supplies Vite's Twig and data imports to Storybook tests in Jest.
 */

import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { load } from 'js-yaml';

const { jest } = import.meta;
const root = resolve(import.meta.dirname, '../..');
const require = createRequire(import.meta.url);
const requireCore = createRequire(
  require.resolve('@emulsify/core/package.json'),
);

export const { renderToStaticMarkup } = requireCore('react-dom/server');

/** Colorway inputs are Twig props, never Storybook controls. */
export function expectNoColorwayControls(args, argTypes) {
  const keys = Object.keys({ ...args, ...argTypes });
  expect(keys).not.toContainEqual(
    expect.stringMatching(
      /(?:^|__)(?:theme|colorway)(?:__variation|Variation)?$/u,
    ),
  );
}

export function mockStoryModules(templates) {
  globalThis.Drupal = { behaviors: {} };
  for (const [path, render] of templates) {
    jest.unstable_mockModule(path, () => ({ default: render }));
  }
  for (const file of globSync('src/**/*.{json,yml}', { cwd: root })) {
    const path = resolve(root, file);
    const data = load(readFileSync(path, 'utf8'));
    jest.unstable_mockModule(path, () => ({ ...data, default: data }));
  }
}
