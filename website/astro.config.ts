import { defineConfig } from 'astro/config'
import { fileURLToPath } from 'node:url'
import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import expressiveCode from 'astro-expressive-code'
import svgr from 'vite-plugin-svgr'
import tailwindcss from '@tailwindcss/vite'
import rehypeExternalLinks from 'rehype-external-links'
import rehypeMermaid from 'rehype-mermaid'
import { redirects } from './src/redirects'
import { contentLastmod } from './src/utils/content-lastmod'
import rehypeMdClass from './src/utils/rehype-md-class'
import { getExternalLinkRel } from './src/utils/external-links'
import enrichMd from './src/integrations/enrich-md'
import cloudflareRedirects from './src/integrations/cloudflare-redirects'
import config from './website.config'

// The website is its own pnpm workspace, so the reused org-chart code is
// pulled straight from the workspace TypeScript source via Vite aliases /
// tsconfig paths rather than through workspace links. Each reused source file
// resolves its runtime deps (Tiptap, d3…) from its own package's node_modules,
// installed by the root workspace.
const sharedDir = fileURLToPath(new URL('../packages/shared', import.meta.url))
const editorDir = fileURLToPath(new URL('../packages/editor', import.meta.url))
const graphEntry = fileURLToPath(
  new URL('../packages/graph/src/index.ts', import.meta.url)
)
const graphDemoEntry = fileURLToPath(
  new URL('../packages/graph/demo.ts', import.meta.url)
)
const webappSrc = fileURLToPath(
  new URL('../packages/webapp/src', import.meta.url)
)

const { site, langs, defaultLang } = config

// Drives `.md` and `.mdx` files. `pre-mermaid` leaves a `<pre class="mermaid">` rendered
// client-side by `src/scripts/mermaid.ts`, so no Playwright is needed at build
// time. It runs before `rehypeMdClass` so the diagram `<pre>` also gets `.md`,
// and before Expressive Code, which then finds no `<code>` left to highlight.
const processor = unified({
  rehypePlugins: [
    [rehypeMermaid, { strategy: 'pre-mermaid' }],
    rehypeMdClass,
    [rehypeExternalLinks, { target: '_blank', rel: getExternalLinkRel }],
  ],
  gfm: true,
})

export default defineConfig({
  site,
  // Served by Cloudflare with the webapp (wrangler.jsonc at the repository
  // root), images are optimized by sharp at build time.
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  redirects,
  server: {
    // Fixed so several sites can run side by side on the same machine.
    port: 6101,
  },
  markdown: { processor },
  integrations: [
    // Renders every code block, from the options in ec.config.mjs.
    expressiveCode(),
    // Inherits `markdown.processor` (mdx@8), so `.mdx` files get the same
    // pipeline, Expressive Code included.
    mdx(),
    react(),
    sitemap({
      // Date of the last commit on each page's source, so a crawler (and an agent
      // ranking what to read first) can tell what actually moved since last time.
      serialize: (item) => {
        item.lastmod = contentLastmod(new URL(item.url).pathname)
        return item
      },
      // Exclude root URL (redirects to /en/) to avoid duplicate hreflang entries
      // and the blog index of languages without posts (an empty, unindexed page)
      filter: (page) =>
        page !== `${site}/` &&
        !langs.some((l) => !(config.blogLangs as readonly string[]).includes(l) && page.replace(/\/$/, "") === `${site}/${l}/blog`),
      i18n: {
        defaultLocale: defaultLang,
        locales: Object.fromEntries(langs.map((l) => [l, l])),
      },
    }),
    enrichMd(),
    cloudflareRedirects(),
  ],
  vite: {
    plugins: [
      tailwindcss(),
      // A few webapp components import SVGs as React components. Scope the
      // transform to webapp source so the website's own `.svg` asset imports
      // keep returning URLs/ImageMetadata. Matching plain `.svg` ids (rather
      // than the plugin's default `*.svg?react`) makes the component the
      // default export, as the webapp sources expect.
      svgr({
        include: '**/packages/webapp/**/*.svg',
      }),
    ],
    resolve: {
      // Single instances across the island and the bundled workspace/webapp
      // source, taken from website/node_modules (declared in package.json at the
      // webapp's versions): duplicates would break hooks/contexts/styling.
      dedupe: [
        'react',
        'react-dom',
        'react-router',
        'react-i18next',
        'i18next',
        '@emotion/react',
        '@emotion/styled',
        '@chakra-ui/react',
        '@apollo/client',
      ],
      // Explicit (global) aliases for the workspace source and the webapp's
      // internal specifiers, so imports resolve the same whether they come from
      // the website islands or from within the bundled webapp source.
      alias: [
        { find: '@gql', replacement: `${webappSrc}/graphql.generated.ts` },
        // Before '@rolebase/graph', which would match it as a prefix
        { find: '@rolebase/graph/demo', replacement: graphDemoEntry },
        { find: '@rolebase/graph', replacement: graphEntry },
        { find: /^@rolebase\/shared\//, replacement: `${sharedDir}/` },
        { find: '@rolebase/shared', replacement: sharedDir },
        { find: /^@rolebase\/editor(?=\/|$)/, replacement: editorDir },
        { find: /^@\//, replacement: `${webappSrc}/features/` },
        { find: /^@images\//, replacement: `${webappSrc}/images/` },
        { find: /^@store\//, replacement: `${webappSrc}/store/` },
        { find: /^@utils\//, replacement: `${webappSrc}/utils/` },
        { find: /^src\//, replacement: `${webappSrc}/` },
      ],
    },
  },
  i18n: {
    defaultLocale: defaultLang,
    locales: [...langs],
    routing: {
      prefixDefaultLocale: true,
    },
  },
})
