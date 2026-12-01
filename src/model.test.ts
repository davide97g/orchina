// Verdicts, money formatting and the multiplier. Run with `orca plugin test .`.
import { assert, test } from 'orca/testing'
import { duration, ratio, usd, verdict } from './model'

const H = 3_600_000
const win = (used: number, elapsedH: number, lenH = 5) => {
  const now = 1_800_000_000_000
  return { w: { usedPercent: used, windowMinutes: lenH * 60, resetsAt: now + (lenH - elapsedH) * H }, now }
}

test('PUSH when the window will end well below full', () => {
  const { w, now } = win(10, 2.5)
  const v = verdict(w, now)
  assert.equal(v.word, 'PUSH')
  assert.equal(v.mood, 'hungry')
  assert.equal(Math.round(v.forecast), 20)
})

test('ON PACE between 85% and 100% at reset', () => {
  const { w, now } = win(45, 2.5)
  assert.equal(verdict(w, now).word, 'ON PACE')
})

test('SLOW DOWN with the time it runs out', () => {
  const { w, now } = win(80, 2)
  const v = verdict(w, now)
  assert.equal(v.word, 'SLOW DOWN')
  assert.ok(v.wallAt && v.wallAt < w.resetsAt)
})

test('MAXED at 100%', () => {
  const { w, now } = win(100, 3)
  assert.equal(verdict(w, now).word, 'MAXED')
})

test('no window, no verdict', () => {
  assert.equal(verdict(null, Date.now()).word, '—')
})

test('money and multiplier in en-US', () => {
  assert.equal(usd(5270.4), '$5,270')
  assert.equal(usd(139.2), '$139')
  assert.equal(usd(12.4), '$12.40')
  assert.equal(ratio(5270, 180), '×29')
  assert.equal(ratio(139, 30), '×4.6')
  assert.equal(ratio(100, 0), null)
})

test('durations', () => {
  assert.equal(duration(45 * 60_000), '45 min')
  assert.equal(duration(4 * H + 12 * 60_000), '4 h 12')
  assert.equal(duration(2 * 24 * H + 23 * H), '2 d 23 h')
})
