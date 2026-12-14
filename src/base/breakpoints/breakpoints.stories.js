/**
 * @file Presents Base/Breakpoints examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import figma from '../../../config/configma.json' with { type: 'json' };
import template from '../../util/_token-story.twig';
import tokens from '../tokens/tokens.json' with { type: 'json' };

export default {
  title: 'Base/Breakpoints',
  parameters: { controls: { disable: true } },
  render: renderTwig(template, { context: storybookContainerContext }),
};

const rows = Object.entries(tokens.breakpoints).map(([name, query]) => ({
  name,
  value: Object.entries(query)[0].join(': '),
  usage: `@include breakpoint('${name}') { }`,
}));

export const Breakpoints = {
  args: { heading: 'Breakpoints', sections: [{ rows }] },
  parameters: { design: { type: 'figma', url: figma.url + figma.breakpoints } },
};
