/** @file Exercise the installed Loading recipe with Drupal's own progress.js. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { launch } from 'puppeteer';

const [web, theme] = process.argv.slice(2);
const child = join(web, 'themes/custom', theme);
const browser = await launch({
  headless: process.env.EMULSIFY_TEST_HEADED !== '1',
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // Measure each fill immediately, without sampling an in-flight transition.
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  await page.addStyleTag({
    path: join(child, 'components/loading/loading.css'),
  });
  for (const file of [
    'assets/vendor/jquery/jquery.min.js',
    'misc/drupalSettingsLoader.js',
    'misc/drupal.js',
    'misc/progress.js',
  ]) {
    await page.addScriptTag({ path: join(web, 'core', file) });
  }
  await page.addScriptTag({ path: join(child, 'js/progress.js') });
  const results = await page.evaluate(() => {
    const bar = new Drupal.ProgressBar('import');
    const root = bar.element[0] || bar.element;
    document.body.append(root);
    const track = root.querySelector('[role="progressbar"]');
    const fill = track.querySelector('.loading__fill');
    return [0, 50, 100].map((value) => {
      bar.setProgress(value, `Imported ${value} records`, 'Importing contacts');
      const text = (attr) =>
        document.getElementById(track.getAttribute(attr)).textContent;
      return {
        value: track.getAttribute('aria-valuenow'),
        label: text('aria-labelledby'),
        message: text('aria-describedby'),
        percentage: root.querySelector('.loading__percentage').textContent,
        width: fill.style.width,
        visibleTrack: track.offsetHeight > 0 && fill.offsetHeight > 0,
        rendered: Math.round((100 * fill.offsetWidth) / track.offsetWidth),
      };
    });
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(
    results,
    [0, 50, 100].map((value) => ({
      value: String(value),
      label: 'Importing contacts',
      message: `Imported ${value} records`,
      percentage: `${value}%`,
      width: `${value}%`,
      visibleTrack: true,
      rendered: value,
    })),
  );
  console.log(
    'Drupal Ajax progress updated the fill, value, label, percentage and message.',
  );
} finally {
  await browser.close();
}
