/** @file Detect newly clipped text at WCAG 1.4.12 spacing. */
import { checkStories } from './check-stories.mjs';

async function checkTextSpacing(page) {
  return page.evaluate(() => {
    const root = document.querySelector('#storybook-root');
    const clips = (value) => value === 'hidden' || value === 'clip';
    const range = document.createRange();
    function measure() {
      const boxes = new Map();
      for (const box of root.querySelectorAll('*')) {
        const style = getComputedStyle(box);
        if (!clips(style.overflowX) && !clips(style.overflowY)) continue;
        // Base deliberately clips screen-reader-only labels to a 1px box.
        if (style.clipPath === 'inset(50%)') continue;
        if (
          !box.checkVisibility({ visibilityProperty: true }) ||
          !box.textContent.trim()
        )
          continue;

        const clipped = { horizontal: new Set(), vertical: new Set() };
        boxes.set(box, clipped);
        const x = clips(style.overflowX) && box.scrollWidth > box.clientWidth;
        const y = clips(style.overflowY) && box.scrollHeight > box.clientHeight;
        if (!x && !y) continue;

        // Overflow can come from decoration, a margin or an image. Require
        // an actual text fragment outside the padding box on a clipped axis.
        // Allow one pixel for rounding in the integer client dimensions.
        const rect = box.getBoundingClientRect();
        const left = rect.left + box.clientLeft;
        const top = rect.top + box.clientTop;
        const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        for (let node = texts.nextNode(); node; node = texts.nextNode()) {
          if (
            !node.data.trim() ||
            !node.parentElement.checkVisibility({ visibilityProperty: true })
          )
            continue;
          range.selectNodeContents(node);
          for (const line of range.getClientRects()) {
            if (
              x &&
              (line.left < left - 1 || line.right > left + box.clientWidth + 1)
            )
              clipped.horizontal.add(node);
            if (
              y &&
              (line.top < top - 1 || line.bottom > top + box.clientHeight + 1)
            )
              clipped.vertical.add(node);
          }
        }
      }
      return boxes;
    }

    const before = measure();
    const style = document.createElement('style');
    style.textContent = `
      * {
        line-height: 1.5 !important;
        letter-spacing: 0.12em !important;
        word-spacing: 0.16em !important;
      }
      p { margin-block-end: 2em !important; }
    `;
    document.head.append(style);
    const after = measure();
    style.remove();
    const failures = [];
    for (const [box, texts] of after) {
      for (const [axis, nodes] of Object.entries(texts)) {
        for (const node of nodes) {
          if (before.get(box)?.[axis].has(node)) continue;
          const name = [box.localName, ...box.classList].join('.');
          failures.push(
            `${name} clips ${axis} text “${node.data.trim().slice(0, 60)}”`,
          );
        }
      }
    }
    return { failures, boxes: after.size };
  });
}

await checkStories(
  [1280, 390].map((width) => ({ name: `${width}px`, width })),
  checkTextSpacing,
);
