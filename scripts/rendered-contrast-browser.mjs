/** @file Samples visible story text against the preview Chromium actually paints. */
import { UPDATE_STORY_ARGS } from 'storybook/internal/core-events';
import { choiceContrast } from './contrast-states.mjs';
import {
  sampleInteractions,
  viewportTargets,
} from './contrast-transitions.mjs';
import { createContrastMeter } from './rendered-contrast-metrics.mjs';
import { reportRecheck } from './report-recheck.mjs';

// Read the current node each time. A preview can remount while decoding.
function photoReady({ selector, src, failed, heroTexture }, root = document) {
  const image = root.querySelector(selector);
  return (
    image?.getAttribute('src') === src &&
    image.currentSrc === image.src &&
    image.complete &&
    (!heroTexture ||
      (image.closest('.container--hero').dataset.componentTexture ?? 'none') ===
        heroTexture) &&
    (failed ? image.naturalWidth === 0 : image.naturalWidth > 0) &&
    image.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  );
}

/** Keep the image in Storybook's args across rerenders and verify the capture. */
export async function setContrastPhoto(
  page,
  { story, bannerPhoto, heroPhoto, heroTexture },
) {
  // URL args reject file paths. The local story index intentionally fails
  // image decoding without introducing a missing resource.
  const failed = bannerPhoto === 'unavailable';
  const src = failed
    ? 'index.json'
    : `assets/images/example/gallery/${heroPhoto ?? bannerPhoto}.webp`;
  const selector = heroPhoto
    ? '#storybook-root .container--hero[data-component-background-media="true"] .hero__media img'
    : '#storybook-root [data-component-background-media="true"] > .banner__background img';
  await page.$eval(
    selector,
    (image, event, storyId, src, texture) => {
      const { width, height } = image.attributes;
      const photo = {
        src,
        width: Number(width.value),
        height: Number(height.value),
      };
      image.ownerDocument.defaultView.__STORYBOOK_ADDONS_CHANNEL__.emit(event, {
        storyId,
        updatedArgs: texture
          ? { hero__image: { ...photo, srcset: src }, hero__texture: texture }
          : { banner__image: photo },
      });
    },
    UPDATE_STORY_ARGS,
    story,
    src,
    heroTexture,
  );
  const expected = { selector, src, failed, heroTexture };
  const ready = await page.waitForFunction(photoReady, {}, expected);
  await ready.dispose();
  return async () => {
    if (!(await page.evaluate(photoReady, expected)))
      throw new Error('The background image changed during contrast capture.');
  };
}

/** @param {import('puppeteer').Page} page - A preview page before navigation. */
export function trackPreviewImages(page) {
  const pending = new Map();
  page.on('request', (request) => {
    // CSS masks and backgrounds also request images. Media can stay open.
    if (request.resourceType() === 'image') {
      pending.set(request, Promise.withResolvers());
    }
  });
  function finish(request) {
    pending.get(request)?.resolve();
    pending.delete(request);
  }
  page.on('requestfinished', finish);
  page.on('requestfailed', finish);

  return async () => {
    do {
      await Promise.all([...pending.values()].map(({ promise }) => promise));
      // Give completed images a paint, including resources started by layout.
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
    } while (pending.size);
  };
}

async function waitForStoryAssets() {
  for (const image of document.images) image.loading = 'eager';
  await Promise.all(
    [...document.images].map((image) => image.decode().catch(() => {})),
  );
  // A preview can contain streaming media. Load its typical text backdrop
  // independently so long-running media requests do not delay sampling.
  await Promise.all(
    [...document.querySelectorAll('video[poster]')].map((video) => {
      const poster = new Image();
      poster.src = video.poster;
      return poster.decode().catch(() => {});
    }),
  );
  await document.fonts.ready;
}

export async function waitForStoryMotion() {
  // Ink and surface transitions can finish independently. A field error
  // also fades in with keyframes, even with reduced motion. Wait for both
  // without waiting for scrolling or a continuously animated indicator.
  // Give resize and scroll handlers a paint to start any follow-on fades.
  for (;;) {
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const active = document
      .getAnimations()
      .filter(
        (animation) =>
          animation.timeline === document.timeline &&
          animation.playState === 'running' &&
          Number.isFinite(animation.effect?.getComputedTiming().endTime),
      );
    if (!active.length) return;
    await Promise.allSettled(active.map((animation) => animation.finished));
  }
}

