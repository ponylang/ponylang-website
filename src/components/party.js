const $ = (selector) => document.querySelector(selector)
const program = $('#full pre').textContent.trimEnd().split('\n')
let guest = 'Alice',
  sceneStep = 0,
  timer = null
const safe = (s) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
let frames = trace(guest)
function trace(guest) {
  const yes = guest.length > 3
  return [
    [
      'Main.create',
      'Main',
      'Party',
      'Send add_friend',
      'Main asks Party to add ' + guest + '. The message goes to Party’s mailbox.',
      'party.add_friend("' + guest + '")',
    ],
    [
      'Party.add_friend',
      'Party',
      '',
      'Handle add_friend',
      'Party takes the message and counts one more expected reply.',
      '_expected = _expected + 1',
    ],
    [
      'Party.add_friend',
      'Party',
      'Friend',
      'Send invite',
      'Party creates a Friend for ' +
        guest +
        ' and sends it an invitation. The call returns without waiting for a reply.',
      'Friend(name).invite(this)',
    ],
    [
      'Friend.invite',
      'Friend',
      '',
      'Handle invite',
      'Friend handles the invitation. ' +
        guest +
        ' has ' +
        guest.length +
        ' letters. The test evaluates to ' +
        yes +
        '.',
      'let attending = _name.size() > 3',
    ],
    [
      'Friend.invite',
      'Friend',
      'Party',
      'Send rsvp',
      'Friend sends Party an RSVP with attending set to ' + yes + '.',
      'party.rsvp(_name, attending)',
    ],
    [
      'Party.rsvp',
      'Party',
      '',
      'Handle rsvp',
      'Party handles the reply from ' + guest + ' and increments its reply count.',
      '_responded = _responded + 1',
    ],
    [
      'Party.rsvp',
      'Party',
      '',
      'Check the guest list',
      yes
        ? 'The reply is yes, so Party adds ' + guest + ' to the list.'
        : 'The reply is no, so Party skips the insertion. Bob stays off the guest list.',
      yes ? '_guests.push(name)' : 'if attending then',
    ],
  ]
}
function actorDiagram(from, to) {
  const names = ['Main', 'Party', 'Friend'],
    xs = [63, 210, 357]
  const x = xs[names.indexOf(from)],
    dest = to ? xs[names.indexOf(to)] : x

  const path = to
    ? 'M' + x + ' 58 C' + x + ' 110 ' + dest + ' 110 ' + dest + ' 58'
    : 'M' + (x - 24) + ' 48 H' + (x + 24)
  const label = to ? ['add_friend', '', 'invite', '', 'rsvp'][sceneStep] : ''
  const nodes = names
    .map(
      (n, i) =>
        '<g class="actorNode ' +
        (n === from ? 'selected' : '') +
        '"><rect x="' +
        (xs[i] - 45) +
        '" y="12" width="90" height="45" rx="6"/><text x="' +
        xs[i] +
        '" y="39" text-anchor="middle">' +
        n +
        '</text></g>',
    )
    .join('')
  const token = to
    ? '<g id="travel"><rect x="-10" y="-7" width="20" height="14" rx="3"/><path d="m-8 -4 8 6 8 -6"/></g>'
    : '<circle id="workDot" r="4" cy="49"/>'
  return (
    '<svg id="actorScene" viewBox="0 0 420 142" role="img" aria-label="' +
    from +
    (to ? ' sends ' + label + ' to ' + to : ' executes the highlighted code') +
    '">' +
    nodes +
    '<path id="motionPath" class="' +
    (to ? 'journey' : 'handlerLine') +
    '" d="' +
    path +
    '"/>' +
    token +
    '<text id="motionLabel" x="210" y="132" text-anchor="middle"></text></svg>'
  )
}
const intervalMs = 6000,
  motionMs = 1500,
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let progress = 0,
  origin = 0,
  finished = false
function paintMotion(previous = -1) {
  $('#eventFill').style.transform = 'scaleX(' + (reducedMotion.matches ? 1 : progress) + ')'
  if (previous * intervalMs >= motionMs) return
  const path = $('#motionPath')
  if (!path) return
  const travelProgress = Math.min(1, (progress * intervalMs) / motionMs)
  const t = reducedMotion.matches ? (travelProgress >= 1 ? 1 : 0) : travelProgress
  const eased = t * t * (3 - 2 * t)
  const point = path.getPointAtLength(path.getTotalLength() * eased)
  const token = $('#travel'),
    frame = frames[sceneStep],
    from = frame[1],
    to = frame[2]
  if (token) token.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')')
  else $('#workDot').setAttribute('cx', point.x)
  const label = to
    ? travelProgress < 0.15
      ? 'Sending from ' + from
      : travelProgress < 0.85
        ? 'Message in transit'
        : 'In ' + to + '’s mailbox'
    : travelProgress < 0.8
      ? from + ' is running the highlighted code'
      : from + ' finished this line'
  const caption = $('#motionLabel')
  if (caption.textContent !== label) caption.textContent = label
}
function freeze() {
  if (timer !== null) cancelAnimationFrame(timer)
  timer = null
}

