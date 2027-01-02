/** @file Hydrate a CTA without Drupal and check the real behavior through unmount. */

import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { act, createElement } from 'react';
import { renderToString } from 'react-dom/server';

export async function checkBusy(CTA, window) {
  const render = (text) => createElement(CTA, { element: 'button', text });
  const container = window.document.querySelector('main');
  const label = '<em>Save</em>';
  container.innerHTML = renderToString(render(label));
  assert.equal(container.textContent, label);
  container.innerHTML = renderToString(createElement(CTA, { children: label }));
  assert.equal(container.textContent, label);
  container.innerHTML = renderToString(
    createElement(CTA, {
      children: { __html: label },
      url: 'javascript:alert(1)',
    }),
  );
  assert.equal(container.querySelector('em').textContent, 'Save');
  assert.equal(container.querySelector('a').hasAttribute('href'), false);

  container.innerHTML = renderToString(
    createElement(CTA, {
      children: 0,
      text: 'Fallback',
      url: '/updates',
      openInNewTab: true,
      attributes: { rel: 'external opener' },
    }),
  );
  const link = container.querySelector('a');
  assert.equal(link.target, '_blank');
  assert.equal(link.rel, 'external noopener noreferrer');
  assert.equal(link.querySelector('.cta__label').textContent, '0');

  container.innerHTML = renderToString(render('Save'));
  const button = container.querySelector('button');
  assert.equal(window.Drupal, undefined);
  // Install the DOM only after rendering. Events and signals must belong to
  // the same realm as the button for jsdom's native listener checks.
  Object.assign(globalThis, {
    window,
    document: window.document,
    Element: window.Element,
    AbortController: window.AbortController,
    CustomEvent: window.CustomEvent,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { hydrateRoot } = await import('react-dom/client');
  const errors = [];
  let root;
  await act(async () => {
    root = hydrateRoot(container, render('Save'), {
      onRecoverableError: (error) => errors.push(error.message),
    });
  });
  assert.equal(container.querySelector('button'), button);
  assert.deepEqual(errors, []);

  // The hook imports the shim and behavior asynchronously.
  for (let i = 0; i < 200 && !window.Drupal?.behaviors.emulsifyCta; i += 1)
    await delay(10);
  button.focus();
  const request = (busy) =>
    button.dispatchEvent(
      new window.CustomEvent('emulsify:set-busy', { detail: { busy } }),
    );
  request(true);
  assert.equal(button.getAttribute('aria-disabled'), 'true');
  assert.equal(button.disabled, false);
  assert.equal(window.document.activeElement, button);
  const status = container.querySelector('[role="status"]');
  assert.ok(status);
  await act(async () => root.render(render('Save changes')));
  assert.equal(button.textContent, 'Save changes');
  assert.equal(button.dataset.ctaBusy, 'true');
  assert.equal(container.querySelector('[role="status"]'), status);
  assert.equal(
    button.dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'Enter', cancelable: true }),
    ),
    false,
  );
  request(false);
  assert.equal(button.hasAttribute('aria-disabled'), false);
  assert.equal(status.isConnected, false);

  request(true);
  await act(async () => root.unmount());
  assert.equal(container.childNodes.length, 0);
  assert.equal(button.hasAttribute('data-cta-busy'), false);
  assert.equal(button.hasAttribute('data-once'), false);

  // Start busy on the server, then switch the prop in both directions.
  const controlled = (busy) =>
    createElement(CTA, { element: 'button', text: 'Post', busy });
  container.innerHTML = renderToString(controlled(true));
  const post = container.querySelector('button');
  assert.equal(post.disabled, true);
  await act(async () => {
    root = hydrateRoot(container, controlled(true), {
      onRecoverableError: (error) => errors.push(error.message),
    });
  });
  for (const [step, busy] of [true, false, true].entries()) {
    if (step > 0) await act(async () => root.render(controlled(busy)));
    for (
      let i = 0;
      i < 200 && (post.disabled || post.hasAttribute('data-cta-busy') !== busy);
      i += 1
    )
      await delay(10);
    assert.equal(post.disabled, false);
    assert.equal(post.hasAttribute('aria-disabled'), busy);
    assert.equal(
      container.querySelectorAll('[role="status"]').length,
      Number(busy),
    );
    assert.equal(
      post.dispatchEvent(
        new window.KeyboardEvent('keydown', { key: 'Enter', cancelable: true }),
      ),
      !busy,
    );
  }
  assert.deepEqual(errors, []);
  await act(async () => root.unmount());
  assert.equal(container.childNodes.length, 0);
  console.log(
    'CTA hydrated, stayed busy across a render and cleaned up on unmount.',
  );
}
