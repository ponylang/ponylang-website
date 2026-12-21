import { cpSync } from 'node:fs'
import { defineConfig } from 'astro/config'
import { satteri } from '@astrojs/markdown-satteri'
import pony from './src/grammar/pony.json' with { type: 'json' }

const theme = {
  name: 'pony-site',
  type: 'dark',
  colors: { 'editor.foreground': '#fff3dc', 'editor.background': '#322a23' },
  tokenColors: [
    { scope: ['keyword', 'storage', 'entity.name.tag'], settings: {foreground: '#ffc369'} },
    { scope: ['string', 'constant'], settings: {foreground: '#bcdfa6'} },
    { scope: ['comment'], settings: {foreground: '#d4c4af', fontStyle: 'italic'} },
    { scope: ['entity.name', 'support'], settings: {foreground: '#a4dced'} },
  ],
}

const publicImages = {
  name: 'public-images',
  image(node, ctx) {
    // Publish images at their original URLs so old posts and downloads share them.
    if (!URL.canParse(node.url)) {
      ctx.setField(node, 'url', new URL(node.url, ctx.fileURL).href)
    }
  },
}

const scripts = 'contribute/developer-resources/performance-testing-scripts'
const assets = {
  'docs/assets': 'assets',
  'docs/media': 'media',
  ['docs/' + scripts]: scripts,
  'docs/benchmarks_all.pdf': 'benchmarks_all.pdf',
  'docs/robots.txt': 'robots.txt',
  'tutorial/docs/assets': 'learn/tutorial/assets',
  'tutorial/LICENSE': 'learn/tutorial/license.txt',
  'patterns/docs/assets': 'use/patterns/assets',
  'patterns/LICENSE.md': 'use/patterns/license.txt',
  'node_modules/mermaid/dist/mermaid.min.js': 'mermaid/dist/mermaid.min.js',
  'node_modules/mermaid/LICENSE': 'mermaid/LICENSE',
}

export default defineConfig({
  markdown: {
    processor: satteri({features: {headingAttributes: true}, mdastPlugins: [publicImages]}),
    syntaxHighlight: {type: 'shiki', excludeLangs: ['mermaid', 'error', 'terminal']},
    shikiConfig: {langs: [pony], theme, langAlias: {C: 'c'}},
  },
  integrations: [{
    name: 'site-assets',
    hooks: {
      'astro:build:done'({dir}) {
        for (const [source, target] of Object.entries(assets)) {
          cpSync(source, new URL(target, dir), {recursive: true})
        }
      },
    },
  }],
})
