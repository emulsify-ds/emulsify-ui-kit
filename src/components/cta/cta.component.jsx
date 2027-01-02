/** @file React CTA with the same links, buttons and disclosure behavior as Twig. */

import { useState } from 'react';
import { Icon } from '../icon/icon.component.jsx';
import { bem, domProps } from '../../util/react/attributes.js';
import { useBehavior } from '../../util/react/use-behavior.js';

/**
 * Register CTA after the Drupal behavior API is available.
 * @returns {Promise} Script import.
 */
function loadCta() {
  // Reuse the CMS copy. Its document listener owns the busy buttons.
  if (window.Drupal.behaviors.emulsifyCta) return Promise.resolve();
  return import('./cta.js');
}

/**
 * Follow the scheme allowlist and relative URL rule in @base/_url.twig.
 * @param {string} value - Destination supplied by the caller.
 * @returns {string|undefined} Safe destination, if any.
 */
function destination(value) {
  const href = value.trim();
  if (
    !href ||
    (/^[^/?#]*:/u.test(href) && !/^(https?|mailto|tel):/iu.test(href))
  )
    return undefined;
  return href;
}

/**
 * Keep caller tokens while replacing any conflicting opener directives.
 * @param {string} rel - Existing relationship tokens.
 * @returns {string} Relationship for links opening a new tab.
 */
function newTabRel(rel) {
  const tokens = [];
  for (const token of (rel || '').split(/\s+/u)) {
    if (token && !/^(opener|noopener|noreferrer)$/iu.test(token))
      tokens.push(token);
  }
  return [...tokens, 'noopener', 'noreferrer'].join(' ');
}

/**
 * Render an action or link. Only an explicit __html slot accepts trusted HTML.
 * @param {import('./cta.types.js').CTAProps} props - CTA schema values and label slot.
 * @returns {import('react').ReactElement} Link, button or presentational label.
 */
export function CTA({
  text,
  url,
  element,
  buttonType,
  busy,
  busyLabel,
  controls,
  expanded,
  collapse,
  closeOnEscape,
  modifiers,
  tone,
  size,
  icon,
  iconPosition,
  openInNewTab,
  newTabLabel,
  blockname,
  className,
  baseClass,
  attributes,
  children,
}) {
  // Only the first render writes the server busy attributes. From then on the
  // behavior owns the live region, disabled state and keyboard guards together.
  const [initialBusy] = useState(busy === true);
  const ref = useBehavior(
    loadCta,
    /**
     * Sync an explicit busy prop. Leave event-driven changes alone otherwise.
     * @param {HTMLElement} button - Mounted CTA.
     */
    (button) => {
      if (button.tagName !== 'BUTTON' || (busy == null && !initialBusy)) return;
      if (button.hasAttribute('data-cta-busy') !== (busy === true))
        button.dispatchEvent(
          new CustomEvent('emulsify:set-busy', {
            detail: { busy: busy === true },
          }),
        );
    },
  );
  const Tag = element === 'button' || element === 'span' ? element : 'a';
  const base = baseClass || 'cta';
  const props = domProps(attributes);
  const extra = [className, blockname && base, attributes?.class];
  const variant = modifiers?.find(
    /**
     * Select the first supported appearance modifier.
     * @param {string} modifier - A BEM modifier.
     * @returns {boolean} Whether this modifier selects a style.
     */
    (modifier) => ['primary', 'secondary', 'link', 'clean'].includes(modifier),
  );

  const href = Tag === 'a' ? destination(url || props.href || '') : undefined;
  const newTab = href && (openInNewTab === true || props.target === '_blank');
  const type =
    buttonType === 'submit' || buttonType === 'reset' ? buttonType : 'button';
  if (Tag === 'button') {
    if (type === 'submit') {
      const classes = extra.flat().join(' ').split(' ');
      if (classes.includes('button--danger')) tone ??= 'danger';
      if (classes.includes('button--small')) size ??= 'small';
    }
    props['data-cta-busy-label'] = busyLabel || 'Loading';
    if (initialBusy) {
      extra.push('js-cta__button');
      if (props.disabled == null || props.disabled === false) {
        props.disabled = true;
        props['data-cta-enable-on-attach'] = 'true';
      }
      props['data-cta-previous-disabled'] = props['aria-disabled'];
      props['aria-disabled'] = 'true';
      props['data-cta-busy'] = 'true';
    }
    if (controls?.trim()) {
      const visible = props.hidden === false;
      extra.push('js-cta');
      props['aria-controls'] = controls.trim();
      props['aria-expanded'] = visible && !expanded ? 'false' : 'true';
      props.hidden = visible ? undefined : props.hidden || true;
      props['data-cta-expanded'] = String(expanded === true);
      props['data-cta-collapse'] =
        collapse === 'until-found' ? collapse : 'hidden';
      props['data-cta-close-on-escape'] = String(closeOnEscape === true);
    }
  }

  const drawing = icon && <Icon name={icon} blockname={base} decorative />;
  const label =
    children && typeof children === 'object' && '__html' in children
      ? { dangerouslySetInnerHTML: { __html: children.__html } }
      : { children: children === 0 ? 0 : children || text };
  const wrapText = Tag === 'a' && (variant === 'link' || variant === 'clean');

  return (
    <Tag
      {...props}
      ref={ref}
      className={bem(base, modifiers, blockname, extra)}
      href={href}
      type={Tag === 'button' ? type : undefined}
      target={newTab ? '_blank' : Tag === 'a' ? props.target : undefined}
      rel={
        newTab
          ? newTabRel(props.rel)
          : Tag === 'a'
            ? props.rel || undefined
            : undefined
      }
      data-cta-variant={variant || 'primary'}
      data-cta-tone={tone === 'danger' ? tone : undefined}
      data-cta-size={size === 'small' ? size : undefined}
    >
      {iconPosition === 'left' && drawing}
      {wrapText ? (
        <span className={bem('label', [], base)}>
          <span className={bem('text', [], base)} {...label} />
        </span>
      ) : (
        <span className={bem('label', [], base)} {...label} />
      )}
      {iconPosition !== 'left' && drawing}
      {newTab && (
        <span className="visually-hidden">
          {' '}
          {newTabLabel || '(opens in a new tab)'}
        </span>
      )}
    </Tag>
  );
}
