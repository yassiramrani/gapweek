import { test } from 'node:test'
import assert from 'node:assert/strict'
import { forecast, options, fromPlan, stress, base } from './engine.mjs'
import { readFileSync } from 'node:fs'
test('cash timing, same total', () => {
  const a = forecast(base),
    b = options(base)
  assert.deepEqual([a.first, a.count, a.need, a.end], [1, 4, 640, 980])
  assert.equal(b.length, 80)
  assert.deepEqual(b[0], { due: 5, aid: 5, need: 0, count: 0, shift: 4 })
  assert.equal(forecast({ ...base, ...b[0] }).end, a.end)
})
test('late aid, beyond term, true deficit', () => {
  assert.deepEqual(stress({ ...base, due: 5 }), { needs: [0, 680, 720, 760], due: 8 })
  assert.equal(stress({ ...base, aid: 16 }).due, null)
  assert.ok(options({ ...base, grant: 0 })[0].need > 0)
  assert.equal(forecast({ ...base, aid: 17 }).end, -1120)
})
test('sponsor estimates and invalid input', () => {
  const p = fromPlan(JSON.parse(readFileSync('sample.json')))
  assert.deepEqual([p.bill, p.grant, p.spend], [9488, 13140, 593])
  assert.throws(() => fromPlan({ person: { scholarships: [] } }))
})
test('all 256 starting calendars preserve totals and produce minimal feasible delay', () => {
  for (let due = 1; due <= 16; due++)
    for (let aid = 1; aid <= 16; aid++) {
      const p = { ...base, due, aid },
        a = options(p),
        s = stress(p)
      assert.equal(a.length, (17 - due) * aid)
      for (const v of a) {
        assert.equal(forecast({ ...p, ...v }).end, 980)
        assert.ok(v.need > a[0].need || (v.need === a[0].need && v.shift >= a[0].shift))
      }
      const feasible = Array.from({ length: 17 - due }, (_, i) => i + due).find((d) =>
        [0, 1, 2, 3].every((i) => forecast({ ...p, due: d, aid: aid + i }).need === 0),
      )
      assert.equal(s.due, feasible ?? null)
    }
})

import { calendar, compareDays, billCurve, initialDays } from './engine.mjs'

test('weekly closes can hide a shortfall on the payment day', () => {
  const p = { ...base, due: 5 }
  assert.equal(forecast(p).need, 0)
  const f = calendar(p, initialDays)
  assert.deepEqual([f.first, f.worst, f.need, f.end], [28, 28, 880, 980])
  const { current, onTime, robust } = compareDays(p, initialDays)
  assert.deepEqual(current.gaps, [880, 920, 960, 1000])
  assert.equal(onTime.day, 33)
  assert.equal(robust.day, 54)
  assert.equal(robust.worst, 0)
  assert.equal(compareDays(p, { ...initialDays, debitFirst: false }).robust.day, 53)
})
test('all 112 possible bill days against explicit posting simulation', () => {
  let seed = 112
  const random = (max) => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % max
  for (let i = 0; i < 48; i++) {
    const p = {
      cash: random(1300),
      earn: random(500),
      spend: random(500),
      due: 1 + random(16),
      aid: 1 + random(16),
      grant: random(3400),
      bill: random(2600),
    }
    const s = {
      payday: random(7),
      costsDay: random(7),
      aidDay: random(7),
      billDay: random(7),
      debitFirst: i % 2 === 0,
      extra: random(990),
      extraDay: random(112),
    }
    const result = compareDays(p, s)
    const worst = Array(112).fill(0)
    for (let lag = 0; lag < 4; lag++) {
      const gaps = billCurve(p, s, lag)
      for (let bill = 0; bill < 112; bill++) {
        let cash = p.cash,
          lowest = cash
        for (let d = 0; d < 112; d++) {
          const debit =
            (d === bill ? p.bill : 0) +
            (d === s.extraDay ? s.extra : 0) +
            (d % 7 === s.costsDay ? p.spend : 0)
          const credit =
            (d === (p.aid + lag - 1) * 7 + s.aidDay ? p.grant : 0) + (d % 7 === s.payday ? p.earn : 0)
          for (const change of s.debitFirst ? [-debit, credit] : [credit, -debit]) {
            cash += change
            lowest = Math.min(lowest, cash)
          }
        }
        assert.equal(gaps[bill], Math.max(0, -lowest))
        worst[bill] = Math.max(worst[bill], gaps[bill])
      }
    }
    const start = (p.due - 1) * 7 + s.billDay
    assert.equal(result.robust.day, worst.indexOf(Math.min(...worst.slice(start)), start))
  }
})
test('weekly reconciliation, term boundary and costs dates cannot fix', () => {
  for (let aid = 1; aid <= 16; aid++)
    for (let due = 1; due <= 16; due++) {
      const p = { ...base, due, aid },
        f = calendar(p, initialDays)
      assert.deepEqual(
        f.days.filter((d) => d.d % 7 === 6).map((d) => d.balance),
        forecast(p).rows.map((r) => r.bal),
      )
    }
  assert.equal(calendar({ ...base, aid: 16 }, initialDays, 1).end, -1120)
  const s = { ...initialDays, extra: 2000, extraDay: 0 }
  assert.equal(calendar(base, s).end, -1020)
  assert.ok(compareDays(base, s).robust.worst >= 1020)
  const end = compareDays({ ...base, due: 16 }, { ...s, billDay: 6 })
  assert.equal(end.dates.length, 1)
  assert.equal(end.robust.day, 111)
})

test('weekend exclusions, date limits and retained original bill date', () => {
  const settings = { ...initialDays, weekdaysOnly: true }
  const limited = compareDays(base, { ...settings, latest: 53 })
  assert.ok(limited.robust.worst > 0)
  assert.equal(limited.dates.at(-1).day, 53)
  const free = compareDays(base, settings)
  assert.equal(free.robust.day, 56)
  assert.equal(free.onTime.day, 35)
  assert.ok(free.dates.every((x) => (x.day + 1) % 7 !== 0 && (x.day + 1) % 7 !== 6))
  const weekend = compareDays(base, { ...settings, billDay: 5, latest: 5 })
  assert.equal(weekend.dates.length, 1)
  assert.equal(weekend.current.day, 5)
})
