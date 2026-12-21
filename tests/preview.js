import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium, expect } from '@playwright/test'

const BASE = new URL(process.env.PREVIEW_URL || 'http://127.0.0.1:4321').origin
const ACTORS = '/learn/tutorial/types/actors/'
const BATCH = '/use/patterns/asynchronous/batch-and-yield/'
const PAGES = {
  [ACTORS]: 'Actors',
  [BATCH]: 'Batch and Yield',
  '/blog/archive/': 'Blog archive',
  '/': 'More safe concurrency than you can shake a stick at',
  '/discover/': 'Discover Pony',
  '/learn/': 'Learn Pony',
  '/learn/tutorial/': 'Pony tutorial',
  '/use/': 'Use Pony',
  '/use/patterns/': 'Pony patterns',
  '/contribute/': 'Contribute',
  '/community/': 'Community',
  '/blog/': 'Pony blog',
  '/faq/': 'FAQ',
  '/site-map/': 'Site map',
}

async function checkPages(page) {
  const titles = new Set()
  for (const [path, heading] of Object.entries(PAGES)) {
    const response = await page.goto(BASE + path)
    assert.deepEqual(response.status(), 200, path)
    await expect(page.locator('h1')).toHaveText(heading)
    titles.add(await page.title())
    await page.evaluate('document.fonts.ready')
    assert.ok(
      await page.evaluate(
        'document.documentElement.scrollWidth <= document.documentElement.clientWidth'
      ),
      path
    )
    if (!['/', '/site-map/'].includes(path)) {
      const active = page.locator('nav[aria-label="Main"] [aria-current]')
      await expect(active).toHaveAttribute('href', '/' + path.split('/')[1] + '/')
    }
  }
  assert.deepEqual(titles.size, Object.keys(PAGES).length)
}

