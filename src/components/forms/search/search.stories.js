/**
 * @file Presents the Search form and its optional disclosure.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import { busyControl, syncBusy } from '../../../util/storybookBusy.js';
import schema from './search.component.yml';
import docs from './search.docs.js';
import template from './search.twig';
import '../../cta/cta.js';
import './search.js';

const widthControls = createContainerWidthControls({ componentName: 'Search' });
const { search__show_label, search__show_toggle, ...fixture } = argsFromSchema(
  schema.props,
);

export default {
  title: 'Components/Forms/Search',
  tags: ['autodocs'],
  loaders: [() => loadStorybookIcons(['search'])],
  parameters: {
    docs,
    percy: {
      name: 'Components/Search: Search',
      additionalSnapshots: [
        {
          name: 'Components/Search: Disclosure',
          args: { search__show_toggle: true, search__show_label: false },
        },
      ],
    },
  },
  args: {
    ...widthControls.args,
    search__show_label,
    search__show_toggle,
    busy: false,
  },
  argTypes: {
    ...widthControls.argTypes,
    search__show_label: {
      name: 'Show Label',
      control: 'boolean',
      table: { category: 'Appearance' },
    },
    search__show_toggle: {
      name: 'Show Toggle',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
    busy: busyControl,
  },
  render: renderTwig(
    withStorybookContainer(
      ({ search__show_label: showLabel, search__show_toggle: showToggle }) =>
        template({
          ...fixture,
          search__id: showToggle
            ? 'search-disclosure-story'
            : fixture.search__id,
          search__show_label: showLabel,
          search__show_toggle: showToggle,
        }),
    ),
    { context: storybookContainerContext },
  ),
};

export const Search = { afterEach: syncBusy };
