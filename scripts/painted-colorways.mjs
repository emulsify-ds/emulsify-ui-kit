/**
 * @file Verify the scopes and computed colors of a built Storybook preview.
 */

import assert from 'node:assert/strict';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { bannerGradients, containerGradients } from './storybook-cases.mjs';
import { fullPageStories } from './full-page-examples.mjs';

const { defaultColorway, colorwayRoleValues } = tokens;
const roles = ['body', 'background', 'link', 'focus'];
const paletteNames = tokens.reference
  .map(({ name }) => name)
  .filter((name) => name.startsWith('--pal-'));
const pair = (name, variation) => [name, variation].filter(Boolean).join(' ');

// A valid story with an ignored URL arg must not silently audit the default.
function checkSection(id, args, surface) {
  if (!args) return;
  const preview = [...bannerGradients, ...containerGradients].find(
    (item) => item.id === id && item.args === args,
  );
  if (!preview) return;
  const { controls } = preview;
  assert.ok(surface.gradient, preview.label);
  assert.equal(
    surface.texture ?? 'none',
    controls.banner__texture ?? controls.container__texture ?? 'none',
    preview.label,
  );
  if (controls.banner__style) {
    assert.equal(surface.banner, controls.banner__style, preview.label);
  } else {
    assert.equal(
      surface.style,
      controls.container__style ?? 'none',
      preview.label,
    );
  }
}

function previewModes(id, variation, gradient) {
  switch (id) {
    case 'components-forms-kitchen-sink-form--kitchen-sink-on-backgrounds':
      return ['light', 'dark'];
    case 'components-teaser-examples--on-backgrounds':
      return [variation, variation, 'dark', 'dark'];
    case 'examples-sections--contact':
    case 'examples-sections--newsletter-sign-up':
    case 'examples-sections--not-found':
    case 'examples-sections--server-error':
      return [variation, variation];
    default:
      return [gradient ? 'dark' : variation];
  }
}

/** Read the live CSS without changing the page or its layout. */
function paintedScopes(roleNames, paletteTokens, system) {
  const root = document.querySelector('#storybook-root');
  const first = root.querySelector('.js-container');
  const styled = document.head.dataset.emulsifySkin !== 'none';
  // The browser normalizes palette hex and computed rgb() to the same value.
  const context = new OffscreenCanvas(1, 1).getContext('2d');
  const color = (value) => {
    context.fillStyle = value;
    return context.fillStyle;
  };
  return Array.from(
    root.querySelectorAll('[data-component-colorway]'),
    (node) => {
      const css = getComputedStyle(node);
      const read = (name) => css.getPropertyValue(name).trim();
      if (
        styled &&
        !system &&
        node.matches(
          '.container[data-component-bg="true"]:not([data-component-style="contained"], [data-announcement-type])',
        )
      ) {
        if (
          color(css.backgroundColor) !== color(read('--clr-background')) ||
          color(css.color) !== color(read('--clr-body'))
        ) {
          throw new Error(
            node.dataset.componentColorway +
              ' did not paint its background and body roles.',
          );
        }
      }
      return {
        id: node.id,
        footer: Boolean(
          node.querySelector(':scope > .container__inner > footer.footer'),
        ),
        selection: node.dataset.componentColorway,
        owner: node.matches('.js-container'),
        first: node === first,
        top: !node.parentElement.closest('[data-component-colorway]'),
        banner: node.querySelector('[data-banner-style]')?.dataset.bannerStyle,
        texture: node.dataset.componentTexture,
        style: node.dataset.componentStyle,
        gradient: node.dataset.componentGradient === 'true',
        image: styled ? css.backgroundImage : null,
        scheme: css.colorScheme,
        emergency: styled && node.dataset.announcementType === 'emergency',
        colors: Object.fromEntries(
          roleNames.map((key) => [key, read('--clr-' + key)]),
        ),
        palette: Object.fromEntries(
          paletteTokens.map((key) => [key, read(key)]),
        ),
      };
    },
  );
}

/**
 * Verify the toolbar selection and each selected Container's actual CSS.
 * @param {import('puppeteer').Page} page - Loaded story iframe.
 * @param {object} values - Requested preview globals.
 */
