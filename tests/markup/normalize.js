/** @file Share the Twig.js snapshot normalization with other renderers. */

// These snapshots capture Storybook's Twig.js markup, including Core's
// cleaning of class names. Verify caller classes such as Tailwind utilities
// in Drupal, which preserves classes as given.
export function normalize(markup, document = globalThis.document) {
  const template = document.createElement('template');
  template.innerHTML = markup;

  for (const element of template.content.querySelectorAll('*')) {
    const attributes = element
      .getAttributeNames()
      .sort()
      .map((name) => [
        name,
        name === 'class'
          ? element.getAttribute(name).trim().split(/\s+/u).sort().join(' ')
          : element.getAttribute(name),
      ]);

    for (const [name] of attributes) element.removeAttribute(name);
    for (const [name, value] of attributes) element.setAttribute(name, value);
  }

  const text = document.createTreeWalker(
    template.content,
    document.defaultView.NodeFilter.SHOW_TEXT,
  );
  const whitespace = [];
  while (text.nextNode()) {
    const node = text.currentNode;
    if (node.parentElement?.closest('pre, textarea, style, script')) continue;
    if (/^\s*\n\s*$/u.test(node.data)) whitespace.push(node);
    else node.data = node.data.replace(/\s+/gu, ' ');
  }
  for (const node of whitespace) node.remove();
  return template.content;
}

export function serializeMarkup(markup) {
  const template = markup.ownerDocument.createElement('template');
  template.content.append(markup.cloneNode(true));
  return template.innerHTML;
}
