/**
 * @file Demonstrates a returned form with one correctable error.
 */

import { renderPattern } from './renderPattern.component.js';
import '../../../components/forms/error-summary/error-summary.js';
import { loadFormInputIcons } from '../../../util/storybookFormInputIcons.js';
import template from './forms.twig';

export default {
  title: 'Guides/Patterns/Examples/Forms',
  tags: ['!dev'],
  render: renderPattern(template),
};

export const Forms = {
  loaders: [loadFormInputIcons],
  afterEach({ canvasElement }) {
    const form = canvasElement.querySelector('form');
    const email = form.querySelector('#contact-email');
    const summary = form.querySelector('#contact-errors');
    const error = form.querySelector('#contact-email--error');
    const result = form.querySelector('[data-status-live]');
    const descriptions = email.getAttribute('aria-describedby');

    form.oninput = () => {
      result.textContent = '';
    };
    form.onsubmit = (event) => {
      event.preventDefault();
      const { valid } = email.validity;
      summary.style.display = valid ? 'none' : '';
      error.style.display = valid ? 'none' : '';
      email
        .closest('.js-form-item')
        .classList.toggle('form-item--error', !valid);
      email.setAttribute('aria-invalid', String(!valid));
      email.setAttribute(
        'aria-describedby',
        valid ? 'contact-email--description' : descriptions,
      );
      result.textContent = valid ? 'Your details are ready to submit.' : '';
      if (!valid) summary.focus();
    };
  },
};
