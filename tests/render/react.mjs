/**
 * @file Compare the React versions with the same cases as the PHP renderers.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createElement, version } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { reactComponents, reactProps } from '../../scripts/react-props.mjs';
import { normalize, serializeMarkup } from '../markup/normalize.js';
import { checkBusy } from './react-busy.mjs';

assert.ok(process.argv[2], 'Pass the JSON file exported by test:render-cases.');
const cases = JSON.parse(readFileSync(process.argv[2], 'utf8'));
assert.match(version, /^19\./u);
const { window } = new JSDOM('<main></main>');

function inputs(row, names) {
  const props = structuredClone(row.props);
  for (const path of row.markupPaths) {
    const target = path.slice(0, -1).reduce((value, key) => value[key], props);
    const key = path.at(-1);
    assert.equal(typeof target[key], 'string');
    target[key] = { __html: target[key] };
  }
  return Object.fromEntries(
    Object.entries(props).map(([key, value]) => {
      assert.ok(names.has(key), `Unknown ${row.component} prop ${key}`);
      return [names.get(key), value];
    }),
  );
}

function compare(row, output) {
  const actual = normalize(output, window.document);
  const expected = normalize(row.html, window.document);
  // React 19 serializes hidden as a boolean. Only allow the loss of
  // "until-found" when hidden is present on the same element in both trees.
  const hidden = actual.querySelectorAll('[hidden]');
  for (const [index, element] of expected
    .querySelectorAll('[hidden]')
    .entries()) {
    if (
      element.getAttribute('hidden') === 'until-found' &&
      hidden[index]?.getAttribute('hidden') === ''
    ) {
      element.setAttribute('hidden', '');
    }
  }
  assert.equal(
    serializeMarkup(actual),
    serializeMarkup(expected),
    `${row.component} (${row.label}) differs from Twig.js`,
  );
}

// Load the actual JSX and SVG sources through Vite, without a browser global
// or a dev server listening for connections during server rendering.
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const components = new Map();
  for (const { name, prefix, schema, file, component } of reactComponents()) {
    const exports = await vite.ssrLoadModule('/' + file);
    const Component = exports[component];
    assert.equal(
      typeof Component,
      'function',
      `Export ${component} from ${file}`,
    );
    components.set(name, Component);
    const names = new Map(
      [...reactProps(schema, prefix)].map(([prop, key]) => [key, prop]),
    );
    const rows = cases.filter((row) => row.component === name);
    assert.ok(rows.length, `No Twig.js cases for ${name}`);
    for (const row of rows) {
      const markup = renderToStaticMarkup(
        createElement(Component, inputs(row, names)),
      );
      compare(row, markup);
    }
    console.log(`${component}: ${rows.length} React renders match Twig.js.`);
  }
  if (components.has('cta')) await checkBusy(components.get('cta'), window);
} finally {
  await vite.close();
  window.close();
}