/** Both Axe reviews and the contrast audit need the same painted preview. */
export async function waitForStoryPaint(
  page,
  waitForImages,
  phase = (_label, run) => run(),
) {
  await phase('Waiting for images and fonts', () =>
    page.evaluate(waitForStoryAssets),
  );
  await phase('Waiting for CSS images to paint', waitForImages);
  await phase('Waiting for story motion', () =>
    page.evaluate(waitForStoryMotion),
  );
}

/** A stale backdrop can read as its own ink. Confirm those runs once, in place. */
export async function confirmLowContrast(page, runs, recapture) {
  const suspects = runs.filter(
    ({ ratio }) => Number.isFinite(ratio) && ratio < 1.2,
  );
  if (!suspects.length) return;
  const second = await recapture();
  const story = new URL(page.url()).searchParams.get('id');
  for (const run of suspects) {
    const check = second[runs.indexOf(run)];
    if (
      check?.selector !== run.selector ||
      check.text !== run.text ||
      check.minimum !== run.minimum ||
      !Number.isFinite(check.ratio)
    )
      continue;
    const outcome = check.ratio >= run.minimum ? 'passed' : 'failed';
    reportRecheck(
      `${story} ${run.selector} “${run.text}” ${outcome} on second measurement (${run.ratio.toFixed(2)}:1 → ${check.ratio.toFixed(2)}:1).`,
    );
    run.ratio = check.ratio;
  }
}

