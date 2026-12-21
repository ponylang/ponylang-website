import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { preview } from '../scripts/preview.js'

function fixture(t) {
  const parent = mkdtempSync(join(tmpdir(), 'preview-'))
  t.after(() => rmSync(parent, {recursive: true}))
  writeFileSync(join(parent, 'outside.txt'), 'private')
  const dir = join(parent, 'site')
  mkdirSync(dir)
  mkdirSync(join(dir, 'page'))
  writeFileSync(join(dir, 'page/index.html'), 'Hello')
  writeFileSync(join(dir, '404.html'), 'Missing')
  writeFileSync(join(dir, '_redirects'), [
    '/old/* /page/:splat 301!',
    '/old/post/ /page/?show=all 307',
    'https://tutorial.ponylang.io/* https://www.ponylang.io/page/:splat 301',
    '/other/ https://patterns.ponylang.io/guide/ 301',
  ].join('\n'))
  return dir
}

async function start(t, host) {
  const server = preview(fixture(t), host, 4330)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  return (path, options) => fetch(base + path, {redirect: 'manual', ...options})
}

test('the preview rejects linked files outside the build', t => {
  const dir = fixture(t)
  symlinkSync('../outside.txt', join(dir, 'index.html'))
  assert.throws(() => preview(dir), /symbolic link/)
})

test('exact redirects take precedence and keep unrelated query parameters', async t => {
  const get = await start(t)
  const response = await get('/old/post?show=weekly&year=2026')
  assert.equal(response.status, 307)
  assert.equal(response.headers.get('location'), '/page/?show=all&year=2026')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal((await get('/old/two/')).headers.get('location'), '/page/two/')
})

test('legacy domains use the ports next to the main preview', async t => {
  const main = await start(t)
  const tutorial = await start(t, 'tutorial.ponylang.io')
  const patterns = await start(t, 'patterns.ponylang.io')
  assert.equal((await main('/other/')).headers.get('location'), 'http://127.0.0.1:4332/guide/')
  assert.equal((await tutorial('/index.html')).headers.get('location'), 'http://127.0.0.1:4330/page/index.html')
  assert.equal((await patterns('/page/')).status, 404)
})

test('the preview serves pages, slash redirects and the site error page', async t => {
  const get = await start(t)
  assert.equal((await get('/page')).headers.get('location'), '/page/')
  assert.equal(await (await get('/page/')).text(), 'Hello')
  const head = await get('/page/', {method: 'HEAD'})
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
  for (const path of ['/missing', '/..%2foutside.txt', '/%00']) {
    const response = await get(path)
    assert.equal(response.status, 404, path)
    assert.equal(await response.text(), 'Missing')
  }
  const missing = await get('/missing', {method: 'HEAD'})
  assert.equal(missing.status, 404)
  assert.equal(await missing.text(), '')
})

test('an unsatisfiable range preserves the file size and status', async t => {
  const get = await start(t)
  const response = await get('/page/', {headers: {Range: 'bytes=10-'}})
  assert.equal(response.status, 416)
  assert.equal(response.headers.get('content-range'), 'bytes */5')
})
