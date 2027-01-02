/** @file React version of the inline Icon, using the kit's own SVG paths. */

import { bem, domProps } from '../../util/react/attributes.js';

const icons = import.meta.glob('../../../assets/icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Inline the artwork with accessible metadata scoped to this instance.
 * @param {import('./icon.types.js').IconProps} props - Icon schema values.
 * @returns {import('react').ReactElement|null} SVG or nothing for an unknown icon.
 */
export function Icon({
  name,
  id,
  title,
  desc,
  decorative,
  role,
  baseClass,
  blockname,
  modifiers,
  className,
  attributes,
}) {
  if (!/^[a-z0-9][a-z0-9_-]*$/u.test(name)) return null;
  const source = icons[`../../../assets/icons/${name}.svg`];
  const root = source?.match(/<svg\b[^>]*>/u)?.[0];
  const path = source?.match(/<path\b[^>]*>/u)?.[0];
  const d = path?.match(/\sd="([^"]+)"/u)?.[1];
  if (!root || !d) return null;

  let viewBox = root.match(/\sviewBox="([^"]+)"/u)?.[1];
  if (!viewBox) {
    const width = root.match(/\swidth="(\d+(?:\.\d+)?)"/u)?.[1];
    const height = root.match(/\sheight="(\d+(?:\.\d+)?)"/u)?.[1];
    if (Number(width) > 0 && Number(height) > 0)
      viewBox = `0 0 ${width} ${height}`;
  }

  const label = title || attributes?.['aria-label'];
  const hidden = decorative === true || !label;
  const prefix = id || attributes?.id;
  const titleId = !hidden && prefix ? `${prefix}-title` : undefined;
  const descId =
    !hidden && prefix && desc ? `${prefix}-description` : undefined;
  const base = baseClass || 'icon';

  return (
    <svg
      {...domProps(attributes)}
      className={bem(base, modifiers, blockname, [
        className,
        attributes?.class,
        blockname && base,
      ])}
      viewBox={viewBox}
      focusable="false"
      role={hidden ? undefined : role || 'img'}
      aria-hidden={hidden ? 'true' : undefined}
      aria-label={!hidden && !titleId ? label : undefined}
      aria-labelledby={titleId}
      aria-description={!hidden && !descId ? desc || undefined : undefined}
      aria-describedby={descId}
    >
      {!hidden && <title id={titleId}>{label}</title>}
      {!hidden && desc && <desc id={descId}>{desc}</desc>}
      <path
        d={d}
        fill={path.match(/\sfill="([^"]+)"/u)?.[1]}
        fillRule={path.match(/\sfill-rule="([^"]+)"/u)?.[1]}
        transform={path.match(/\stransform="([^"]+)"/u)?.[1]}
      />
    </svg>
  );
}
