/**
 * @file Checks inheritance and isolation on Containers rendered by Storybook.
 */
import assert from 'node:assert/strict';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import {
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

/**
 * Nest real preview Containers under a raised surface and switch just one.
 *
 * @param {import('puppeteer').Browser} browser - Audit browser.
 * @param {string} baseUrl - Static preview server.
 * @param {object} options - Requested skin, brand and settings.
 */
export async function checkColorwayScope(browser, baseUrl, options) {
  const page = await browser.newPage();
  try {
    const preview = new URL('/iframe.html', baseUrl);
    const sections = {};
    for (const [theme, variation] of [
      ['pilot-light', 'dark'],
      ['blue-plate', 'dark'],
      ['sea-salt', 'light'],
    ]) {
      preview.search = new URLSearchParams({
        viewMode: 'story',
        id: 'examples-tags--highlight',
        globals: storybookGlobals(options),
        args: 'theme:' + theme + ';themeVariation:' + variation,
      });
      await page.goto(preview.href, { waitUntil: 'domcontentloaded' });
      await waitForPreviewGlobals(page, options);
      const selector =
        '#storybook-root .js-container:has([data-tag-color="highlight"])';
      await page.waitForSelector(selector);
      const section = await page.$eval(selector, (element) => ({
        html: element.outerHTML,
        value: element.dataset.componentColorway,
      }));
      assert.equal(section.value, theme + ' ' + variation);
      sections[theme] = section.html;
    }

    const roleNames = tokens.reference
      .map(({ name }) => name)
      .filter((name) => name.startsWith('--clr-'));
    const results = await page.evaluate(
      ({ 'pilot-light': pilot, 'blue-plate': blue }, roles) => {
        const outer = document.querySelector('#storybook-root .js-container');
        const inner = outer.querySelector('.container__inner');
        outer.setAttribute('data-component-style', 'contained');
        outer.insertAdjacentHTML('afterend', pilot + blue);
        const sibling = outer.nextElementSibling;
        const reference = sibling.nextElementSibling;
        const outside = document.body.appendChild(
          document.createElement('input'),
        );
        const native = document.createElement('input');
        inner.insertAdjacentHTML('beforeend', blue);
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
        const blueTint = tint(child);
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
          blueTint,
          pilotTint: tint(inner.lastElementChild),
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
        results.blueTint,
        '9%',
        'Blue Plate dark uses the accessible highlight tint',
      );
      assert.equal(
        results.pilotTint,
        '28%',
        'Pilot Light keeps its regular tint',
      );
      assert.equal(inherited['--clr-field'], before.outer['--clr-field-2']);
    }
    if (options.brand !== 'none') {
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
