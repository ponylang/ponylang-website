import { dirname } from 'node:path'
import { local, origin, read, routeFor, sites, yaml } from './links.js'

export function navPair(entry, file) {
  const pairs = Object.entries(entry)
  if (pairs.length !== 1) throw new Error('Expected one title per entry in ' + file)
  return pairs[0]
}

export function navigation() {
  const tree = yaml('scripts/navigation.yml')
  for (const site of [sites.Tutorial, sites.Patterns]) {
    const chapters = []
    if (site === sites.Tutorial) {
      chapters.push({path: 'learn/tutorial/introduction', label: 'Introduction'})
    }
    const path = name => routeFor(site, '/' + name).slice(1, -1)
    const file = dirname(site.folder) + '/nav.yml'
    for (const entry of yaml(file).nav.slice(1)) {
      const [label, items] = navPair(entry, file)
      const [overview, ...lessons] = items.map(item => navPair(item, file))
      const children = lessons.map(([label, name]) => ({label, path: path(name)}))
      chapters.push({label, path: path(overview[1]), children})
    }
    tree[site.prefix.slice(1)] = chapters
  }
  return tree
}

export function attachNavigation(pages, tree) {
  function visit(section, nodes, parent) {
    for (const node of nodes) {
      const {path, label, intro, children} = node
      const route = local(path)
      let page = pages.get(route)
      if (intro !== undefined || parent === '/discover/what-makes-pony-different/') {
        if (page) throw new Error('Duplicate page ' + route)
        const html = intro !== undefined ? '<p>' + intro + '</p>' :
          read('src/properties/' + path.split('/').at(-1) + '.html')
        const raw = intro !== undefined ? '# ' + label + '\n\n' + html : html
        page = {route, title: label, kind: 'Docs', base: origin, html, raw}
        pages.set(route, page)
      }
      if (!page) throw new Error('Missing navigation target ' + route)
      Object.assign(page, {parent, label, section})
      if (children) visit(section, children, route)
    }
  }
  for (const [section, nodes] of Object.entries(tree)) visit(section, nodes, local(section))
  const route = '/learn/tutorial/'
  const title = 'Pony tutorial'
  const chapters = tree['learn/tutorial'].map(({label, path}) => '- [' + label + '](' + origin + '/' + path + '.md)')
  pages.set(route, {route, title, kind: 'Tutorial', raw: '# ' + title + '\n\n' + chapters.join('\n'), html: '', base: origin})
}
