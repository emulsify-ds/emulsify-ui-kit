/** @file A comment form for the public preview. The site supplies its own. */
import cta from '../../../components/cta/cta.twig';
import input from '../../../components/forms/form-input/form-input.twig';
import forms from '../../../components/forms/forms.twig';
import '../../../components/forms/form-input/form-input.js';

export function commentForm() {
  const field = input({
    form_input__type: 'textarea',
    form_input__id: 'comment-body',
    form_input__name: 'comment',
    form_input__label: 'Your comment',
    form_input__rows: 4,
    form_input__help: 'Posting is disabled in this preview.',
  });
  const submit = cta({
    cta__element: 'button',
    cta__button_type: 'submit',
    cta__text: 'Post comment',
    cta__attributes: { disabled: true },
  });
  return forms({ forms__fields_content: field + submit });
}
