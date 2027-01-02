/**
 * @file Shares the optional Main and Header mega menu preview.
 */

export const submenuLayoutControl = {
  name: 'Submenu Layout',
  options: ['dropdown', 'mega'],
  control: {
    type: 'select',
    labels: { dropdown: 'Dropdown', mega: 'Mega' },
  },
  table: { category: 'Appearance' },
};

export const megaItems = [
  {
    id: 'explore',
    title: 'Explore',
    url: '/explore',
    description:
      'Find your next read, start a research project or borrow a tool.',
    below: [
      {
        title: 'Books and more',
        url: '/books',
        below: [
          { title: 'New arrivals', url: '/books/new' },
          { title: 'Staff picks', url: '/books/picks' },
          {
            title: 'Reading lists',
            url: '/books/lists',
            below: [{ title: 'For families', url: '/books/lists/families' }],
          },
        ],
      },
      {
        title: 'Research',
        below: [
          { title: 'Databases', url: '/research/databases' },
          { title: 'Local history', url: '/research/history' },
          { title: 'Ask a librarian', url: '/research/ask' },
        ],
      },
      {
        title: 'Library of things',
        url: '/things',
        below: [
          { title: 'Garden tools', url: '/things/garden' },
          { title: 'Musical instruments', url: '/things/music' },
          { title: 'Museum passes', url: '/things/passes' },
        ],
      },
      { title: 'Search the catalog', url: '/catalog' },
      { title: 'Get a library card', url: '/join' },
    ],
  },
  {
    id: 'visit',
    title: 'Visit',
    url: '/visit',
    description: 'Plan a visit to your neighborhood branch.',
    below: [
      {
        title: 'Our branches',
        url: '/locations',
        below: [
          { title: 'Central Library', url: '/locations/central' },
          { title: 'West End', url: '/locations/west' },
        ],
      },
      {
        title: 'Using our spaces',
        below: [
          { title: 'Meeting rooms', url: '/rooms' },
          { title: 'Computers and printing', url: '/computers' },
        ],
      },
      { title: 'Opening hours', url: '/hours' },
      { title: 'Accessibility', url: '/access' },
    ],
  },
  {
    id: 'help',
    title: 'Help',
    url: '/help',
    submenu_layout: 'dropdown',
    below: [
      { title: 'Manage your account', url: '/account' },
      { title: 'Contact us', url: '/contact' },
    ],
  },
  { id: 'about', title: 'About', url: '/about' },
];
