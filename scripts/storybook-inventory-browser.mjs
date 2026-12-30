/**
 * @file Read the rendered Storybook manager and Docs, independent of CSF internals.
 */

// These functions run in the browser. Store user-facing values and hierarchy,
// never React IDs, generated classes, badge counts or inferred argTypes.
export async function sidebarTree() {
  const tree = document.querySelector('#storybook-explorer-tree');
  const nextFrame = () =>
    new Promise((resolve) => requestAnimationFrame(resolve));
  // Storybook 10 exposes per-root expansion. Storybook 11 uses an ARIA
  // treegrid with disclosure buttons and mounts children as rows expand.
  const collapsed =
    '[data-action="expand-all"][data-expanded="false"], [data-item-id][aria-expanded=false] button[slot=chevron]';
  await nextFrame();
  while (tree.querySelector(collapsed)) {
    const button = tree.querySelector(collapsed);
    button.click();
    await nextFrame();
    await nextFrame();
    if (button.matches(collapsed) && button.isConnected)
      throw new Error('Sidebar did not expand');
  }
  const parents = [];
  return Array.from(tree.querySelectorAll('[data-item-id]'), (node) => {
    const level = Number(node.ariaLevel);
    const { itemId: id, nodetype: type, parentId } = node.dataset;
    if (level) parents[level] = id;
    return {
      id,
      type,
      parent: parentId ?? parents[level - 1] ?? null,
      label:
        node.ariaLabel ?? node.querySelector('a,button').textContent.trim(),
    };
  });
}

export function previewReady({ id, type, tags }) {
  const frame = document.querySelector(
    '#storybook-preview-iframe',
  )?.contentDocument;
  if (!frame || !document.querySelector('[role=toolbar]')) return false;
  if (frame.body?.classList.contains('sb-show-errordisplay')) {
    throw new Error(
      frame.querySelector('.sb-errordisplay')?.innerText || 'Preview error',
    );
  }
  // A !dev story opens by URL with the usual toolbar and addon panels, but
  // has no sidebar row to select. Check the rendered frame's identity instead.
  if (tags && !tags.includes('dev')) {
    if (new URL(frame.URL).searchParams.get('id') !== id) return false;
  } else if (
    document.querySelector('#storybook-explorer-tree [data-selected=true]')
      ?.dataset.itemId !== id
  )
    return false;
  if (type === 'docs')
    return Boolean(frame.querySelector('#storybook-docs .sbdocs-content > *'));
  // The builders expose their controls in the preview, with no addon panel.
  if (
    [
      'guides-colorway-builder--colorway-builder',
      'guides-skin-builder--skin-builder',
    ].includes(id)
  )
    return Boolean(
      frame.querySelector(
        '.js-colorway-builder[data-ready], .js-skin-builder[data-ready]',
      ) && !document.querySelector('#storybook-panel-root'),
    );
  return Boolean(
    frame.querySelector('#storybook-root > *') &&
    document.querySelector('#storybook-panel-root [role=tablist] [role=tab]'),
  );
}

export function visibleFeatures(type) {
  const label = (node) => node.innerText.trim().replace(/\s+/gu, ' ');
  const disabled = (node) => node.matches(':disabled,[aria-disabled=true]');
  const toolbar = Array.from(
    document.querySelector('[role=toolbar]').querySelectorAll('button,a'),
    (node) => ({
      name: node.getAttribute('aria-label') || node.title || label(node),
      value: label(node),
      disabled: disabled(node),
      checked:
        node.getAttribute('aria-checked') ?? node.getAttribute('aria-pressed'),
    }),
  );
  function control(cell) {
    const fields = Array.from(cell.querySelectorAll('input,textarea,select'));
    if (!fields.length) return { type: 'static', text: label(cell) };
    return fields.map((field) => {
      const result = {
        type: field.type,
        disabled: disabled(field),
        value: field.value,
      };
      if (field.options) {
        result.options = Array.from(field.options, (item) => ({
          label: item.label,
          value: item.value,
          selected: item.selected,
          disabled: disabled(item),
        }));
      }
      if (field.type === 'radio' || field.type === 'checkbox') {
        result.checked = field.checked;
        result.label = Array.from(field.labels || [], (node) => {
          // Flex inserts a newline between the switch captions in innerText.
          // Keep their visible text and order identical to an inline switch.
          const captions = node.querySelectorAll(
            ':scope > [role=switch] ~ span',
          );
          const parts = Array.from(captions, label);
          if (parts.length === 2 && node.innerText === parts.join('\n'))
            return parts.join('');
          return label(node);
        });
      }
      if (field.type === 'number' || field.type === 'range') {
        result.range = [field.min, field.max, field.step];
      }
      return result;
    });
  }
  function rows(table) {
    return Array.from(table.querySelectorAll(':scope > tbody > tr'), (row) => {
      const cells = [...row.cells];
      if (row.querySelector('td[colspan]'))
        return { group: label(cells[0].querySelector('span')) };
      const values = cells.slice(0, -1).map(label);
      return {
        name: values[0],
        details: values.slice(1),
        control: control(cells.at(-1)),
      };
    });
  }
  if (type === 'story') {
    const panel = document.querySelector('#storybook-panel-root');
    if (
      !panel &&
      document
        .querySelector('#storybook-preview-iframe')
        .contentDocument.querySelector(
          '.js-colorway-builder[data-ready], .js-skin-builder[data-ready]',
        )
    ) {
      return { toolbar, tabs: [], controls: [] };
    }
    const tabs = Array.from(
      panel.querySelectorAll(
        '[role=tablist][aria-label="Available addons"] [role=tab]',
      ),
      (tab) => label(tab.querySelector('span') || tab),
    );
    if (!tabs.length) throw new Error('Missing addon tabs');
    const table = panel.querySelector('.docblock-argstable');
    return { toolbar, tabs, controls: table ? rows(table) : [] };
  }
  const docs = document
    .querySelector('#storybook-preview-iframe')
    .contentDocument.querySelector('#storybook-docs .sbdocs-content');
  const blocks = [];
  for (const node of docs.querySelectorAll(
    'h1,h2,h3,h4,h5,h6,[data-story-block][id^="story--"],table.docblock-argstable,iframe[src]',
  )) {
    if (node.parentElement.closest('[data-story-block],.docblock-argstable'))
      continue;
    if (node.hasAttribute('data-story-block')) blocks.push({ story: node.id });
    else if (node.tagName === 'TABLE') blocks.push({ argTypes: rows(node) });
    else if (node.tagName === 'IFRAME') {
      const url = new URL(node.src);
      if (url.pathname.endsWith('/iframe.html'))
        blocks.push({ preview: url.search });
    } else blocks.push({ level: node.tagName, heading: label(node) });
  }
  return { toolbar, blocks };
}