function collectRuns(scope, includeDisabled, targets) {
  const root = document.querySelector('#storybook-root');
  const source = scope ? document.querySelector(scope) : root;
  if (!source) throw new Error('Missing contrast scope: ' + scope);
  const documentBox = {
    left: 0,
    right: innerWidth,
    top: 0,
    bottom: Math.max(innerHeight, document.documentElement.scrollHeight),
  };
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const color = canvas.getContext('2d', { willReadFrequently: true });
  const range = document.createRange();
  const runs = [];
  const styles = new Map();
  const geometry = new Map();

  function styleOf(element) {
    if (!styles.has(element)) styles.set(element, getComputedStyle(element));
    return styles.get(element);
  }

  function rectOf(box) {
    return {
      left: box.left + scrollX,
      right: box.right + scrollX,
      top: box.top + scrollY,
      bottom: box.bottom + scrollY,
    };
  }

  function intersect(box, limits) {
    const clipped = {
      left: Math.max(box.left, limits.left),
      right: Math.min(box.right, limits.right),
      top: Math.max(box.top, limits.top),
      bottom: Math.min(box.bottom, limits.bottom),
    };
    return clipped.right > clipped.left && clipped.bottom > clipped.top
      ? clipped
      : null;
  }

  function clippingInset(value, bounds) {
    const inset = /^inset\(([^)]+)\)$/u
      .exec(value)?.[1]
      ?.split(' ')
      .filter(Boolean);
    if (
      !inset?.every((part) => /^-?[\d.]+(?:px|%)$/u.test(part)) ||
      inset.length > 4
    )
      return null;
    const [a, b = a, c = a, d = b] = inset;
    const length = (part, size) =>
      part.endsWith('%')
        ? (Number.parseFloat(part) * size) / 100
        : Number.parseFloat(part);
    const width = bounds.right - bounds.left;
    const height = bounds.bottom - bounds.top;
    return {
      top: bounds.top + length(a, height),
      right: bounds.right - length(b, width),
      bottom: bounds.bottom - length(c, height),
      left: bounds.left + length(d, width),
    };
  }

  function paintBounds(element) {
    if (!element) return { bounds: documentBox, opacity: 1 };
    if (geometry.has(element)) return geometry.get(element);
    const parent = paintBounds(element.parentElement);
    const css = styleOf(element);
    let { bounds } = parent;
    const opacity = parent.opacity * Number(css.opacity);
    // Hidden-until-found content can still return Range rectangles without paint.
    if (css.display === 'none' || css.contentVisibility === 'hidden')
      bounds = null;
    if (bounds && opacity > 0) {
      const rect = rectOf(element.getBoundingClientRect());
      if (
        element !== document.documentElement &&
        element !== document.body &&
        css.display !== 'contents'
      ) {
        const x = css.overflowX !== 'visible';
        const y = css.overflowY !== 'visible';
        if (x || y) {
          const left = rect.left + element.clientLeft;
          const top = rect.top + element.clientTop;
          bounds = intersect(bounds, {
            left: x ? left : -Infinity,
            right: x ? left + element.clientWidth : Infinity,
            top: y ? top : -Infinity,
            bottom: y ? top + element.clientHeight : Infinity,
          });
        }
      }
      const inset = clippingInset(css.clipPath, rect);
      if (inset && bounds) bounds = intersect(bounds, inset);
      if (/^rect\(0px, 0px, 0px, 0px\)$/u.test(css.clip)) bounds = null;
    }
    const entry = { bounds, opacity };
    geometry.set(element, entry);
    return entry;
  }

  function selectorOf(element) {
    if (element.id) return `#${CSS.escape(element.id)}`;
    const parent = element.parentElement;
    if (!parent || parent === root.parentElement) return element.localName;
    const siblings = [...parent.children].filter(
      (child) => child.localName === element.localName,
    );
    const part =
      siblings.length > 1
        ? `${element.localName}:nth-of-type(${siblings.indexOf(element) + 1})`
        : element.localName;
    return `${selectorOf(parent)} > ${part}`;
  }

  function addRun(element, css, text, boxes, kind = '') {
    const { bounds, opacity } = paintBounds(element);
    if (!bounds || !opacity || css.visibility !== 'visible') return;
    // Closed native disclosures can return Range boxes for their collapsed
    // content. The summary still paints and needs the same contrast checks.
    if (
      css.display !== 'contents' &&
      element.closest('details:not([open])') &&
      !element.checkVisibility()
    )
      return;
    const clipped = boxes.map((box) => intersect(box, bounds)).filter(Boolean);
    if (!clipped.length) return;
    const svgText = element.namespaceURI === 'http://www.w3.org/2000/svg';
    color.clearRect(0, 0, 1, 1);
    color.fillStyle = 'transparent';
    color.fillStyle = svgText ? css.fill : css.webkitTextFillColor || css.color;
    color.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = color.getImageData(0, 0, 1, 1).data;
    let coverage = (alpha / 255) * opacity;
    if (svgText) coverage *= Number(css.fillOpacity);
    if (kind === '::placeholder' || kind === '::before')
      coverage *= Number(css.opacity);
    const size = Number.parseFloat(css.fontSize);
    const bold = Number.parseFloat(css.fontWeight) >= 700;
    const minimum = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    const reason =
      !coverage && css.backgroundClip === 'text'
        ? 'Text uses a background fill'
        : undefined;
    if (!coverage && !reason) return;
    const control =
      element.closest(
        'a[href],button,summary,input,select,textarea,[role=tab],[role=button],[role=option]',
      ) ?? element.closest('label')?.control;
    runs.push({
      ...(inactive(element)
        ? { disabled: true }
        : control && { control: selectorOf(control) }),
      selector: selectorOf(element) + kind,
      paint: svgText ? 'svg' : kind.slice(2) || 'text',
      text: text.trim().replace(/\s+/gu, ' ').slice(0, 100),
      ink: [red, green, blue, coverage],
      boxes: clipped,
      minimum,
      ...(reason && { reason }),
    });
  }

  const inactive = (element) =>
    element.closest(':disabled, [aria-disabled="true"]') ||
    element.closest('label')?.control?.matches(':disabled');
  // An empty field or checkbox may paint its only text in a sibling label.
  for (const target of [source, ...(source.labels ?? [])]) {
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      if (
        !node.textContent.trim() ||
        !element ||
        (!includeDisabled && inactive(element)) ||
        element.closest('script,style,textarea,option,datalist')
      )
        continue;
      range.selectNodeContents(node);
      addRun(
        element,
        styleOf(element),
        node.textContent,
        [...range.getClientRects()].map(rectOf),
      );
    }
  }
  for (const marker of source.querySelectorAll(
    '[data-process-list-style="numbered"] > li > .process-list__marker',
  )) {
    const item = marker.parentElement;
    const list = item.parentElement;
    const items = [...list.children].filter((child) => child.matches('li'));
    const css = getComputedStyle(marker, '::before');
    if (css.content !== 'counter(list-item)') continue;
    // The structure centers the generated counter inside this marker box.
    addRun(
      marker,
      css,
      String(list.start + items.indexOf(item)),
      [rectOf(marker.getBoundingClientRect())],
      '::before',
    );
  }

  // Native control values are outside the DOM text tree. Mirror their font and
  // wrapping into a hidden box so the same Range coordinates can be sampled.
  const mirror = document.createElement('div');
  Object.assign(mirror.style, {
    position: 'fixed',
    visibility: 'hidden',
    pointerEvents: 'none',
    margin: '0',
    padding: '0',
    border: '0',
    boxSizing: 'content-box',
  });
  document.body.append(mirror);
  try {
    const fields = 'input, textarea, select';
    for (const field of source.matches(fields)
      ? [source]
      : source.querySelectorAll(fields)) {
      if (!includeDisabled && inactive(field)) continue;
      const type = field.type;
      const css = styleOf(field);
      if (
        css.visibility !== 'visible' ||
        !field.getClientRects().length ||
        /^(?:hidden|checkbox|radio|range|color|image)$/.test(type)
      )
        continue;
      let text = field.value;
      if (field instanceof HTMLSelectElement) {
        if (field.multiple || field.size > 1) {
          for (const option of field.options) {
            if (inactive(option)) continue;
            addRun(option, styleOf(option), option.label, [
              rectOf(option.getBoundingClientRect()),
            ]);
          }
          continue;
        }
        if (field.querySelector('selectedcontent')?.textContent.trim())
          continue;
        text = [...field.selectedOptions]
          .map((option) => option.label)
          .join('\n');
      }
      if (type === 'password' && text) text = '•'.repeat(text.length);
      if (!text && type === 'date') text = 'mm/dd/yyyy';
      if (!text && type === 'time') text = '--:-- --';
      if (!text && type === 'datetime-local') text = 'mm/dd/yyyy, --:-- --';
      if (!text && type === 'month') text = '--------- ----';
      if (!text && type === 'week') text = 'Week --, ----';
      const placeholder = !text && Boolean(field.placeholder);
      if (placeholder) text = field.placeholder;
      const ink = placeholder ? getComputedStyle(field, '::placeholder') : css;
      const rect = field.getBoundingClientRect();
      const left =
        rect.left +
        field.clientLeft +
        (Number.parseFloat(css.paddingLeft) || 0);
      const right =
        rect.left +
        field.clientLeft +
        field.clientWidth -
        (Number.parseFloat(css.paddingRight) || 0);
      const top =
        rect.top + field.clientTop + (Number.parseFloat(css.paddingTop) || 0);
      const bottom =
        rect.top +
        field.clientTop +
        field.clientHeight -
        (Number.parseFloat(css.paddingBottom) || 0);
      if (left >= right || top >= bottom) continue;
      const bounds = rectOf({ left, right, top, bottom });
      const multiline = field instanceof HTMLTextAreaElement;
      const lineHeight =
        Number.parseFloat(ink.lineHeight) ||
        Number.parseFloat(ink.fontSize) * 1.2;
      const centered = ['submit', 'reset', 'button'].includes(type);
      function addFieldText(
        label,
        style,
        kind,
        x = left,
        width = right - left,
      ) {
        if (!label?.trim()) return;
        if (type === 'number') {
          // The text mirror cannot see the native stepper. Sample the whole
          // content box so the glyph probes can find even one end-aligned digit.
          addRun(field, style, label, [bounds], kind);
          return;
        }
        Object.assign(mirror.style, {
          top: `${multiline ? top - field.scrollTop : top + (bottom - top - lineHeight) / 2}px`,
          left: `${x - (field.scrollLeft || 0)}px`,
          width: `${width}px`,
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontStretch: style.fontStretch,
          fontStyle: style.fontStyle,
          fontWeight: style.fontWeight,
          lineHeight: `${lineHeight}px`,
          letterSpacing: style.letterSpacing,
          wordSpacing: style.wordSpacing,
          textTransform: style.textTransform,
          textAlign: centered ? 'center' : style.textAlign,
          direction: style.direction,
          whiteSpace: multiline ? 'pre-wrap' : 'pre',
          overflowWrap: multiline ? 'break-word' : 'normal',
        });
        mirror.textContent = label;
        range.selectNodeContents(mirror);
        const boxes = [...range.getClientRects()]
          .map((box) => intersect(rectOf(box), bounds))
          .filter(Boolean);
        addRun(field, style, label, boxes, kind);
      }
      if (type === 'file') {
        const buttonStyle = getComputedStyle(field, '::file-selector-button');
        const buttonText = field.multiple ? 'Choose Files' : 'Choose File';
        color.font = `${buttonStyle.fontWeight} ${buttonStyle.fontSize} ${buttonStyle.fontFamily}`;
        const labelWidth = color.measureText(buttonText).width;
        const paddingLeft = Number.parseFloat(buttonStyle.paddingLeft) || 0;
        const buttonEnd =
          left +
          labelWidth +
          paddingLeft +
          (Number.parseFloat(buttonStyle.paddingRight) || 0) +
          (Number.parseFloat(buttonStyle.marginRight) || 0) +
          8;
        addFieldText(
          buttonText,
          buttonStyle,
          '::file-selector-button',
          left + paddingLeft,
          labelWidth,
        );
        addFieldText(
          field.files?.[0]?.name ?? 'No file chosen',
          css,
          '',
          buttonEnd,
          right - buttonEnd,
        );
      } else {
        addFieldText(text, ink, placeholder ? '::placeholder' : '');
      }
    }
  } finally {
    mirror.remove();
  }
  return {
    runs,
    width: innerWidth,
    height: documentBox.bottom,
    // sampleInteractions scrolls these targets into view before each state.
    viewportOnly:
      source.closest(targets) !== null ||
      (documentBox.bottom === innerHeight && scrollX === 0),
  };
}