async function checkControls(page, compact) {
  await page.goto(BASE)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
  const menu = page.getByRole('button', { name: 'Menu' })
  const discover = page.getByRole('link', { name: 'Discover', exact: true })
  if (compact) {
    await menu.press('Enter')
    await page.keyboard.press('Tab')
    await expect(discover).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
    await expect(discover).toBeHidden()
    await menu.click()
  } else {
    await expect(menu).toBeHidden()
  }
  await discover.click()
  await expect(page).toHaveURL(BASE + '/discover/')
  await page.waitForLoadState('load')
  const theme = page.getByLabel('Color theme')
  const background = 'getComputedStyle(document.documentElement).backgroundColor'
  const light = await page.evaluate(background)
  await theme.selectOption('dark')
  await page.reload()
  await expect(theme).toHaveValue('dark')
  assert.ok((await page.evaluate(background)) !== light)
  await page.emulateMedia({ colorScheme: 'dark' })
  await theme.selectOption('light')
  assert.deepEqual(await page.evaluate(background), light)
  await theme.selectOption('')
  assert.ok((await page.evaluate(background)) !== light)
  await page.keyboard.press('Control+k')
  const query = page.getByRole('searchbox')
  await expect(query).toBeFocused()
  await query.fill('"zznomatch"')
  await expect(page.locator('dialog [role=status]')).toContainText('No results')
  await query.fill('Asynchronous')
  await page.locator('dialog a[href="/use/patterns/#whats-here"]').click()
  await expect(page).toHaveURL(BASE + '/use/patterns/#whats-here')
  await expect(page.locator('#whats-here')).toBeFocused()
  await page.getByRole('button', { name: 'Search' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
}

async function checkSteadySearch(page) {
  await page.goto(BASE + '/learn/')
  await page.locator('#search').click()
  const dialog = page.locator('dialog')
  const query = dialog.getByRole('searchbox')
  const area = dialog.locator('.matches')
  await expect(area.locator('li')).toHaveCount(45)
  const height = (await dialog.boundingBox()).height
  const top = (await query.boundingBox()).y
  const [before, after, inactive] = await area.evaluate((area) => {
    area.scrollTop = area.scrollHeight
    const snapshot = () => [
      area.scrollTop,
      area.querySelectorAll('li').length,
      area.querySelector('button').hidden,
    ]
    const before = snapshot()
    const input = document.querySelector('dialog input')
    input.value = 'hello world'
    input.dispatchEvent(new Event('input'))
    return [before, snapshot(), area.inert]
  })
  assert.deepEqual(before, after)
  assert.ok(before[0] > 0 && inactive)
  await expect(area).toHaveAttribute('aria-busy', 'false')
  await expect(area.locator('a[href="/learn/tutorial/getting-started/how-it-works/"]')).toBeVisible()
  assert.ok(await area.evaluate((area) => !area.inert && area.scrollTop === 0))
  await query.fill('"zznomatch"')
  await expect(dialog.locator('[role=status]')).toContainText('No results')
  await expect(area.locator('li')).toHaveCount(0)
  await expect(query).toBeFocused()
  assert.deepEqual((await dialog.boundingBox()).height, height)
  assert.deepEqual((await query.boundingBox()).y, top)
}

async function checkSearch(page) {
  await page.goto(BASE)
  await page.locator('#search').click()
  const query = page.getByRole('searchbox')
  const results = page.locator('dialog li a')
  const status = page.locator('dialog [role=status]')
  await query.fill('"zznomatch"')
  await query.fill('Pony')
  await expect(status).toHaveText(/\d+ results/)
  await expect(results).toHaveCount(45)
  await results.last().press('ArrowDown')
  await expect(page.locator('#more')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('#more')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(results.last()).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(results).toHaveCount(90)
  await expect(results.nth(45)).toBeFocused()
  for (const name of ['Tutorial', 'Blog', 'Docs', 'Patterns', 'All']) {
    const button = page.locator('.filters').getByRole('button', { name: name, exact: true })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('dialog .matches')).toHaveAttribute('aria-busy', 'false')
    await expect(status).toHaveText(/\d+ results/)
    const kinds = new Set(
      (await page.locator('dialog small').allTextContents()).map((label) => label.split(' / ')[0])
    )
    if (name !== 'All') {
      assert.deepEqual(kinds, new Set([name]))
    }
  }
  await query.fill('batch yield')
  await page.locator('dialog a[href="' + BATCH + '"]').click()
  await expect(page).toHaveURL(BASE + BATCH)
  await page.goBack()
  await expect(query).toHaveValue('batch yield')
  await expect(page.locator('dialog a[href="' + BATCH + '"]')).toBeFocused()
}

async function checkKeyboardSearch(page) {
  await page.goto(BASE + '/learn/')
  const press = (key) => page.keyboard.press(key)
  await press('Control+k')
  const query = page.getByRole('searchbox')
  const filters = page.getByRole('toolbar', { name: 'Filter results' })
  const results = page.locator('dialog li a')
  const hint = page.locator('#search-keys')
  await expect(hint).toBeVisible()
  await expect(query).toHaveAccessibleDescription(await hint.innerText())
  await expect(filters).toHaveAccessibleDescription(await hint.innerText())
  await query.fill('actor')
  await expect(page.locator('dialog .matches')).toHaveAttribute('aria-busy', 'false')
  await press('ArrowLeft')
  assert.deepEqual(await query.evaluate((field) => field.selectionStart), 4)
  await press('Shift+ArrowDown')
  await expect(query).toBeFocused()
  await query.dispatchEvent('keydown', { key: 'ArrowDown', isComposing: true, bubbles: true })
  await expect(query).toBeFocused()
  await press('ArrowDown')
  await expect(results.first()).toBeFocused()
  await press('ArrowDown')
  await expect(results.nth(1)).toBeFocused()
  await press('ArrowUp')
  await expect(results.first()).toBeFocused()
  await press('ArrowUp')
  await expect(query).toBeFocused()
  await press('Tab')
  await expect(filters.getByText('Docs', { exact: true })).toBeFocused()
  await expect(results.first().locator('small')).toContainText('Docs')
  for (const [key, name] of [
    ['Tab', 'Tutorial'],
    ['Tab', 'Patterns'],
    ['Tab', 'Blog'],
    ['Tab', 'All'],
    ['Shift+Tab', 'Blog'],
    ['ArrowRight', 'All'],
    ['ArrowLeft', 'Blog'],
    ['Tab', 'All'],
  ]) {
    await press(key)
    const selected = filters.getByText(name, { exact: true })
    await expect(selected).toBeFocused()
    await expect(selected).toHaveAttribute('aria-pressed', 'true')
  }
  await filters.getByText('Docs', { exact: true }).focus()
  await expect(filters.getByText('All', { exact: true })).toHaveAttribute('aria-pressed', 'true')
  await press('ArrowRight')
  const selected = filters.getByText('Tutorial', { exact: true })
  await expect(selected).toBeFocused()
  await expect(selected).toHaveAttribute('aria-pressed', 'true')
  await expect(query).toHaveValue('actor')
  await press('ArrowDown')
  await expect(results.first()).toBeFocused()
  await expect(results.first().locator('small')).toContainText('Tutorial')
  await press('Shift+Tab')
  await expect(selected).toBeFocused()
  await press('ArrowUp')
  await expect(query).toBeFocused()
  await press('Tab')
  await expect(filters.getByText('Patterns', { exact: true })).toBeFocused()
  await press('Shift+Tab')
  await expect(selected).toBeFocused()
  await press('ArrowDown')
  await expect(results.first()).toBeFocused()
  await press('Tab')
  await expect(results.nth(1)).toBeFocused()
  await press('Shift+Tab')
  await expect(results.first()).toBeFocused()
  const href = await results.first().getAttribute('href')
  await press('Enter')
  await expect(page).toHaveURL(BASE + href)
  await page.goBack()
  await expect(results.first()).toBeFocused()
  await press('ArrowUp')
  await query.fill('zznomatch')
  await expect(page.locator('dialog [role=status]')).toContainText('No results')
  await press('ArrowDown')
  await expect(query).toBeFocused()
  await press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Close', exact: true })).toBeFocused()
  await press('Tab')
  await expect(query).toBeFocused()
  await press('Tab')
  await expect(filters.getByText('Patterns', { exact: true })).toBeFocused()
  await press('Escape')
  await expect(page.locator('dialog')).toBeHidden()
}

async function checkEarlySearch(page) {
  const images = []
  await page.route('**/*', (route) => {
    if (route.request().resourceType() === 'image') images.push(route)
    else return route.continue()
  })
  await page.goto(BASE + '/learn/', { waitUntil: 'domcontentloaded' })
  await page.locator('#search').click()
  const query = page.getByRole('searchbox')
  await query.fill('actor')
  assert.ok((await page.evaluate('document.readyState')) !== 'complete')
  for (const image of images) {
    await image.continue()
  }
  await page.waitForLoadState('load')
  await expect(query).toBeFocused()
  await expect(query).toHaveValue('actor')
}

async function checkArchive(page) {
  const archive = BASE + '/blog/archive/'
  await page.goto(archive)
  const rows = page.locator('#archive li:visible')
  await expect(rows).toHaveCount(10)
  await page.locator('#older').click()
  await expect(page.locator('#count')).toContainText('Posts 11–20')
  await page.locator('#show').selectOption('weekly')
  await expect(page).toHaveURL(archive + '?show=weekly')
  await page.locator('#year').selectOption('2026')
  await expect(page).toHaveURL(archive + '?show=weekly&year=2026')
  await expect(rows).toHaveCount(10)
  await expect(page.locator('#archive li[data-year="2026"][data-topics~="weekly"]:visible')).toHaveCount(
    10
  )
  await page.goBack()
  await expect(page.locator('#year')).toHaveValue('')
  await page.goto(archive + '?show=finite-recursive-type-aliases&year=2020')
  await expect(rows).toHaveCount(0)
  await expect(page.locator('#count')).toContainText('No posts')
  await page.locator('#clear').click()
  await expect(rows).toHaveCount(10)
  await page.goto(archive + '?page=99999')
  await expect(page.locator('#older')).toBeHidden()
  await expect(page.locator('#newer')).toBeVisible()
}

async function checkReaders(page) {
  await page.goto(BASE)
  await page.locator('#guest').selectOption('Bob')
  for (let step = 2; step < 8; step++) {
    await page.locator('#step').click()
    await expect(page.locator('#counter')).toContainText(`Event ${step} of 7`)
  }
  await expect(page.locator('#step')).toBeDisabled()
  await expect(page.locator('#position')).toContainText('Bob')
  await page.locator('#prev').click()
  await expect(page.locator('#step')).toBeEnabled()
  await page.goto(BASE + ACTORS)
  await expect(page.locator('.side [aria-current]')).toHaveText('Actors')
  await page.locator('.paging [rel=next]').click()
  await expect(page).toHaveURL(BASE + '/learn/tutorial/types/traits-and-interfaces/')
  await page.locator('.paging [rel=prev]').click()
  await page
    .locator('article a[href="' + BATCH + '"]')
    .last()
    .click()
  await expect(page).toHaveURL(BASE + BATCH)
  await expect(page.locator('#experiment, [name=batch-size]')).toHaveCount(0)
  await expect(page.locator('.prose #solution')).toHaveText('Solution')
  const solution = page.locator('.prose #solution ~ pre[data-language="pony"] code').first()
  await expect(solution).toContainText('_batch_size: USize')
  await expect(solution.getByText('actor', { exact: true }).first()).toHaveCSS(
    'color',
    'rgb(255, 195, 105)'
  )
  await page.goto(BASE + '/discover/what-makes-pony-different/memory-safe/')
  await page.locator('[name=property-choice][value="1"]').check()
  await expect(page.locator('.propResult:visible')).toContainText('No guest found')
  await page.goto(BASE + '/learn/tutorial/expressions/ops/')
  await expect(page.locator('table').first()).toBeVisible()
}

async function checkDiagrams(page) {
  for (const [route, count] of Object.entries({
    '/blog/2026/05/inside-ponys-finite-recursive-type-aliases/': 12,
    '/blog/2026/05/round-and-round/': 4,
    '/blog/2026/03/stallion-an-http-server-built-different/': 3,
    '/use/patterns/code-sharing/embed-and-delegate/': 1,
    '/use/patterns/object-capabilities/authority-hierarchy/': 2,
  })) {
    await page.goto(BASE + route)
    await expect(page.locator('.mermaid svg')).toHaveCount(count, { timeout: 12000 })
    await expect(page.locator('.mermaid .error-icon')).toHaveCount(0)
  }
}

async function checkNavigation(page) {
  await page.goto(BASE + ACTORS)
  await page.locator('#search').click()
  const dialog = page.locator('dialog')
  const query = dialog.getByRole('searchbox')
  await expect(dialog.locator('li')).toHaveCount(45)
  await dialog.getByRole('button', { name: 'Tutorial' }).click()
  await query.fill('introduction')
  const intro = dialog.locator('a[href="/learn/tutorial/introduction/"] small')
  await expect(intro).toHaveText('Tutorial')
  await query.fill('reference capabilities')
  const chapter = '/learn/tutorial/reference-capabilities/'
  const tutorial = chapter + 'reference-capabilities/'
  const first = dialog.locator('li a').first()
  await expect(first).toHaveAttribute('href', tutorial)
  await expect(first.locator('p')).not.toBeEmpty()
  await dialog.getByRole('button', { name: 'All', exact: true }).click()
  await expect(dialog.locator('li a strong').nth(1)).toHaveText('Reference Capabilities')
  await expect(dialog.locator('li a').nth(2)).toHaveAttribute('href', '/learn/reference-capabilities/')
  assert.deepEqual(
    await dialog
      .locator('li a')
      .evaluateAll((links) => links.slice(0, 3).map((a) => a.getAttribute('href'))),
    [tutorial, chapter, '/learn/reference-capabilities/']
  )
  await expect(first.locator('small')).toContainText('Lesson')
  await expect(dialog.locator('li small').nth(1)).toContainText('Chapter overview')
  await expect(dialog.locator('li small').nth(2)).toContainText('Resource guide')
  await query.fill('zznomatch')
  await expect(dialog.locator('[role=status]')).toContainText('No results')
  await query.fill('capabil')
  await expect(first).toBeVisible()
  await query.fill('behaviours')
  const result = dialog.locator('a[href="' + ACTORS + '#behaviours"]')
  await result.press('Enter')
  await expect(page.locator('#behaviours')).toBeFocused()
  await expect(dialog).toBeHidden()
  await page.goBack()
  await expect(result).toBeFocused()
  await page.goForward()
  await expect(page.locator('#behaviours')).toBeFocused()
  await expect(dialog).toBeHidden()
  await page.goBack()
  await expect(result).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('#search')).toBeFocused()
  await page.goto(BASE + BATCH)
  const samePage = dialog.locator('a[href="' + BATCH + '"]')
  for (const group of ['All', 'Patterns']) {
    await page.locator('#search').click()
    await dialog.getByRole('button', { name: group, exact: true }).click()
    await query.fill('batch yield')
    await samePage.click()
    await expect(dialog).toBeHidden()
  }
  for (const group of ['Patterns', 'All']) {
    await page.goBack()
    await expect(page).toHaveURL(BASE + BATCH)
    await expect(dialog.locator('[aria-pressed=true]')).toHaveText(group)
    await expect(samePage).toBeFocused()
  }
  await page.keyboard.press('Escape')
  await page.keyboard.press('Control+k')
  await expect(query).toHaveValue('')
  await query.fill('Pony')
  await dialog.getByRole('button', { name: 'Blog', exact: true }).click()
  await expect(dialog.locator('li a small').first()).toContainText('Blog')
  await page.locator('#more').click()
  const selection = dialog.locator('li a').nth(45)
  await expect(selection).toBeFocused()
  const href = await selection.getAttribute('href')
  await selection.press('Enter')
  await expect(page).toHaveURL(BASE + href)
  await page.goBack()
  await expect(query).toHaveValue('Pony')
  await expect(dialog.locator('[aria-pressed=true]')).toHaveText('Blog')
  await expect(selection).toHaveAttribute('href', href)
  await expect(selection).toBeFocused()
  await expect(selection).toBeInViewport()
  assert.ok(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth))
  await page.keyboard.press('Escape')
  await expect(page.locator('#search')).toBeFocused()
}

