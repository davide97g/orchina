import { assert, test } from 'orca/testing'
import { costOf, priceFor } from './pricing'

test('longest model prefix wins', () => {
  assert.equal(priceFor('claude-opus-5-5', 'claude').price.input, 4)
  assert.equal(priceFor('claude-opus-5', 'claude').price.input, 5)
  assert.equal(priceFor('gpt-6.2-sol', 'codex').price.output, 10)
})

test('aliases and unknown models', () => {
  assert.equal(priceFor('opus', 'claude').known, true)
  const unknown = priceFor('some-new-model', 'codex')
  assert.equal(unknown.known, false)
  assert.equal(unknown.price.input, 2) // falls back to gpt-6.2-sol
})

test('a Claude turn priced with cache reads and 1 h writes', () => {
  const { price } = priceFor('claude-opus-5-5', 'claude')
  // 1M uncached in ($4) + 100k out ($2) + 10M cache read ($2) + 1M 1 h write ($8)
  const usd = costOf({ input: 1e6, output: 1e5, cacheRead: 1e7, cacheWrite5m: 0, cacheWrite1h: 1e6 }, price)
  assert.equal(Math.round(usd * 100) / 100, 16)
})

test('fast mode doubles the price', () => {
  const { price } = priceFor('claude-opus-5-5', 'claude')
  const u = { input: 1e6, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 }
  assert.equal(costOf(u, price, true), costOf(u, price) * 2)
})
