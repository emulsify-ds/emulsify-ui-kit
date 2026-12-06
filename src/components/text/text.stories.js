/**
 * @file Previews formatted text, inline markup, and a composed text element.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './text.component.yml';
import docs from './text.docs.js';
import textTwig from './text.twig';
import elementTwig from './_text.twig';

const themeControls = createContainerThemeControls({ componentName: 'Text' });
const widthControls = createContainerWidthControls({
  componentName: 'Text',
  defaultWidth: schema.props.properties.text__width.default,
});
const { text__alignment, ...fixture } = argsFromSchema(schema.props);
const renderElement = withStorybookContainer(elementTwig);
const alignmentLabels = { left: 'Left', center: 'Center', right: 'Right' };
const exampleLabels = {
  formatted: 'Formatted Text',
  inline: 'Inline Elements',
  single: 'Single Element',
};
const inlineElements =
  '<p><strong>Important information</strong> belongs early in a sentence.</p>' +
  '<p>Use <em>emphasis</em> to change the meaning of a phrase.</p>' +
  '<p>The abbreviation <abbr title="HyperText Markup Language">HTML</abbr> names the markup language.</p>' +
  '<p>Press <kbd>Enter</kbd> to run <code>npm test</code>.</p>' +
  '<p>Water is H<sub>2</sub>O and a square is a<sup>2</sup>.</p>' +
  '<p><q>Measure twice before cutting</q> is a short quotation.</p>';
const singleElement = 'A short paragraph inside a composed component.';

export default {
  title: 'Components/Text',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Text: Inline Elements',
          args: { textExample: 'inline' },
        },
        {
          name: 'Components/Text: Single Element',
          args: { textExample: 'single' },
        },
      ],
    },
  },
  render: renderTwig(
    ({ width, theme, themeVariation, text__alignment, textExample }) => {
      if (textExample === 'single') {
        return renderElement({
          width,
          theme,
          themeVariation,
          alignment: text__alignment,
          text__content: singleElement,
        });
      }

      return textTwig({
        ...fixture,
        text__alignment,
        text__width: width,
        text__theme: theme,
        text__theme__variation: themeVariation,
        text__bg_color: true,
        text__content:
          textExample === 'inline' ? inlineElements : fixture.text__content,
      });
    },
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    text__alignment,
    textExample: 'formatted',
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    text__alignment: {
      name: 'Text Alignment',
      description: 'Positions the text column within the section.',
      control: { type: 'select', labels: alignmentLabels },
      options: Object.keys(alignmentLabels),
      table: { category: 'Appearance' },
    },
    textExample: {
      name: 'Text Example',
      control: { type: 'select', labels: exampleLabels },
      options: Object.keys(exampleLabels),
      table: { category: 'Content' },
    },
  },
};

export const Text = {};