async function checkInteractions(page) {
  await page.goto(BASE)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#play').press('Enter')
  await expect(page.locator('#play')).toHaveText('Pause')
  await page.keyboard.press('Control+k')
  await expect(page.locator('#play')).toHaveText('Play')
  await page.keyboard.press('Escape')
  await expect(page.locator('#play')).toBeFocused()
  for (const guest of ['Bob', 'Carol', 'Alice']) {
    await page.locator('#guest').selectOption(guest)
    const line = page.locator('.actorCard .marked code')
    await expect(line).toHaveText(`party.add_friend("${guest}")`)
    for (let _ = 0; _ < 6; _++) {
      await page.locator('#step').press('Enter')
    }
    await expect(page.locator('#position')).toContainText(guest)
    await expect(line).toHaveText(guest === 'Bob' ? 'if attending then' : '_guests.push(name)')
  }
  await page.locator('#full summary').press('Enter')
  const full = page.locator('#full pre')
  const program = readFileSync(new URL('../src/components/party.pony', import.meta.url), 'utf8')
  assert.equal((await full.textContent()).trimEnd(), program.replaceAll('\r\n', '\n').trimEnd())
  await expect(full.getByText('actor', { exact: true }).first()).toHaveCSS('color', 'rgb(255, 195, 105)')
  await expect(full).toHaveCSS('background-color', 'rgb(50, 42, 35)')
  const player = await page.locator('.player').boundingBox()
  const source = await full.boundingBox()
  assert.deepEqual([source.x, source.width], [player.x, player.width])
  assert.ok(
    await page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')
  )
  await page.goto(BASE + BATCH)
  if (page.viewportSize().width < 800) {
    for (const section of ['.side', '.outline']) {
      const summary = page.locator(section + ' > details > summary')
      await summary.press('Enter')
      await expect(page.locator(section + ' a').first()).toBeVisible()
      await summary.press('Enter')
      await expect(page.locator(section + ' a').first()).toBeHidden()
    }
  }
  for (const name of [
    'type-safe',
    'memory-safe',
    'data-race-free',
    'deadlock-free',
    'exception-safe',
    'native-code',
    'compatible-with-c',
  ]) {
    await page.goto(BASE + '/discover/what-makes-pony-different/' + name + '/')
    const options = page.locator('.propExperiment input')
    assert.ok((await page.locator('.propCode:visible code').first().innerText()).includes('\n'), name)
    if (name === 'data-race-free') {
      const image = await page.locator('.propFractal img').boundingBox()
      const row = await page.locator('.propFractal > div > span').boundingBox()
      assert.ok(row && Math.abs(row.y - image.y - (10 * image.height) / 24) < 1)
      assert.ok(Math.abs(row.height - image.height / 24) < 1)
    }
    const count = name === 'exception-safe' ? 3 : 2
    await expect(options).toHaveCount(count)
    await options.first().focus()
    const results = new Set()
    for (let step = 0; step < count; step++) {
      await page.keyboard.press('ArrowRight')
      const current = (step + 1) % count
      await expect(options.nth(current)).toBeChecked()
      const output = page.locator('.propResult:visible')
      await expect(output).toHaveCount(1)
      results.add(await output.innerText())
      await expect(page.locator('.propAnnounce')).toHaveText(await output.textContent())
    }
    assert.deepEqual(results.size, count, name)
  }
  await page.goto(BASE + '/use/')
  await page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined})")
  await page.locator('.quickCommand button').press('Enter')
  await expect(page.locator('#installCommand')).toBeFocused()
  assert.ok(
    await page
      .locator('#installCommand')
      .evaluate((input) => input.selectionStart === 0 && input.selectionEnd === input.value.length)
  )
}

