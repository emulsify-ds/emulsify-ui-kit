/** @file Leads readers from an empty reservations table to the event listing. */

import '../../../components/table/table.js';
import { markMissingGuideLinks } from '../GuideLinks.component.js';
import { renderPattern } from './renderPattern.component.js';
import template from './empty-states.twig';

export default {
  title: 'Guides/Patterns/Examples/Empty States',
  tags: ['!dev'],
  render: renderPattern(template),
};

export const EmptyStates = {
  afterEach: ({ canvasElement }) => markMissingGuideLinks(canvasElement),
};
