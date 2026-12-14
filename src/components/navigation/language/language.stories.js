/**
 * @file Previews the list, toggle, and dropdown language navigation displays.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../../cta/cta.js';
import '../base/base.js';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import schema from './language.component.yml';
import docs from './language.docs.js';
import template from './language.twig';

const { language__display, language__items, ...fixture } = argsFromSchema(
  schema.props,
);
const storyId = 'components-navigation-language--language';

export default {
  title: 'Components/Navigation/Language',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Navigation/Language: Toggle',
          args: { language__display: 'toggle' },
        },
        {
          name: 'Components/Navigation/Language: Dropdown',
          args: { language__display: 'dropdown' },
          waitForSelector:
            '.language__toggle[aria-expanded="false"]:not([hidden])',
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        language__display: display,
        currentLanguage,
        colorway,
        colorwayVariation,
      }) => {
        const currentIndex = Math.max(
          0,
          language__items.findIndex(
            ({ langcode }) => langcode === currentLanguage,
          ),
        );
        const pairStart = Math.floor(currentIndex / 2) * 2;
        const items =
          display === 'toggle'
            ? language__items.slice(pairStart, pairStart + 2)
            : language__items;
        return template({
          ...fixture,
          language__display: display,
          language__items: items.map((item) => {
            // Navigate to the translation's preview in the Storybook manager.
            const query = new URLSearchParams({
              path: `/story/${storyId}`,
              globals: [
                colorway && `colorway:${colorway}`,
                `colorwayVariation:${colorwayVariation}`,
              ]
                .filter(Boolean)
                .join(';'),
              args: `language__display:${display};currentLanguage:${item.langcode}`,
            });
            return {
              ...item,
              current: item === language__items[currentIndex],
              url: `./?${query}`,
            };
          }),
        });
      },
    ),
    { context: storybookContainerContext },
  ),
  args: {
    language__display,
    currentLanguage: language__items.find((item) => item.current).langcode,
  },
  argTypes: {
    language__display: {
      name: 'Language Navigation Display',
      options: ['list', 'toggle', 'dropdown'],
      control: {
        type: 'select',
        labels: { list: 'List', toggle: 'Toggle', dropdown: 'Dropdown' },
      },
      table: { category: 'Appearance' },
    },
    currentLanguage: {
      name: 'Current Language',
      options: language__items.map(({ langcode }) => langcode),
      control: {
        type: 'select',
        labels: Object.fromEntries(
          language__items.map(({ langcode, title }) => [langcode, title]),
        ),
      },
      table: { category: 'Content' },
    },
  },
};

export const Language = {};
