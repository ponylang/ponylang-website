import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { load } from 'cheerio'
import { SaxesParser } from 'saxes'

export const origin = 'https://www.ponylang.io'
export const read = (...parts) => readFileSync(join(...parts), 'utf8')
export const html = (...parts) => load(read(...parts), {scriptingEnabled: false})

export function xml(...parts) {
  const text = read(...parts)
  new SaxesParser({xmlns: true}).write(text).close()
  return load(text, {xml: true})
}

export function routes(root) {
  return readdirSync(root, {recursive: true})
    .filter(file => file === 'index.html' || file.endsWith('/index.html'))
    .map(file => '/' + file.slice(0, -'index.html'.length))
}

export function sitePath(url) {
  const path = decodeURIComponent(url.pathname)
  if (path.split('/').includes('..')) throw new Error('Invalid site path ' + url.href)
  return path
}

export function sitemapLocations(root) {
  const $ = xml(root, 'sitemap.xml')
  const entries = xmlValues($, $('*'), 'loc')
  assert.ok(entries.length, 'Empty sitemap in ' + root)
  return entries
}

export function rssField(item, name) {
  const field = item.children(name)
  assert.equal(field.length, 1, name)
  assert.equal(field.children().length, 0, name)
  return field
}

export function xmlValues($, elements, name) {
  const fields = elements.filter((_, node) => node.name.split(':').at(-1) === name)
  assert.equal(fields.children().length, 0, name)
  return fields.toArray().map(node => $(node).text())
}
