import { readFileSync } from 'node:fs'

export const { pages, tree, fragments } = JSON.parse(readFileSync('content.json', 'utf8'))

export const posts = Object.values(pages).filter(page => page.date)
  .sort((a, b) => Date.parse(b.published) - Date.parse(a.published))

export const weekly = 'Last Week in Pony'
export const isWeekly = post => post.categories.includes(weekly)
export const topic = name => name === weekly ? 'weekly' : name.toLowerCase().replaceAll(' ', '-')
export const archive = (category = 'all', year = '') => {
  const params = new URLSearchParams()
  if (category !== 'all') params.set('show', category)
  if (year) params.set('year', year)
  return '/blog/archive/' + (params.size ? '?' + params : '')
}
const dateFormat = new Intl.DateTimeFormat('en-US', {dateStyle: 'long', timeZone: 'UTC'})
export const displayDate = post => dateFormat.format(new Date(post.date))

export function ancestors(route) {
  const result = []
  for (let item = pages[route]; item?.parent; item = pages[item.parent]) {
    const parent = pages[item.parent]
    if (parent) result.unshift({path: parent.route, name: parent.label || parent.title})
    else if (item.parent === '/learn/tutorial/') {
      result.unshift({path: item.parent, name: 'Tutorial'})
    }
  }
  return result
}

export const href = node => '/' + node.path + '/'
export function flatten(nodes) {
  return nodes.flatMap(node => [node, ...flatten(node.children || [])])
}
