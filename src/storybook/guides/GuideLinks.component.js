/**
 * @file Keep guide recommendations readable in selective installs.
 */

import { useEffect } from 'react';

/**
 * Turn links to unavailable pages into plain text.
 *
 * @param {Element} root - The Docs page or its example's story canvas.
 * @returns {Promise<void>} Resolves after consulting the Storybook index.
 */
export async function markMissingGuideLinks(root) {
  // Capture this render's links before fetching. A reader may have moved to
  // another Docs page by the time the index arrives.
  const links = root.querySelectorAll(
    'a[href^="./?path="], a[href^="./iframe.html?"]',
  );
  if (!links.length) return;

  let entries;
  try {
    const response = await fetch('./index.json');
    if (!response.ok) return;
    ({ entries } = await response.json());
    if (!entries || typeof entries !== 'object' || Array.isArray(entries))
      return;
  } catch {
    // An unreadable index says nothing about which pages are installed.
    return;
  }

  for (const link of links) {
    if (!link.hasAttribute('href')) continue;
    const query = new URL(link.href).searchParams;
    const path = query.get('path')?.match(/^\/(?:story|docs)\/([^/]+)$/u);
    const id = path?.[1] ?? query.get('id');
    if (!id || Object.hasOwn(entries, id)) continue;

    link.removeAttribute('href');
    link.removeAttribute('target');
    link.removeAttribute('class');
    // Docs styles even an anchor with no href. Drop the CTA styling too.
    link.style.all = 'unset';
    link.textContent = link.textContent.trim() + ' (not installed)';
  }
}

/**
 * Check the guide once its MDX has rendered, without adding any markup.
 *
 * @returns {null} No visible output.
 */
export default function GuideLinks() {
  useEffect(
    /** Keep other Storybook surfaces out of the check. */
    () => {
      const docs = document.getElementById('storybook-docs');
      if (docs) markMissingGuideLinks(docs);
    },
    [],
  );
  return null;
}
