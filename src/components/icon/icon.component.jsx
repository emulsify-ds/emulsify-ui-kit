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
  const viewBox = source?.match(/viewBox="([^"]+)"/u)?.[1];
  const path = source?.match(/<path\s+d="([^"]+)"/u)?.[1];
  if (!viewBox || !path) return null;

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
      <path d={path} />
    </svg>
  );
}
