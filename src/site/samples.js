import { realpathSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { read } from './links.js'

function sample(root, spec) {
  const [name, start, end, ...extra] = spec.split(':')
  const file = realpathSync(resolve(root, name))
  if (!file.startsWith(root + sep)) throw new Error('Sample outside Tutorial: ' + spec)
  const lines = read(file).replace(/\n$/, '').split('\n')
  if (start === undefined) return lines.join('\n')
  const first = Number(start || 1)
  const last = Number(end || lines.length)
  if (extra.length || !Number.isInteger(first) || !Number.isInteger(last) ||
      first < 1 || first > last || last > lines.length) {
    throw new Error('Invalid sample range: ' + spec)
  }
  const selected = lines.slice(first - 1, last)
  const indent = Math.min(...selected.filter(s => s.trim()).map(s => s.search(/\S/)))
  return selected.map(line => line.slice(indent)).join('\n')
}

export function expandSamples(text, directory = 'tutorial/code-samples') {
  const root = realpathSync(directory)
  let block = false
  const result = []
  for (const line of text.replace(/\n$/, '').split('\n')) {
    if (line === '--8<--') {
      block = !block
    } else if (line && (block || line.startsWith('--8<-- '))) {
      const spec = line.replace(/^--8<-- /, '').replace(/^"(.+)"$/, '$1')
      result.push(sample(root, spec))
    } else {
      result.push(line)
    }
  }
  if (block || result.some(line => line.includes('--8<--'))) {
    throw new Error('Unresolved Tutorial sample')
  }
  return result.join('\n')
}
