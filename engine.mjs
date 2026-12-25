export const base = { cash: 620, earn: 200, spend: 240, bill: 1100, due: 1, grant: 2100, aid: 5 }
export const weeks = 16
export function forecast(p) {
  let bal = p.cash,
    low = bal,
    first = 0,
    count = 0,
    minAt = 0,
    rows = []
  for (let w = 1; w <= weeks; w++) {
    const incoming = p.earn + (p.aid === w ? p.grant : 0),
      out = p.spend + (p.due === w ? p.bill : 0)
    bal += incoming - out
    if (bal < low) {
      low = bal
      minAt = w
    }
    if (bal < 0) {
      first ||= w
      count++
    }
    rows.push({ w, incoming, out, bal })
  }
  return { rows, end: bal, need: Math.max(0, -low), first, count, minAt }
}
// Exhaust the finite calendar. Prefer the least change among minimum-gap options.
export function options(p) {
  const results = []
  for (let due = p.due; due <= weeks; due++) {
    for (let aid = p.aid; aid >= 1; aid--) {
      const f = forecast({ ...p, due, aid })
      results.push({ due, aid, need: f.need, count: f.count, shift: due - p.due + p.aid - aid })
    }
  }
  return results.sort(
    (a, b) => a.need - b.need || a.shift - b.shift || a.count - b.count || b.aid - a.aid,
  )
}
// A later credit never raises an earlier balance. The longest delay bounds all shorter ones.
export function stress(p) {
  const needs = [0, 1, 2, 3].map((lag) => forecast({ ...p, aid: p.aid + lag }).need)
  let due = p.due
  for (; due <= weeks; due++) if (!forecast({ ...p, aid: p.aid + 3, due }).need) break
  return { needs, due: due <= weeks ? due : null }
}
export function fromPlan(data) {
  const { tuition, room_and_board, other_expenses, scholarships } = data.person
  const amounts = [tuition, room_and_board, other_expenses, ...scholarships.map((s) => s.amount)]
  if (amounts.some((x) => !Number.isFinite(x) || x < 0)) throw Error('Missing annual values')
  return {
    ...base,
    bill: Math.round(tuition / 2),
    grant: Math.round(scholarships.reduce((v, s) => v + s.amount, 0) / 2),
    spend: Math.round((room_and_board + other_expenses) / 32),
  }
}

// Days are zero-based offsets from term start. Each day has two posting phases.
export const termDays = weeks * 7
export const initialDays = {
  billDay: 0,
  aidDay: 4,
  payday: 4,
  costsDay: 0,
  extra: 0,
  extraDay: 0,
  debitFirst: true,
  latest: termDays - 1,
  weekdaysOnly: false,
  startWeekday: 1,
}
export function calendar(p, settings, lag = 0, billDay = (p.due - 1) * 7 + settings.billDay) {
  const s = settings
  const arrival = (p.aid - 1 + lag) * 7 + s.aidDay
  let balance = p.cash,
    first = null,
    low = p.cash,
    worst = 0,
    count = 0
  const days = []
  for (let d = 0; d < termDays; d++) {
    const opening = balance
    const wages = d % 7 === s.payday ? p.earn : 0
    const aid = d === arrival ? p.grant : 0
    const costs = d % 7 === s.costsDay ? p.spend : 0
    const extra = d === s.extraDay ? s.extra : 0
    const bill = d === billDay ? p.bill : 0
    const incoming = wages + aid,
      out = costs + extra + bill
    const interim = opening + (s.debitFirst ? -out : incoming)
    balance = opening + incoming - out
    const minimum = Math.min(interim, balance)
    if (minimum < 0) {
      first ??= d
      count++
    }
    if (minimum < low) {
      low = minimum
      worst = d
    }
    days.push({ d, opening, wages, aid, costs, extra, bill, interim, minimum, balance })
  }
  return { days, first, worst, count, need: Math.max(0, -low), end: balance, arrival, billDay }
}

// With a fixed aid date, delaying the bill can only improve earlier balances.
// Evaluate all possible bill dates in linear time. Without the bill, record
// the worst balance before each debit and the worst from that debit onward.
export function billCurve(p, s, lag) {
  const { days } = calendar(p, s, lag, -1)
  let before = p.cash,
    after = Infinity
  const prefix = days.map((day) => {
    if (!s.debitFirst) before = Math.min(before, day.interim)
    const value = before
    before = Math.min(before, day.minimum)
    return value
  })
  const gaps = []
  for (let d = termDays - 1; d >= 0; d--) {
    after = Math.min(after, days[d].balance, s.debitFirst ? days[d].interim : Infinity)
    gaps[d] = Math.max(0, -prefix[d], p.bill - after)
  }
  return gaps
}

export function compareDays(p, s) {
  const due = (p.due - 1) * 7 + s.billDay
  const curves = [0, 1, 2, 3].map((lag) => billCurve(p, s, lag))
  const dates = []
  // Always keep the entered date as the no-change alternative.
  const last = Math.min(termDays - 1, Math.max(due, s.latest ?? termDays - 1))
  for (let day = due; day <= last; day++) {
    if (day !== due && s.weekdaysOnly && [0, 6].includes((day + s.startWeekday) % 7)) continue
    const gaps = curves.map((curve) => curve[day])
    dates.push({ day, gaps, worst: Math.max(...gaps) })
  }
  const earliest = (key) => dates.reduce((a, b) => (key(a) <= key(b) ? a : b))
  return {
    current: dates[0],
    onTime: earliest((x) => x.gaps[0]),
    robust: earliest((x) => x.worst),
    dates,
  }
}

// A one-time, hypothetical non-repayable support credit available at the
// beginning of supportDay. We never assume that the school approves it.
// Compare all four aid delays, without changing the user's underlying budget.
export function compareSupport(p, s, billDay, supportDay, amount = 0) {
  const scenarios = [0, 1, 2, 3].map((lag) => {
    const plan = calendar(p, s, lag, billDay)
    let prior = Math.max(0, -p.cash), after = 0
    for (const day of plan.days) {
      if (day.d < supportDay) prior = Math.max(prior, -day.minimum)
      else after = Math.max(after, -day.minimum)
    }
    return {
      lag,
      before: prior,
      after,
      remaining: Math.max(prior, after - amount, 0),
      baseline: plan.need,
      first: plan.first,
      end: plan.end,
    }
  })
  const firsts = scenarios.map((x) => x.first).filter((x) => x !== null)
  return {
    required: Math.max(...scenarios.map((x) => x.baseline)),
    latestSafeDay: firsts.length ? Math.min(...firsts) : null,
    remaining: Math.max(...scenarios.map((x) => x.remaining)),
    beforeSupport: Math.max(...scenarios.map((x) => x.before)),
    endDeficit: Math.max(0, ...scenarios.map((x) => -x.end)),
    scenarios,
  }
}
