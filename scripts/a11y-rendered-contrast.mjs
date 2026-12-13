/**
 * @file Measures contrast on the painted backgrounds under gradient and glass text.
 */

/**
 * Finds the text runs used by the audit and prepares to hide only their ink.
 * @param {string[]} selectors - Text targets in the built story.
 * @returns {object} Text colors, document coordinates and their screenshot bounds.
 */
function prepareMeasurements(selectors) {
  const ink = document.createElement('canvas').getContext('2d');
  const range = document.createRange();
  const runs = [];
  const marked = new Set();
  for (const selector of selectors) {
    const target = document.querySelector(selector);
    if (!target || target.closest(':disabled, [aria-disabled="true"]'))
      continue;
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const parent = node.parentElement;
      if (parent.closest(':disabled, [aria-disabled="true"]')) continue;
      const style = getComputedStyle(parent);
      if (style.visibility !== 'visible') continue;
      const ancestors = [];
      for (let element = parent; element; element = element.parentElement)
        ancestors.push(element);
      // A translucent ancestor or altered ink needs separate compositing.
      if (
        ancestors.some((element) => {
          const paint = getComputedStyle(element);
          return (
            paint.opacity !== '1' ||
            paint.filter !== 'none' ||
            paint.mixBlendMode !== 'normal'
          );
        }) ||
        style.webkitTextStrokeWidth !== '0px'
      ) {
        runs.push({ selector, unsupported: true });
        continue;
      }
      ink.clearRect(0, 0, 1, 1);
      ink.fillStyle = style.webkitTextFillColor;
      ink.fillRect(0, 0, 1, 1);
      const foreground = [...ink.getImageData(0, 0, 1, 1).data];
      if (foreground[3] === 0) {
        runs.push({ selector, unsupported: true });
        continue;
      }
      const size = Number.parseFloat(style.fontSize);
      const bold = Number.parseFloat(style.fontWeight) >= 700;
      const minimum = size >= 24 || (size >= 56 / 3 && bold) ? 3 : 4.5;
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) {
        if (!box.width || !box.height) continue;
        const left = box.left + scrollX;
        const top = box.top + scrollY;
        const right = box.right + scrollX;
        const bottom = box.bottom + scrollY;
        if (left < 0 || top < 0) {
          runs.push({ selector, unsupported: true });
          continue;
        }
        runs.push({
          selector,
          text: node.textContent.trim().replace(/\s+/gu, ' ').slice(0, 80),
          foreground,
          minimum,
          left,
          top,
          right,
          bottom,
        });
        marked.add(parent);
      }
    }
  }

  const boxes = runs.filter(({ unsupported }) => !unsupported);
  if (!boxes.length) return { runs: [], clip: null };
  const x = Math.floor(Math.min(...boxes.map(({ left }) => left)));
  const y = Math.floor(Math.min(...boxes.map(({ top }) => top)));
  const width = Math.ceil(Math.max(...boxes.map(({ right }) => right))) - x;
  const height = Math.ceil(Math.max(...boxes.map(({ bottom }) => bottom))) - y;

  for (const element of marked)
    element.setAttribute('data-emulsify-contrast-ink', '');
  const style = document.createElement('style');
  style.id = 'emulsify-contrast-mute';
  style.textContent = `
    :root[data-emulsify-contrast-paint] [data-emulsify-contrast-ink] {
      -webkit-text-fill-color: var(--emulsify-contrast-paint) !important;
      text-shadow: none !important;
    }
    :root[data-emulsify-contrast-paint='black'] { --emulsify-contrast-paint: black; }
    :root[data-emulsify-contrast-paint='white'] { --emulsify-contrast-paint: white; }
    :root[data-emulsify-contrast-paint='muted'] { --emulsify-contrast-paint: transparent; }
  `;
  document.head.append(style);
  return { runs, clip: { x, y, width, height } };
}

/**
 * Finds glyph coverage independently of the text's real foreground color.
 * @param {object} capture - Captured PNGs, bounds and text runs.
 * @returns {Promise<object[]>} Minimum measured contrast per text target.
 */
