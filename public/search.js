const dialog = document.querySelector('dialog')
const search = document.querySelector('#search')
const input = dialog.querySelector('input')
const status = dialog.querySelector('[role=status]')
const scrollArea = dialog.querySelector('.matches')
const list = dialog.querySelector('ul')
const more = dialog.querySelector('#more')
const filters = [...dialog.querySelectorAll('.filters button')]
const batch = 45
let current = 'All'
let revision = 0
let pending
let focusAfterLookup
let results = []
let opener = search

function selectFilter(name) {
  current = name
  for (const button of filters) {
    const selected = button.textContent === name
    button.setAttribute('aria-pressed', String(selected))
    button.tabIndex = selected ? 0 : -1
  }
}

async function describe(hit, term) {
  const page = await hit.data()
  const title = page.meta.title
  const lower = title.toLowerCase()
  const query = term.toLowerCase().replace(/^"(.+)"$/, '$1').replace(/\s+/g, ' ')
  const words = query.split(' ')
  const titleMatch = !query || words.every(word => lower.includes(word))
  const sections = page.sub_results.filter(part => /^h[2-4]$/.test(part.anchor?.element))
  const section = titleMatch ? null :
    sections.find(part => part.title.toLowerCase() === query) || sections[0]
  const snippet = section?.plain_excerpt || page.plain_excerpt || ''
  const kind = page.filters.kind[0]
  const tutorialOrder = page.meta.lesson ? 2 : kind === 'Tutorial' ? 1 : 0
  const marked = Array.from(page.excerpt.matchAll(/<mark>(.*?)<\/mark>/g), match => match[1])
  return {
    title, context: page.meta.context, kind, tutorialOrder,
    rank: lower === query ? 2 : titleMatch ? 1 : 0,
    url: section?.url || page.url,
    heading: section?.title,
    text: snippet.replaceAll('&lt;', '<').replaceAll('&gt;', '>'),
    singleLetters: marked.length > 0 && marked.every(token =>
      token.replace(/[^\p{L}\p{N}]/gu, '').length === 1),
  }
}

function appendResult(result) {
  const item = document.createElement('li')
  const link = document.createElement('a')
  link.href = result.url
  const label = document.createElement('small')
  label.textContent = [result.kind, result.context !== result.kind && result.context].filter(Boolean).join(' / ')
  const title = document.createElement('strong')
  title.textContent = [result.title, result.heading].filter(Boolean).join(' · ')
  const excerpt = document.createElement('p')
  excerpt.textContent = result.text
  link.append(label, title, excerpt)
  item.append(link)
  list.append(item)
}

async function showResults(count, request, start = 0) {
  const term = input.value.trim()
  if (start) more.hidden = true
  const pages = await Promise.all(results.slice(start, start + count).map(hit => describe(hit, term)))
  if (request !== revision) return
  if (start === 0) {
    if (results.length <= batch && /^\p{L}{3,}$/u.test(term) &&
        pages.every(page => page.singleLetters && !page.rank)) {
      results = []
      pages.length = 0
    }
    const ranked = pages.slice(0, batch).sort((a, b) => {
      if (a.rank === 2 && b.rank === 2) return b.tutorialOrder - a.tutorialOrder
      return b.rank - a.rank
    })
    pages.splice(0, batch, ...ranked)
    list.replaceChildren()
    scrollArea.scrollTop = 0
  }
  pages.forEach(appendResult)
  more.hidden = list.childElementCount >= results.length
  const n = results.length
  status.textContent = n ? n + (n === 1 ? ' result' : ' results') : 'No results. Try another word or filter.'
}

function setBusy(busy) {
  scrollArea.inert = busy
  scrollArea.setAttribute('aria-busy', String(busy))
}

function lookup(saved, delay = 0) {
  clearTimeout(pending)
  const request = ++revision
  const term = input.value.trim()
  if (!list.childElementCount) status.textContent = 'Searching…'
  setBusy(true)
  focusAfterLookup = saved ? () => {
    Array.from(list.querySelectorAll('a')).find(link => link.href === saved.url)?.focus()
  } : null
  if (delay) pending = setTimeout(loadResults, delay, request, term, saved)
  else loadResults(request, term, saved)
}

