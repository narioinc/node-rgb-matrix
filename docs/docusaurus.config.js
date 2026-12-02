// @ts-check
import { themes as prismThemes } from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'node-rgb-matrix',
  tagline: '60 FPS HTML5 Canvas, Konva, GSAP & Matter.js rendering for HUB75 RGB LED Matrices',
  favicon: 'img/favicon.svg',
  url: 'https://narioinc.github.io',
  baseUrl: '/node-rgb-matrix/',
  organizationName: 'narioinc',
  projectName: 'node-rgb-matrix',
  trailingSlash: false,
  onBrokenLinks: 'throw',

  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          editUrl: 'https://github.com/narioinc/node-rgb-matrix/tree/main/docs/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/banner.svg',
      colorMode: {
        defaultMode: 'dark',
        disableSwitch: false,
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'node-rgb-matrix',
        logo: {
          alt: 'node-rgb-matrix LED logo',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'tutorialSidebar',
            position: 'left',
            label: 'Docs',
          },
          {
            to: '/guides/device-optimization',
            label: 'Device Optimization',
            position: 'left',
          },
          {
            to: '/guides/rest-api',
            label: 'REST API',
            position: 'left',
          },
          {
            href: 'https://github.com/narioinc/node-rgb-matrix',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Documentation',
            items: [
              { label: 'Introduction', to: '/' },
              { label: 'Installation', to: '/getting-started/installation' },
              { label: 'Device Optimization', to: '/guides/device-optimization' },
            ],
          },
          {
            title: 'Guides',
            items: [
              { label: 'REST API', to: '/guides/rest-api' },
              { label: 'Demos & Custom Animations', to: '/guides/demos-and-animations' },
              { label: 'Troubleshooting', to: '/guides/troubleshooting' },
            ],
          },
          {
            title: 'Project',
            items: [
              {
                label: 'GitHub Repository',
                href: 'https://github.com/narioinc/node-rgb-matrix',
              },
              {
                label: 'rpi-led-matrix',
                href: 'https://github.com/alexeden/rpi-led-matrix',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} node-rgb-matrix. Built with Docusaurus.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['bash', 'json'],
      },
    }),
};

export default config;
