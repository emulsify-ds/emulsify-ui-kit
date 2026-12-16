/**
 * @file Documents Basic in Storybook.
 */

export default {
  story: { inline: false, iframeHeight: '600px' },
  description: {
    component: `
An interior page with a shared header, a page title with breadcrumbs, an article, a sample form, and a callout.

The title uses the light variation of Sea Salt and the application uses the light variation of Pilot Light. The article and callout inherit the light page frame. The footer uses the default colorway in dark. Switch **Skin** to compare designs. Both colorway controls are locked on full pages.

## Accessibility

The skip link moves focus to the main landmark. The header provides inline navigation and search before behavior attachment. Headings and breadcrumbs identify the page in the site hierarchy. The form is a markup example. Connect its fields to a real endpoint and make any validation errors available to assistive technology in the consuming site.

### Testing checklist

- Use the keyboard to activate the skip link and navigate the header, article links, and form fields. Check focus when leaving compact navigation.
- With a screen reader, verify landmarks, heading order, breadcrumbs, and form labels.
- At 400% zoom, confirm the navigation, article, and form fit the viewport and remain usable.
- Check text, control, and focus contrast across the light sections and dark footer.
## Integration

### Drupal

Use the Basic Page example as a composition reference. Map the page title, formatted body, Form API output, and breadcrumb items to the Header, Page Title, Text, Forms, and Callout components. Pass plain HTML attribute maps and translate labels at the theme boundary, such as \`header__skip_label: 'Skip to main content'|t\`.

### WordPress

Compose the page in the child theme with the project machine-name aliases. Map \`post.title\` and processed \`post.content\` to Page Title and Text. Pass the rendered form fields and an explicit form action to Forms, and translate the skip-link label with \`__('Skip to main content', 'textdomain')\`.
`,
  },
};
