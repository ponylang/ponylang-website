import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

export function postDates(history) {
  let timestamp
  const dates = {}
  for (const line of history.split('\n')) {
    if (line.startsWith(':')) timestamp = Number(line.slice(1))
    else if (line.endsWith('.md')) dates[line] ??= timestamp
  }
  return dates
}

export function historyDates() {
  const log = process.env.POST_HISTORY
    ? readFileSync(process.env.POST_HISTORY, 'utf8')
    : execFileSync('sh', ['scripts/post-history.sh'], {encoding: 'utf8'})
  return postDates(log)
}