export async function assertPaintedColorways(page, values) {
  const params = new URL(page.url()).searchParams;
  const id = params.get('id');
  if (
    params.get('viewMode') === 'docs' ||
    !/^(components|layout|examples)-/.test(id)
  )
    return;

  const fullPage = fullPageStories.includes(id);
  const { colorway, variation = 'light' } = fullPage
    ? { colorway: defaultColorway }
    : values;
  const system = colorway === 'system' || !defaultColorway;
  const name = Object.hasOwn(colorwayRoleValues, colorway)
    ? colorway
    : defaultColorway;
  const scopes = await page.evaluate(
    paintedScopes,
    roles,
    paletteNames,
    system,
  );
  assert.ok(
    scopes[0]?.first,
    id + ' must select colors on its first Container',
  );
  // Mixed grounds are sibling selections. The remaining page sections may
  // choose their own local colorways and variations inside a page Container.
  checkSection(id, params.get('args'), scopes[0]);
  const modes = previewModes(id, variation, scopes[0].gradient);
  assert.deepEqual(
    scopes
      .filter((s) => s.top || !id.startsWith('examples-'))
      .map((s) => s.selection),
    modes.map((mode) => pair(name, mode)),
    id + ' preview selections',
  );
  if (fullPage) {
    assert.ok(
      scopes.some((scope) => scope.footer),
      id + ' must include its dark footer',
    );
    if (Object.keys(colorwayRoleValues).length > 1)
      assert.ok(
        scopes.some((scope) => !scope.selection.startsWith(name + ' ')),
        id + ' must select another colorway',
      );
  }
  if (id === 'examples-home--home') {
    for (const [section, colorway] of [
      ['home-introduction', 'sea-salt'],
      ['collaboration', 'blue-plate'],
    ]) {
      const surface = scopes.find((scope) => scope.id === 'section-' + section);
      assert.ok(surface?.gradient, section + ' must paint its gradient');
      assert.equal(
        surface.selection,
        pair(colorwayRoleValues[colorway] ? colorway : defaultColorway, 'dark'),
        section + ' must use its dark colorway',
      );
    }
  }
  if (id === 'examples-locations-page--locations-page')
    assert.equal(
      scopes.find((scope) => scope.id === 'section-landscapes-introduction')
        ?.selection,
      pair(
        colorwayRoleValues['blue-plate'] ? 'blue-plate' : defaultColorway,
        variation,
      ),
      'Locations keeps its Blue Plate Hero',
    );
  if (id === 'examples-home--home') {
    const clients = scopes.find((scope) => scope.id === 'section-clients');
    assert.equal(
      clients?.selection,
      pair(
        colorwayRoleValues['cast-iron'] ? 'cast-iron' : defaultColorway,
        'light',
      ),
      'Client logos keep a light surface',
    );
    assert.equal(clients.texture, 'blueprint');
  }
  if (id === 'examples-sections--logo-grid')
    assert.deepEqual(
      scopes.filter((scope) => !scope.top).map((scope) => scope.selection),
      [pair(defaultColorway, 'light')],
      'Logo Grid keeps its artwork on one light surface',
    );
  for (const scope of scopes) {
    const { selection, scheme, colors, palette } = scope;
    const label = id + ' ' + selection;
    assert.ok(scope.owner, label + ' must belong to a Container');
    if (scope.footer && id.startsWith('examples-')) {
      const footer =
        id === 'examples-home--home' && colorwayRoleValues['sea-salt']
          ? 'sea-salt'
          : name;
      assert.equal(selection, pair(footer, 'dark'), label + ' page Footer');
    }
    const [local, mode] = defaultColorway
      ? selection.split(' ')
      : ['', selection];
    assert.ok(
      !defaultColorway || Object.hasOwn(colorwayRoleValues, local),
      label + ' must use an installed name',
    );
    assert.match(mode, /^(light|dark)$/u, label + ' variation');
    assert.equal(
      selection,
      pair(local, mode),
      label + ' must contain one exact pair',
    );
    assert.equal(scheme, mode, label + ' color-scheme');
    if (scope.gradient) {
      assert.equal(scheme, 'dark', label + ' gradient');
      if (scope.image !== null)
        assert.match(scope.image, /gradient\(/, label + ' gradient paint');
    }
    // Compare the actual roles with the installed mappings. Resolve each
    // reference against the live palette, including any test-only overlay.
    const mapping = system
      ? {
          body: 'CanvasText',
          background: 'Canvas',
          link: /LinkText/u,
          focus: 'CanvasText',
          'on-error': 'Canvas',
        }
      : colorwayRoleValues[local][mode];
    for (const role of roles) {
      const source =
        mapping[scope.emergency && role !== 'background' ? 'on-error' : role];
      const message = label + ' --clr-' + role;
      assert.ok(colors[role], message + ' is empty');
      if (source instanceof RegExp) assert.match(colors[role], source, message);
      else
        assert.equal(
          colors[role],
          source.replace(
            /^var\((--pal-[\w-]+)\)$/u,
            (_, token) => palette[token],
          ),
          message,
        );
    }
  }
}
