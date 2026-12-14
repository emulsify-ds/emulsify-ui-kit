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
  tables: 'Tables and Figures',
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
const tablesAndFigures = `
  <h3>Open house program</h3>
  <p>Learn how astronauts photograph Earth and use their observations to study changes on the ground.</p>
  <figure class="wp-block-table" tabindex="0" role="region" aria-labelledby="text-program-caption">
    <table aria-labelledby="text-program-caption">
      <thead><tr><th scope="col">Session</th><th scope="col">Time</th><th scope="col">Location</th><th scope="col">Duration</th><th scope="col">Age group</th></tr></thead>
      <tbody>
        <tr><th scope="row">Earth from orbit</th><td>10 a.m.</td><td>Gallery</td><td>40 minutes</td><td>All ages</td></tr>
        <tr><th scope="row">Volcanic lakes</th><td>11 a.m.</td><td>Studio</td><td>25 minutes</td><td>8 and up</td></tr>
        <tr><th scope="row">Camera lab</th><td>1 p.m.</td><td>Workshop</td><td>45 minutes</td><td>12 and up</td></tr>
      </tbody>
    </table>
    <figcaption id="text-program-caption">Saturday sessions. All times are local.</figcaption>
  </figure>
  <h3>Featured photograph</h3>
  <figure class="caption caption-img align-right">
    <img src="./assets/images/example/gallery/coatepeque.webp" width="1600" height="1116" alt="Blue Lake Coatepeque surrounded by steep green slopes">
    <figcaption>Lake Coatepeque, El Salvador. Earth Science and Remote Sensing Unit, NASA Johnson Space Center.</figcaption>
  </figure>
  <p>Look for the rim of the volcanic caldera around the lake. Photographs from above help researchers observe landforms and compare changes in the surrounding slopes over time.</p>
`;
const formattedExamples = {
  formatted: fixture.text__content + tablesAndFigures,
  tables: tablesAndFigures,
  inline: inlineElements,
};

export default {
  title: 'Components/Text',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Text: Tables and Figures',
          args: { textExample: 'tables' },
        },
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
        text__colorway: theme,
        text__colorway__variation: themeVariation,
        text__show_background: true,
        text__content: formattedExamples[textExample],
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
