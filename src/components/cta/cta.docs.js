/**
 * @file Documents CTA in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

A CTA presents a named action or destination with an optional decorative icon.

Use a plain link for a text reference that leads to a destination from within a sentence.

### When to use

- Highlight a standalone link to a destination, such as an application page.
- Use a button to perform an action on the current page, such as submitting a form.
- Use a disclosure button when readers can open or close one existing region.

### When not to use

- Use a plain link for a destination mentioned within a sentence.
- Use Link Group when readers need a list of related destinations.
- Use Accordion when several headings each open their own panel.

## Anatomy & composition

Use \`cta__text\` for the label or fill the \`cta__content\` slot with custom label markup. Pass an icon name in \`cta__icon\` and set \`cta__icon_position\` to \`left\` or \`right\`.

Use phrasing markup with its own formatting in the label slot.

## Variants

Set \`cta__modifiers\` to \`['primary']\` for the main filled action, \`['secondary']\` for an outlined supporting action, \`['link']\` for an underlined action, or \`['clean']\` for an unfilled action with an underline on hover and keyboard focus. Use the element that matches the behavior. An anchor goes to a URL, a button performs an action, and a span provides a non-interactive label.

Set \`cta__tone: 'danger'\` for a destructive action. Primary uses the error fill. Secondary uses error ink on the label and edge. Link and Clean use error ink on the text. The ink adjusts to the background so the words remain readable. Keep the consequence in the label and ask for confirmation on the page.

Set \`cta__size: 'small'\` for caption text and a 16px icon. Small primary and secondary actions also use 12px of inline padding and a minimum height of 32px with a mouse or 44px with a coarse pointer. Each option defaults to \`default\`. The \`--cta-*\` hooks still apply.

Keep two equally important actions side by side. For a frequent action such as Edit, place a separate CTA beside an action card or link the record title to the edit form. Use [Action Menu](./?path=/docs/components-action-menu--docs) to group several operations on one record, or Select to choose a form value.

For a destination in Air or Classic, the **Link** underline sweeps out and back. The **Clean** underline grows on hover or keyboard focus and recedes when you leave. With reduced motion it switches immediately. Primary and secondary actions keep their button styling. Try **Base → Typography → Link Underlines** to compare the two effects.

Set \`cta__element: 'button'\` and pass the controlled region’s ID in \`cta__controls\` for a disclosure. By default, render the region visible in the same document. The button appears when the behavior attaches and the region starts collapsed. Set \`cta__expanded: true\` to start open. Accordion passes \`cta__attributes: { hidden: false }\` to render the toggle from first paint with \`aria-expanded\` based on \`cta__expanded\`. When opting into this markup, render the controlled region in the matching state and provide a readable fallback without JavaScript.

Choose **Disabled** under **CTA Style** to preview an unavailable primary action. A button gets the native \`disabled\` attribute. A link keeps its label and \`role="link"\`, sets \`aria-disabled="true"\` and omits the destination. To try **Busy** or **Open in New Tab**, switch back to an enabled style.

**CTA Icon** lists the installed SVGs from the Icon table. Choose **Button** under **CTA Element** to try **Busy**. The preview hides the icon picker while loading and keeps **Icon Position** available even when the selection was **None**. Turn off **Busy** to restore the icon, then press Enter or Space on the button to simulate a short request.

Set \`cta__busy: true\` for work already in progress when the server renders the button. Pass a translated \`cta__busy_label\` (default “Loading”). Links and spans ignore both props.

A busy button keeps its name, focus and size. The progress indicator replaces the icon or follows the label. Structure always shows a static indicator. Air and Classic rotate it once a second unless reduced motion is on. A server-rendered busy button starts disabled until its behavior can block repeat activation.

## Accessibility

Give each CTA a descriptive label. A button uses \`type="button"\` by default. Pass \`cta__button_type\` as \`submit\` or \`reset\` when you intend to submit or reset a form. When \`cta__open_in_new_tab\` opens a link in a new tab, the accessible name includes “(opens in a new tab)” and the link protects the opener. Focus indicators and target sizes apply in both colorway variations.

Use a native anchor with an actual destination for navigation. Enter follows a link, and Enter and Space activate a button. HTML navigation and form submission work without JavaScript. If a button depends on a behavior, provide an equivalent path for the essential action. A presentational \`span\` stays outside the tab order.

Disclosure buttons use \`aria-controls\` and \`aria-expanded\`. With \`cta__close_on_escape: true\`, Escape on the open disclosure’s button or inside its region closes it and returns focus to the button. Use \`cta__collapse: 'until-found'\` to let supporting browsers reveal collapsed content through Find in page or a text fragment. CTA synchronizes the button when the browser reveals the region. In the default markup, the region stays visible and the button stays hidden without JavaScript.

### Testing checklist

- Use the keyboard to tab through buttons and links, activate them with the applicable keys, and check the destination or form outcome.
- With a screen reader, confirm the control role, its visible label in the accessible name, and the new-tab announcement when enabled.
- Start work twice and listen for a single status announcement. Try click, Enter and Space, then clear Busy and activate again.
- At 400% zoom, confirm labels wrap and the full action stays visible and operable.
- Check label and focus contrast for each CTA variant in light and dark variations.
- Measure the interactive target at a minimum of 24 × 24 CSS pixels.

## Content guidelines

Use a short label that names the action or destination, such as “View event details”. Use a primary CTA for the main next step and secondary CTAs for supporting actions. Use regular anchors in body copy.

## Integration

For Forms submit buttons, add \`button--danger\` or \`button--small\` to the button’s classes. For example, set \`#attributes['class']\` to \`['button--danger', 'button--small']\` on a Drupal submit element. Explicit tone and size props take precedence.

Pass slot variables by name when including this component (\`cta__content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

The \`emulsifyCta\` behavior uses the \`emulsify-cta-toggle\` once key and the \`.js-cta\` hook on disclosure buttons. On initialization and whenever the state changes, the button dispatches a bubbling \`emulsify:toggle\` event with \`detail: { expanded, region }\`. To request a change, dispatch \`emulsify:set-expanded\` on the button with \`detail: { expanded }\`, where \`expanded\` is a boolean. Use the notification to coordinate other behaviors that may attach before CTA. On unload CTA restores the server markup.

On a CTA button, dispatch \`emulsify:set-busy\` with a boolean \`detail.busy\`. The \`emulsify-cta-busy\` attachment sets \`aria-disabled="true"\` and \`data-cta-busy\`, blocks click, Enter and Space, and announces the label once in a separate polite status region. It emits a bubbling \`emulsify:busy\` event with \`detail: { busy }\` when the state changes. Send \`false\` on success, cancellation or failure to clear the status and restore the previous state.

### Drupal

Use the Link formatter and pass the URL from the field's render array as a string. Rendering \`content\` once bubbles the fields' cache metadata into the response. Keep interactive elements outside the label slot.

\`\`\`twig
{% set link_url = content.field_action.0['#url']|default(null) %}
{% set rendered = content|render %}
{% if link_url %}
  {{ include('emulsify-ui-kit:cta', {
    cta__attributes: attributes.toArray(),
    cta__text: 'View event details'|t,
    cta__url: link_url.toString(),
    cta__modifiers: ['primary'],
    cta__open_in_new_tab: true,
    cta__new_tab_label: '(opens in a new tab)'|t,
  }, with_context: false) }}
{% endif %}
\`\`\`

For an editor-authored action, pass the field's title as \`cta__text\` and merge any desired link field attributes into the plain map before including CTA.

Drupal attaches \`cta.js\` through the CTA component library when a template includes CTA by ID.

For a Drupal Form API AJAX button, give the submit element the class \`js-search-request\` and render it with \`cta__element: 'button'\`, \`cta__button_type: 'submit'\`, \`cta__attributes: attributes.toArray()\`, \`cta__text: element['#value'] ~ ''\` and \`cta__busy_label: 'Loading'|t\`. Keep the trigger outside the replaced results wrapper.

For a form **without file uploads**, use \`'event' => 'click'\`, \`'progress' => ['type' => 'none']\` and \`'disable-refocus' => TRUE\` in the button's \`#ajax\` settings. Depend on \`core/drupal.ajax\` and \`core/once\`. This behavior replaces the instance's native disabling and throbber so keyboard focus can stay on the button. Upload forms need Drupal's original upload preparation.

\`\`\`js
Drupal.behaviors.searchBusy = {
  attach(context) {
    for (const request of Drupal.ajax.instances) {
      const button = request?.element;
      if (!button?.matches('button.js-search-request') ||
          !context.contains(button) ||
          !once('search-busy', [button]).length) continue;

      const setBusy = (busy) => button.dispatchEvent(
        new CustomEvent('emulsify:set-busy', { detail: { busy } }),
      );
      request.beforeSend = (xhr) => {
        setBusy(true);
        xhr.fail(() => setBusy(false));
      };
      const success = request.success.bind(request);
      request.success = (...args) =>
        success(...args).finally(() => setBusy(false));
    }
  },
};
\`\`\`

### WordPress

Pass the link field's URL string and text. Translate a fixed action or new-tab notice in the theme.

Load the behavior shim before the built \`dist/js/cta/cta.js\` script. [WordPress asset loading](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:cta', {
  cta__text: __('View event details', 'textdomain'),
  cta__url: post.link,
  cta__open_in_new_tab: true,
  cta__new_tab_label: __('(opens in a new tab)', 'textdomain'),
}, with_context: false) }}
\`\`\`

In the block script, wrap the request in the same events. Here \`save\` returns the project's promise. Catch failures in the block's error UI and announce the outcome separately.

\`\`\`js
async function saveChanges(button, save) {
  const setBusy = (busy) => button.dispatchEvent(
    new CustomEvent('emulsify:set-busy', { detail: { busy } }),
  );
  setBusy(true);
  try {
    await save();
  } finally {
    setBusy(false);
  }
}
\`\`\`

## Theming

CTA inherits colors from its surrounding \`data-component-colorway\`. To customize a particular instance, scope \`--cta-color\`, \`--cta-background-color\`, \`--cta-color-hover\`, and \`--cta-background-color-hover\` on that instance or on its wrapper. Use \`--cta-gap\` to space an icon and its label. Use \`--cta-padding\`, \`--cta-border-color\`, and \`--cta-border-radius\` for the primary and secondary styles. Check text, border, and focus contrast after changing these properties.

Structure keeps alignment, the minimum target size, the visible keyboard focus ring, and disclosure visibility. The icon gap defaults to \`0.5em\` in Structure only. Air and Classic use the 8px spacing token.

${componentStyling('cta')}

## Changes from 1.x

CTA replaces Button and styled Link. Move the old content and destination into \`cta__text\` and \`cta__url\`, and move the visual style into \`cta__modifiers\`. Pass standard form button types through \`cta__button_type\`. Plain anchors use the global Base link styles.
`,
  },
};