const muteInk = `
  #storybook-root,
  #storybook-root *,
  #storybook-root *::before,
  #storybook-root *::after,
  #storybook-root *::placeholder,
  #storybook-root *::file-selector-button,
  #storybook-root *::-webkit-datetime-edit {
    -webkit-text-fill-color: transparent !important;
    text-decoration-color: transparent !important;
    caret-color: transparent !important;
    text-shadow: none !important;
  }
  #storybook-root *::marker { color: transparent !important; }
  #storybook-root svg text, #storybook-root svg tspan {
    fill: transparent !important;
    stroke: transparent !important;
  }
`;

const probeInk = `
  :root { --contrast-probe-ink: black; }
  #storybook-root [data-rendered-contrast-ink~='text'],
  #storybook-root [data-rendered-contrast-ink~='text']::-webkit-datetime-edit,
  #storybook-root [data-rendered-contrast-ink~='before']::before,
  #storybook-root [data-rendered-contrast-ink~='placeholder']::placeholder,
  #storybook-root [data-rendered-contrast-ink~='file-selector-button']::file-selector-button {
    -webkit-text-fill-color: var(--contrast-probe-ink) !important;
  }
  #storybook-root [data-rendered-contrast-ink~='svg'] {
    fill: var(--contrast-probe-ink) !important;
  }
`;

