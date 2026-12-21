import { historyDates } from '../site/history.js'
import { gzipSync } from 'node:zlib'
import { entries, downloads, blogEntries, redirectsFile } from '../catalog'
import { origin } from '../site/links.js'
import { escape, feeds } from '../site/feeds.js'

export function getStaticPaths() {
  const paths = [...entries.map(entry => entry.id), '/blog/archive/', '/site-map/'].sort()
  const sitemap = '<?xml version="1.0" encoding="utf-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths.map(path => '<url><loc>' + escape(origin + path) + '</loc></url>').join('') + '</urlset>'
  const links = downloads.map(({id, data}) => '- [' + data.title + '](' + origin + id.slice(0, -1) + '.md)')
  const files = {
    ...feeds(blogEntries, historyDates()),
    '_redirects': redirectsFile,
    'llms.txt': '# Pony\n\n' + links.join('\n') + '\n',
    'llms-full.txt': downloads.map(entry => entry.body).join('\n\n') + '\n',
    'sitemap.xml': sitemap,
    'sitemap.xml.gz': gzipSync(sitemap),
  }
  return Object.entries(files).map(([file, body]) => ({params: {file}, props: {body}}))
}

export const GET = ({props}) => new Response(props.body)
