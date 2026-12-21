import { readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import serveStatic from 'serve-static'

const main = 'www.ponylang.io'
const hosts = [main, 'tutorial.ponylang.io', 'patterns.ponylang.io']

function redirects(root) {
  const paths = new Map()
  const prefixes = []
  for (const line of readFileSync(join(root, '_redirects'), 'utf8').trim().split('\n')) {
    const [source, target, status] = line.split(/\s+/)
    const url = new URL(source, 'https://' + main)
    const key = url.hostname + url.pathname
    const code = Number(status.replace(/!$/, ''))
    if (key.endsWith('*')) prefixes.push({prefix: key.slice(0, -1), target, code})
    else paths.set(key.replace(/\/+$/, ''), {target, code})
  }
  return key => {
    const exact = paths.get(key.replace(/\/+$/, ''))
    if (exact) return exact
    for (const {prefix, target, code} of prefixes) {
      if (key.startsWith(prefix)) {
        return {target: target.replace(':splat', () => key.slice(prefix.length)), code}
      }
    }
  }
}

function destination(target, query, port) {
  const url = new URL(target, 'http://127.0.0.1:' + port)
  const index = hosts.indexOf(url.hostname)
  if (index >= 0) {
    url.protocol = 'http:'
    url.host = '127.0.0.1:' + (port + index)
  }
  if (query.size) {
    for (const [name, value] of url.searchParams) query.set(name, value)
    url.search = query.toString()
  }
  if (target.startsWith('/') && !url.pathname.startsWith('//')) return url.pathname + url.search + url.hash
  return url.href
}

function preparePreview(root, port) {
  const link = readdirSync(root, {recursive: true, withFileTypes: true}).find(file => file.isSymbolicLink())
  if (link) throw new Error('Unexpected symbolic link in preview: ' + join(link.parentPath, link.name))
  const match = redirects(root)
  const files = serveStatic(root)
  const missing = readFileSync(join(root, '404.html'))
  return host => createServer((req, res) => {
    if (!req.url.startsWith('/')) return notFound()
    const url = new URL('http://localhost' + req.url)
    const rule = match(host + url.pathname)
    if (rule) {
      res.writeHead(rule.code, {
        Location: destination(rule.target, url.searchParams, port),
        'Content-Length': 0, 'Cache-Control': 'no-store',
      })
      res.end()
      return
    }
    function notFound(error) {
      if (res.headersSent) return res.destroy()
      if (error) {
        res.writeHead(error.statusCode ?? 500, {...error.headers, 'Content-Length': 0})
        res.end()
        return
      }
      res.writeHead(404, {'Content-Type': 'text/html; charset=utf-8', 'Content-Length': missing.length})
      res.end(missing)
    }
    if (host === main) files(req, res, notFound)
    else notFound()
  })
}

export function preview(root, host = main, port = 4321) {
  return preparePreview(root, port)(host)
}

if (import.meta.main) {
  const {values, positionals} = parseArgs({
    allowPositionals: true,
    options: {port: {type: 'string', default: '4321'}, legacy: {type: 'boolean'}, docker: {type: 'boolean'}},
  })
  const port = Number(values.port)
  if (positionals.length !== 1 || !Number.isInteger(port) || port < 1 || port > (values.legacy ? 65533 : 65535)) {
    throw new Error('Usage: node scripts/preview.js DIRECTORY [--port PORT] [--legacy]')
  }
  const serverFor = preparePreview(positionals[0], port)
  for (const [offset, host] of hosts.entries()) {
    if (offset && !values.legacy) break
    const server = serverFor(host)
    server.listen(port + offset, values.docker ? '0.0.0.0' : '127.0.0.1', () => {
      console.log(host + ' at http://127.0.0.1:' + (port + offset) + '/')
    })
  }
}