async function capturePixels(page, clip, viewportOnly = false) {
  // Chromium can return the canvas color beyond 8192px in a tall clip.
  // Paint bounded tiles into one buffer, retaining document coordinates.
  const tileHeight = 4096;
  const tiles = [];
  for (let offset = 0; offset < clip.height; offset += tileHeight) {
    const png = await page.screenshot({
      clip: {
        ...clip,
        y: clip.y + offset,
        height: Math.min(tileHeight, clip.height - offset),
      },
      captureBeyondViewport: !viewportOnly,
      encoding: 'base64',
    });
    tiles.push({ png, offset });
  }
  return page.evaluateHandle(
    async ({ tiles, width, height, x, y }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      for (const { png, offset } of tiles) {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        context.drawImage(image, 0, offset);
      }
      return {
        data: context.getImageData(0, 0, width, height).data,
        width,
        height,
        x,
        y,
      };
    },
    { tiles, ...clip },
  );
}

async function confirmCandidates(
  page,
  candidates,
  background,
  meter,
  viewportOnly,
) {
  // Use the minimum rectangle contrast to find candidates, then the fifth
  // percentile of painted glyphs. Borders and line-box whitespace only
  // nominate a candidate and cannot produce a contrast finding on their own.
  const clip = await page.evaluate((targets) => {
    let top = Infinity;
    let bottom = 0;
    for (const { selector, paint, boxes } of targets) {
      const element = document.querySelector(selector.split('::')[0]);
      if (!element) continue;
      const previous = element.getAttribute('data-rendered-contrast-ink') ?? '';
      element.setAttribute(
        'data-rendered-contrast-ink',
        `${previous} ${paint}`,
      );
      for (const box of boxes) {
        top = Math.min(top, Math.floor(box.top));
        bottom = Math.max(bottom, Math.ceil(box.bottom));
      }
    }
    // The black and white probes must keep the same wrapping and anchor
    // geometry as the muted backdrop, even far below the viewport.
    return Number.isFinite(top)
      ? { x: 0, y: top, width: innerWidth, height: bottom - top }
      : null;
  }, candidates);
  if (!clip) return [];

  const probe = await page.addStyleTag({ content: probeInk });
  let black;
  let white;
  try {
    for (const color of ['black', 'white']) {
      await probe.evaluate(async (style, paint) => {
        style.sheet.cssRules[0].style.setProperty(
          '--contrast-probe-ink',
          paint,
        );
        await new Promise(requestAnimationFrame);
      }, color);
      const pixels = await capturePixels(page, clip, viewportOnly);
      if (color === 'black') black = pixels;
      else white = pixels;
    }
    return await page.evaluate(
      ({ candidates, clip }, pixels, dark, light, meter) => {
        const glyphs = {
          black: dark.data,
          white: light.data,
          width: dark.width,
          left: clip.x,
          top: clip.y,
        };
        return candidates.map((run) => meter.sample(pixels, run, { glyphs }));
      },
      { candidates, clip },
      background,
      black,
      white,
      meter,
    );
  } finally {
    await probe.evaluate((style) => {
      style.remove();
      for (const element of document.querySelectorAll(
        '[data-rendered-contrast-ink]',
      )) {
        element.removeAttribute('data-rendered-contrast-ink');
      }
    });
    await black?.dispose();
    await white?.dispose();
  }
}

