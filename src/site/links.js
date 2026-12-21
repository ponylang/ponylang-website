import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { parse } from 'yaml'

export const origin = 'https://www.ponylang.io'
export const sites = {
  Docs: {folder: 'docs', host: origin, prefix: ''},
  Tutorial: {folder: 'tutorial/docs', host: 'https://tutorial.ponylang.io', prefix: '/learn/tutorial'},
  Patterns: {folder: 'patterns/docs', host: 'https://patterns.ponylang.io', prefix: '/use/patterns'},
}

export const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
export const yaml = file => parse(read(file))
export const tutorialRules = Object.entries(yaml('scripts/tutorial-links.yml'))
  .sort(([a], [b]) => Number(a.endsWith('*')) - Number(b.endsWith('*')))
export function parseRules(text) {
  const result = []
  for (const [i, line] of text.split('\n').entries()) {
    if (!/^(\/|https:\/\/)/.test(line)) continue
    const fields = line.trim().split(/\s+/)
    if (fields.length !== 3) throw new Error('Expected three fields at docs/_redirects:' + (i + 1))
    result.push(fields)
  }
  return result
}

export const rules = parseRules(read('docs/_redirects'))
const redirects = new Map(rules.map(([from, to]) => [from.replace('/#', '#').replace(/\/$/, ''), to]))

export function local(path) {
  const name = path.replace(/^\/+|\/+$/g, '')
  return name ? '/' + name + '/' : '/'
}
const stem = path => path.replace(/\/+$/, '').replace(/\.(html|md)$/, '').replace(/\/index$/, '')

export function routeFor(site, path, introduction = false) {
  let name = stem(path)
  if (site === sites.Patterns) name = name.replace(/^\/async(?=\/|$)/, '/asynchronous')
  if (site === sites.Tutorial && !name && introduction) name = '/introduction'
  return local(site.prefix + name)
}

const oldBlogAnchors = new Map([
  ['#we-re-migrating-container-images-from-dockerhub-to-github-container-registry',
    '#were-migrating-container-images-from-dockerhub-to-github-container-registry'],
  ['#stdlib-ponylang-io-improved', '#stdlibponylangio-improved'],
  ['#we-ve-broken-documentation-generation', '#weve-broken-documentation-generation'],
])

export function followRedirects(path, query, fragment, aliases = redirects) {
  const seen = new Set()
  while (true) {
    const key = path.replace(/\/+$/, '')
    if (seen.has(key + fragment)) throw new Error('Redirect cycle at ' + key + fragment)
    seen.add(key + fragment)
    if (key === '/use/pony-performance-cheatsheet' && fragment === '#avoid-error') {
      return 'https://github.com/ponylang/ponylang-website/blob/' +
        '49195efe459a6aa12ebc47caf3115c3ad6faef3b/content/reference/pony-performance-cheatsheet.md#L279'
    }
    let dest = aliases.get(key)
    if (fragment && aliases.has(key + fragment)) {
      dest = aliases.get(key + fragment)
      fragment = ''
    } else if (!dest && path.startsWith('/reference/')) {
      dest = path.replace('/reference/', '/use/')
    }
    if (!dest) return local(stem(path)) + query + fragment
    if (/^https?:/.test(dest)) return dest
    const [next, anchor] = dest.split('#')
    path = next
    if (anchor) fragment = '#' + anchor
  }
}

export function resolveLink(raw, page, sources) {
  if (!raw || raw.startsWith('#')) return raw
  if (raw.endsWith('/feed_rss_created.xml')) return '/feed_rss_created.xml'
  if (page.kind === 'Tutorial' && raw === 'https://github.com/ponylang/ponyc/blob/main/INSTALL.md') {
    return '/learn/installing-pony/'
  }
  const url = new URL(raw, page.base)
  let {hostname, search, hash} = url
  if (page.source && !/^(?:[a-z][\w+.-]*:|[/?#])/i.test(raw)) {
    const relative = decodeURIComponent(raw.split(/[?#]/)[0])
    const route = sources.get(posix.join(posix.dirname(page.source), relative))
    if (route) return route + search + hash
  }
  const tutorial = hostname === 'tutorial.ponylang.io'
  const patterns = hostname === 'patterns.ponylang.io'
  if (!tutorial && !patterns && !/^(www\.)?ponylang\.(io|org)$/.test(hostname)) return raw
  let path = decodeURIComponent(url.pathname)
  if (tutorial) {
    for (const [from, to] of tutorialRules) {
      if (path === from || (from.endsWith('*') && path.startsWith(from.slice(0, -1)))) {
        path = to.replace(':splat', path.slice(from.length - 1))
        break
      }
    }
  }
  if (tutorial || patterns) {
    const site = tutorial ? sites.Tutorial : sites.Patterns
    const route = path.startsWith('/assets/') ? site.prefix + path : routeFor(site, path, Boolean(hash))
    return route + search + hash
  }
  const route = sources.get('docs' + path)
  if (route) return route + search + hash
  if (/^\/(media|assets)\/|\.(pdf|bash|sh)$/.test(path)) return path + search + hash
  if (/^\/blog\/categories\/last-week-in-pony\/?$/.test(path)) return '/blog/archive/?show=weekly'
  if (/^\/use\/debugging\/custom-ponyc-builds\/?$/.test(path)) path = '/use/compiler/custom-ponyc-builds/'
  if (/^\/community\/planet-pony\/?$/.test(path) && hash === '#2019') hash = '#talks-presentations'
  if (path.startsWith('/blog/')) hash = oldBlogAnchors.get(hash) ?? hash
  return followRedirects(path, search, hash)
}