async function comparePixels({ black, white, muted, clip, runs }) {
  /**
   * Decodes a screenshot in the browser's sRGB canvas.
   * @param {string} png - The PNG's base64 contents.
   * @returns {Promise<ImageData>} The clip's pixels.
   */
  async function readPixels(png) {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, canvas.width, canvas.height);
  }

  /** @param {number[]} rgb - sRGB channels. @returns {number} WCAG luminance. */
  function luminance([red, green, blue]) {
    return [red, green, blue].reduce((sum, channel, index) => {
      const srgb = channel / 255;
      const linear =
        srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][index];
    }, 0);
  }

  const [darkInk, lightInk, backdrop] = await Promise.all([
    readPixels(black),
    readPixels(white),
    readPixels(muted),
  ]);
  const results = new Map();
  const scale = backdrop.width / clip.width;
  for (const run of runs) {
    if (!results.has(run.selector))
      results.set(run.selector, {
        selector: run.selector,
        complete: true,
        ratios: [],
      });
    const result = results.get(run.selector);
    if (run.unsupported) {
      result.complete = false;
      continue;
    }
    const left = Math.max(0, Math.floor((run.left - clip.x) * scale));
    const top = Math.max(0, Math.floor((run.top - clip.y) * scale));
    const right = Math.min(
      backdrop.width,
      Math.ceil((run.right - clip.x) * scale),
    );
    const bottom = Math.min(
      backdrop.height,
      Math.ceil((run.bottom - clip.y) * scale),
    );
    const opacity = run.foreground[3] / 255;
    let lowest = Infinity;
    for (let y = top; y < bottom; y += 1) {
      for (let x = left; x < right; x += 1) {
        const offset = (y * backdrop.width + x) * 4;
        // Two diagnostic ink colors reveal glyphs that match their backdrop.
        if (
          ![0, 1, 2].some((channel) => {
            const index = offset + channel;
            return Math.abs(darkInk.data[index] - lightInk.data[index]) > 1;
          })
        )
          continue;
        if (backdrop.data[offset + 3] !== 255) {
          result.complete = false;
          continue;
        }
        const background = [...backdrop.data.subarray(offset, offset + 3)];
        const ink = background.map(
          (channel, index) =>
            channel * (1 - opacity) + run.foreground[index] * opacity,
        );
        const luminances = [luminance(background), luminance(ink)];
        const ratio =
          (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
        lowest = Math.min(lowest, ratio);
      }
    }
    if (!Number.isFinite(lowest)) result.complete = false;
    else
      result.ratios.push({
        text: run.text,
        ratio: lowest,
        minimum: run.minimum,
      });
  }
  return [...results.values()];
}

/**
 * Measures ink against browser-painted backgrounds with the real layers intact.
 * @param {import('puppeteer').Page} page - A ready Storybook preview.
 * @param {string[]} selectors - Reported text targets.
 * @returns {Promise<object[]>} Coverage and ratios for each target.
 */
export async function measureRenderedContrast(page, selectors) {
  const { runs, clip } = await page.evaluate(prepareMeasurements, selectors);
  if (!clip) return [];
  async function capture(paint) {
    await page.evaluate((color) => {
      document.documentElement.setAttribute(
        'data-emulsify-contrast-paint',
        color,
      );
    }, paint);
    return page.screenshot({
      clip,
      encoding: 'base64',
      captureBeyondViewport: true,
    });
  }
  try {
    const black = await capture('black');
    const white = await capture('white');
    const muted = await capture('muted');
    return await page.evaluate(comparePixels, {
      black,
      white,
      muted,
      clip,
      runs,
    });
  } finally {
    await page.evaluate(() => {
      document.documentElement.removeAttribute('data-emulsify-contrast-paint');
      document.getElementById('emulsify-contrast-mute').remove();
      for (const element of document.querySelectorAll(
        '[data-emulsify-contrast-ink]',
      ))
        element.removeAttribute('data-emulsify-contrast-ink');
    });
  }
}
