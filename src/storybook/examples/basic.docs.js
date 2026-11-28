export default {
  story: { inline: false, iframeHeight: '600px' },
  description: {
    component: `
An interior page with a shared header, a page title with breadcrumbs, an article, a sample form, and a callout.

## Accessibility

The skip link moves focus to the main landmark. The header provides inline navigation and search before behavior attachment. Headings and breadcrumbs identify the page in the site hierarchy. The form is a markup example. Connect its fields to a real endpoint and make any validation errors available to assistive technology in the consuming site.

### Testing checklist

- Use the keyboard to activate the skip link and navigate the header, article links, and form fields. Check focus when leaving compact navigation.
- With a screen reader, verify landmarks, heading order, breadcrumbs, and form labels.
- At 400% zoom, confirm the navigation, article, and form fit the viewport and remain usable.
- Check text, control, and focus contrast in light and dark themes.
`,
  },
};
