/**
 * @file Tests the lazy Drupal attachment shared by two distinct behaviors.
 */
import once from '../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
const track = jest.fn();
const load = jest.fn(() => ({ attachPointerLight: track }));
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  jest.unstable_mockModule('../../src/util/pointer-light.js', load);
  await import('../../src/components/hero/hero.js');
  await import('../../src/components/teaser/teaser.js');
});

afterAll(() => {
  jest.unstable_unmockModule('../../src/util/pointer-light.js');
  delete window.Drupal;
  delete window.once;
});

test('neither entry imports the helper without an explicit opt-in', async () => {
  document.body.innerHTML =
    '<article class="js-teaser"></article><a class="js-hero__action"></a>';
  for (const behavior of Object.values(window.Drupal.behaviors))
    behavior.attach(document);
  await flush();
  expect(load).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalled();
});

test.each([
  ['emulsifyHero', 'js-hero__action', 'emulsify-hero-pointer'],
  ['emulsifyTeaser', 'js-teaser', 'emulsify-teaser-pointer'],
])(
  '%s respects repeated attachment, AJAX roots and unload during import',
  async (name, hook, key) => {
    const behavior = window.Drupal.behaviors[name];
    document.body.innerHTML =
      '<a class="' + hook + '" href="/" data-pointer-light></a>';
    const surface = document.body.firstElementChild;
    track.mockClear();
    behavior.attach(surface);
    behavior.attach(document);
    expect(once.filter(key, [surface])).toHaveLength(1);
    behavior.detach(surface, {}, 'unload');
    behavior.attach(document);
    await flush();
    expect(track).toHaveBeenCalledTimes(2);
    const [[first, cancelled], [second, current]] = track.mock.calls;
    expect(first).toBe(surface);
    expect(second).toBe(surface);
    expect(cancelled.aborted).toBe(true);
    behavior.detach(document, {}, 'move');
    expect(current.aborted).toBe(false);
    behavior.detach(document, {}, 'unload');
    expect(current.aborted).toBe(true);
    expect(once.filter(key, [surface])).toHaveLength(0);
  },
);
