import { load } from 'cheerio'
import { origin } from './links.js'

export function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function excerpt(post, html) {
  if (post.description) return escape(post.description)
  const cut = html.indexOf('<!-- more -->')
  if (cut === -1) throw new Error('Missing excerpt in ' + post.source)
  const $ = load(html.slice(0, cut).trim(), {}, false)
  for (const key of ['href', 'src']) {
    $('[' + key + ']').each((_, tag) => {
      const url = new URL($(tag).attr(key), origin + post.route)
      $(tag).attr(key, url.href)
    })
  }
  return $.html()
}

function item({data, rendered}, dates) {
  const url = origin + data.route
  const timestamp = dates[data.source]
  const updated = new Date(timestamp == null ? data.published : timestamp * 1000)
  return {
    id: url, url, title: data.title, content_html: excerpt(data, rendered.html),
    date_published: data.published,
    date_modified: updated.toISOString().replace('.000Z', '+00:00'),
    authors: data.authors.map(name => ({name})), tags: data.categories,
  }
}

const rssDate = date => new Date(date).toUTCString()

function rss(items, key, url) {
  const built = rssDate(Date.now())
  const entries = items.map(post => `<item>
<title>${escape(post.title)}</title>
<link>${escape(post.url)}</link>
<guid isPermaLink="true">${escape(post.id)}</guid>
<pubDate>${rssDate(post[key])}</pubDate>
<description>${escape(post.content_html)}</description>
<source url="${url}">Pony</source>
${post.authors.map(a => '<dc:creator>' + escape(a.name) + '</dc:creator>').join('')}
${post.tags.map(tag => '<category>' + escape(tag) + '</category>').join('')}
</item>`)
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>Pony</title><link>${origin}/</link><description>Pony blog</description>
<language>en</language><ttl>1440</ttl>
<pubDate>${built}</pubDate><lastBuildDate>${built}</lastBuildDate>
<atom:link href="${url}" rel="self" type="application/rss+xml"/>
${entries.join('\n')}
</channel></rss>`
}

export function feeds(posts, dates) {
  // Break timestamp ties by source path, including at the feed cutoff.
  const ordered = posts.toSorted((a, b) => a.data.source < b.data.source ? -1 :
    a.data.source > b.data.source ? 1 : 0)
  const all = ordered.map(post => item(post, dates))
  const files = {}
  for (const [variant, key] of [['created', 'date_published'], ['updated', 'date_modified']]) {
    const items = all.toSorted((a, b) => Date.parse(b[key]) - Date.parse(a[key])).slice(0, 20)
    const json = 'feed_json_' + variant + '.json'
    const xml = 'feed_rss_' + variant + '.xml'
    files[json] = JSON.stringify({
      version: 'https://jsonfeed.org/version/1.1', title: 'Pony',
      home_page_url: origin + '/', feed_url: origin + '/' + json,
      authors: [], language: 'en', items,
    }) + '\n'
    files[xml] = rss(items, key, origin + '/' + xml)
  }
  return files
}