function controlEdges(pixels, meter, selector, moreContrast) {
  if (matchMedia('(prefers-contrast: more)').matches !== moreContrast)
    throw new Error(
      'The requested contrast preference did not reach the preview.',
    );
  const controls = document.querySelectorAll('#storybook-root ' + selector);
  if (!controls.length)
    throw new Error('No control edge found for ' + selector);
  return Array.from(controls, (control, index) => {
    const box = control.getBoundingClientRect();
    return {
      selector,
      text: 'Control edge ' + (index + 1),
      minimum: moreContrast ? 3 : 2,
      ratio: meter.edgeContrast(pixels, {
        left: box.left + scrollX,
        right: box.right + scrollX,
        top: box.top + scrollY,
        bottom: box.bottom + scrollY,
      }),
    };
  });
}

/**
 * @param {import('puppeteer').Page} page - A loaded Storybook preview.
 * @param {Function} [phase] - Names and bounds each browser stage.
 * @param {Function} [waitForImages] - Waits for CSS image requests and their paint.
 * @param {object} [scenario] - Optional control edge and contrast preference.
 */
export async function measurePageContrast(
  page,
  phase = (_label, run) => run(),
  waitForImages = () => {},
  scenario = {},
) {
  await waitForStoryPaint(page, waitForImages, phase);
  const rest = await measureFrame(page, phase, scenario);
  const { controls, ...result } = rest;
  if (!controls.length) return result;

  // Keep the reduced-motion audit intact, then enable real feedback timing.
  await page.emulateMediaFeatures(contrastMedia(scenario, 'no-preference'));
  await phase('Restoring motion', () => page.evaluate(waitForStoryMotion));
  const samples = [];
  await sampleInteractions(
    page,
    controls,
    phase,
    async (step) => {
      const frame = await measureFrame(page, phase, { control: step.control });
      if (!frame.runs) throw new Error('No painted text for ' + step.control);
      samples.push({ ...step, runs: frame.runs });
      result.findings.push(
        ...frame.findings.map((finding) => ({ ...finding, interaction: step })),
      );
    },
    { press: scenario.state?.startsWith('danger-') },
  );
  return { ...result, samples };
}

export function contrastMedia({ moreContrast, variation }, motion = 'reduce') {
  return [
    { name: 'prefers-color-scheme', value: variation ?? 'light' },
    { name: 'prefers-reduced-motion', value: motion },
    {
      name: 'prefers-contrast',
      value: moreContrast ? 'more' : 'no-preference',
    },
  ];
}

