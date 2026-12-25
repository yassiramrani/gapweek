import {
  base,
  forecast,
  options,
  stress,
  fromPlan,
  calendar,
  compareDays,
  compareSupport,
  initialDays,
  termDays,
} from './engine.mjs'
const $ = (s) => document.querySelector(s),
  txt = (s, t) => ($(s).textContent = t),
  m = (x) => (x < 0 ? '−' : '') + '$' + Math.abs(x).toLocaleString('en-US')
let p = { ...base },
  original = null,
  best,
  version = 0,
  stored = null /* bundled sample */
const labels = {
  cash: 'Starting cash ($)',
  earn: 'Weekly income ($)',
  spend: 'Weekly living costs ($)',
  bill: 'School bill ($)',
  due: 'Bill due week',
  grant: 'Aid payment ($)',
  aid: 'Aid arrival week',
}
function date(w) {
  const d = utcDay(7 * (w - 1))

  return d.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
}
for (const [key, label] of Object.entries(labels)) {
  const timing = ['due', 'aid'].includes(key),
    min = timing ? 1 : 0,
    max = timing ? 16 : 999999
  $('#fields').insertAdjacentHTML(
    'beforeend',
    '<label>' +
      label +
      '<input type="number" id="' +
      key +
      '" min="' +
      min +
      '" max="' +
      max +
      '"></label>' +
      (timing
        ? '<input type="range" id="' +
          key +
          'Slider" aria-label="' +
          label +
          ' slider" min="1" max="16">'
        : ''),
  )
  const field = $('#' + key)
  function update(e) {
    if ($('#source').textContent.startsWith('Checking')) {
      version++
      $('#source').textContent = 'Sample import cancelled by edit. Reset to retry.'
    }
    original = null
    p[key] = Math.round(Math.max(min, Math.min(max, Number(e.target.value))))
    if (timing) $('#' + key + 'Slider').value = p[key]
    if (
      field !== e.target ||
      +field.value > max ||
      (+field.value < min && field.value !== '') ||
      !Number.isInteger(+field.value)
    )
      field.value = p[key]
    draw(true)
  }
  field.oninput = update
  field.onblur = () => (field.value = p[key])
  if (timing) $('#' + key + 'Slider').oninput = update
}
function sync() {
  for (const k in labels) {
    $('#' + k).value = p[k]
    if ($('#' + k + 'Slider')) $('#' + k + 'Slider').value = p[k]
  }
  draw(true)
}
function graph(f) {
  const values = [p.cash, ...f.rows.map((r) => r.bal)],
    hi = Math.max(1, ...values),
    lo = Math.min(0, ...values),
    x = (i) => 92 + 39 * i,
    y = (a) => 20 + (170 * (hi - a)) / (hi - lo),
    z = y(0),
    w = +$('#week').value
  const line = values
    .slice(1)
    .map((v, i) => 'H' + x(i + 1) + 'V' + y(v))
    .join(' ')
  let svg =
    '<svg viewBox="0 0 748 230" role="img" aria-label="Weekly closing balances. Full figures in weekly cash flow table."><defs><clipPath id="below"><rect y="' +
    z +
    '" width="748" height="220"/></clipPath></defs>'
  const text = (a, b, s, c = '#c5cbe1', anchor = 'middle') =>
    '<text x="' +
    a +
    '" y="' +
    b +
    '" fill="' +
    c +
    '" text-anchor="' +
    anchor +
    '" font-size="16">' +
    s +
    '</text>'
  for (const v of [hi, 0, lo].filter(
    (v, i, a) => a.indexOf(v) === i && (v === 0 || Math.abs(y(v) - z) > 17),
  )) {
    svg +=
      '<path d="M92 ' +
      y(v) +
      'H723" stroke="' +
      (v === 0 ? '#8991ab' : '#363e59') +
      '" stroke-dasharray="5 5"/>' +
      text(82, y(v) + 5, m(v), '#c5cbe1', 'end')
  }
  for (let i of [1, 4, 8, 12, 16]) svg += text(x(i), 219, 'W' + i)
  const path = 'M92 ' + y(p.cash) + line + 'H726'
  for (const [col, clip] of [
    ['#a7ecaf', ''],
    ['#ff9b71', 'clip-path="url(#below)"'],
  ])
    svg +=
      '<g ' +
      clip +
      '><path d="' +
      path +
      'V' +
      z +
      'H92Z" fill="' +
      col +
      '" opacity=".12"/><path d="' +
      path +
      '" fill="none" stroke="' +
      col +
      '" stroke-width="4" stroke-linejoin="round"/></g>'
  svg +=
    '<path d="M' +
    x(w) +
    ' 12V197" stroke="white" opacity=".6"/>' +
    values
      .map(
        (v, i) =>
          '<circle cx="' +
          x(i) +
          '" cy="' +
          y(v) +
          '" r="' +
          (i === w ? 7 : 3) +
          '" fill="' +
          (v < 0 ? '#ffa57d' : '#a7ecaf') +
          '" stroke="' +
          (i === w ? 'white' : 'none') +
          '" stroke-width="2"/>',
      )
      .join('')
  $('#plot').innerHTML = svg + '</svg>'
  const r = f.rows[w - 1]
  txt(
    '#read',
    'Week ' +
      w +
      ' · ' +
      date(w) +
      '   /   In ' +
      m(r.incoming) +
      '   /   Out ' +
      m(r.out) +
      '   /   Balance ' +
      m(r.bal),
  )
}
function draw(focus = false) {
  if (dailyMode) {
    if (focus) {
      route = 'current'
      lag = 0
    }
    drawDaily()
    return
  }
  $('#backToActual').hidden = true
  const dayEstimate = calendar(p, settings)
  txt(
    '#signal',
    dayEstimate.need > forecast(p).need
      ? 'Check exact dates for a possible ' + m(dayEstimate.need) + ' gap →'
      : 'See how payment order affects your balance →',
  )
  const f = forecast(p),
    all = options(p)
  best = all[0]
  if (focus) $('#week').value = f.minAt || p.aid
  txt('#gap', m(f.need))
  txt('#end', (f.end > 0 ? '+' : '') + m(f.end))
  txt('#duration', f.count + ' / 16')
  txt(
    '#status',
    original
      ? 'Preview · hypothetical dates'
      : f.first
        ? 'First gap in week ' + f.first
        : 'No weekly shortfall',
  )
  $('#status').style.color = f.need ? '#ffaf88' : '#a7ecaf'
  graph(f)
  const { needs, due } = stress(p)
  $('#delays').innerHTML = needs
    .map(
      (v, i) =>
        '<div class="' +
        (v ? 'loss' : '') +
        '"><span>' +
        (i ? '+' + i + ' week' + (i > 1 ? 's' : '') : 'On time') +
        '</span><b>' +
        m(v) +
        '</b><span>largest gap</span></div>',
    )
    .join('')
  txt(
    '#risk',
    'Holding the bill date fixed, compare the largest shortfall under four arrival dates. Aid after week 16 is excluded.',
  )
  txt(
    '#hint',
    due === null
      ? 'No bill date in this term covers all four cases.'
      : due === p.due
        ? 'This bill date covers all four weekly scenarios.'
        : 'Week ' +
          due +
          ' is the earliest bill week that avoids a gap in all four scenarios, if approved.',
  )
  $('#safe').hidden = !due || due === p.due
  txt('#safe', 'Preview week ' + due + ' bill →')
  $('#safe').onclick = () => {
    original ||= p
    p = { ...p, due }
    sync()
  }
  $('tbody').innerHTML = f.rows
    .map(
      (r) =>
        '<tr class="' +
        (r.bal < 0 ? 'neg' : '') +
        '"><td>' +
        r.w +
        '</td><td>' +
        date(r.w) +
        '</td><td>' +
        m(r.incoming) +
        '</td><td>' +
        m(r.out) +
        '</td><td>' +
        m(r.bal) +
        '</td></tr>',
    )
    .join('')
  const changes = describe(p, best),
    improves = best.need < f.need
  txt(
    '#count',
    original ? 'DATE PREVIEW  /  NO CHANGES SENT' : all.length + ' DATE COMBINATIONS CHECKED',
  )
  txt(
    '#fix',
    original
      ? 'Shortfall changes from ' + m(forecast(original).need) + ' to ' + m(f.need)
      : !f.need
        ? 'Your weekly balances stay above or at zero'
        : improves
          ? changes
          : 'Moving dates alone cannot close this gap',
  )
  txt(
    '#detail',
    original
      ? 'The semester total stays at ' + m(f.end) + '. These dates still need approval.'
      : !f.need
        ? 'Stress test the plan by moving aid later. Check exact due dates before relying on a weekly total.'
        : improves
          ? 'If approved, the largest gap drops to ' +
            m(best.need) +
            '. Your semester ends at ' +
            m(f.end) +
            ' either way.' +
            (best.need ? ' You still need a separate solution for the remaining gap.' : '')
          : 'Even the best timing leaves a ' +
            m(f.need) +
            ' shortfall. Review costs and ask your school about available support.',
  )
  $('#try').hidden = !original && !improves
  txt('#try', original ? 'Undo preview' : 'Preview change →')
  $('#ask').hidden = original ? !forecast(original).need : !f.need
}
function describe(a, b) {
  return [
    b.due !== a.due ? 'move the bill to week ' + b.due : '',
    b.aid !== a.aid ? 'bring aid forward to week ' + b.aid : '',
  ]
    .filter(Boolean)
    .join(' and ')
    .replace(/^./, (c) => c.toUpperCase())
}
$('#try').onclick = () => {
  if (original) {
    p = original
    original = null
  } else {
    original = p
    p = { ...p, due: best.due, aid: best.aid }
  }
  sync()
}
$('#week').oninput = () => graph(forecast(p))
$('#plot').onclick = (e) => {
  const rect = $('#plot').getBoundingClientRect()
  $('#week').value = Math.round((((e.clientX - rect.left) * 748) / rect.width - 92) / 39)
  graph(forecast(p))
}
$('#date').onchange = () => {
  if (!$('#date').value || !$('#date').validity.valid) $('#date').value = '2027-01-18'
  draw()
}
function modal(title, html) {
  txt('#title', title)
  $('#body').innerHTML = html
  $('dialog').showModal()
}
$('#close').onclick = () => $('dialog').close()
$('#guide').onclick = () =>
  dailyMode
    ? dailyGuide()
    : modal(
        'How GapWeek works',
        '<p>Choose a sample or enter your own whole-dollar numbers. Each week adds income and any aid, then deducts living costs and any school bill. The lowest negative balance is the largest shortfall.</p><p>We try every later bill week and earlier aid week within 16 weeks, including the original dates. We minimize the shortfall, then total weeks moved, then weeks below zero. Equal options favor less change to aid.</p><p>Preview is hypothetical. Your school may decline. Editing during a preview keeps the displayed dates. This tool assumes a single bill and aid payment, no late fees and no interest.</p><p>Only the GradBuddy example contacts an external service through the local server, using a fixed sample. No budget entries leave this page.</p>',
      )
