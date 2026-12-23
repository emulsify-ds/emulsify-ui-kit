/** @file Check font delivery and the script ranges used in the built preview. */

// Allow roughly 10% above the largest cold Examples in each category.
const budgets = { air: 148, serif: 279, classic: 184 };

/** Count cold response bodies once per request, including preloads. */
export async function measureFonts(page, { skin, settings }, issues) {
  const { files, quote, active } = await page.evaluate(() => ({
    active: document.head.dataset.emulsifySkin,
    files: performance
      .getEntriesByType('resource')
      .filter(({ name }) =>
        /\.(?:woff2?|ttf|otf)$/iu.test(new URL(name).pathname),
      )
      .map(({ name, encodedBodySize }) => ({
        path: new URL(name).pathname,
        bytes: encodedBodySize,
      })),
    quote: !!document.querySelector('#storybook-root .pull-quote'),
  }));
  const current = active ?? skin ?? 'air';
  const key =
    current === 'air' && (quote || settings === 'serif') ? 'serif' : current;
  const limit = budgets[key] ? budgets[key] * 1024 : null;
  const bytes = files.reduce((sum, file) => sum + file.bytes, 0);
  if ((limit && !files.length) || files.some((file) => !file.bytes))
    issues.add('Missing cold font request or response size');
  if (limit && bytes > limit)
    issues.add(`Font budget exceeded: ${bytes} bytes > ${limit}`);
  return { files, bytes, limit };
}

/** Runs in the preview, including text that only form controls render. */
export function checkFontCoverage() {
  const families = new Map(
    ['Inter', 'Source Serif 4', 'Mona Sans'].map((name) => [name, []]),
  );
  const firstFamily = (stack) =>
    stack.split(',')[0].trim().replaceAll(/['"]/gu, '');
  for (const face of document.fonts) {
    const ranges = families.get(firstFamily(face.family));
    if (!ranges) continue;
    for (const value of face.unicodeRange.split(',')) {
      // Chrome normalizes single code points, ranges and wildcards into U+X or U+X-Y.
      const [first, last = first] = value.trim().slice(2).split('-');
      ranges.push([parseInt(first, 16), parseInt(last, 16)]);
    }
  }
  const failures = new Set();
  const visible = (el) =>
    el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
    getComputedStyle(el).clipPath !== 'inset(50%)';
  function check(el, text, pseudo = null) {
    if (!text?.trim()) return;
    const style = getComputedStyle(el, pseudo);
    const family = firstFamily(style.fontFamily);
    const ranges = families.get(family);
    if (!ranges) return;
    for (const char of text) {
      const point = char.codePointAt(0);
      if (ranges.some(([from, to]) => from <= point && point <= to)) continue;
      const number = point.toString(16).padStart(4, '0').toUpperCase();
      failures.add(
        `${family} lacks U+${number} ${char} in ${el.localName}.${el.className}${pseudo ?? ''}`,
      );
    }
  }

  const root = document.querySelector('#storybook-root');
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (
      !node.textContent.trim() ||
      el.closest('script,style,textarea,option,datalist') ||
      !visible(el)
    )
      continue;
    range.selectNodeContents(node);
    if (range.getClientRects().length) check(el, node.textContent);
  }
  for (const el of root.querySelectorAll('input, textarea, select')) {
    if (!visible(el)) continue;
    if (el.matches('select')) {
      for (const option of el.selectedOptions) check(el, option.label);
    } else if (el.matches(':placeholder-shown')) {
      check(el, el.placeholder, '::placeholder');
    } else if (
      !el.matches(
        '[type=hidden],[type=checkbox],[type=radio],[type=password],[type=image],[type=range]',
      )
    ) {
      check(el, el.value);
    }
  }
  for (const el of root.querySelectorAll('*')) {
    if (!visible(el)) continue;
    for (const pseudo of ['::before', '::after']) {
      const css = getComputedStyle(el, pseudo);
      const text = /^"([^"]+)"/u.exec(css.content)?.[1];
      if (text && css.display !== 'none') check(el, text, pseudo);
    }
  }
  return [...failures];
}
