/**
 * @file Storybook actions for a single program and the Records table.
 */
export const operationIcons = [
  'chevron-down',
  'edit',
  'delete',
  'link',
  'copy',
];

/**
 * Supplies unique IDs and control names even when several buttons say Edit.
 *
 * @param {string} name - Title of a program.
 * @param {number} id - Program number.
 * @returns {object} Split button properties.
 */
export function operationActions(name, id) {
  const url = '/programs/' + id;
  return {
    action_menu__id: 'program-' + id + '-actions',
    action_menu__label: 'More actions for ' + name,
    action_menu__main_action: {
      text: 'Edit',
      url: url + '/edit',
      icon: 'edit',
      attributes: { 'aria-label': 'Edit ' + name },
    },
    action_menu__items: [
      { text: 'Duplicate', icon: 'copy', url: url + '/duplicate' },
      {
        text: 'Copy link',
        icon: 'link',
        attributes: { 'data-copy-link': url },
      },
      { text: 'Delete', icon: 'delete', tone: 'danger', url: url + '/delete' },
    ],
  };
}
