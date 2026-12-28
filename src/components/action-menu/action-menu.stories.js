/**
 * @file Previews single and split buttons and the popover's placement.
 */
import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { actionMenuExamples } from '../../util/storybook-section-states.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import {
  operationActions,
  operationIcons,
} from '../../util/storybookOperations.js';
import '../cta/cta.js';
import './action-menu.js';
import schema from './action-menu.component.yml';
import docs from './action-menu.docs.js';
import menu from './action-menu.twig';

const width = createContainerWidthControls({ componentName: schema.name });
const fixture = argsFromSchema(schema.props);
const previews = {
  share: 'Share',
  operations: 'Operations',
  iconOnly: 'Icon Only',
  longList: 'Long List',
  nearEdges: 'Near Edges',
};

function render({
  actionMenuPreview,
  action_menu__alignment,
  action_menu__variant,
  action_menu__size,
}) {
  const props = {
    ...fixture,
    action_menu__variant,
    action_menu__size,
    action_menu__alignment,
  };
  const operations = operationActions('Spring concert', 1);
  if (actionMenuPreview === 'operations')
    return menu({ ...props, ...operations });
  if (actionMenuPreview === 'iconOnly')
    return menu({
      ...props,
      action_menu__items: operations.action_menu__items,
      action_menu__show_label: false,
    });
  if (actionMenuPreview === 'longList') {
    return menu({
      ...props,
      action_menu__label: 'Download',
      action_menu__items: Array.from({ length: 36 }, (_, i) => ({
        text: 'Download report for ' + (2026 - i),
        icon: 'download',
        url: '/reports/' + (2026 - i),
      })),
    });
  }
  if (actionMenuPreview === 'nearEdges') {
    const corners = ['Top start', 'Top end', 'Bottom start', 'Bottom end'].map(
      (position, index) => {
        const end = index % 2 === 1;
        return menu({
          ...props,
          action_menu__id: 'actions-' + index,
          action_menu__label: position,
          action_menu__alignment: end ? 'left' : 'right',
          action_menu__show_label: false,
          action_menu__items: operations.action_menu__items,
        });
      },
    );
    return (
      '<div style="display:grid; grid-template-columns:auto auto; place-content:space-between; block-size:calc(100svh - 8rem); inline-size:100%">' +
      corners.join('') +
      '</div>'
    );
  }
  return menu({
    ...props,
    action_menu__label: 'Share',
    action_menu__items: [
      {
        text: 'Copy link',
        icon: 'link',
        attributes: { 'data-copy-link': '/programs/1' },
      },
      { text: 'Email', icon: 'mail', url: 'mailto:?subject=Spring%20concert' },
      {
        text: 'Download',
        icon: 'download',
        url: '/programs/1/print',
        attributes: { download: 'concert.pdf' },
      },
    ],
  });
}
function choice(key, name, labels) {
  return {
    name,
    options: schema.props.properties[key].enum.filter(Boolean),
    control: { type: 'select', labels },
    table: { category: 'Appearance' },
  };
}

export default {
  title: 'Components/Action Menu',
  tags: ['autodocs', 'experimental'],
  loaders: [
    () => loadStorybookIcons([...operationIcons, 'more', 'download', 'mail']),
  ],
  parameters: { docs, percy: { additionalSnapshots: actionMenuExamples } },
  render: renderTwig(withStorybookContainer(render), {
    context: storybookContainerContext,
  }),
  args: {
    ...width.args,
    actionMenuPreview: 'share',
    action_menu__alignment: fixture.action_menu__alignment,
    action_menu__variant: fixture.action_menu__variant,
    action_menu__size: fixture.action_menu__size,
  },
  argTypes: {
    ...width.argTypes,
    actionMenuPreview: {
      name: 'Action Menu Preview',
      control: { type: 'select', labels: previews },
      options: Object.keys(previews),
      table: { category: 'Appearance' },
    },
    action_menu__alignment: {
      ...choice('action_menu__alignment', 'Action Menu Alignment', {
        left: 'Left',
        right: 'Right',
      }),
      if: { arg: 'actionMenuPreview', neq: 'nearEdges' },
    },
    action_menu__variant: choice(
      'action_menu__variant',
      'Action Menu Variant',
      { primary: 'Primary', secondary: 'Secondary', clean: 'Clean' },
    ),
    action_menu__size: choice('action_menu__size', 'Action Menu Size', {
      default: 'Default',
      small: 'Small',
    }),
  },
};
export const ActionMenu = {};
