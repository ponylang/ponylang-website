import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, rmSync, symlinkSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { feeds } from '../src/site/feeds.js'
import { postDates } from '../src/site/history.js'
import { followRedirects, origin, parseRules, resolveLink } from '../src/site/links.js'
import { article, markdownLinks, prepare } from '../src/site/pages.js'
import { navPair } from '../src/site/navigation.js'
import { redirects } from '../src/site/redirects.js'
import { expandSamples } from '../src/site/samples.js'

test('drafts need no post metadata', () => {
  assert.equal(article('Docs', 'blog/posts/draft.md', '---\ndraft: true\n---\n# Draft'), undefined)
})

test('post URL uses the month at the publication offset', () => {
  const post = article('Docs', 'blog/posts/a.md', [
    '---', 'title: January', 'authors: [seantallen]', 'slug: january',
    'date: 2021-01-31T23:50:00-05:00', 'categories: [runtime]', '---', 'Hello',
  ].join('\n'))
  assert.equal(post.route, '/blog/2021/01/january/')
  assert.equal(post.date, '2021-01-31')
  assert.deepEqual(post.categories, ['Runtime'])
})

test('Tutorial includes support ranges, blocks and nested paths and reject escapes', t => {
  const dir = mkdtempSync(join(tmpdir(), 'samples-'))
  t.after(() => rmSync(dir, {recursive: true}))
  const root = join(dir, 'examples')
  mkdirSync(root)
  mkdirSync(join(root, 'code'))
  writeFileSync(join(root, 'code/sample'), 'one\n  two\n    three\n')
  writeFileSync(join(dir, 'other'), 'outside')
  symlinkSync('../other', join(root, 'link'))
  const expand = input => expandSamples(input, root)
  assert.equal(expand('--8<-- "code/sample"'), 'one\n  two\n    three')
  assert.equal(expand('--8<--\ncode/sample:2:\n\ncode/sample::1\n--8<--'), 'two\n  three\n\none')
  for (const name of ['../other', 'link', 'code/sample:2:1', 'code/sample:0', 'code/sample:1:4']) {
    assert.throws(() => expand('--8<-- "' + name + '"'), /outside Tutorial|Invalid sample range/)
  }
  assert.throws(() => expand('--8<--\ncode/sample'), /Unresolved/)
})

test('old URLs preserve query strings and fragments and cycles fail', () => {
  const cases = {
    'https://tutorial.ponylang.io/expressions/object-literals.html?h=lambda#lambdas':
      '/learn/tutorial/expressions/object-literals/?h=lambda#lambdas',
    'https://patterns.ponylang.io/code-sharing/notifier.html?h=noti':
      '/use/patterns/code-sharing/notifier/?h=noti',
    'https://tutorial.ponylang.io/assets/logo.png?version=1#logo':
      '/learn/tutorial/assets/logo.png?version=1#logo',
    'https://patterns.ponylang.io/assets/logo.png?version=2#logo':
      '/use/patterns/assets/logo.png?version=2#logo',
    'https://tutorial.ponylang.io/capabilities/trust-boundary.html':
      '/learn/tutorial/object-capabilities/trust-boundary/',
    'https://patterns.ponylang.io/async/index.html': '/use/patterns/asynchronous/',
    'https://www.ponylang.io/community/planet-pony/#2019': '/community/planet-pony/#talks-presentations',
  }
  for (const [url, expected] of Object.entries(cases)) {
    assert.equal(resolveLink(url, {base: origin}, new Map()), expected)
  }
  const cycle = new Map([['/old', '/new'], ['/new', '/old']])
  assert.throws(() => followRedirects('/old', '', '', cycle), /cycle/)
})

test('downloads leave code examples intact', () => {
  const syntax = '[Help](getting-help.md)'
  const samples = '\n\n`' + syntax + '`\n\n```text\n' + syntax + '\n```\n'
  const links = new Map([['getting-help.md', '/learn/getting-help/']])
  assert.equal(markdownLinks(syntax + samples, '/learn/', links),
    '[Help](https://www.ponylang.io/learn/getting-help.md)' + samples)
})

