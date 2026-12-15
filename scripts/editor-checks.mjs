/**
 * @file Shared browser assertions for Storybook editor controls.
 */

import assert from 'node:assert/strict';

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