$('#ask').onclick = () => {
  const a = original || p,
    b = original ? p : best
  modal(
    'Ask your school',
    '<p>Edit and copy this note. Nothing is sent.</p><textarea aria-label="Request text"></textarea><button class="primary" id="copy">Copy note</button>',
  )
  $('textarea').value =
    'Hello,\n\nI’m trying to plan for a possible cash shortfall in the week of ' +
    date(forecast(a).first) +
    '. My bill is due the week of ' +
    date(a.due) +
    ' and I expect aid the week of ' +
    date(a.aid) +
    '. ' +
    (describe(a, b)
      ? 'Would it be possible to ' +
        [
          b.due !== a.due ? 'move the bill to the week of ' + date(b.due) : '',
          b.aid !== a.aid ? 'release aid the week of ' + date(b.aid) : '',
        ]
          .filter(Boolean)
          .join(' and ') +
        '? '
      : '') +
    'Could you confirm the dates, any fees, and what support is available?\n\nThank you.'
  $('#copy').onclick = copyNote
}
async function load() {
  const id = ++version,
    idx = $('#sample').selectedIndex,
    box = $('#source')
  settings = { ...initialDays }
  supportAmount = 0
  supportDay = null
  original = null
  box.hidden = idx !== 2
  $('#date').value = '2027-01-18'
  if (idx === 3) {
    p = { ...base, due: 5 }
    sync()
    modes(true)
    return
  }
  if (idx !== 2) {
    p = idx ? { ...base, cash: 380, bill: 850, grant: 1000, aid: 9 } : { ...base }
    sync()
    return
  }
  p = { ...base }
  sync()
  box.textContent = 'Checking GradBuddy for updated sample estimates…'
  let data,
    live = false
  try {
    if (location.protocol === 'file:' || location.hostname.endsWith('.github.io')) throw Error()
    const res = await fetch('/api/plan')
    if (!res.ok) throw Error()
    data = await res.json()
    fromPlan(data)
    live = true
  } catch {
    data = stored || (await (await fetch('sample.json')).json())
  }
  if (id !== version) return
  p = fromPlan(data)
  original = null
  sync()
  box.textContent =
    'GradBuddy · ' +
    (live ? 'Live API' : 'Saved API sample') +
    ' · ' +
    data.college_name +
    ' · Economics, MN, $48,000 household income. We split estimated annual tuition and aid over two terms, and housing, food and other costs over 32 weeks, rounded to dollars. Starting cash, income and dates are fictional. Edits apply locally. '
  if (live && /^https:\/\/(uat\.)?gradbuddy\.io\//.test(data.url)) {
    const a = document.createElement('a')
    a.href = data.url
    a.textContent = 'View sponsor plan ↗'
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    box.append(a)
  }
}
$('#sample').onchange = load
$('#reset').onclick = load
$('#print').onclick = () => {
  if (!dailyMode) $('#ledger').open = true
  window.print()
}
$('#csv').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(
      [
        [
          'Week,Start,In,Out,Balance',
          ...forecast(p).rows.map((r) => [r.w, date(r.w), r.incoming, r.out, r.bal].join(',')),
        ].join('\r\n'),
      ],
      { type: 'text/csv' },
    ),
  )
  a.download = original ? 'GapWeek-preview.csv' : 'GapWeek.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
