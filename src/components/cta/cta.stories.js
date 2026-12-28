/**
 * @file Previews CTA as a link or native form button.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import { busyControl, syncBusy } from '../../util/storybookBusy.js';
import './cta.js';
import schema from './cta.component.yml';
import docs from './cta.docs.js';
import ctaTwig from './cta.twig';

const {
  cta__text,
  cta__tone,
  cta__size,
  cta__element,
  cta__button_type,
  cta__icon_position,
  cta__open_in_new_tab,
  cta__modifiers: defaultModifiers,
  ...fixture
} = argsFromSchema(schema.props);
const defaultText = cta__text;
const appearance = { category: 'Appearance' };
const behavior = { category: 'Behavior' };
const styleLabels = {
  primary: 'Primary',
  secondary: 'Secondary',
  link: 'Link',
  clean: 'Clean',
};
const iconLabels = {
  none: 'None',
  'arrow-right': 'Arrow Right',
  'arrow-left': 'Arrow Left',
};
const buttonTypeLabels = { button: 'Button', submit: 'Submit', reset: 'Reset' };

export default {
  title: 'Components/CTA',
  tags: ['autodocs'],
  loaders: [() => loadStorybookIcons(['arrow-left', 'arrow-right'])],
  parameters: {
    docs,
    percy: {
      name: 'Components/CTA: Primary',
      additionalSnapshots: [
        {
          name: 'Components/CTA: Secondary',
          args: {
            ctaStyle: 'secondary',
            ctaIcon: 'arrow-left',
            cta__icon_position: 'left',
            cta__text: 'Back to overview',
          },
        },
        {
          name: 'Components/CTA: Link',
          args: {
            ctaStyle: 'link',
            ctaIcon: 'arrow-right',
            cta__text: 'Explore the library',
          },
        },
        {
          name: 'Components/CTA: Clean',
          args: {
            ctaStyle: 'clean',
            cta__text: 'Read more about the library',
          },
        },
        {
          name: 'Components/CTA: Button',
          args: {
            cta__element: 'button',
            cta__text: 'Preview selection',
          },
        },
        {
          name: 'Components/CTA: Small Danger Button',
          args: {
            cta__element: 'button',
            cta__tone: 'danger',
            cta__size: 'small',
            cta__text: 'Delete draft',
          },
        },
        {
          name: 'Components/CTA: New Tab',
          args: {
            ctaStyle: 'link',
            cta__open_in_new_tab: true,
          },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        ctaStyle,
        ctaIcon,
        cta__element,
        cta__tone,
        cta__size,
        cta__open_in_new_tab,
        cta__text,
        cta__button_type,
        cta__icon_position,
      }) => {
        const opensNewTab = cta__element === 'a' && cta__open_in_new_tab;
        const action = ctaTwig({
          ...fixture,
          cta__text:
            opensNewTab && cta__text === defaultText
              ? 'Visit example.com'
              : cta__text,
          cta__element,
          cta__tone,
          cta__size,
          cta__button_type,
          cta__icon_position,
          cta__open_in_new_tab: opensNewTab,
          cta__url: opensNewTab ? 'https://example.com/' : fixture.cta__url,
          cta__modifiers: [ctaStyle],
          cta__icon: ctaIcon === 'none' ? null : ctaIcon,
        });
        return cta__element === 'button' ? `<form>${action}</form>` : action;
      },
    ),
    { context: storybookContainerContext },
  ),
  args: {
    ctaStyle: defaultModifiers[0],
    cta__tone,
    cta__size,
    ctaIcon: 'none',
    cta__icon_position,
    cta__text,
    cta__element,
    cta__open_in_new_tab,
    cta__button_type,
    busy: false,
  },
  argTypes: {
    ctaStyle: {
      name: 'CTA Style',
      control: { type: 'select', labels: styleLabels },
      options: Object.keys(styleLabels),
      table: appearance,
    },
    cta__tone: {
      name: 'Tone',
      control: {
        type: 'select',
        labels: { default: 'Default', danger: 'Danger' },
      },
      options: ['default', 'danger'],
      table: appearance,
    },
    cta__size: {
      name: 'Size',
      control: {
        type: 'select',
        labels: { default: 'Default', small: 'Small' },
      },
      options: ['default', 'small'],
      table: appearance,
    },
    ctaIcon: {
      name: 'CTA Icon',
      control: { type: 'select', labels: iconLabels },
      options: Object.keys(iconLabels),
      table: appearance,
    },
    cta__icon_position: {
      name: 'Icon Position',
      control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
      options: ['left', 'right'],
      if: { arg: 'ctaIcon', neq: 'none' },
      table: appearance,
    },
    cta__text: {
      name: 'Text',
      control: 'text',
      table: { category: 'Content' },
    },
    cta__element: {
      name: 'CTA Element',
      control: { type: 'select', labels: { a: 'Link', button: 'Button' } },
      options: ['a', 'button'],
      table: behavior,
    },
    cta__open_in_new_tab: {
      name: 'Open in New Tab',
      control: 'boolean',
      if: { arg: 'cta__element', eq: 'a' },
      table: behavior,
    },
    busy: {
      ...busyControl,
      if: { arg: 'cta__element', eq: 'button' },
    },
    cta__button_type: {
      name: 'Button Type',
      control: { type: 'select', labels: buttonTypeLabels },
      options: Object.keys(buttonTypeLabels),
      if: { arg: 'cta__element', eq: 'button' },
      table: behavior,
    },
  },
};

export const CTA = { afterEach: syncBusy };
