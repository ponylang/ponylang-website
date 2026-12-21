import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { html, origin, read, routes, rssField, sitemapLocations, sitePath, xml, xmlValues } from './site.js'

const root = process.argv[2]
const paths = new Set(routes(root))
const urls = new Set([...paths].map(path => origin + path))

function checkDiscovery() {
  const data = readFileSync(join(root, 'sitemap.xml'))
  assert.deepEqual(gunzipSync(readFileSync(join(root, 'sitemap.xml.gz'))), data)
  const locations = sitemapLocations(root)
  assert.equal(locations.length, urls.size)
  assert.deepEqual(new Set(locations), urls)
  assert.ok(read(root, 'robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'))
  assert.ok(read(root, 'community/news/index.html').includes('href="/feed_rss_created.xml"'))
}

function isAtomLink(node) {
  const parts = node.name.split(':')
  if (parts.pop() !== 'link') return false
  const key = parts.length ? 'xmlns:' + parts[0] : 'xmlns'
  for (let current = node; current; current = current.parent) {
    const namespace = current.attribs?.[key]
    if (namespace !== undefined) return namespace === 'http://www.w3.org/2005/Atom'
  }
  return false
}

function checkFeed(kind, field) {
  const name = 'feed_json_' + kind + '.json'
  const feed = JSON.parse(read(root, name))
  assert.equal(feed.feed_url, origin + '/' + name)
  const file = 'feed_rss_' + kind + '.xml'
  const rss = xml(root, file)
  const channel = rss('rss > channel')
  const self = channel.children().filter((_, node) => isAtomLink(node))
  assert.equal(self.length, 1)
  assert.equal(self.attr('href'), origin + '/' + file)
  const items = channel.children('item')
  assert.equal(items.length, 20)
  assert.equal(feed.items.length, 20)
  assert.equal(new Set(feed.items.map(post => post.id)).size, 20)
  let last = Infinity
  const timestamp = /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:Z|[+-]\d\d:\d\d)$/
  for (const [index, post] of feed.items.entries()) {
    assert.match(post[field], timestamp, post.id)
    const stamp = Date.parse(post[field])
    const date = post[field].slice(0, 10)
    assert.equal(new Date(date).toISOString().slice(0, 10), date)
    assert.ok(stamp <= last, post.id)
    last = stamp
    const item = items.eq(index)
    const values = key => xmlValues(rss, item.children(), key)
    assert.ok(urls.has(post.id) && post.id.startsWith(origin + '/blog/'), post.id)
    assert.equal(post.url, post.id)
    assert.equal(rssField(item, 'guid').text(), post.id)
    assert.equal(rssField(item, 'link').text(), post.id)
    assert.equal(rssField(item, 'guid').attr('isPermaLink'), 'true')
    assert.equal(rssField(item, 'source').attr('url'), origin + '/' + file)
    assert.equal(rssField(item, 'pubDate').text(), new Date(stamp).toUTCString())
    assert.equal(rssField(item, 'title').text(), post.title)
    assert.equal(rssField(item, 'description').text(), post.content_html)
    assert.deepEqual(values('category'), post.tags)
    assert.deepEqual(values('creator'), post.authors.map(author => author.name))
  }
}

function checkPages() {
  const pages = new Map()
  const errors = new Map()
  function report(key, source) {
    if (!errors.has(key)) errors.set(key, [])
    errors.get(key).push(source)
  }
  let count = 0
  for (const route of paths) {
    const $ = html(root, route, 'index.html')
    const canonical = $('link[rel=canonical]')
    if (canonical.length !== 1 || canonical.attr('href') !== origin + route) {
      report('wrong canonical URL', route)
    }
    const feeds = $('link[rel=alternate]').toArray().map(tag => $(tag).attr('href'))
    assert.deepEqual(feeds.sort(), ['/feed_json_created.json', '/feed_rss_created.xml'], route)
    const ids = new Set($('[id]').toArray().map(tag => $(tag).attr('id')))
    const links = []
    $(':is([href], [src])').not('link[rel=canonical], link[rel=alternate]').each((_, tag) => {
      for (const key of ['href', 'src']) {
        const value = $(tag).attr(key)
        if (value) links.push(value)
      }
    })
    count += links.length
    pages.set(route, {ids, links: links.concat(feeds), children: new Set()})
  }
  const domains = new Set(['ponylang.io', 'www.ponylang.io', 'patterns.ponylang.io', 'tutorial.ponylang.io'])
  for (const [route, page] of pages) {
    for (const link of page.links) {
      const url = new URL(link, 'http://localhost' + route)
      if (domains.has(url.hostname)) report(link, route)
      if (url.hostname !== 'localhost') continue
      const path = sitePath(url)
      const target = pages.get(path)
      if (target) {
        page.children.add(path)
        if (url.hash && !target.ids.has(decodeURIComponent(url.hash.slice(1)))) {
          report(path + url.hash, route)
        }
      } else if (!statSync(join(root, path), {throwIfNoEntry: false})?.isFile()) {
        report(path, route)
      }
    }
  }
  const seen = new Set(['/'])
  for (const path of seen) {
    for (const child of pages.get(path).children) seen.add(child)
  }
  for (const path of paths) if (!seen.has(path)) report(path, 'unreachable from /')
  for (const [target, sources] of errors) console.error(target, 'from', sources[0], '(' + sources.length + ' times)')
  console.log(paths.size, 'pages,', count, 'references,', errors.size, 'invalid destinations')
  if (errors.size) process.exitCode = 1
}

checkDiscovery()
checkFeed('created', 'date_published')
checkFeed('updated', 'date_modified')
console.log('Checked sitemap, robots and feed pairs')
checkPages()
