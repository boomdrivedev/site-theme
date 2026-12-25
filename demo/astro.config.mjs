// The theme's demo, both ways a site takes it: a Starlight site, here
// millpond's stand-in, with the family's header, footer and look; and plain
// Astro pages under /plain/, one per member, as boomdrive-web would use them.
// It has no package.json of its own: it runs on the package's dev
// dependencies, and reaches the theme by the package's own name and exports
// (`bun run demo`, `bun run demo:build`). `bun run demo` alone serves it, at
// `site`; it is on no website.
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'http://localhost:4321',
  base: '/site-theme',
  vite: { server: { watch: { ignored: ['**/.devenv/**', '**/.direnv/**'] } } },
  integrations: [
    starlight({
      title: 'millpond',
      description: 'A stand-in for a family member’s Starlight site.',
      // millpond's own mark, to show the family's mark size.
      logo: { light: './src/assets/mark-light.svg', dark: './src/assets/mark-dark.svg', alt: 'millpond' },
      customCss: ['@agentplot/site-theme/starlight.css'],
      components: {
        Header: '@agentplot/site-theme/starlight/Header.astro',
        Footer: '@agentplot/site-theme/starlight/Footer.astro',
        Banner: '@agentplot/site-theme/starlight/Banner.astro',
      },
      sidebar: [
        { label: 'Start', link: '/' },
        { label: 'A page', link: '/page/' },
        { label: 'The diagram on a page', link: '/doc/' },
      ],
    }),
  ],
});
