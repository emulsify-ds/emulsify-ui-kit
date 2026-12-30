/**
 * @file Keep the Skin Builder specimen interactive without leaving the editor.
 */

import { loadThemingSpecimen } from '../../util/storybook-theming-specimen.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';

/**
 * Load the Drupal shim first and only import installed component behaviors.
 * @returns {Promise<void>} Resolves once the preview assets are ready.
 */
export async function loadSkinPreview() {
  await loadThemingSpecimen();
  const behaviors = import.meta.glob([
    '../../components/action-menu/action-menu.js',
    '../../components/announcement/announcement.js',
    '../../components/forms/form-input/form-input.js',
    '../../components/header/header.js',
    '../../components/hero/hero.js',
    '../../components/navigation/main/main.js',
    '../../components/offcanvas/offcanvas.js',
    '../../components/stats-group/stats-group.js',
    '../../components/status/status.js',
    '../../components/tags/tags.js',
    '../../components/teaser/teaser.js',
    '../../components/tooltip/tooltip.js',
  ]);
  await Promise.all([
    ...Object.values(behaviors).map((load) => load()),
    loadStorybookIcons(['menu', 'more', 'triangle-exclamation', 'xmark']),
  ]);
}

/**
 * Jump within the preview without moving the settings or the page.
 * @param {HTMLElement} canvas - Current Storybook canvas.
 */
export function initSkinPreview(canvas) {
  const preview = canvas.querySelector('[data-skin-builder-preview]');
  const specimen = preview?.querySelector('[data-skin-builder-specimen]');
  if (!specimen || specimen.hasAttribute('data-ready')) return;
  specimen.setAttribute('data-ready', '');

  for (const jump of preview.querySelectorAll('[data-skin-builder-jump]')) {
    jump.addEventListener('click', () => {
      const section = preview.querySelector(
        '#' + jump.getAttribute('aria-controls'),
      );
      section.focus({ preventScroll: true });
      preview.scrollTop +=
        section.getBoundingClientRect().top -
        jump.closest('nav').getBoundingClientRect().bottom;
    });
  }

  // Keep links usable for focus and hover. Let component event handlers run.
  for (const event of ['click', 'auxclick']) {
    specimen.addEventListener(event, (interaction) => {
      if (interaction.target.closest('a[href]')) interaction.preventDefault();
    });
  }
  specimen.addEventListener('submit', (event) => event.preventDefault());

  // The sample starts in alphabetical order. Move rows with their live menus.
  const sort = specimen.querySelector('[data-skin-builder-sort]');
  sort?.addEventListener('click', () => {
    const header = sort.closest('th');
    const body = header.closest('table').tBodies[0];
    const direction =
      header.dataset.tableSort === 'ascending' ? 'descending' : 'ascending';
    header.dataset.tableSort = direction;
    header.setAttribute('aria-sort', direction);
    body.append(...Array.from(body.rows).reverse());
  });
}
