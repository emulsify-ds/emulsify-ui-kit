/**
 * @file Storybook actions for a single program and the Records table.
 */
export const operationIcons = [
  'more',
  'xmark',
  'edit',
  'delete',
  'link',
  'copy',
];

/**
 * Names the card and its actions for the same program as the row header.
 *
 * @param {string} name - Title of a program.
 * @param {number} id - Program number.
 * @param {string} description - Schedule and capacity for this program.
 * @returns {object} Action Menu properties.
 */
export function operationActions(name, id, description) {
  const url = '/programs/' + id;
  return {
    action_menu__id: 'program-' + id + '-actions',
    action_menu__label: 'Actions for ' + name,
    action_menu__heading: name,
    action_menu__description: description,
    action_menu__show_label: false,
    action_menu__items: [
      {
        text: 'Edit',
        description: 'Change program details',
        icon: 'edit',
        url: url + '/edit',
      },
      {
        text: 'Duplicate',
        description: 'Make a draft copy',
        icon: 'copy',
        url: url + '/duplicate',
      },
      {
        text: 'Copy link',
        description: 'Copy the public URL',
        icon: 'link',
        attributes: {
          class: ['js-copy-trigger'],
          'data-usage': 'https://example.org' + url,
        },
      },
      {
        text: 'Delete',
        description: 'Remove this program',
        icon: 'delete',
        tone: 'danger',
        highlight: true,
        url: url + '/delete',
      },
    ],
  };
}
