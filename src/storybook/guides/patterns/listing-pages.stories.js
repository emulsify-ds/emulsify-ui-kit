/** @file Sorts records and changes publication status in this preview only. */

import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import '../../../components/action-menu/action-menu.js';
import '../../../components/cta/cta.js';
import '../../../components/table/table.js';
import '../../../components/tooltip/tooltip.js';
import { renderPattern } from './renderPattern.component.js';
import template from './listing-pages.twig';

export default {
  title: 'Guides/Patterns/Examples/Listing Pages',
  tags: ['!dev'],
  loaders: [() => loadStorybookIcons(['more', 'xmark'])],
  render: renderPattern(template),
};

export const ListingPages = {
  afterEach({ canvasElement }) {
    const body = canvasElement.querySelector('tbody');
    const sort = canvasElement.querySelector('[aria-sort]');
    const result = canvasElement.querySelector('#publication-result');
    sort.querySelector('button').onclick = () => {
      const order = sort.ariaSort === 'ascending' ? 'descending' : 'ascending';
      sort.ariaSort = order;
      sort.dataset.tableSort = order;
      body.append(...Array.from(body.rows).reverse());
    };
    for (const button of body.querySelectorAll('button[data-state]')) {
      button.onclick = () => {
        const row = button.closest('tr');
        row.querySelector('[data-publication]').textContent =
          button.dataset.state;
        result.textContent =
          row.querySelector('th').textContent +
          ' is now ' +
          button.dataset.state.toLowerCase() +
          '.';
      };
    }
    canvasElement.querySelector('[data-publish]').onclick = () => {
      const selection = body.querySelectorAll('input:checked');
      for (const box of selection) {
        box.closest('tr').querySelector('[data-publication]').textContent =
          'Published';
        box.checked = false;
      }
      result.textContent = selection.length
        ? 'Published ' +
          selection.length +
          (selection.length === 1 ? ' program.' : ' programs.')
        : 'Select at least one program to publish.';
    };
  },
};
