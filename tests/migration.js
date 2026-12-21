import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium, expect } from '@playwright/test'
import { load } from 'cheerio'
import { html, read, rssField, sitemapLocations, xml, xmlValues } from './site.js'

const {positionals, values} = parseArgs({
  allowPositionals: true,
  options: {audit: {type: 'string'}, port: {type: 'string', default: '4330'}},
})
const [root, legacy] = positionals
const {audit} = values
const base = Number(values.port)
if (!root || positionals.length > 2 || legacy === '' || audit === '' || (audit && !legacy) ||
    !Number.isInteger(base) || base < 1 || base > 65533) {
  throw new Error('Usage: node tests/migration.js OUTPUT [LEGACY [--audit AUDIT]] [--port PORT]')
}

const sites = ['website', 'tutorial', 'patterns']
const hosts = ['www.ponylang.io', 'tutorial.ponylang.io', 'patterns.ponylang.io']
const origins = hosts.map((_, offset) => new URL('http://127.0.0.1:' + (base + offset)).origin)
const home = origins[0]

function local(source) {
  const url = new URL(source)
  const index = hosts.indexOf(url.hostname)
  assert.ok(index >= 0, source)
  return origins[index] + url.pathname + url.search + url.hash
}

async function request(url) {
  assert.ok(origins.includes(new URL(url).origin), url)
  const response = await fetch(url, {redirect: 'manual', signal: AbortSignal.timeout(10000)})
  const location = response.headers.get('location')
  return {
    status: response.status,
    target: location && new URL(location, url).href,
    data: Buffer.from(await response.arrayBuffer()),
  }
}

async function follow(source) {
  let url = source
  const seen = new Set()
  while (!seen.has(url)) {
    if (seen.size > 20) throw new Error('Too many redirects from ' + source)
    seen.add(url)
    const {status, target, data} = await request(url)
    if (status === 200) return {url, data}
    assert.ok([301, 307].includes(status) && target, url + ' returned ' + status)
    url = target
  }
  throw new Error('Redirect loop at ' + url)
}

function postLinks($, source) {
  const links = $('h2[id] > a.toclink[href]').toArray()
  assert.ok(links.length, source)
  return links.map(link => [$(link).parent().attr('id'), new URL($(link).attr('href'), source).pathname])
}

const moved = new Set(['why-pony', 'why-not-pony', 'start-learning', 'ponys-design-philosophy'])