// Transition samples need only the target's pixels. Keep absolute coordinates
// for the glyph probes and translate the background lookup in the meter.
function textClip(runs, width) {
  const boxes = runs.flatMap((run) => run.boxes);
  // Keep the layout width. A narrow offscreen capture can move an anchored
  // indicator or cause responsive navigation to reparent its controls.
  const y = Math.floor(Math.min(...boxes.map((box) => box.top)));
  return {
    x: 0,
    y,
    width,
    height: Math.ceil(Math.max(...boxes.map((box) => box.bottom))) - y,
  };
}

async function measureFrame(page, phase, options) {
  const { textRuns, ...frame } = await captureFrame(page, phase, options);
  await confirmLowContrast(page, textRuns, async () => {
    // A transition under test is paused at the same fraction for both reads.
    await phase('Waiting for the next paint', () =>
      page.evaluate(waitForStoryMotion),
    );
    return (await captureFrame(page, phase, options)).textRuns;
  });
  frame.findings.push(
    ...textRuns.filter(
      ({ ratio, minimum }) => !Number.isFinite(ratio) || ratio < minimum,
    ),
  );
  return frame;
}

async function captureFrame(
  page,
  phase,
  { control, scope, state, edge, moreContrast = false },
) {
  const { runs, width, height, viewportOnly } = await phase(
    'Reading story text',
    () =>
      page.evaluate(
        collectRuns,
        control ?? scope,
        state === 'disabled',
        viewportTargets,
      ),
  );
  const controls = [...new Set(runs.map((run) => run.control).filter(Boolean))];
  const meter = await page.evaluateHandle(createContrastMeter);
  const mute = await page.addStyleTag({ content: muteInk });
  let background;
  try {
    background = await phase('Capturing the backdrop', () =>
      capturePixels(
        page,
        control && runs.length
          ? textClip(runs, width)
          : { x: 0, y: 0, width, height },
        viewportOnly,
      ),
    );
    const estimates = await page.evaluate(
      (pixels, runs, meter) =>
        runs.map((run) => meter.sample(pixels, run, { fraction: 0 })),
      background,
      runs,
      meter,
    );
    const needsGlyphs = runs.map(
      (run, index) => !run.reason && (estimates[index] ?? 0) < run.minimum,
    );
    const candidates = runs.filter((_, index) => needsGlyphs[index]);
    const ratios = candidates.length
      ? await phase('Capturing candidate glyphs', () =>
          confirmCandidates(page, candidates, background, meter, viewportOnly),
        )
      : [];
    const textRuns = [];
    const disabled = [];
    let candidate = 0;
    for (const [index, { selector, text, minimum, reason }] of runs.entries()) {
      const ratio = reason
        ? null
        : needsGlyphs[index]
          ? (ratios[candidate] ?? null)
          : estimates[index];
      if (needsGlyphs[index]) candidate += 1;
      // Inactive controls are exempt. Still require measurable glyphs and
      // keep the value in the report, separate from the required thresholds.
      if (runs[index].disabled && ratio !== null) {
        disabled.push({ selector, text, ratio });
        continue;
      }
      textRuns.push({
        selector,
        text,
        minimum,
        ratio,
        reason:
          reason ??
          (ratio === null ? 'Could not locate painted glyphs' : undefined),
      });
    }
    const result = { controls, runs: runs.length, findings: [], textRuns };
    if (state === 'disabled') {
      if (!disabled.length) throw new Error('No disabled field text measured');
      result.disabled = disabled;
    }
    if (edge) {
      result.edges = await phase('Measuring control edges', () =>
        page.evaluate(controlEdges, background, meter, edge, moreContrast),
      );
    }
    if (state === 'checked' || state === 'indeterminate') {
      result.marks = await phase('Measuring checkbox mark', () =>
        page.evaluate(choiceContrast, background, meter, state),
      );
    }
    for (const sample of result.edges ?? result.marks ?? []) {
      if (sample.ratio < sample.minimum) result.findings.push(sample);
    }
    return result;
  } finally {
    await mute.evaluate((element) => element.remove());
    await background?.dispose();
    await meter.dispose();
  }
}
