import { getCollection } from 'astro:content'
import { navigation } from './site/navigation.js'
import { redirects } from './site/redirects.js'
import { downloadable } from './site/pages.js'

export const tree = navigation()
export const entries = await getCollection('pages')
const all = entries.map(entry => entry.data)
const hubs = new Set(['/', '/learn/', '/use/', '/discover/', '/community/',
  '/contribute/', '/blog/', '/faq/', '/learn/tutorial/'])
export const pages = Object.fromEntries(all.filter(page => !hubs.has(page.route))
  .map(page => [page.route, page]))
export const downloads = entries.filter(entry => downloadable(entry.id))
  .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
export const blogEntries = entries.filter(entry => entry.data.kind === 'Blog')
export const {fragments, redirectsFile} = redirects(all, blogEntries.map(entry => entry.data))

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
