/**
 * @file Checks inheritance and isolation on Containers rendered by Storybook.
 */
import assert from 'node:assert/strict';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { highlightTags } from './storybook-cases.mjs';
import {
  applySettingsPreset,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

/**
 * Nest real preview Containers under a raised surface and switch just one.
 *
 * @param {import('puppeteer').Browser} browser - Audit browser.
 * @param {string} baseUrl - Static preview server.
 * @param {object} options - Requested skin, colorway, variation, palette and settings.
 */
export async function checkColorwayScope(browser, baseUrl, options) {
  const page = await browser.newPage();
  try {
    await applySettingsPreset(page, baseUrl, options);
    const preview = new URL('/iframe.html', baseUrl);
    const names = Object.keys(tokens.colorways);
    const system = options.colorway === 'system' || !names.length;
    const available = system ? ['system'] : names;
    const childName = available.includes('blue-plate')
      ? 'blue-plate'
      : available[0];
    const siblingName = available.includes('pilot-light')
      ? 'pilot-light'
      : (available.find((name) => name !== childName) ?? childName);
    const outerName = available.includes('sea-salt')
      ? 'sea-salt'
      : available[0];
    const sections = {};
    for (const [key, colorway, variation] of [
      ['sibling', siblingName, siblingName === childName ? 'light' : 'dark'],
      ['child', childName, 'dark'],
      ['outer', outerName, 'light'],
    ]) {
      const selection = { ...options, colorway, variation };
      preview.search = new URLSearchParams({
        viewMode: 'story',
        id: highlightTags.id,
        args: highlightTags.args,
        globals: storybookGlobals(selection),
      });
      await page.goto(preview.href, { waitUntil: 'domcontentloaded' });
      const selector =
        '#storybook-root .js-container:has([data-tag-color="highlight"])';
      await page.waitForSelector(selector);
      await waitForPreviewGlobals(page, selection);
      if (key !== 'outer')
        sections[key] = await page.$eval(
          selector,
          (element) => element.outerHTML,
        );
    }

    const roleNames = tokens.reference
      .map(({ name }) => name)
      .filter((name) => name.startsWith('--clr-'));
    const results = await page.evaluate(
      ({ sibling: siblingHtml, child: childHtml }, roles) => {
        const outer = document.querySelector('#storybook-root .js-container');
        const inner = outer.querySelector('.container__inner');
        outer.setAttribute('data-component-style', 'contained');
        outer.insertAdjacentHTML('afterend', siblingHtml + childHtml);
        const sibling = outer.nextElementSibling;
        const reference = sibling.nextElementSibling;
        const outside = document.body.appendChild(
          document.createElement('input'),
        );
        const native = document.createElement('input');
        inner.insertAdjacentHTML('beforeend', childHtml);
        const child = inner.lastElementChild;
        child.append(native);
        const tag = '[data-tag-color="highlight"]';
        const read = (element) => {
          const style = getComputedStyle(element);
          return {
            ...Object.fromEntries(
              roles.map((key) => [key, style.getPropertyValue(key).trim()]),
            ),
            scheme: style.colorScheme,
            color: style.color,
            background: style.backgroundColor,
          };
        };
        const neighbors = () => ({
          outside: read(outside),
          outer: read(outer),
          inner: read(inner),
          sibling: read(sibling),
        });
        const before = neighbors();
        const original = read(child);
        const tint = (scope) =>
          getComputedStyle(scope.querySelector(tag))
            .getPropertyValue('--local-tags-highlight-tint-dark')
            .trim();
        const childTint = tint(child);
        const darkScheme = getComputedStyle(native).colorScheme;
        const direct = read(reference);
        child.removeAttribute('data-component-bg');
        const unpainted = read(child);
        child.removeAttribute('data-component-colorway');
        const inherited = read(child);
        const lightScheme = getComputedStyle(native).colorScheme;
        child.replaceWith(sibling.cloneNode(true));
        return {
          before,
          after: neighbors(),
          original,
          direct,
          childTint,
          siblingTint: tint(inner.lastElementChild),
          darkScheme,
          unpainted,
          inherited,
          lightScheme,
          switched: read(inner.lastElementChild),
        };
      },
      sections,
      roleNames,
    );
    const { before, original, inherited, switched } = results;
    for (const role of roleNames) {
      assert.ok(before.outside[role], 'Missing System role ' + role);
      assert.ok(original[role], 'Missing nested role ' + role);
    }
    assert.equal(before.outside['--clr-body'], 'CanvasText');
    assert.equal(before.outside.scheme, 'light dark');
    assert.deepEqual(
      original,
      results.direct,
      'A nested selection must reset all roles',
    );
    assert.equal(original['--clr-field'], original['--clr-field-1']);
    assert.equal(original['--clr-layer'], original['--clr-layer-1']);
    assert.equal(results.darkScheme, 'dark');
    assert.equal(results.unpainted.scheme, 'dark');
    assert.equal(results.unpainted.background, 'rgba(0, 0, 0, 0)');
    assert.equal(results.lightScheme, 'light');
    assert.equal(inherited['--clr-focus'], before.outer['--clr-focus']);
    if (options.skin !== 'none') {
      assert.equal(
        results.childTint,
        (system ? tokens.defaultColorway : childName) === 'blue-plate'
          ? '9%'
          : '28%',
        'Only Blue Plate dark uses the reduced highlight tint',
      );
      assert.equal(
        results.siblingTint,
        '28%',
        'Switching the Container restores the regular tint',
      );
      assert.equal(inherited['--clr-field'], before.outer['--clr-field-2']);
    }
    if (
      !system &&
      tokens.colorways[siblingName].dark.background !==
        tokens.colorways[childName].dark.background
    ) {
      assert.notEqual(
        switched['--clr-background'],
        original['--clr-background'],
      );
    }
    assert.deepEqual(switched, before.sibling);
    assert.deepEqual(
      results.after,
      before,
      'Neighbors must keep their computed colors',
    );
    console.log(
      'Container colorway scope, native controls and adjacent colors passed.',
    );
  } finally {
    await page.close();
  }
}
