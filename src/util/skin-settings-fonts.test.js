/**
 * @file Checks the local font specimen, generated snippets, and draft updates.
 */

import { initSkinSettingsFonts } from './skin-settings-fonts.js';

const { jest } = import.meta;
const bytes = new ArrayBuffer(12);

/**
 * Sends a native change event using a readable local-file stand-in.
 * @param {HTMLInputElement} input - Specimen font input.
 * @param {string} name - Selected filename.
 * @returns {object} File stand-in with an observable byte read.
 */
function choose(input, name) {
  const file = { name, arrayBuffer: jest.fn().mockResolvedValue(bytes) };
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [file],
  });
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return file;
}

/**
 * Waits until the file read and browser font decode have settled.
 * @returns {Promise<void>} Completion of queued input updates.
 */
function settled() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

let canvas;
let addFont;
let deleteFont;
let loadFont;
let createFont;
let saved;
let builder;

beforeEach(() => {
  document.body.innerHTML = `
    <main>
      <div data-colorway-builder-specimen></div>
      <div data-skin-settings-local-fonts>
        <input type="file" data-font-token="--ff-body">
        <input type="file" data-font-token="--ff-heading">
        <p data-skin-settings-font-status></p>
        <div data-skin-settings-font-actions>
          <button data-font-action="clear">Clear Local Font Preview</button>
          <div data-skin-settings-font-snippets hidden>
            <textarea data-skin-settings-font-css></textarea>
            <textarea data-skin-settings-font-preload></textarea>
            <button data-copy-font-css>Copy Font CSS</button>
            <button data-copy-font-preload>Copy Font Preload HTML</button>
            <button data-font-action="use">Use These Font Stacks</button>
          </div>
        </div>
      </div>
    </main>
  `;
  canvas = document.querySelector('main');
  addFont = jest.fn();
  deleteFont = jest.fn();
  loadFont = jest.fn().mockResolvedValue(undefined);
  createFont = jest.fn().mockReturnValue({ load: loadFont });
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { add: addFont, delete: deleteFont },
  });
  Object.defineProperty(window, 'FontFace', {
    configurable: true,
    value: createFont,
  });
  saved = { name: 'Studio', overrides: { '--space-section': '2rem' } };
  builder = {
    getSettings: jest.fn().mockReturnValue(saved),
    setSettings: jest.fn(),
  };
  initSkinSettingsFonts(canvas, builder);
});

test('reads font bytes locally, generates install snippets, and saves only the selected family stacks', async () => {
  const [body, heading] = canvas.querySelectorAll('[type="file"]');
  const bodyFile = choose(body, 'Studio Body.WOFF2');
  const headingFile = choose(heading, 'Studio Sans.otf');
  await settled();

  expect(bodyFile.arrayBuffer).toHaveBeenCalledTimes(1);
  expect(headingFile.arrayBuffer).toHaveBeenCalledTimes(1);
  expect(createFont).toHaveBeenNthCalledWith(
    1,
    'Emulsify body Font Preview',
    bytes,
  );
  expect(createFont).toHaveBeenNthCalledWith(
    2,
    'Emulsify heading Font Preview',
    bytes,
  );
  expect(addFont).toHaveBeenCalledTimes(2);

  const specimen = canvas.querySelector('[data-colorway-builder-specimen]');
  expect(specimen.style.getPropertyValue('--ff-body')).toContain(
    'Emulsify body Font Preview',
  );
  expect(specimen.style.getPropertyValue('--ff-heading')).toContain(
    'Emulsify heading Font Preview',
  );
  expect(document.body.style.getPropertyValue('--ff-body')).toBe('');
  expect(
    canvas.querySelector('[data-skin-settings-font-snippets]').hidden,
  ).toBe(false);

  const css = canvas.querySelector('[data-skin-settings-font-css]').value;
  const preload = canvas.querySelector(
    '[data-skin-settings-font-preload]',
  ).value;
  expect(css).toContain('font-display: swap;');
  expect(css).toContain(
    'url("/assets/fonts/Studio%20Body.WOFF2") format("woff2")',
  );
  expect(css).toContain(
    'url("/assets/fonts/Studio%20Sans.otf") format("opentype")',
  );
  expect(css).toContain(
    '--ff-body: "Studio Body", Inter, "Inter Fallback", system-ui, sans-serif;',
  );
  expect(css).toContain(
    '--ff-heading: "Studio Sans", Inter, "Inter Fallback", system-ui, sans-serif;',
  );
  expect(preload).toContain('as="font" type="font/woff2" crossorigin');
  expect(preload).toContain('as="font" type="font/otf" crossorigin');
  expect(canvas.querySelector('[data-copy-font-css]').dataset.usage).toBe(css);
  expect(canvas.querySelector('[data-copy-font-preload]').dataset.usage).toBe(
    preload,
  );
  expect(builder.setSettings).not.toHaveBeenCalled();

  canvas.querySelector('[data-font-action="use"]').click();
  expect(builder.setSettings).toHaveBeenCalledWith({
    name: 'Studio',
    overrides: {
      '--space-section': '2rem',
      '--ff-body':
        '"Studio Body", Inter, "Inter Fallback", system-ui, sans-serif',
      '--ff-heading':
        '"Studio Sans", Inter, "Inter Fallback", system-ui, sans-serif',
    },
  });
  canvas.querySelector('[data-font-action="clear"]').click();
  expect(deleteFont).toHaveBeenCalledTimes(2);
  expect(specimen.style.getPropertyValue('--ff-body')).toBe('');
  expect(specimen.style.getPropertyValue('--ff-heading')).toBe('');
  expect(
    canvas.querySelector('[data-skin-settings-font-snippets]').hidden,
  ).toBe(true);
  expect(builder.setSettings).toHaveBeenCalledTimes(1);
});

test('rejects invalid files, ignores superseded choices, and removes the preview faces on story navigation', async () => {
  const [body, heading] = canvas.querySelectorAll('[type="file"]');
  const unknown = choose(body, 'Not a font.svg');
  expect(unknown.arrayBuffer).not.toHaveBeenCalled();
  const status = canvas.querySelector('[data-skin-settings-font-status]');
  expect(status.textContent).toContain('Choose a WOFF2');

  loadFont.mockRejectedValueOnce(new Error('Invalid font bytes'));
  choose(body, 'Damaged.ttf');
  await settled();
  expect(status.textContent).toContain('Could not load Damaged.ttf');

  choose(heading, 'Earlier.woff');
  choose(heading, 'Current.woff');
  await settled();
  expect(status.textContent).toContain('Current is ready');
  expect(addFont).toHaveBeenCalledTimes(1);
  expect(
    canvas.querySelector('[data-skin-settings-font-css]').value,
  ).not.toContain('Earlier');
  expect(createFont).toHaveBeenCalledTimes(2);

  canvas.replaceChildren();
  await settled();
  expect(deleteFont).toHaveBeenCalledTimes(1);
});