async function checkOverlap(page) {
  await page.route('**/pagefind/pagefind.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `
        const shared = {meta: {title: 'Test'}, filters: {kind: ['Docs']},
          url: '/learn/', sub_results: [], excerpt: ''}
        export async function search(term, options) {
          if (!term) return {results: []}
          if (term === 'unavailable') throw new Error('unavailable')
          if (term === 'many') return {results: Array.from({length: 46}, (_, index) => ({
            data: async () => {
              if (index === 45) await new Promise(resolve => window.resumeBatch = resolve)
              return {...shared, url: '/learn/' + index}
            }
          }))}
          return {results: [
            {data: async () => {
              if (term === 'old' && options.filters) return {...shared, plain_excerpt: options.filters.kind}
              if (term === 'old') await new Promise(resolve => window.resumeOld = resolve)
              shared.plain_excerpt = term
              return shared
            }},
            {data: async () => {
              if (term === 'new') await new Promise(resolve => window.resumeNew = resolve)
              return {...shared, url: '/use/', plain_excerpt: '<b>text</b>'}
            }}
          ]}
        }
    `,
    })
  )
  await page.goto(BASE)
  await page.locator('#search').click()
  const query = page.getByRole('searchbox')
  const area = page.locator('dialog .matches')
  await query.fill('seed')
  await expect(area.locator('li p').first()).toHaveText('seed')
  await query.fill('old')
  await page.waitForFunction('!!window.resumeOld')
  await query.fill('new')
  await page.waitForFunction('!!window.resumeNew')
  await page.evaluate('window.resumeOld()')
  await expect(area.locator('li p').first()).toHaveText('seed')
  await expect(area).toHaveAttribute('aria-busy', 'true')
  assert.ok(await area.evaluate((area) => area.inert))
  await page.keyboard.press('ArrowDown')
  await expect(query).toBeFocused()
  await page.keyboard.down('Control')
  await page.evaluate('window.resumeNew()')
  await expect(page.locator('dialog li p')).toHaveText(['new', '<b>text</b>'])
  await expect(area.locator('a').first()).toBeFocused()
  await page.keyboard.up('Control')
  const selected = page.locator('.filters [aria-pressed=true]')
  for (const [move, category] of [
    [() => selected.focus(), 'All'],
    [() => page.keyboard.press('Tab'), 'Docs'],
  ]) {
    await page.evaluate('window.resumeOld = null')
    await query.fill('old')
    await page.waitForFunction('!!window.resumeOld')
    await page.keyboard.press('ArrowDown')
    await move()
    await expect(selected).toHaveText(category)
    if (category === 'Docs') {
      await expect(area.locator('li p').first()).toHaveText('Docs')
    }
    await page.evaluate('window.resumeOld()')
    await expect(area).toHaveAttribute('aria-busy', 'false')
    await expect(selected).toBeFocused()
  }
  await expect(area.locator('li p').first()).toHaveText('Docs')
  await query.fill('many')
  await expect(page.locator('#more')).toBeVisible()
  await page.locator('#more').press('Enter')
  await page.waitForFunction('!!window.resumeBatch')
  await page.keyboard.press('Control+k')
  await page.keyboard.press('ArrowDown')
  await expect(area.locator('a').first()).toBeFocused()
  await page.evaluate('window.resumeBatch()')
  await expect(area.locator('a')).toHaveCount(46)
  await expect(area.locator('a').first()).toBeFocused()
  await query.fill('unavailable')
  await expect(page.locator('dialog [role=status]')).toHaveText('Search is unavailable.')
  await expect(page.locator('dialog li')).toHaveCount(0)
  await expect(area).toHaveAttribute('aria-busy', 'false')
  assert.ok(!(await area.evaluate((area) => area.inert)))
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  for (const width of [320, 390, 980, 981, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: 'light' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.url())
    })
    await checkPages(page)
    await checkControls(page, width <= 980)
    if (width === 320 || width === 1440) {
      await checkReaders(page)
      await checkSteadySearch(page)
      await checkSearch(page)
      await checkKeyboardSearch(page)
      await checkArchive(page)
      await checkDiagrams(page)
      await checkNavigation(page)
      await checkInteractions(page)
    }
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Checked ' + Object.keys(PAGES).length + ' pages and controls at ' + width + 'px')
  }
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } })

  await checkPages(page)
  await page.getByRole('navigation', { name: 'Main' }).getByText('FAQ', { exact: true }).click()
  const groups = page.locator('main h2 a')
  await expect(groups).toHaveText(['About Pony', 'Code', 'Compiling', 'Ecosystem', 'Runtime'])
  await expect(page.locator('main li a')).toHaveCount(15)
  await expect(page.locator('main li a').last()).toHaveAttribute(
    'href',
    '/faq/runtime/#file-io-blocking'
  )
  await expect(page.locator('main a[href="/learn/getting-help/"]')).toBeVisible()
  await page.getByText('Does Pony have green threads?', { exact: true }).click()
  await expect(page).toHaveURL(BASE + '/faq/runtime/#green-threads')
  await expect(page.locator('#green-threads')).toBeInViewport()
  await page.goto(BASE + '/discover/what-makes-pony-different/compatible-with-c/')
  await expect(page.locator('.propOptions input').first()).toBeHidden()
  assert.ok((await page.locator('.propC code').innerText()).startsWith('#include <stdint.h>\n\nint32_t'))
  await page.goto(BASE + '/use/')
  await expect(page.locator('.quickCommand button')).toBeHidden()
  await page.getByRole('navigation', { name: 'Main' }).getByText('Learn').click()
  await page.getByText('Browse the tutorial').click()
  await expect(page).toHaveURL(BASE + '/learn/tutorial/')
  await page.getByText('Start the tutorial').click()
  await expect(page).toHaveURL(BASE + '/learn/tutorial/introduction/')
  await page.goto(BASE + '/blog/archive/')
  assert.ok((await page.locator('#archive li:visible').count()) > 400)

  await page.close()
  console.log('Checked static pages and navigation without JavaScript')
  const blocked = await browser.newPage({ colorScheme: 'light' })
  await blocked.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage blocked', 'SecurityError')
      },
    })
  })
  await blocked.goto(BASE)
  await blocked.getByLabel('Color theme').selectOption('dark')
  await expect(blocked.locator('html')).toHaveCSS('color-scheme', 'dark')
  await blocked.route('**/pagefind/pagefind.js', (route) => route.abort())
  await blocked.getByRole('button', { name: 'Search' }).click()
  await blocked.getByRole('searchbox').fill('Pony')
  await expect(blocked.locator('dialog [role=status]')).toHaveText('Search is unavailable.')
  console.log('Checked unavailable storage and search')
  await checkOverlap(await browser.newPage())
  console.log('Checked overlapping Pagefind requests')
  await checkEarlySearch(await browser.newPage())
  console.log('Checked search opened during page load')
} finally {
  await browser.close()
}