test('links between source trees use the correct HTML and download URLs', () => {
  const chapter = 'tutorial/docs/reference-capabilities/reference-capabilities.md'
  const route = '/learn/tutorial/reference-capabilities/reference-capabilities/'
  const relative = '../../' + chapter
  const page = {
    source: 'docs/learn/reference-capabilities.md', route: '/learn/reference-capabilities/',
    kind: 'Docs', base: origin + '/learn/reference-capabilities.md',
    raw: '[Reference](' + relative + ') [Query](' + relative + '?next=/)',
  }
  const html = prepare(page, '<h1>References</h1><a href="' + relative +
    '">Reference</a> <a href="' + relative + '?next=/">Query</a>', new Map([[chapter, route]]))
  assert.equal(html, '<a href="' + route + '">Reference</a> <a href="' + route + '?next=/">Query</a>')
  assert.equal(page.raw, '[Reference](' + origin + route.slice(0, -1) +
    '.md) [Query](' + origin + route + '?next=/)')
})

test('Git history uses the most recent commit for each file', () => {
  assert.deepEqual(postDates(':100\n\na.md\n:20\n\na.md\nb.md\n'), {'a.md': 100, 'b.md': 20})
})

test('feeds limit by instant and break ties by source path even in reverse input order', () => {
  const posts = Array.from({length: 21}, (_, i) => {
    const day = i + 11
    const data = {
      source: 'docs/blog/posts/' + day + '.md', route: '/blog/2026/01/post-' + day + '/',
      published: '2026-01-' + day + 'T23:50:00-05:00', title: 'Post ' + day,
      categories: ['News'], authors: ['Author'],
    }
    const chapter = 'tutorial/docs/expressions/object-literals.md'
    const link = day === 31 ? '../../../' + chapter + '?h=lambda#lambdas' : '/learn/getting-help/'
    const html = prepare({...data, kind: 'Blog', base: origin + '/blog/posts/test.md'},
      '<p><a href="' + link + '">Help</a></p>\n<!-- more -->\n<p>Body</p>',
      new Map([[chapter, '/learn/tutorial/expressions/object-literals/']]))
    return {data, rendered: {html}}
  })
  const dates = Object.fromEntries(posts.slice(0, -1).map(p => [p.data.source, 1700000000]))
  const files = feeds(posts.toReversed(), dates)
  const created = JSON.parse(files['feed_json_created.json']).items
  const updated = JSON.parse(files['feed_json_updated.json']).items
  assert.deepEqual(created.map(p => p.title), posts.slice(1).reverse().map(p => p.data.title))
  assert.deepEqual(updated.map(p => p.title), ['Post 31', ...posts.slice(0, 19).map(p => p.data.title)])
  assert.equal(created[0].date_published, '2026-01-31T23:50:00-05:00')
  assert.equal(updated[1].date_modified, '2023-11-14T22:13:20+00:00')
  assert.equal(created[0].id, origin + '/blog/2026/01/post-31/')
  assert.equal(created[0].date_modified, '2026-02-01T04:50:00+00:00')
  assert.equal(created[0].content_html,
    '<p><a href="https://www.ponylang.io/learn/tutorial/expressions/object-literals/?h=lambda#lambdas">Help</a></p>')
  assert.equal(created[1].content_html, '<p><a href="https://www.ponylang.io/learn/getting-help/">Help</a></p>')
})

test('Markdown image URLs match the public assets used by Astro', () => {
  const page = {route: '/learn/start/', title: 'Start', kind: 'Docs',
    base: origin + '/learn/start.md', raw: '![Example](../assets/example.png)'}
  const html = prepare(page, '<img alt="Example" src="' + origin + '/assets/example.png">', new Map())
  assert.equal(html, '<img alt="Example" src="/assets/example.png">')
  assert.equal(page.raw, '![Example](' + origin + '/assets/example.png)')
})

