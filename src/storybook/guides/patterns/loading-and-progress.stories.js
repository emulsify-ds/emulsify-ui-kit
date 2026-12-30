/**
 * @file Simulates report progress after the reader resumes a paused job.
 */

import { renderPattern } from './renderPattern.component.js';
import '../../../components/cta/cta.js';
import template from './loading-and-progress.twig';

export default {
  title: 'Guides/Patterns/Examples/Loading and Progress',
  tags: ['!dev'],
  render: renderPattern(template),
};

export const LoadingAndProgress = {
  afterEach({ canvasElement }) {
    const button = canvasElement.querySelector('button');
    const bar = canvasElement.querySelector('#attendance-progress');
    const report = canvasElement.querySelector('#attendance-results');
    const status = canvasElement.querySelector('[data-status-live]');
    const workshops = [20, 12, 15, 22, 18];
    let completed = 2;

    const setBusy = (busy) => {
      report.setAttribute('aria-busy', String(busy));
      button.dispatchEvent(
        new CustomEvent('emulsify:set-busy', { detail: { busy } }),
      );
    };

    const update = () => {
      const percent = (completed / workshops.length) * 100;
      bar
        .querySelector('[role="progressbar"]')
        .setAttribute('aria-valuenow', String(percent));
      bar
        .querySelector('.loading__fill')
        .style.setProperty('--loading-value', percent + '%');
      bar.querySelector('.loading__percentage').textContent = percent + '%';
      bar.querySelector('.loading__message').textContent =
        `Processed ${completed} of ${workshops.length} workshops.`;
    };

    button.onclick = () => {
      if (completed === workshops.length) completed = 0;
      setBusy(true);
      status.textContent = '';
      report.textContent = '';
      update();
      const timer = setInterval(() => {
        if (!button.isConnected) {
          clearInterval(timer);
          return;
        }
        completed += 1;
        update();
        if (completed === workshops.length) {
          clearInterval(timer);
          const total = workshops.reduce((sum, count) => sum + count, 0);
          report.textContent = `${total} registrations across ${completed} workshops.`;
          setBusy(false);
          button.querySelector('.cta__label').textContent = 'Build again';
          status.textContent = 'Report ready.';
        }
      }, 1000);
    };
  },
};
