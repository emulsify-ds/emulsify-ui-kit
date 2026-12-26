/**
 * @file Loads the preview font, searches, and pages the Storybook icon catalogue.
 * The listing uses static js-material-symbols hooks. Native controls handle
 * keyboard input, and the status element announces the visible result range.
 */

import codepoints from './material-symbols/outlined.codepoints?raw';
import fontUrl from './material-symbols/outlined-400.woff2?url';

const pageSize = 100;
const searchDelay = 200;
const fontFamily = 'Material Symbols Outlined';
const fontStyleId = 'emulsify-material-symbols-font';
const svgRoot =
  'https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/';
const names = Array.from(
  codepoints.matchAll(/^([a-z0-9_]+) [a-f0-9]+$/gmu),
  /**
   * Takes the name from an upstream codepoint entry.
   *
   * @param {RegExpMatchArray} entry - Matched line with its name capture.
   * @returns {string} Icon ligature name.
   */
  ([, name]) => name,
).sort();
const initializations = new WeakMap();

/**
 * Registers and loads the preview font once per Storybook document.
 *
 * @param {Document} document - Document containing the catalogue.
 * @returns {Promise<FontFace[]>} The load of the embedded preview face.
 */
function loadPreviewFont(document) {
  if (!document.getElementById(fontStyleId)) {
    const style = document.createElement('style');
    style.id = fontStyleId;
    style.textContent = `@font-face {
      font-family: "${fontFamily}";
      src: url(${JSON.stringify(fontUrl)}) format('woff2');
      font-style: normal;
      font-weight: 400;
      font-display: block;
    }`;
    // Keeping the rule in the document lets Percy include it in a snapshot.
    document.head.append(style);
  }

  return document.fonts.load(`1em "${fontFamily}"`);
}

/**
 * Clones an icon row and fills its preview, copy button, and SVG link.
 *
 * @param {HTMLTemplateElement} template - Row template from the catalogue.
 * @param {string} name - Verified ligature name from the upstream list.
 * @returns {DocumentFragment} A complete table row in a fragment.
 */
function iconRow(template, name) {
  const fragment = template.content.cloneNode(true);
  const button = fragment.querySelector('.js-copy-trigger');
  const filename = name.replaceAll('_', '-');
  button.dataset.usage = `{{ include('emulsify-ui-kit:icon', { icon__name: '${filename}' }, with_context: false) }}`;
  button.setAttribute('aria-label', `Copy ${name}`);
  button.querySelector('code').textContent = name;

  fragment.querySelector('.js-material-symbols-glyph').textContent = name;
  const svg = fragment.querySelector('.js-material-symbols-svg');
  svg.href = `${svgRoot}${name}/default/24px.svg`;
  svg.setAttribute('aria-label', `Open SVG for ${name}, opens in a new tab`);
  return fragment;
}

/**
 * Renders a catalogue and binds its search and pagination to this mount.
 *
 * @param {HTMLElement} root - Root of the catalogue.
 * @returns {Promise<void>} Resolves after the first page and font are ready.
 */
async function initialize(root) {
  const document = root.ownerDocument;
  const search = root.querySelector('.js-material-symbols-search');
  const previous = root.querySelector('.js-material-symbols-previous');
  const next = root.querySelector('.js-material-symbols-next');
  const status = root.querySelector('.js-material-symbols-status');
  const rows = root.querySelector('.js-material-symbols-rows');
  const template = root.querySelector('.js-material-symbols-template');
  let matches = names;
  let page = 0;
  let debounce;

  /** Refreshes the visible rows, range announcement, and pager limits. */
  function render() {
    const start = page * pageSize;
    const visible = matches.slice(start, start + pageSize);
    const fragment = document.createDocumentFragment();
    for (const name of visible) fragment.append(iconRow(template, name));
    rows.replaceChildren(fragment);

    const current = page + 1;
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    root.dataset.materialSymbolsPage = current;
    previous.disabled = page === 0;
    next.disabled = current >= pages;
    status.textContent = matches.length
      ? `${matches.length.toLocaleString('en')} icons — showing ${(start + 1).toLocaleString('en')}–${(start + visible.length).toLocaleString('en')} (page ${current} of ${pages})`
      : 'No icons match that search.';
  }

  /** Applies the final search value after the typing pause. */
  function applySearch() {
    const query = search.value
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/gu, '_');
    matches = query
      ? names.filter(
          /**
           * Checks one icon name against the normalized search.
           *
           * @param {string} name - Icon ligature name.
           * @returns {boolean} Whether the name includes the query.
           */
          (name) => name.includes(query),
        )
      : names;
    page = 0;
    render();
  }

  /** Schedules a single update after typing stops. */
  function scheduleSearch() {
    clearTimeout(debounce);
    debounce = setTimeout(applySearch, searchDelay);
  }

  /**
   * Moves one page and keeps focus in the pager at its boundaries.
   *
   * @param {number} offset - Direction to move within the current results.
   * @param {HTMLButtonElement} button - Control that triggered the update.
   * @param {HTMLButtonElement} sibling - Still enabled if button reaches its limit.
   */
  function movePage(offset, button, sibling) {
    const heldFocus = document.activeElement === button;
    page += offset;
    render();
    if (heldFocus && button.disabled) sibling.focus();
  }

  search.addEventListener('input', scheduleSearch);
  previous.addEventListener('click', movePage.bind(null, -1, previous, next));
  next.addEventListener('click', movePage.bind(null, 1, next, previous));
  applySearch();

  const faces = await loadPreviewFont(document);
  if (faces.length === 0)
    throw new Error('Material Symbols preview font is unavailable.');
  root.dataset.ready = '';
}

/**
 * Initializes a mounted catalogue once, reusing its promise on repeat calls.
 *
 * @param {HTMLElement} canvas - Storybook canvas containing the catalogue.
 * @returns {Promise<void>|undefined} The catalogue’s readiness, when present.
 */
export function initMaterialSymbolsBrowser(canvas) {
  const root = canvas.querySelector('.js-material-symbols-browser');
  if (!root) return undefined;

  if (!initializations.has(root)) initializations.set(root, initialize(root));
  return initializations.get(root);
}