async function loadResults(request, term, saved) {
  try {
    const index = await import('/pagefind/pagefind.js')
    if (request !== revision) return
    const response = await index.search(term || null, current === 'All' ? {} : {filters: {kind: current}})
    if (request !== revision) return
    results = response.results
    await showResults(saved?.count || batch, request)
    if (request !== revision) return
    setBusy(false)
    focusAfterLookup?.()
    focusAfterLookup = null
  } catch {
    if (request !== revision) return
    list.replaceChildren()
    more.hidden = true
    focusAfterLookup = null
    setBusy(false)
    status.textContent = 'Search is unavailable.'
  }
}

function openSearch(saved) {
  if (dialog.open && !saved) {
    input.focus()
    return
  }
  opener = saved || document.activeElement === document.body ? search : document.activeElement
  input.value = saved?.query || ''
  selectFilter(saved?.filter || 'All')
  list.replaceChildren()
  more.hidden = true
  if (!dialog.open) dialog.showModal()
  lookup(saved)
}

function forgetSelection() {
  if (history.state?.lookup) history.replaceState({...history.state, lookup: null}, '')
}

function focusSection() {
  if (!location.hash) return
  let id
  try { id = decodeURIComponent(location.hash.slice(1)) } catch { return }
  const section = document.getElementById(id)
  if (section?.matches('h1, h2, h3, h4')) {
    section.tabIndex = -1
    section.focus({preventScroll: true})
  }
}

function restore() {
  if (history.state?.lookup) {
    openSearch(history.state.lookup)
  } else {
    if (dialog.open) dialog.close()
    focusSection()
  }
}

search.hidden = false
search.onclick = () => openSearch()
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
  }
})
input.oninput = () => lookup(null, 250)

function focusFirstResult() {
  list.querySelector('a')?.focus()
}

dialog.addEventListener('focusout', () => { focusAfterLookup = null })
dialog.addEventListener('keydown', event => {
  const {key, target} = event
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
  const focused = filters.indexOf(target)
  const cycle = key === 'Tab' && (focused >= 0 || (target === input && !event.shiftKey))
  if (event.shiftKey && !cycle) return
  focusAfterLookup = null
  if (cycle || (focused >= 0 && (key === 'ArrowLeft' || key === 'ArrowRight'))) {
    event.preventDefault()
    const category = focused >= 0 ? focused : filters.findIndex(button => button.textContent === current)
    const step = event.shiftKey || key === 'ArrowLeft' ? -1 : 1
    const next = filters[(category + step + filters.length) % filters.length]
    next.focus()
    next.click()
    return
  }
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return
  const down = key === 'ArrowDown'
  if (target === input || focused >= 0) {
    if (!down && target === input) return
    event.preventDefault()
    if (!down) input.focus()
    else if (scrollArea.inert) focusAfterLookup = focusFirstResult
    else focusFirstResult()
    return
  }
  if (!scrollArea.contains(target)) return
  event.preventDefault()
  const items = [input, ...list.querySelectorAll('a')]
  if (!more.hidden) items.push(more)
  items[items.indexOf(target) + (down ? 1 : -1)]?.focus()
})

for (const button of filters) {
  button.onclick = () => {
    selectFilter(button.textContent)
    lookup()
  }
}
more.onclick = async () => {
  const first = list.childElementCount
  const request = revision
  try {
    await showResults(batch, request, first)
    const active = document.activeElement
    if (request === revision && (active === more || active === document.body)) {
      list.children[first]?.querySelector('a').focus()
    }
  } catch {
    if (request === revision) status.textContent = 'Search is unavailable.'
  }
}
list.onclick = event => {
  const link = event.target.closest('a')
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
  const lookup = {query: input.value, filter: current, count: list.childElementCount, url: link.href}
  history.replaceState({...history.state, lookup}, '')
  dialog.close()
  if (link.href === location.href) {
    event.preventDefault()
    history.pushState({...history.state, lookup: null}, '')
    const target = document.querySelector('main')
    target.focus()
    target.scrollIntoView()
    focusSection()
    document.activeElement.scrollIntoView()
  }
}
function dismiss(event) {
  event.preventDefault()
  forgetSelection()
  dialog.close()
  opener.focus()
}
dialog.addEventListener('cancel', dismiss)
dialog.querySelector('form').onsubmit = dismiss
dialog.addEventListener('close', () => {
  if (dialog.open) return
  clearTimeout(pending)
  revision++
})
window.addEventListener('pageshow', event => {
  if (event.persisted || !dialog.open) restore()
})
window.addEventListener('popstate', restore)
window.addEventListener('hashchange', restore)
