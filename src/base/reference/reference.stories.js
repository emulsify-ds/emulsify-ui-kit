/**
 * @file Presents the searchable reference for built colorway, foundation, and skin tokens.
 */

import { renderTwig } from '@emulsify/core/storybook';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import tokens from '../tokens/tokens.json' with { type: 'json' };
import template from './reference.twig';

const rows = tokens.reference.map((token) => {
  const { name, tier, description, value, components } = token;
  const fallbacks = Array.isArray(value) ? value : null;
  const skinValues =
    tier === 'skin' || tier === 'type style'
      ? [
          ...Object.entries(value).map(([skin, value]) => ({
            label: tokens.skins[skin].label,
            value,
          })),
          { label: 'Neutral fallback', value: token.neutral },
        ]
      : null;
  const values =
    value && typeof value === 'object' && !fallbacks && !skinValues
      ? Object.entries(value).map(([colorway, variations]) => ({
          label: tokens.colorways[colorway].label,
          ...variations,
        }))
      : null;
  return {
    ...token,
    skinValues,
    values,
    fallbacks,
    usage: token.usage ?? (name.startsWith('--') ? `var(${name})` : name),
    keywords: [name, tier, description, ...components].join(' ').toLowerCase(),
  };
});

export default {
  title: 'Base/Token Reference',
  parameters: { controls: { disable: true } },
  render: renderTwig(
    withStorybookContainer(() => template({ rows }), {
      componentWidth: 'full',
      spacing: 'none',
    }),
    { context: storybookContainerContext },
  ),
};

export const TokenReference = {
  play: ({ canvasElement }) => {
    const filter = canvasElement.querySelector('#token-reference-filter');
    const status = canvasElement.querySelector('#token-reference-status');
    const cards = [...canvasElement.querySelectorAll('[data-token-keywords]')];

    function update() {
      const terms = filter.value.trim().toLowerCase().split(/\s+/u);
      let visible = 0;
      for (const card of cards) {
        const matches = terms.every((term) =>
          card.dataset.tokenKeywords.includes(term),
        );
        card.hidden = !matches;
        if (matches) visible += 1;
      }
      status.textContent = `${visible} of ${cards.length} tokens`;
    }

    filter.oninput = update;
    update();
  },
};