test('the history command rejects shallow checkouts', t => {
  const dir = mkdtempSync(join(tmpdir(), 'history-'))
  t.after(() => rmSync(dir, {recursive: true}))
  writeFileSync(join(dir, 'git'), '#!/bin/sh\necho true\n', {mode: 0o755})
  const result = spawnSync('sh', ['scripts/post-history.sh'], {
    env: {PATH: dir + ':' + process.env.PATH}, encoding: 'utf8',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /full history/)
})

test('reject invalid front matter before it changes published dates or hides a post', () => {
  const post = (date, slug = 'example') => article('Docs', 'blog/posts/example.md',
    '---\ntitle: A post\nauthors: [seantallen]\ndate: ' + date + '\nslug: ' + slug + '\n---\nBody')
  const leap = '2024-02-29T12:00:00-04:00'
  assert.equal(post(leap).route, '/blog/2024/02/example/')
  for (const bad of ['2026-02-29T12:00:00-04:00', '2024-02-29T24:00:00Z', '2024-02-29T12:00:00',
    '2024-02-29T12:00:00.123Z']) {
    assert.throws(() => post(bad), /date.*example.md/)
  }
  assert.throws(() => post(leap, '../bad'), /slug.*example.md/)
  assert.throws(() => article('Docs', 'a.md', '---\ndraft: no\n---\nHello'), /draft.*a.md/)
  assert.throws(() => article('Docs', 'a.md', '---\ndraft: true'), /front matter.*a.md/)
})

test('preserve old host URLs, exact rules before wildcards and paged archives', () => {
  const pages = [
    {kind: 'Tutorial', source: 'tutorial/docs/index.md', route: '/learn/tutorial/introduction/'},
    {kind: 'Patterns', source: 'patterns/docs/async/index.md', route: '/use/patterns/asynchronous/'},
  ]
  const posts = Array.from({length: 11}, (_, n) => ({
    title: 'News! ' + n, route: '/blog/2026/01/news-' + n + '/', date: '2026-01-01',
    categories: ['Last Week in Pony'],
  }))
  const {redirectsFile, fragments} = redirects(pages, posts)
  for (const [host, path, route] of [
    ['tutorial', '/', '/learn/tutorial/introduction/'],
    ['patterns', '/async/', '/use/patterns/asynchronous/'],
  ]) {
    const source = 'https://' + host + '.ponylang.io' + path
    assert.ok(redirectsFile.includes(source + 'index.html ' + origin + route + ' 301!\n'))
    assert.ok(redirectsFile.includes(source + 'index.md ' + origin + route.slice(0, -1) + '.md 301!\n'))
  }
  const exact = redirectsFile.indexOf('https://tutorial.ponylang.io/capabilities/trust-boundary.html ')
  assert.ok(exact >= 0 && exact < redirectsFile.indexOf('https://tutorial.ponylang.io/capabilities/* '))
  const ten = redirects(pages, posts.slice(0, 10)).redirectsFile
  for (const [segment, query] of [['', ''], ['archive/2026/', 'year=2026&'],
    ['categories/last-week-in-pony/', 'show=weekly&']]) {
    const next = '/blog/' + segment + 'page/2/ /blog/archive/?' + query + 'page=2 301!'
    assert.ok(redirectsFile.includes(next))
    assert.ok(!ten.includes(next))
  }
  assert.equal(fragments['/blog/']['news-5'], posts[5].route)
  assert.throws(() => redirects(pages, [posts[0], posts[0]]), /Ambiguous/)
  const conflict = {...pages[0], route: '/different/'}
  assert.throws(() => redirects([...pages, conflict], []), /Conflicting redirect/)
})

test('reject malformed redirects and ambiguous navigation entries', () => {
  assert.deepEqual(parseRules('# comment\n/old /new 301!  '), [['/old', '/new', '301!']])
  for (const line of ['/old', '/old /new', '/old /new 301! extra']) {
    assert.throws(() => parseRules('# comment\n' + line), /_redirects:2/)
  }
  assert.throws(() => navPair({A: [], B: []}, 'tutorial/nav.yml'), /tutorial\/nav.yml/)
})

test('unknown authors cannot fall back to object properties', () => {
  for (const key of ['missing', 'constructor']) {
    const text = '---\nslug: author\ndate: 2026-03-01T04:00:00Z\nauthors: [' + key + ']\n---\nPost'
    assert.throws(() => article('Docs', 'blog/posts/author.md', text), /Unknown author.*author.md/)
  }
})

test('the newest instant wins the cutoff even on an earlier local date', () => {
  const posts = Array.from({length: 21}, (_, i) => ({
    data: {
      source: 'post-' + i + '.md', route: '/blog/2026/01/post-' + i + '/',
      published: '2026-01-03T12:00:00Z', title: 'Post ' + i,
      authors: ['Author'], categories: [], description: 'A & B < C',
    },
    rendered: {html: '<p>Different excerpt</p><!-- more -->'},
  }))
  posts[0].data.published = '2026-01-01T23:50:00-05:00'
  posts[1].data.published = '2026-01-02T01:00:00+01:00'
  const items = JSON.parse(feeds(posts, {})['feed_json_created.json']).items
  assert.equal(items.at(-1).title, 'Post 0')
  assert.equal(items.at(-1).content_html, 'A &amp; B &lt; C')
  delete posts[0].data.description
  posts[0].rendered.html = '<p>No marker</p>'
  assert.throws(() => feeds(posts, {}), /Missing excerpt in post-0.md/)
})
