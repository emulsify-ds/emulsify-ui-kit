/** @file Pairs a scheduled pool closure with a personal reservation confirmation. */

import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import '../../../components/announcement/announcement.js';
import '../../../components/cta/cta.js';
import '../../../components/status/status.js';
import { renderPattern } from './renderPattern.component.js';
import template from './notifications.twig';

export default {
  title: 'Guides/Patterns/Examples/Notifications',
  tags: ['!dev'],
  loaders: [() => loadStorybookIcons(['triangle-exclamation', 'circle-check'])],
  render: renderPattern(template),
};

export const Notifications = {};
