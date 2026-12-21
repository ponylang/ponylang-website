import { local, origin, resolveLink, rules, sites, tutorialRules } from './links.js'
import { downloadable } from './pages.js'

function legacySlug(text) {
  return text.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/[\s-]+/g, '-')
}

function archives(posts, add) {
  const counts = new Map([['', posts.length]])
  const count = key => counts.set(key, (counts.get(key) ?? 0) + 1)
  for (const post of posts) {
    count('archive/' + post.date.slice(0, 4))
    for (const tag of post.categories) count('categories/' + legacySlug(tag))
  }
  for (const [key, total] of counts) {
    const params = new URLSearchParams()
    const [kind, value] = key.split('/')
    if (kind === 'archive') params.set('year', value)
    if (kind === 'categories') params.set('show', value === 'last-week-in-pony' ? 'weekly' : value)
    for (let n = key ? 1 : 2; n <= Math.ceil(total / 10); n++) {
      let path = local('blog/' + key)
      if (n > 1) {
        path += 'page/' + n + '/'
        params.set('page', n)
      }
      const destination = '/blog/archive/?' + params
      add(path, destination)
      add(path + 'index.html', destination)
    }
  }
}

export function redirects(pages, posts) {
  const sources = new Map(pages.map(page => [page.source, page.route]))
  const targets = new Map()
  const fragments = {}
  function add(from, to, status = '301!') {
    const rule = from + ' ' + to + ' ' + status + '\n'
    if (from === to || (targets.has(from) && targets.get(from) !== rule)) {
      throw new Error('Conflicting redirect ' + rule)
    }
    targets.set(from, rule)
  }

  for (const kind of ['Tutorial', 'Patterns']) {
    const {host, folder, prefix} = sites[kind]
    for (const page of pages) {
      if (page.kind !== kind || !page.source) continue
      const path = host + page.source.slice(folder.length, -3)
      add(path + '.html', origin + page.route)
      add(path + '.md', origin + page.route.slice(0, -1) + '.md')
      add(path.replace(/\/index$/, '/'), origin + page.route)
    }
    if (kind === 'Tutorial') {
      for (const [old, next] of tutorialRules) {
        add(host + old, old.endsWith('*') ? host + next :
          origin + resolveLink(old, {base: host}, sources))
      }
    }
    for (const name of ['llms.txt', 'llms-full.txt', 'sitemap.xml', 'sitemap.xml.gz', 'robots.txt']) {
      add(host + '/' + name, origin + '/' + name)
    }
    add(host + '/assets/*', origin + prefix + '/assets/:splat')
  }

  const resolve = path => resolveLink(path, {base: origin}, sources)
  for (const [source, target, status] of rules) {
    const [path, fragment] = source.split('#')
    if (path === '/faq/comparisons/') {
      if (!fragment) add(path, '/faq/about-pony/?from=comparisons', status)
    } else if (fragment) {
      const base = resolve(path).split('#')[0]
      fragments[base] ??= {}
      fragments[base][fragment] = resolve(target)
    } else {
      add(source, target, status)
    }
  }
  for (const {route} of pages) {
    if (downloadable(route)) add(route + 'index.md', route.slice(0, -1) + '.md')
  }
  archives(posts, add)
  fragments['/'] = {
    ...fragments['/'],
    'start-learning': '/learn/',
    'why-pony': '/discover/why-pony/',
    'why-not-pony': '/discover/why-not-pony/',
    'ponys-design-philosophy': '/discover/pony-philosophy/',
  }
  const blog = Object.create(null)
  for (const post of posts) {
    const key = legacySlug(post.title)
    if (key in blog) throw new Error('Ambiguous blog heading ' + key)
    blog[key] = post.route
  }
  fragments['/blog/'] = fragments['/blog/archive/'] = blog
  return {fragments, redirectsFile: [...targets.values()].join('')}
}