async function checkPages() {
  const listings = new Map()
  let count = 0
  let headings = 0
  let posts = 0
  for (const site of sites) {
    const old = join(legacy, site, 'site')
    for (const source of sitemapLocations(old)) {
      const path = new URL(source).pathname
      const file = join(old, path)
      const original = statSync(file).isDirectory() ? html(file, 'index.html') : html(file)
      const {url, data} = await follow(local(source))
      const {pathname: route, origin} = new URL(url)
      assert.equal(origin, home)
      count++
      const text = data.toString()
      let aliases = {}
      if (route === '/blog/' || route === '/blog/archive/') {
        aliases = JSON.parse(text.match(/const aliases = (\{.*?\});/)[1])
        const expected = []
        for (const [key, destination] of postLinks(original, source)) {
          assert.equal(aliases[key], destination, source + '#' + key)
          expected.push(destination)
          posts++
        }
        if (route === '/blog/archive/') {
          assert.ok(path.startsWith('/blog/') && !listings.has(url), source)
          const {status, target} = await request(local(source + 'index.html'))
          assert.equal(status, 301, source)
          assert.equal(target, url)
          assert.equal(original('h1[id]').length, 1, source)
          listings.set(url, {heading: original('h1').attr('id'), expected})
          continue
        }
      }
      let expected = path
      if (site !== 'website') {
        const suffix = path.replace(/\.html$/, '').replace(/index$/, '')
        expected = site === 'tutorial'
          ? '/learn/tutorial' + (suffix === '/' ? '/introduction' : suffix)
          : '/use/patterns' + suffix.replace('/async/', '/asynchronous/')
        expected = expected.replace(/\/*$/, '/')
      }
      assert.equal(route, expected, source)
      const page = load(text)
      const ids = page('[id]').toArray().map(node => page(node).attr('id'))
      for (const heading of original(':header[id]')) {
        const id = original(heading).attr('id')
        if (path === '/' && moved.has(id)) continue
        if (path === '/blog/' && Object.hasOwn(aliases, id)) continue
        assert.equal(ids.filter(value => value === id).length, 1, url + '#' + id)
        headings++
      }
    }
  }
  console.log('Checked', count, 'sitemap URLs,', headings, 'retained headings and', posts, 'post links')
  return listings
}

async function checkBrowser(listings) {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM})
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 800}})
    // Playwright calls the route handler only for the first URL in a redirect chain.
    const session = await page.context().newCDPSession(page)
    session.on('Fetch.requestPaused', ({requestId, request}) => {
      if (origins.includes(new URL(request.url).origin)) {
        return session.send('Fetch.continueRequest', {requestId})
      }
      return session.send('Fetch.failRequest', {requestId, errorReason: 'BlockedByClient'})
    })
    await session.send('Fetch.enable')
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    for (const [url, {heading, expected}] of listings) {
      await page.goto(url)
      await expect(page.locator('#archive .controls')).toBeVisible()
      await expect(page.locator('h1')).toHaveId(heading)
      const actual = await page.locator('#archive li:visible a').evaluateAll(links => links.map(a => a.pathname))
      assert.deepEqual(actual, expected, url)
    }
    if (legacy) console.log('Checked post order on', listings.size, 'archive pages')
    const samples = [
      [0, '/#start-learning', '/learn/'],
      [0, '/#why-pony', '/discover/why-pony/'],
      [0, '/#why-not-pony', '/discover/why-not-pony/'],
      [0, '/#ponys-design-philosophy', '/discover/pony-philosophy/'],
      [0, '/faq/comparisons/', '/faq/about-pony/#erlang-elixir-comparison'],
      [0, '/faq/comparisons/#pony-actors-lightweight', '/faq/runtime/#pony-actors-lightweight'],
      [0, '/faq/#Foo%28%29-create-apply', '/faq/code/#Foo()-create-apply'],
      [0, '/faq/#green-threads', '/faq/runtime/#green-threads'],
      [0, '/reference/#performance', '/use/performance/'],
      [0, '/reference/#coverage', '/use/testing/'],
      [0, '/community/#papers', '/learn/papers/'],
      [1, '/index.html#help-us', '/learn/tutorial/introduction/#help-us'],
      [1, '/c-ffi/calling-c.html#ffi-functions-raising-errors',
             '/learn/tutorial/c-ffi/calling-c/#ffi-functions-raising-errors'],
      [2, '/code-sharing/index.html#mixin', '/use/patterns/code-sharing/#mixin'],
    ]
    if (legacy) {
      for (const path of ['', 'categories/last-week-in-pony/page/2/', 'archive/2017/']) {
        const source = '/blog/' + path
        const original = html(legacy, 'website/site', source, 'index.html')
        for (const [key, destination] of postLinks(original, home + source)) {
          samples.push([0, source + '#' + key, destination])
        }
      }
    }
    for (const [offset, old, expected] of samples) {
      await page.goto(origins[offset] + old, {waitUntil: 'commit'})
      await expect(page).toHaveURL(home + expected)
      if (expected.includes('#')) await expect(page.locator('[id="' + expected.split('#')[1] + '"]')).toHaveCount(1)
    }
    await page.reload()
    await expect(page).toHaveURL(home + samples.at(-1)[2])
    assert.deepEqual(errors, [])
    console.log('Checked', samples.length, 'browser bookmarks')
  } finally {
    await browser.close()
  }
}

function checkFeeds() {
  for (const variant of ['created', 'updated']) {
    const json = 'feed_json_' + variant + '.json'
    const captured = JSON.parse(read(audit, json)).items
    const actual = JSON.parse(read(root, json)).items
    assert.equal(captured.length, 20)
    assert.equal(actual.length, 20)
    for (const [index, item] of captured.entries()) {
      for (const key of ['id', 'url', 'title', 'tags', 'authors', 'content_html', 'date_modified', 'date_published']) {
        assert.ok(Object.hasOwn(item, key), key)
        assert.deepEqual(actual[index][key], item[key], json + ' ' + key + ' ' + item.id)
      }
    }
    const file = 'feed_rss_' + variant + '.xml'
    function items(dir) {
      const $ = xml(dir, file)
      const entries = $('rss > channel > item')
      assert.equal(entries.length, 20)
      return entries.toArray().map(node => {
        const item = $(node)
        const published = rssField(item, 'pubDate').text()
        assert.match(published, /^\w{3}, \d{1,2} \w{3} \d{4} \d\d:\d\d:\d\d (?:GMT|[+-]\d{4})$/)
        const date = Date.parse(published)
        assert.ok(Number.isFinite(date))
        const source = rssField(item, 'source').attr()
        assert.ok(source)
        const text = key => rssField(item, key).text()
        return {date, source, guid: text('guid'), link: text('link'), title: text('title'),
          categories: xmlValues($, item.children(), 'category'),
          authors: xmlValues($, item.children(), 'creator'), description: text('description')}
      })
    }
    assert.deepEqual(items(root), items(audit), file)
  }
  console.log('Checked four feeds against captures')
}

async function checkDownloads() {
  const downloads = read(audit, 'downloads.tsv').trimEnd().split(/\r?\n/)
  for (const line of downloads) {
    const [kind, old, path] = line.split('\t')
    const expected = old === 'https://tutorial.ponylang.io/index.md' ? '/learn/tutorial/introduction.md' : path
    const {url, data} = await follow(local(old))
    assert.equal(url, home + expected, old)
    assert.ok(data.length, old)
    assert.deepEqual(data, readFileSync(join(root, expected)), old)
    if (kind === 'file') {
      const {hostname, pathname} = new URL(old)
      const site = sites[hosts.indexOf(hostname)]
      assert.deepEqual(data, readFileSync(join(legacy, site, 'site', pathname)), old)
    }
  }
  console.log('Checked', downloads.length, 'old download URLs')
}

async function checkAliases() {
  for (const [source, expected] of [
    ['/index.xml', '/feed_rss_created.xml'], ['/blog/index.xml', '/feed_rss_created.xml'],
    ['/images/logo.png', '/assets/logo.png'], ['/reference/', '/use/debugging/'],
    ['/categories/release/index.xml', 'https://github.com/ponylang/ponyc/releases.atom'],
  ]) {
    const {status, target} = await request(home + source)
    assert.equal(status, source === '/reference/' ? 307 : 301, source)
    const dest = source === '/reference/' ? (await follow(home + source)).url : target
    assert.equal(dest, new URL(expected, home).href, source)
  }
  assert.equal((await request(home + '/discover/what-is-pony/')).status, 307)
  for (const [source, target] of [
    ['/capabilities/object-capabilities.html', '/object-capabilities/'],
    ['/capabilities/aliasing.html', '/reference-capabilities/aliasing/'],
  ]) {
    const {url} = await follow(local('https://tutorial.ponylang.io' + source))
    assert.equal(url, home + '/learn/tutorial' + target)
  }
  const {status, data} = await request(home + '/missing-article/')
  assert.equal(status, 404)
  assert.ok(data.includes('href="/site-map/"'))
  console.log('Checked alias precedence, status codes and missing pages')
}

const served = await request(home + '/index.html')
assert.equal(served.status, 200)
assert.ok(served.data.equals(readFileSync(join(root, 'index.html'))), 'Preview does not match ' + root)
await checkAliases()
if (audit) {
  checkFeeds()
  await checkDownloads()
}
await checkBrowser(legacy ? await checkPages() : new Map())
