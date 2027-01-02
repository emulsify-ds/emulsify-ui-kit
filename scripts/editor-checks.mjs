/**
 * @file Shared browser assertions for Storybook editor controls.
 */

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Chrome can create an empty placeholder before writing the actual file. */
export async function downloadLinks(page, downloadPath, action) {
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath,
    eventsEnabled: true,
  });
  return async (button, name) => {
    const done = Promise.withResolvers();
    const timeout = setTimeout(
      () => done.reject(new Error('No download: ' + name)),
      10000,
    );
    const progress = ({ state }) => {
      if (state !== 'inProgress') done.resolve(state);
    };
    cdp.on('Browser.downloadProgress', progress);
    try {
      const [state] = await Promise.all([
        done.promise,
        page.click(action(button)),
      ]);
      assert.equal(state, 'completed', name);
      return readFile(join(downloadPath, name));
    } finally {
      clearTimeout(timeout);
      cdp.off('Browser.downloadProgress', progress);
    }
  };
}

/** Open a kit Disclosure or native fallback before interacting with its body. */
export async function openGroup(page, selector) {
  const summary = await page.waitForSelector(selector + ' summary', {
    visible: true,
  });
  await summary.click();
  assert.ok(
    await summary.evaluate((control) => control.closest('details').open),
    'Open ' + selector,
  );
  // The body can have a layout box before ::details-content stops clipping it.
  await page.waitForFunction(
    (control) => {
      const details = control.closest('details');
      return (
        details.lastElementChild.getBoundingClientRect().bottom <=
        details.getBoundingClientRect().bottom + 1
      );
    },
    {},
    summary,
  );
}

/** Check IDs, label associations and every description on the edited page. */
export async function checkEditorFields(page) {
  const problems = await page.evaluate(() => {
    const root = document.querySelector(
      '.js-colorway-builder, .js-skin-builder',
    );
    const ids = new Set();
    const errors = [];
    for (const { id } of root.querySelectorAll('[id]')) {
      if (ids.has(id)) errors.push('Duplicate ID ' + id);
      ids.add(id);
    }
    for (const input of root.querySelectorAll('input, select, textarea')) {
      if (!input.id || !input.name || !input.labels?.length)
        errors.push('Unlabelled or unnamed field ' + input.outerHTML);
      for (const id of (input.getAttribute('aria-describedby') || '').split(
        /\s+/u,
      ))
        if (id && !ids.has(id)) errors.push('Missing description ' + id);
    }
    return errors;
  });
  assert.deepEqual(problems, []);
}

/** Verify that keyboard activation kept the same node and announced the result. */
export async function checkEditorAction(page, selector, status, message) {
  const button = await page.waitForSelector(selector, { visible: true });
  await button.focus();
  await page.keyboard.press('Enter');
  assert.ok(
    await button.evaluate((node) => document.activeElement === node),
    `Keep focus on ${selector}`,
  );
  const text = await page.$eval(
    status + '[role="status"][aria-live="polite"]',
    (node) => node.textContent,
  );
  assert.match(text, message);
  await checkEditorFields(page);
}
