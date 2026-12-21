import { defineCollection } from 'astro:content'
import { loadPages } from './site/pages.js'

export const collections = {
  pages: defineCollection({loader: {name: 'pony-pages', load: loadPages}}),
}