function animate(now) {
  const previous = progress
  progress = Math.min(1, Math.max(0, (now - origin) / intervalMs))
  paintMotion(previous)
  if (progress === 1) {
    if (sceneStep === frames.length - 1) {
      finished = true
      freeze()
      draw()
      return
    }
    sceneStep++
    origin = now
    progress = 0
    draw()
  }
  timer = requestAnimationFrame(animate)
}
function togglePlay() {
  if (timer !== null) {
    freeze()
    draw()
    return
  }
  if (finished) {
    sceneStep = 0
    progress = 0
    finished = false
  }
  if (progress === 1) progress = 0
  origin = performance.now() - intervalMs * progress
  timer = requestAnimationFrame(animate)
  draw()
}
function restart() {
  freeze()
  sceneStep = 0
  finished = false
  progress = 0
  togglePlay()
}
function announceEvent() {
  const el = $('#manualEvent')
  if (el)
    el.textContent = [$('#counter'), $('#eventTitle'), $('#explain')]
      .map((n) => n.textContent)
      .join('. ')
}
function chooseGuest(name) {
  freeze()
  guest = name
  frames = trace(guest)
  sceneStep = 0
  progress = 0
  finished = false
  draw()
  announceEvent()
}
function move(dir) {
  freeze()
  sceneStep = Math.max(0, Math.min(sceneStep + dir, frames.length - 1))
  progress = 1
  finished = sceneStep === frames.length - 1
  draw()
  announceEvent()
}
$('dialog').addEventListener('beforetoggle', (event) => {
  if (event.newState === 'open') {
    freeze()
    draw()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    freeze()
    draw()
  }
})

function paintLine(s) {
  return safe(s).replace(/\b(actor|be|new|let|var|if|then|for|in|do|end)\b/g, '<b>$1</b>')
}
function actorExcerpts() {
  const groups = [
    ['Main', 'Sends the guest names', [['party.add_friend("Alice")', 'party.add_friend("Carol")']]],
    [
      'Party',
      'Sends invitations and collects replies',
      [
        ['_expected = _expected + 1', 'Friend(name).invite(this)'],
        ['_responded = _responded + 1', '_guests.push(name)'],
      ],
    ],
    [
      'Friend',
      'Decides whether to attend',
      [['let attending = _name.size() > 3', 'party.rsvp(_name, attending)']],
    ],
  ]
  const index = (line) => program.findIndex((source) => source.trim() === line)
  return (
    '<div class="actorExcerpts" aria-label="Excerpts from main.pony">' +
    groups
      .map(([actor, role, ranges]) => {
        const blocks = ranges.map(([first, last]) => {
          const start = index(first),
            lines = program.slice(start, index(last) + 1)
          const indent = Math.min(...lines.map((line) => line.length - line.trimStart().length))
          return (
            '<pre>' +
            lines
              .map(
                (line, i) =>
                  '<span class="codeLine" data-line="' +
                  (start + i) +
                  '"><i aria-hidden="true">' +
                  (start + i + 1) +
                  '</i><code>' +
                  paintLine(line.slice(indent)) +
                  '</code></span>',
              )
              .join('') +
            '</pre>'
          )
        })
        return (
          '<section class="actorCard" data-actor="' +
          actor +
          '" aria-label="' +
          actor +
          ' code"><div class="actorTitle"><strong>' +
          actor +
          '</strong><span>' +
          role +
          '</span></div>' +
          blocks.join('') +
          '</section>'
        )
      })
      .join('') +
    '</div>'
  )
}

function draw() {
  if (!$('#diagram')) return
  const [routine, from, to, title, caption, line] = frames[sceneStep],
    idx = program.findIndex((s) => s.trim() === line)

  $('#diagram').innerHTML = actorDiagram(from, to)
  $('#counter').textContent = 'Event ' + (sceneStep + 1) + ' of ' + frames.length + ' · ' + routine
  $('#eventTitle').textContent = title
  $('#explain').textContent = caption
  for (const card of document.querySelectorAll('.actorCard'))
    card.classList.toggle('activeActor', card.dataset.actor === from)
  for (const row of document.querySelectorAll('.actorCard [data-line]')) {
    const current = Number(row.dataset.line) === idx
    row.classList.toggle('marked', current)
    if (current) row.setAttribute('aria-current', 'step')
    else row.removeAttribute('aria-current')
  }
  $('#play').textContent = timer !== null ? 'Pause' : finished ? 'Play again' : 'Play'
  $('#prev').disabled = sceneStep === 0
  $('#step').disabled = sceneStep === frames.length - 1
  paintMotion()
  $('#position').textContent = finished ? 'End of ' + guest + '’s invitation' : ''
}

$('.actorExcerpts').outerHTML = actorExcerpts()
$('#guest').onchange = (event) => chooseGuest(event.target.value)
$('#play').onclick = togglePlay
$('#prev').onclick = () => move(-1)
$('#step').onclick = () => move(1)
$('#restart').onclick = restart
draw()
$('.player').hidden = false