let dailyMode = false,
  settings = { ...initialDays },
  route = 'current',
  lag = 0,
  supportAmount = 0,
  supportDay = null
const utcDay = (d) =>
  new Date(
    Date.parse((($('#date').validity.valid && $('#date').value) || '2027-01-18') + 'T00:00:00Z') +
      86400000 * d,
  )
const isoDay = (d) => utcDay(d).toISOString().slice(0, 10)
const shortDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
const longDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  weekday: 'short',
  year: 'numeric',
})
const pretty = (d, full = false) => (full ? longDate : shortDate).format(utcDay(d))
const dayName = (d) => utcDay(d).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short' })
const toOffset = (value) => Math.round((Date.parse(value) - utcDay(0).valueOf()) / 86400000)
const modes = (on) => {
  dailyMode = on
  for (const id of ['weekly', 'stress', 'ledger', 'signal']) $('#' + id).hidden = on
  for (const id of ['daily', 'testDays', 'datesPanel', 'supportPlan']) $('#' + id).hidden = !on
  $('#weeklyMode').setAttribute('aria-pressed', !on)
  $('#dailyMode').setAttribute('aria-pressed', on)
  route = 'current'
  lag = 0
  draw()
}
$('#weeklyMode').onclick = () => modes(false)
$('#backToActual').onclick = () => {
  if (original) {
    p = original
    original = null
    sync()
  }
}
$('#dailyMode').onclick = $('#signal').onclick = () => modes(true)
$('#inspectDays').onclick = () => {
  modes(true)
  $('.modebar').scrollIntoView({ block: 'start' })
}
function changeDay() {
  if ($('#source').textContent.startsWith('Checking')) {
    version++
    txt('#source', 'Sample import cancelled by edit. Reset to retry.')
  }
  route = 'current'
  lag = 0
  drawDaily()
}
for (const [id, key, week] of [
  ['billDate', 'billDay', 'due'],
  ['grantDate', 'aidDay', 'aid'],
  ['extraDate', 'extraDay', null],
]) {
  const field = $('#' + id)
  field.onchange = () => {
    if (!field.value || !field.validity.valid) {
      drawDaily()
      return
    }
    const d = toOffset(field.value)
    if (week) {
      p[week] = 1 + Math.floor(d / 7)
      $('#' + week).value = $('#' + week + 'Slider').value = p[week]
      original = null
    }
    settings[key] = week ? d % 7 : d
    changeDay()
  }
}
for (const k of ['payday', 'costsDay'])
  $('#' + k).onchange = (e) => {
    settings[k] = +e.target.value
    changeDay()
  }
