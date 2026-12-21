import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { load } from 'cheerio'
import { marked } from 'marked'
import { parse } from 'yaml'
import { html, origin, read, routes, sitePath } from './site.js'

const root = process.argv[2]
const hostname = new URL(origin).hostname
const files = (folder, suffix) => readdirSync(folder, {recursive: true}).filter(f => f.endsWith(suffix))

function checkSamples() {
  let count = 0
  for (const name of files('tutorial/docs', '.md')) {
    const path = name === 'index.md' ? 'introduction' : name.replace(/(\/index)?\.md$/, '')
    const dest = join(root, 'learn/tutorial', path)
    let markdown = read(dest + '.md')
    assert.ok(!markdown.includes('--8<--'), name)
    const $ = html(dest, 'index.html')
    let code = $('.prose pre').toArray().map(node => $(node).text()).join('\n')
    let block = false
    for (const line of read('tutorial/docs', name).split(/\r?\n/)) {
      if (line === '--8<--') {
        block = !block
        continue
      }
      if (!line || !(block || line.startsWith('--8<-- '))) continue
      const spec = line.replace(/^--8<-- /, '').replace(/^"|"$/g, '')
      const [file, start, end] = spec.split(':')
      const lines = read('tutorial/code-samples', file).replace(/\r?\n$/, '').split(/\r?\n/)
      const first = Number(start || 1)
      const last = Number(end || lines.length)
      assert.ok(first >= 1 && first <= last && last <= lines.length, name + ' ' + spec)
      let sample = lines.slice(first - 1, last).join('\n')
      if (start !== undefined) {
        const spaces = [...sample.matchAll(/^[ \t]*(?=\S)/gm)].map(match => match[0].length)
        const indent = Math.min(...spaces)
        if (indent > 0) sample = sample.replace(new RegExp('^[ \\t]{1,' + indent + '}', 'gm'), '')
      }
      sample = sample.trim()
      assert.ok(sample, name + ' ' + spec)
      const inText = markdown.indexOf(sample)
      const inCode = code.indexOf(sample)
      assert.ok(inText >= 0 && inCode >= 0, name + ' ' + spec)
      markdown = markdown.slice(inText + sample.length)
      code = code.slice(inCode + sample.length)
      count++
    }
    assert.ok(!block, name)
  }
  console.log('Checked', count, 'Tutorial sample inclusions')
}

function checkExamples() {
  let count = 0
  for (const file of files('src/properties', '.html')) {
    const page = join(root, 'discover/what-makes-pony-different', file.slice(0, -5))
    const $ = html('src/properties', file)
    const expected = $('.propSource code').toArray().map(block =>
      $(block).find('span').toArray().map(line => $(line).text()).join('\n'))
    assert.ok(expected.length && expected.every(text => text.includes('\n')), file)
    for (const target of [join(page, 'index.html'), page + '.md']) {
      const document = html(target)
      assert.deepEqual(document('.propSource code').toArray().map(block => document(block).text()), expected, target)
    }
    count += expected.length
  }
  console.log('Checked', count, 'Discover examples in HTML and Markdown')
}

function checkMarkup() {
  const page = path => html(root, path, 'index.html')
  const post = page('blog/2025/08/last-week-in-pony---august-17-2025')
  assert.equal(post('img[alt="Red onstage"]').attr('src'), '/assets/red-carolina-codes-august-2025.png')
  const note = page('learn/reference-capabilities')('.prose blockquote').first()
  assert.equal(note.find('a').attr('href'), '/learn/getting-help/')
  const warning = page('use/compiler/custom-ponyc-builds')('.prose blockquote').first()
  assert.match(warning.text(), /Not available on OpenBSD/)
  const details = page('use/cross-compilation/riscv64-linux')('.prose details').first()
  assert.equal(details.find('summary').first().text(), 'GCC version')
  assert.equal(details.find('code').first().text(), 'gcc-10')
  console.log('Checked Markdown image, note, warning and collapsible details')
}

function checkPosts() {
  const $ = html(root, 'blog/archive/index.html')
  const actual = $('#archive li').toArray().map(row => [
    $(row).find('time').attr('datetime'), $(row).find('a').attr('href'),
  ])
  const expected = []
  for (const file of files('docs/blog/posts', '.md')) {
    const {draft, date, slug} = parse(read('docs/blog/posts', file).split(/^---\r?$/m)[1])
    if (draft) continue
    const route = '/blog/' + date.slice(0, 4) + '/' + date.slice(5, 7) + '/' + slug + '/'
    assert.ok(statSync(join(root, route, 'index.html')).isFile(), route)
    expected.push([date.slice(0, 10), route])
  }
  assert.deepEqual(actual.toSorted(), expected.sort())
  const dates = actual.map(([date]) => date)
  assert.deepEqual(dates, dates.toSorted().reverse())
  console.log('Checked', actual.length, 'published post dates and URLs')
}

function checkLinks(name, text) {
  const $ = load(marked.parse(text), {scriptingEnabled: false})
  $('a[href], img[src]').each((_, tag) => {
    const link = $(tag).attr('href') ?? $(tag).attr('src')
    assert.ok(URL.canParse(link), name + ' ' + link)
    const url = new URL(link)
    assert.ok(!['tutorial.ponylang.io', 'patterns.ponylang.io', 'ponylang.io'].includes(url.hostname), name + ' ' + link)
    if (url.hostname !== hostname) return
    let target = join(root, sitePath(url))
    if (statSync(target).isDirectory()) target = join(target, 'index.html')
    assert.ok(statSync(target).isFile(), name + ' ' + link)
    if (url.hash) {
      const id = decodeURIComponent(url.hash.slice(1))
      assert.ok(read(target).includes('id="' + id + '"'), name + ' ' + link)
    }
  })
}

function checkMarkdown() {
  const paths = routes(root).filter(path => /^\/(discover|learn|use|faq)\//.test(path))
    .map(path => path.slice(1, -1) + '.md')
  const index = read(root, 'llms.txt')
  const entries = [...index.matchAll(/\]\(https:\/\/www\.ponylang\.io\/(.+?\.md)\)/g)].map(match => match[1])
  assert.deepEqual(entries.toSorted(), paths.sort())
  const full = read(root, 'llms-full.txt')
  assert.ok(!full.includes('--8<--'))
  const parts = entries.map(name => {
    const text = read(root, name).replace(/\n$/, '')
    assert.ok(text.trim(), name)
    checkLinks(name, text)
    return text
  })
  assert.equal(full, parts.join('\n\n') + '\n')
  checkLinks('llms-full.txt', full)
  console.log('Checked', entries.length, 'Markdown downloads and both llms files')
}

checkPosts()
checkExamples()
checkMarkup()
checkMarkdown()
checkSamples()
