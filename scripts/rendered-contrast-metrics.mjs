/**
 * @file WCAG contrast and bounding-box sampling shared by Chromium and the unit tests.
 */

/** Creates the meter in the preview without adding a screenshot decoder dependency. */
export function createContrastMeter() {
  const weights = [0.2126, 0.7152, 0.0722];
  function linear(channel) {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  }

  function luminance(red, green, blue) {
    return (
      linear(red) * weights[0] +
      linear(green) * weights[1] +
      linear(blue) * weights[2]
    );
  }

  function ratio(ink, background) {
    const [red, green, blue] = background;
    const alpha = ink[3];
    const inkLight = luminance(
      ink[0] * alpha + red * (1 - alpha),
      ink[1] * alpha + green * (1 - alpha),
      ink[2] * alpha + blue * (1 - alpha),
    );
    const backgroundLight = luminance(red, green, blue);
    return (
      (Math.max(inkLight, backgroundLight) + 0.05) /
      (Math.min(inkLight, backgroundLight) + 0.05)
    );
  }

  function clip(box, bounds) {
    const result = {
      left: Math.max(box.left, bounds.left),
      right: Math.min(box.right, bounds.right),
      top: Math.max(box.top, bounds.top),
      bottom: Math.min(box.bottom, bounds.bottom),
    };
    return result.left < result.right && result.top < result.bottom
      ? result
      : null;
  }

  function percentile(values, fraction) {
    if (!values.length) return null;
    if (!fraction)
      return values.reduce((lowest, value) => Math.min(lowest, value));
    values.sort((a, b) => a - b);
    return values[Math.max(0, Math.ceil(values.length * fraction) - 1)];
  }

  // The diagnostic paints differ only where a candidate puts down glyph ink.
  function hasGlyph(glyphs, x, y) {
    const { black, white, width, left, top } = glyphs;
    const offset = ((y - top) * width + x - left) * 4;
    return (
      Math.abs(black[offset] - white[offset]) > 1 ||
      Math.abs(black[offset + 1] - white[offset + 1]) > 1 ||
      Math.abs(black[offset + 2] - white[offset + 2]) > 1
    );
  }

  function sample(pixels, run, { glyphs, fraction = 0.05 } = {}) {
    const ratios = [];
    const cache = new Map();
    const bounds = {
      left: pixels.x ?? 0,
      top: pixels.y ?? 0,
      right: (pixels.x ?? 0) + pixels.width,
      bottom: (pixels.y ?? 0) + pixels.height,
    };
    for (const box of run.boxes) {
      const clipped = clip(box, bounds);
      if (!clipped) continue;
      const left = Math.floor(clipped.left);
      const right = Math.ceil(clipped.right);
      const top = Math.floor(clipped.top);
      const bottom = Math.ceil(clipped.bottom);
      for (let y = top; y < bottom; y += 1) {
        for (let x = left; x < right; x += 1) {
          if (glyphs && !hasGlyph(glyphs, x, y)) continue;
          const index = ((y - bounds.top) * pixels.width + x - bounds.left) * 4;
          const red = pixels.data[index];
          const green = pixels.data[index + 1];
          const blue = pixels.data[index + 2];
          const rgb = (red * 256 + green) * 256 + blue;
          if (!cache.has(rgb))
            cache.set(rgb, ratio(run.ink, [red, green, blue]));
          ratios.push(cache.get(rgb));
        }
      }
    }
    return percentile(ratios, fraction);
  }

  // A border and an inset stroke both paint the outermost pixel inside
  // the box. Compare it to the actual adjacent paint, including shadows.
  function edgeContrast({ data, width, height }, box) {
    const left = Math.round(box.left);
    const right = Math.round(box.right) - 1;
    const top = Math.round(box.top);
    const bottom = Math.round(box.bottom) - 1;
    if (
      left < 1 ||
      top < 1 ||
      right >= width - 1 ||
      bottom >= height - 1 ||
      left >= right ||
      top >= bottom
    )
      throw new Error(
        'Control edge or adjacent ground outside the screenshot.',
      );
    const x = Math.round((left + right) / 2);
    const y = Math.round((top + bottom) / 2);
    function compare(column, row, dx, dy) {
      const edge = (row * width + column) * 4;
      const ground = edge + 4 * (dy * width + dx);
      return ratio(
        [data[edge], data[edge + 1], data[edge + 2], 1],
        [data[ground], data[ground + 1], data[ground + 2]],
      );
    }
    // Avoid the antialiased corners and require all four sides to pass.
    return Math.min(
      compare(left, y, -1, 0),
      compare(right, y, 1, 0),
      compare(x, top, 0, -1),
      compare(x, bottom, 0, 1),
    );
  }

  return { clip, edgeContrast, percentile, ratio, sample };
}