$('#order').onchange = (e) => {
  settings.debitFirst = e.target.value === 'debit'
  changeDay()
}
$('#extra').oninput = (e) => {
  settings.extra = Math.max(0, Math.min(999999, Math.round(+e.target.value)))
  if (e.target.value !== '') e.target.value = settings.extra
  changeDay()
}
$('#extra').onblur = (e) => (e.target.value = settings.extra)
$('#latest').onchange = (e) => {
  if (e.target.value && e.target.validity.valid) settings.latest = toOffset(e.target.value)
  changeDay()
}
$('#weekdaysOnly').onchange = (e) => {
  settings.weekdaysOnly = e.target.checked
  changeDay()
}
function dateInputs() {
  $('#backToActual').hidden = !original
  settings.startWeekday = utcDay(0).getUTCDay()
  const due = (p.due - 1) * 7 + settings.billDay
  $('#latest').min = isoDay(due)
  $('#latest').max = isoDay(termDays - 1)
  $('#latest').value = isoDay(Math.max(due, settings.latest))
  $('#weekdaysOnly').checked = settings.weekdaysOnly
  for (const [id, d] of [
    ['billDate', (p.due - 1) * 7 + settings.billDay],
    ['grantDate', (p.aid - 1) * 7 + settings.aidDay],
    ['extraDate', settings.extraDay],
  ]) {
    const el = $('#' + id)
    el.min = isoDay(0)
    el.max = isoDay(termDays - 1)
    el.value = isoDay(d)
  }
  for (const k of ['payday', 'costsDay']) {
    const el = $('#' + k)
    el.innerHTML = Array.from(
      { length: 7 },
      (_, i) => '<option value="' + i + '">' + dayName(i) + '</option>',
    ).join('')
    el.value = settings[k]
  }
  $('#order').value = settings.debitFirst ? 'debit' : 'credit'
  if (document.activeElement !== $('#extra')) $('#extra').value = settings.extra
  $('#extraRow').hidden = !settings.extra
}
function showDay(plan, i) {
  const day = plan.days[i]
  $('#prevDay').disabled = i === 0
  $('#nextDay').disabled = i === termDays - 1
  $('#prevDay').onclick = () => showDay(plan, Math.max(i - 1, 0))
  $('#nextDay').onclick = () => showDay(plan, Math.min(i + 1, termDays - 1))
  for (const el of document.querySelectorAll('#matrix button')) {
    const selected = +el.dataset.day === i
    el.setAttribute('aria-pressed', selected)
    el.tabIndex = selected ? 0 : -1
  }
  txt('#picked', pretty(i, true) + ' · W' + (Math.floor(i / 7) + 1))
  txt('#low', 'Low ' + m(day.minimum))
  const income = [
    ['Pay', day.wages],
    ['Aid', day.aid],
  ]
  const payments = [
    ['Living costs', -day.costs],
    ['Bill', -day.bill],
    ['Extra', -day.extra],
  ]
  const events = (settings.debitFirst ? [...payments, ...income] : [...income, ...payments]).filter(
    (x) => x[1],
  )
  $('#moves').innerHTML = [['Open', day.opening], ...events, ['Close', day.balance]]
    .map(([k, v]) => '<div>' + k + '<b>' + m(v) + '</b></div>')
    .join('')
}
function paintCalendar(plan) {
  let html =
    '<span></span>' + Array.from({ length: 16 }, (_, i) => '<span>' + (i + 1) + '</span>').join('')
  for (let i = 0; i < 7; i++) {
    html += '<span>' + dayName(i) + '</span>'
    for (let d = i; d < termDays; d += 7) {
      const day = plan.days[d]
      const label =
        pretty(d, true) +
        ' · low ' +
        m(day.minimum) +
        (day.bill ? ' · Bill' : '') +
        (day.aid ? ' · Aid' : '')
      html +=
        '<button data-day="' +
        d +
        '" aria-label="' +
        label +
        '" title="' +
        label +
        '" class="' +
        (day.minimum < 0 ? 'short' : '') +
        '">' +
        (day.aid && day.bill ? '◆' : day.bill ? 'B' : day.aid ? 'A' : day.extra ? '+' : '') +
        '</button>'
    }
  }
  $('#matrix').innerHTML = html
  const select = (i) => {
    showDay(plan, i)
    $('#matrix [aria-pressed=true]').focus({ preventScroll: true })
  }
  $('#matrix').onclick = (e) => {
    if (e.target.dataset.day !== undefined) select(+e.target.dataset.day)
  }
  $('#matrix').onkeydown = (e) => {
    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    select(Math.min(termDays - 1, Math.max(0, +e.target.dataset.day + step)))
  }
  showDay(plan, plan.need ? plan.worst : plan.billDay)
}
function drawDaily() {
  dateInputs()
  const all = compareDays(p, settings)
  const chosen = all[route]
  drawSupport(chosen.day)
  const plan = calendar(p, settings, lag, chosen.day)
  const expected = (p.aid - 1) * 7 + settings.aidDay
  txt(
    '#dayStatus',
    'Bill ' +
      pretty(chosen.day) +
      ' · ' +
      (plan.first === null ? 'All days covered' : 'First gap · ' + pretty(plan.first)) +
      (lag ? ' · Aid +' + lag + 'w' : ''),
  )
  txt('#dayGap', m(plan.need))
  txt('#dayEnd', (plan.end > 0 ? '+' : '') + m(plan.end))
  txt('#dayCount', plan.count + ' / 112')
  $('#dayGap').style.color = plan.need ? '#ffae85' : '#a7ecaf'
  paintCalendar(plan)
  const q = all.robust
  txt(
    '#proof',
    all.dates.length + ' BILL DATE' + (all.dates.length === 1 ? '' : 'S') + ' × 4 AID SCENARIOS',
  )
  txt(
    '#dayFix',
    q.worst
      ? 'Smallest worst-case gap is ' + m(q.worst)
      : q.day === all.current.day
        ? 'Your bill date covers all four scenarios'
        : 'Ask about a ' + pretty(q.day) + ' bill date',
  )
  txt(
    '#dayDetail',
    q.worst
      ? 'The best available date is ' +
          pretty(q.day, true) +
          '. ' +
          (plan.end < 0 && lag === 0
            ? 'Your expenses exceed available funds this term.'
            : 'These date options cannot cover every delay.') +
          ' Ask about additional support.'
      : q.day === all.current.day
        ? 'All four simulations stay at or above zero. Confirm actual posting times with your school.'
        : 'This is the earliest date that covers an aid delay of up to three weeks. Your school would need to approve the change.',
  )
  const routes = [
    ['current', original ? 'Preview' : 'As entered'],
    ['onTime', 'On-time aid'],
    ['robust', 'Delay tested'],
  ]
  $('#routes').innerHTML = routes
    .map(
      ([id, name]) =>
        '<button aria-pressed="' +
        (route === id) +
        '" data-route="' +
        id +
        '"><span>' +
        name +
        '</span><b>' +
        pretty(all[id].day) +
        '</b><span>' +
        m(all[id].gaps[0]) +
        ' on time</span><span>' +
        m(all[id].worst) +
        ' worst gap</span></button>',
    )
    .join('')
  $('#routes').onclick = (e) => {
    const btn = e.target.closest('button')
    if (btn) {
      route = btn.dataset.route
      drawDaily()
      $('#routes [aria-pressed=true]').focus({ preventScroll: true })
    }
  }
  txt(
    '#scenarioRead',
    'Selected bill date · ' +
      pretty(chosen.day, true) +
      ' · ' +
      (lag ? 'Aid +' + lag + 'w' : 'On-time aid') +
      ' · ' +
      m(plan.need) +
      ' gap',
  )
  txt(
    '#dayRisk',
    'Bill on ' +
      pretty(chosen.day, true) +
      ' · ' +
      (settings.debitFirst ? 'Bills before income' : 'Income before bills') +
      '. Select an aid delay to update the calendar.',
  )
  $('#scenarios').innerHTML = chosen.gaps
    .map(
      (gap, i) =>
        '<button data-lag="' +
        i +
        '" aria-pressed="' +
        (lag === i) +
        '"><span>' +
        (i ? '+' + i + ' week' + (i === 1 ? '' : 's') : 'On time') +
        '</span><b>' +
        m(gap) +
        '</b><span>largest gap</span></button>',
    )
    .join('')
  $('#scenarios').onclick = (e) => {
    const btn = e.target.closest('button')
    if (btn) {
      lag = +btn.dataset.lag
      drawDaily()
      $('#scenarios [aria-pressed=true]').focus({ preventScroll: true })
    }
  }
  const weekly = Math.max(0, ...plan.days.filter((d) => d.d % 7 === 6).map((d) => -d.balance))
  const weekEnd = plan.days[Math.floor(plan.worst / 7) * 7 + 6]
  txt(
    '#contrast',
    plan.need && weekEnd.balance >= 0
      ? 'Week ' +
          (Math.floor(plan.worst / 7) + 1) +
          ' closes at ' +
          m(weekEnd.balance) +
          ', but the balance falls to ' +
          m(-plan.need) +
          ' on ' +
          pretty(plan.worst) +
          '.'
      : 'Bill ' +
          pretty(chosen.day) +
          (p.grant
            ? ' · Aid ' + (plan.arrival >= termDays ? 'outside term' : pretty(plan.arrival))
            : '') +
          ' · ' +
          (settings.debitFirst ? 'Bills first' : 'Income first'),
  )
  txt(
    '#dayHint',
    (plan.arrival >= termDays && p.grant ? 'Aid falls outside this semester. ' : '') +
      'Largest gap at week’s end · ' +
      m(weekly) +
      '. Largest gap after checking payment order · ' +
      m(plan.need) +
      '. ' +
      (settings.extra ? 'The one-off cost is included here. ' : '') +
      'The weekly tab uses the original weeks without the one-off cost.',
  )
  $('#dayAsk').hidden = !p.bill && !q.worst
  txt(
    '#dayAsk',
    q.worst
      ? 'Ask about support'
      : q.day === all.current.day && !original
        ? 'Confirm payment timing'
        : 'Draft a request for ' + pretty(q.day),
  )
  $('#dayAsk').onclick = () =>
    dailyNote(original ? { day: (original.due - 1) * 7 + settings.billDay } : all.current, q, expected)
  $('#dayCSV').onclick = () => {
    const rows = plan.days.map((d) =>
      [
        isoDay(d.d),
        d.opening,
        d.wages,
        d.aid,
        d.costs,
        d.extra,
        d.bill,
        d.interim,
        d.minimum,
        d.balance,
        lag,
        settings.debitFirst ? 'debits first' : 'credits first',
      ].join(','),
    )
    const url = URL.createObjectURL(
      new Blob(
        [
          [
            'Date,Open,Pay,Aid,Living costs,One-off,Bill,Interim,Low,Close,Delay weeks,Order',
            ...rows,
          ].join('\r\n'),
        ],
        { type: 'text/csv' },
      ),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'GapWeek-daily-' + isoDay(chosen.day) + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
function drawSupport(billDay) {
  const day = supportDay ?? 0
  const plan = compareSupport(p, settings, billDay, day, supportAmount)
  txt('#supportBill', 'Bill on ' + pretty(billDay, true))
  txt('#supportNeed', m(plan.required))
  txt('#supportDeadline', plan.latestSafeDay === null
    ? 'No additional funding needed in the four tested delays.'
    : 'Available by ' + pretty(plan.latestSafeDay, true) + ', before any shortage occurs.')
  txt('#supportEnd', plan.endDeficit
    ? 'Up to ' + m(plan.endDeficit) + ' remains unfunded at semester end without extra support. A temporary advance may not resolve this.'
    : (plan.required ? 'All four scenarios finish with a nonnegative semester balance before support; the gap is a timing problem.' : 'All four scenarios finish with a nonnegative semester balance.'))
  const dateInput = $('#supportDate'), amountInput = $('#supportAmount')
  dateInput.min = isoDay(0)
  dateInput.max = isoDay(termDays - 1)
  dateInput.value = isoDay(day)
  if (document.activeElement !== amountInput) amountInput.value = supportAmount
  $('#supportSuggest').disabled = plan.required === 0
  $('#supportSuggest').onclick = () => {
    supportDay = plan.latestSafeDay
    supportAmount = plan.required
    amountInput.value = supportAmount
    drawSupport(billDay)
  }
  amountInput.oninput = () => {
    supportAmount = Math.min(99999999, Math.max(0, Math.round(Number(amountInput.value) || 0)))
    drawSupport(billDay)
  }
  amountInput.onblur = () => { amountInput.value = supportAmount }
  dateInput.onchange = () => {
    if (dateInput.value && dateInput.validity.valid) supportDay = toOffset(dateInput.value)
    drawSupport(billDay)
  }
  const result = $('#supportResult')
  result.dataset.state = plan.remaining ? 'gap' : 'covered'
  result.textContent = plan.remaining
    ? m(plan.remaining) + ' worst-case gap remains.' + (plan.beforeSupport
        ? ' Up to ' + m(plan.beforeSupport) + ' occurs before the selected support date; funds arriving later cannot cover that earlier gap.'
        : ' Increase the hypothetical amount to test coverage.')
    : 'All four tested scenarios are covered' + (supportAmount ? ' with this hypothetical support.' : ' without extra support.')
  $('#supportCopy').onclick = () => {
    modal('Support summary', '<p>Edit this summary before sharing it with your school. Nothing is sent.</p><textarea aria-label="Request text"></textarea><button class="primary" id="copy">Copy summary</button>')
    $('textarea').value =
      'Hello,\n\nI’m reviewing my semester cash flow. With the bill on ' + pretty(billDay, true) +
      ', I modeled aid arriving on time or up to three weeks late. ' +
      (plan.required
        ? 'My largest simulated gap is ' + m(plan.required) + '. Extra support would need to be available by ' +
          pretty(plan.latestSafeDay, true) + ', before that day’s payments. '
        : 'The simulated balance stays at or above zero across all four delays. ') +
      (plan.endDeficit ? 'Without support, the largest projected semester-end deficit is ' + m(plan.endDeficit) + '. ' : '') +
      (supportAmount ? 'I also tested ' + m(supportAmount) + ' of hypothetical support available on ' +
        pretty(day, true) + '; the largest remaining gap is ' + m(plan.remaining) + '. ' : '') +
      '\n\nCould you confirm my payment and aid dates and advise what support is available? These are estimates, not confirmed dates or funding.\n\nThank you.'
    $('#copy').onclick = copyNote
  }
  $('#supportRows').innerHTML = plan.scenarios.map((x) =>
    '<tr><th scope="row">' + (x.lag ? '+' + x.lag + ' week' + (x.lag > 1 ? 's' : '') : 'On time') +
    '</th><td>' + m(x.baseline) + '</td><td class="' + (x.remaining ? 'remaining-gap' : 'remaining-covered') + '">' +
    m(x.remaining) + '</td></tr>').join('')
}
function dailyNote(current, target, arrival) {
  modal(
    'Ask your school',
    '<p>This draft uses the delay-tested option. You can edit it before copying. Nothing is sent.</p><textarea aria-label="Request text"></textarea><button class="primary" id="copy">Copy note</button>',
  )
  const msg =
    target.day === current.day
      ? 'Could you confirm when the bill will be processed? '
      : 'Could the payment date be moved to ' + pretty(target.day, true) + '? '
  $('textarea').value =
    'Hello,\n\nI’m checking my payment schedule. ' +
    (p.bill ? 'My school bill is due ' + pretty(current.day, true) + '. ' : '') +
    (p.grant
      ? original && original.aid !== p.aid
        ? 'Could aid be released on ' +
          pretty(arrival, true) +
          ' instead of ' +
          pretty((original.aid - 1) * 7 + settings.aidDay, true) +
          '? '
        : 'I expect aid on ' + pretty(arrival, true) + ' and want to plan for a possible delay. '
      : '') +
    (p.bill ? msg : '') +
    (target.worst
      ? 'Even with the suggested date, my simulation indicates a possible shortfall of up to ' + m(target.worst) + '. Could we discuss available support? '
      : '') +
    'Please confirm any fees and the order in which payments and credits are posted.\n\nThank you.'
  $('#copy').onclick = copyNote
}
async function copyNote() {
  try {
    await navigator.clipboard.writeText($('textarea').value)
    txt('#copy', 'Copied')
  } catch {
    $('textarea').select()
    txt('#copy', 'Select and copy')
  }
}
function dailyGuide() {
  modal(
    'Read the calendar',
    '<p>Each column is one week. Select a square to see the transactions. On a keyboard, use left and right for weeks and up and down for days.</p><p>B marks a bill, A marks aid and ◆ marks both. The model posts weekly living costs as one amount, then uses your chosen order for same-day transactions. A day counts as short if either posting phase ends below zero.</p><p>On-time aid shows the earliest bill date with the smallest gap. Delay tested minimizes the worst gap across zero to three weeks of delay, then picks the earliest date. Aid beyond the semester is excluded. A one-off cost applies only here. The latest bill date limits extensions. Weekday mode excludes weekend extensions, keeping the entered date as a baseline. Holidays are not modeled. Selecting a card only previews the date.</p><p>Previews do not move money. Confirm dates and any fees with your school. Edits remain in this tab.</p>',
  )
}
sync()
