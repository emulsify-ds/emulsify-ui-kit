/**
 * @file Shows action cards for sharing, editing and managing drafts.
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
import cta from '../cta/cta.twig';
import './action-menu.js';
import schema from './action-menu.component.yml';
import docs from './action-menu.docs.js';
import menu from './action-menu.twig';

// The Action Menu install does not require Form Input.
const fields = import.meta.env
  ? import.meta.glob('../forms/form-input/form-input.twig', { eager: true })
  : {};
const formInput = fields['../forms/form-input/form-input.twig']?.default;

const width = createContainerWidthControls({ componentName: schema.name });
const fixture = argsFromSchema(schema.props);
const previews = {
  share: 'Share',
  operations: 'Operations',
  highlights: 'Highlights',
  noHeader: 'No Header',
  longList: 'Long List',
  nearEdges: 'Near Edges',
};

function shareField() {
  const url = 'https://example.org/programs/1';
  const field = formInput
    ? formInput({
        form_input__label: 'Link to the program',
        form_input__show_label: false,
        form_input__name: 'program-link',
        form_input__value: url,
        form_input__readonly: true,
        form_input__attributes: { style: '--space-16:0px;min-inline-size:0' },
        form_input__control_attributes: { dir: 'ltr' },
      })
    : `<input readonly aria-label="Link to the program" dir="ltr" value="${url}" style="min-inline-size:0">`;
  const copy = cta({
    cta__element: 'button',
    cta__text: 'Copy',
    cta__size: 'small',
    cta__attributes: { 'data-share-copy': 'true' },
  });
  return `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.5rem;align-items:center">
    ${field}${copy}
  </div><div role="status"></div>`;
}

function render({
  actionMenuPreview,
  action_menu__alignment,
  action_menu__placement,
  action_menu__variant,
  action_menu__size,
}) {
  const props = {
    action_menu__id: fixture.action_menu__id,
    action_menu__placement:
      action_menu__placement ??
      (actionMenuPreview === 'operations' ? 'beside' : 'below'),
    action_menu__variant,
    action_menu__size,
    action_menu__alignment,
  };
  const operations = operationActions(
    'Spring concert',
    1,
    'Sat at 6 pm, 40 seats',
  );
  if (actionMenuPreview === 'operations') {
    return menu({
      ...props,
      ...operations,
      action_menu__header_content: '<small>Community hall · Main stage</small>',
    });
  }
  if (actionMenuPreview === 'highlights') {
    return menu({
      ...props,
      action_menu__heading: 'Spring schedule',
      action_menu__description: 'Draft by Mia Chen',
      action_menu__items: [
        {
          text: 'Edit',
          description: 'Update the schedule',
          icon: 'edit',
          url: '/schedule/edit',
        },
        {
          text: 'Publish',
          description: 'Make the schedule public',
          icon: 'check',
          highlight: true,
        },
        {
          text: 'Preview',
          description: 'See how it will look',
          icon: 'open-in-full',
          url: '/schedule/preview',
        },
        {
          text: 'Delete',
          description: 'Discard this draft',
          icon: 'delete',
          url: '/schedule/delete',
          tone: 'danger',
          highlight: true,
        },
      ],
    });
  }
  if (actionMenuPreview === 'noHeader') {
    return menu({
      ...props,
      action_menu__label: operations.action_menu__label,
      action_menu__show_label: false,
      action_menu__items: operations.action_menu__items.map((item) => ({
        ...item,
        description: null,
        highlight: false,
      })),
    });
  }
  if (actionMenuPreview === 'longList') {
    return menu({
      ...props,
      action_menu__label: 'Download',
      action_menu__heading: 'Annual reports',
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
    action_menu__icon: 'share',
    action_menu__heading: 'Spring concert',
    action_menu__header_content: shareField(),
    action_menu__items: [
      {
        text: 'Email',
        icon: 'mail',
        url: 'mailto:?subject=Spring%20concert',
      },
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
    options: schema.props.properties[key].enum.filter((option) =>
      Object.hasOwn(labels, option),
    ),
    control: { type: 'select', labels },
    table: { category: 'Appearance' },
  };
}

export default {
  title: 'Components/Action Menu',
  tags: ['autodocs', 'experimental'],
  loaders: [
    () =>
      loadStorybookIcons([
        ...operationIcons,
        'share',
        'check',
        'open-in-full',
        'chevron-down',
        'download',
        'mail',
      ]),
  ],
  parameters: { docs, percy: { additionalSnapshots: actionMenuExamples } },
  render: renderTwig(withStorybookContainer(render), {
    context: storybookContainerContext,
  }),
  args: {
    ...width.args,
    actionMenuPreview: 'share',
    action_menu__placement: null,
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
    action_menu__placement: {
      ...choice('action_menu__placement', 'Action Menu Placement', {
        null: 'Preview Default',
        below: 'Below',
        beside: 'Beside',
      }),
      description:
        'Operations opens beside the button. Other previews open below it.',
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
export const ActionMenu = {
  afterEach({ canvasElement }) {
    const copy = canvasElement.querySelector('[data-share-copy]');
    if (!copy) return;
    const field = canvasElement.querySelector('input[readonly]');
    const result = canvasElement.querySelector('[role="status"]');
    let timer;
    copy.onclick = async () => {
      // Safari does not focus buttons on a pointer click.
      copy.focus({ preventScroll: true });
      clearTimeout(timer);
      result.textContent = '';
      try {
        await navigator.clipboard.writeText(field.value);
        result.textContent = 'Copied';
      } catch {
        result.textContent = 'Copy failed. Select and copy the link.';
      }
      timer = setTimeout(() => {
        result.textContent = '';
      }, 2500);
    };
  },
};
