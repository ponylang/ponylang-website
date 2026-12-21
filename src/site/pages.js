import { readdirSync } from 'node:fs'
import { load } from 'cheerio'
import { parse } from 'yaml'
import { origin, read, resolveLink, routeFor, sites, yaml } from './links.js'
import { attachNavigation, navigation } from './navigation.js'
import { expandSamples } from './samples.js'

const authors = yaml('docs/blog/.authors.yml').authors
export const downloadable = route => /^\/(learn|use|discover|faq)\//.test(route)

export function article(kind, name, text) {
  const site = sites[kind]
  const source = site.folder + '/' + name
  const header = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)
  if (!header && text.startsWith('---\n')) throw new Error('Invalid front matter in ' + source)
  const meta = header ? parse(header[1]) : {}
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
    throw new Error('Invalid front matter in ' + source)
  }
  if ('draft' in meta && typeof meta.draft !== 'boolean') {
    throw new Error('Use true or false for draft in ' + source)
  }
  if (meta.draft) return
  let raw = header ? text.slice(header[0].length) : text
  if (kind === 'Tutorial') raw = expandSamples(raw)
  const base = site.host + '/' + name
  const route = routeFor(site, '/' + name, kind === 'Tutorial')
  const page = {source, base, raw, kind, route, title: meta.title}
  if (!name.startsWith('blog/posts/')) return page

  const {date: published, slug, description} = meta
  const timestamp = /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:Z|[+-]\d\d:\d\d)$/
  const date = typeof published === 'string' ? published.slice(0, 10) : ''
  if (!timestamp.test(published) || !Number.isFinite(Date.parse(published)) ||
      new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid publication date in ' + source)
  }
  if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9.-]*$/.test(slug)) {
    throw new Error('Invalid slug in ' + source)
  }
  if (!Array.isArray(meta.authors) || !meta.authors.length) throw new Error('Missing authors in ' + source)
  const names = meta.authors.map(key => {
    if (typeof key !== 'string' || !Object.hasOwn(authors, key)) {
      throw new Error('Unknown author ' + key + ' in ' + source)
    }
    return authors[key].name
  })
  return {
    ...page, kind: 'Blog', date, published, description,
    route: '/blog/' + date.slice(0, 7).replace('-', '/') + '/' + slug + '/',
    authors: names,
    categories: (meta.categories ?? []).map(key => key === 'runtime' ? 'Runtime' : key),
  }
}

export function markdownLinks(text, route, links, base) {
  const syntax = /^ *```[\s\S]*?^ *``` *$|`[^`\n]*`|(\]\(|(?:href|src)=["'])([^"')\s]+(?:\(\)[^"')\s]*)?)/gm
  return text.replace(syntax, (match, prefix, url) => {
    if (!url) return match
    let target = links.get(url)
    if (!target && base && URL.canParse(url, base)) target = links.get(new URL(url, base).href)
    if (!target) return match
    if (target.startsWith('#')) target = route + target
    if (downloadable(target) && !/[?#]/.test(target) && target.endsWith('/')) {
      target = target.slice(0, -1) + '.md'
    }
    return prefix + origin + target
  })
}

export function prepare(page, html, sources) {
  const $ = load(html, {}, false)
  const links = new Map()
  for (const key of ['href', 'src']) {
    $('[' + key + ']').each((_, tag) => {
      const original = $(tag).attr(key)
      const target = resolveLink(original, page, sources)
      $(tag).attr(key, target)
      if (/^[/#]/.test(target)) links.set(original, target)
    })
  }
  if (downloadable(page.route)) page.raw = markdownLinks(page.raw, page.route, links, page.base)
  $('pre.astro-code').removeAttr('tabindex')
  $('.propExperiment input').attr('autocomplete', 'off')
  $('pre > code.language-mermaid').each((_, block) => {
    $(block).parent().addClass('mermaid').text($(block).text())
  })
  page.diagrams = $('.mermaid').length > 0
  const h1 = $('h1').first()
  if (page.kind !== 'Blog' && h1.length) {
    page.title = h1.text().trim()
    page.anchor = h1.attr('id')
    h1.remove()
  }
  if (!page.title) throw new Error('Missing title for ' + page.route)
  page.outline = $('h2[id], h3[id]').toArray().map(tag => ({
    level: tag.name, id: $(tag).attr('id'), title: $(tag).text().trim(),
  }))
  const summary = $('p').first().text().trim().replace(/\s+/g, ' ') || page.title
  page.summary = page.description || (summary.length <= 240 ? summary :
    summary.slice(0, 239).replace(/ [^ ]*$/, '') + '…')
  if (page.parent === '/learn/tutorial/') page.title = page.label
  return $.html()
}

export async function loadPages({store, renderMarkdown}) {
  const pages = new Map()
  const sources = new Map()
  for (const [kind, site] of Object.entries(sites)) {
    for (const name of readdirSync(site.folder, {recursive: true}).sort()) {
      if (!name.endsWith('.md')) continue
      const page = article(kind, name, read(site.folder + '/' + name))
      if (!page) continue
      if (pages.has(page.route)) throw new Error('Duplicate route ' + page.route)
      pages.set(page.route, page)
      sources.set(page.source, page.route)
    }
  }
  attachNavigation(pages, navigation())
  store.clear()
  for (const page of pages.values()) {
    const {base, html, raw} = page
    const rendered = html === undefined ?
      await renderMarkdown(raw, {fileURL: new URL(base)}) : {html}
    rendered.html = prepare(page, rendered.html, sources)
    const {raw: markdown, html: original, ...data} = page
    const body = downloadable(page.route) ? markdown : undefined
    store.set({id: page.route, data, body, rendered})
  }
}
