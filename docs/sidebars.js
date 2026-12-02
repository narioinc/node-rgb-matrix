/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  tutorialSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Getting Started',
      items: ['getting-started/installation'],
    },
    {
      type: 'category',
      label: 'Guides',
      items: [
        'guides/rest-api',
        'guides/demos-and-animations',
        'guides/device-optimization',
        'guides/troubleshooting',
      ],
    },
  ],
};

export default sidebars;
