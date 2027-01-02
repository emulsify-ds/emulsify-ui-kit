/**
 * @file Exercise local colorway installs and downloads in a temporary project.
 */

import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { isColorwayName } from '../../src/tokens/brand-overlay.mjs';

const source = join(import.meta.dirname, '../..');

export function colorwayFixture({ system = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'emulsify-colorway-test-'));
  try {
    for (const path of [
      'package.json',
      'scripts/emulsify-colorway.mjs',
      'src/base',
      ...(system ? [] : ['src/colorways']),
      'src/tokens',
      'src/util',
      'src/components/banner/banner.component.yml',
      'src/layout/container',
    ]) {
      const output = join(root, path);
      mkdirSync(dirname(output), { recursive: true });
      cpSync(join(source, path), output, { recursive: true });
    }
    symlinkSync(join(source, 'node_modules'), join(root, 'node_modules'));
    return root;
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

export function buildColorway(name, file, { system = false, theme } = {}) {
  if (!isColorwayName(name)) throw new Error('Invalid colorway name.');
  const root = colorwayFixture({ system });
  try {
    const directory = join(root, 'src/colorways');
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      join(directory, name + '.tokens.json'),
      JSON.stringify(file),
      { flag: 'wx' },
    );
    const run = (script, ...args) =>
      execFileSync(
        process.execPath,
        [`src/tokens/${script}-tokens.mjs`, ...args],
        { cwd: root, encoding: 'utf8' },
      );
    run('build');
    run('check');
    if (theme !== undefined) {
      writeFileSync(join(root, 'theme.css'), theme);
      run('check', '--theme', 'theme.css');
    }
    return JSON.parse(
      readFileSync(join(root, 'src/base/tokens/tokens.json'), 'utf8'),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
