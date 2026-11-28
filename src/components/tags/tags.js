Drupal.behaviors.tags = {
  attach(context) {
    const selector = '.js-tags__link';
    const tags = [...context.querySelectorAll(selector)];
    if (context.matches?.(selector)) tags.unshift(context);

    once(
      'emulsify-tag-color',
      tags.filter((tag) => tag.dataset.tagCustomColor !== undefined),
    ).forEach((tag) => {
      const color = tag.dataset.tagCustomColor;
      if (CSS.supports('color', color)) {
        tag.style.setProperty('--tags-accent', color);
      }
    });
  },
};
