/**
 * @file Simulates saving, reviewing and restoring a draft in this preview.
 */

import { renderPattern } from './renderPattern.component.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import '../../../components/cta/cta.js';
import '../../../components/action-menu/action-menu.js';
import '../../../components/tooltip/tooltip.js';
import template from './actions.twig';

export default {
  title: 'Guides/Patterns/Examples/Actions',
  tags: ['!dev'],
  loaders: [() => loadStorybookIcons(['more', 'xmark', 'delete'])],
  render: renderPattern(template),
};

export const Actions = {
  afterEach({ canvasElement }) {
    const find = (part) => canvasElement.querySelector('#concert-' + part);
    const draft = find('draft');
    const save = find('save');
    const undo = find('undo');
    const result = find('result');
    const busy = (value) =>
      save.dispatchEvent(
        new CustomEvent('emulsify:set-busy', { detail: { busy: value } }),
      );
    let timer;
    const report = (message) => {
      clearTimeout(timer);
      busy(false);
      result.textContent = message;
    };

    save.onclick = () => {
      result.textContent = '';
      busy(true);
      timer = setTimeout(() => report('Spring concert saved.'), 1200);
    };
    find('ready').onclick = () => report('Spring concert is ready for review.');
    find('changes').onclick = () =>
      report('Changes requested for Spring concert.');
    find('delete').onclick = () => {
      draft.hidden = true;
      undo.hidden = false;
      undo.querySelector('button').focus();
      report('Spring concert moved to the trash.');
    };
    undo.querySelector('button').onclick = () => {
      undo.hidden = true;
      draft.hidden = false;
      save.focus();
      report('Spring concert restored.');
    };
  },
};
