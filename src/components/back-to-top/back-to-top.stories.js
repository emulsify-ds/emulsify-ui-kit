/**
 * @file Previews the Back to Top link at the end of a scrollable article.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './back-to-top.component.yml';
import docs from './back-to-top.docs.js';
import template from './back-to-top.twig';
import './back-to-top.js';

const width = createContainerWidthControls({ componentName: schema.name });
const theme = createContainerThemeControls({ componentName: schema.name });
const { back_to_top__label } = argsFromSchema(schema.props);

const renderArticle = withStorybookContainer(
  (args) => `
    <header id="top" tabindex="-1">
      <a class="sb-back-to-top__skip" href="#main-content">Skip to article</a>
    </header>
    <main id="main-content" tabindex="-1">
      <article class="sb-back-to-top__article">
        <h1>Walking the river trail</h1>
        <p>The river trail follows the water from the old ferry landing to the
          footbridge. It is open year-round from sunrise until sunset. This
          guide describes the route, rest stops, and places to turn back.</p>
        <h2>Start at the ferry landing</h2>
        <p>Follow the path beside the map board. The first stretch is paved and
          level, with views over the reeds and sandbars. A bench beside the
          landing is a good place to wait for the rest of a group.</p>
        <p>Bring water and check the weather before starting. The river can
          rise after heavy rain, and the lowest part of the path may close.
          The sign at the entrance lists any closures.</p>
        <h2>Take the lower path</h2>
        <p>Keep to the right where the path splits near the willows. The lower
          path follows the bank and connects to the picnic shelter. Its gravel
          surface can be loose after a storm.</p>
        <p>The upper path has a short rise and rejoins the river just past the
          shelter. Take that route when the lower path is closed or when you
          want a view across the valley.</p>
        <h2>Stop at the picnic shelter</h2>
        <p>The shelter has tables and space to rest in the shade. Use the wide
          path between the tables and the river to reach the drinking
          fountain. The fountain is turned off during winter.</p>
        <p>Several short paths lead to viewing areas. Follow the marked paths
          and leave the reeds undisturbed. Herons and kingfishers feed along
          this stretch of the bank.</p>
        <h2>Cross the footbridge</h2>
        <p>The bridge marks the far end of the trail. From the middle, look
          upstream to see where the smaller creek joins the river. The path
          on the other bank ends at the road.</p>
        <p>Turn around at the bridge for the shortest way back to the landing.
          Allow extra time in the afternoon, when the approach to the bridge
          often has more walkers.</p>
        <h2>Plan your return</h2>
        <p>Return along the signed path and give other visitors room to pass.
          If the lower path has closed while you were out, take the upper
          path from the shelter to the landing.</p>
        <p>Take any rubbish with you. For a shorter walk on another visit,
          turn around at the shelter and use the landing as your meeting
          point.</p>
      </article>
      ${template({ back_to_top__label: args.back_to_top__label })}
    </main>
  `,
  { innerClass: 'sb-back-to-top', spacing: 'none' },
);

export default {
  title: 'Components/Back to Top',
  tags: ['autodocs', 'experimental'],
  parameters: { docs, hasPageMain: true, layout: 'fullscreen' },
  render: renderTwig(renderArticle),
  args: {
    ...width.args,
    ...theme.args,
    back_to_top__label,
  },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    back_to_top__label: {
      name: 'Back to Top Label',
      control: 'text',
      table: { category: 'Content' },
    },
  },
};

export const BackToTop = { name: 'Back to Top' };
